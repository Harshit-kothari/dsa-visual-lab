// Views for the search, number, market and mutable-state lessons.
// Stable actor keys refer to a particular digit, member or cache key, even when it moves.
function el(tag, cls, value) {
  const n = document.createElement(tag);
  n.className = cls;
  if (value !== undefined) n.textContent = String(value);
  return n;
}

function shape(tag, attributes, value) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, v] of Object.entries(attributes)) n.setAttribute(key, String(v));
  if (value !== undefined) n.textContent = String(value);
  return n;
}

function moving(n, key, role = 'node', value = n.textContent) {
  n.dataset.motionKey = 'cs:' + key;
  n.dataset.motionRole = role;
  n.dataset.motionValue = String(value);
  return n;
}

function scene(host, kind) {
  const view = el('div', 'cs-view cs-' + kind);
  host.append(view);
  return view;
}

function strip(host, cls) {
  const n = el('div', 'cs-strip ' + cls);
  host.append(n);
  return n;
}

function stats(view, fields) {
  const row = strip(view, 'cs-stats');
  for (const [name, value] of fields) {
    if (value === undefined) continue;
    const item = el('div', 'cs-stat');
    item.append(el('small', '', name), moving(el('strong', '', value), 'stat:' + name, 'value'));
    row.append(item);
  }
}

function explain(view, caption) {
  view.append(el('p', 'cs-caption', caption));
  return true;
}

const done = frame => Object.hasOwn(frame, 'result');
const int = Number.isInteger;

// An exclusive right boundary can point *after* the last book.
function bookmarks(host, frame, input, context = {}) {
  const { nums, target } = input;
  if (!Array.isArray(nums)) return false;
  const view = scene(host, 'bookmarks');
  const p = frame.pointers?.nums || {}, v = frame.vars || {};
  const binary = !done(frame) && int(p.mid);
  const [first, last] = done(frame) ? frame.result : [v.first, v.last];
  const scanning = int(p.current) || context.approachId === 'scan';
  const mode = done(frame) ? 'Final range' : scanning ? 'Scan' : v.strict ? 'First > ' + target : 'First ≥ ' + target;
  const probe = done(frame) ? undefined : (p.mid ?? p.current);
  const shelf = strip(view, 'cs-shelf');
  if (!nums.length) shelf.append(el('span', 'cs-empty', 'Empty shelf'));
  for (let i = 0; i < nums.length + Number(binary && p.right === nums.length); i++) {
    const sentinel = i === nums.length;
    const found = first >= 0 && i >= first && i <= last;
    const classes = ['cs-book'];
    if (sentinel) classes.push('cs-stop');
    if (found) classes.push('cs-match');
    if (binary && (i < p.left || i >= p.right)) classes.push('cs-faded');
    if (i === probe) classes.push('cs-probe');
    const book = el('div', classes.join(' '));
    book.dataset.index = String(i);
    book.append(el('strong', '', sentinel ? 'end' : nums[i]), el('small', '', i));
    const ribbon = (id, label, cls) => book.append(moving(el('span', 'cs-ribbon ' + cls, label), id, 'pointer', i));
    if (binary && i === p.left) ribbon('left', 'L', 'cs-left');
    if (binary && i === p.right) ribbon('right', 'R', 'cs-right');
    if (i === probe) ribbon('probe', binary ? 'mid' : 'read', 'cs-read');
    if (i === first) ribbon('first', 'F', 'cs-left');
    if (i === last) ribbon('last', 'L', 'cs-right');
    shelf.append(book);
  }
  stats(view, [
    ['Target', target], ['Search', mode],
    ['Open on right', binary ? `[${p.left}, ${p.right})` : undefined],
    ['Range', int(first) ? (first < 0 ? '—' : `[${first}, ${last}]`) : undefined]
  ]);
  if (done(frame)) return explain(view, first < 0 ? 'The target is absent. Both returned positions are −1.' :
    `The first and last bookmarks include both endpoints, from index ${first} through ${last}.`);
  if (binary) return explain(view, `The middle book reads ${nums[p.mid]}. ` +
    (v.strict ? 'An equal value belongs inside the block. Search past it to find the exit.' :
      'An equal value might be the first copy. Keep it as a possible boundary.'));
  return explain(view, scanning ? 'Keep the first bookmark in place. Each new match moves the last bookmark.' :
    'Find where the target block starts, then look for the first position strictly beyond it.');
}

function mirror(host, frame, input, context = {}) {
  if (!int(input.x)) return false;
  const view = scene(host, 'fold');
  const digits = [...String(input.x)], v = frame.vars || {}, p = frame.pointers?.digits || {};
  const ends = int(p.left) || context.approachId === 'string-ends';
  // Trailing zero inputs exit before folding. Every moved digit therefore
  // corresponds to one place in the recorded reversed integer, even an inner 0.
  const reflected = int(v.reversed) ? [...String(v.reversed)] : [];
  const board = el('div', 'cs-fold-board');
  board.style.gridTemplateColumns = `repeat(${digits.length},minmax(0,1fr))`;
  board.style.maxWidth = (digits.length * 46) + 'px';
  const addDigit = (i, digit, column, row) => {
    const selected = i === p.left || i === p.right;
    const cls = selected ? (v.equal ? ' cs-match' : ' cs-differ') : row === 2 ? ' cs-reflected' : '';
    const tile = moving(el('div', 'cs-digit' + cls, digit), 'digit:' + i, 'node', digit);
    tile.dataset.origin = String(i);
    tile.style.gridColumn = String(column);
    tile.style.gridRow = String(row);
    if (selected) tile.append(moving(el('small', '', i === p.left ? 'L' : 'R'), i === p.left ? 'left' : 'right', 'pointer', i));
    board.append(tile);
  };
  digits.slice(0, digits.length - reflected.length).forEach((d, i) => addDigit(i, d, i + 1, 1));
  if (!ends) {
    const crease = el('div', 'cs-crease');
    board.append(crease);
    reflected.forEach((d, i) => addDigit(digits.length - 1 - i, d, i + 1, 2));
  }
  view.append(board);
  stats(view, [
    ['Front', v.remaining], ['Reversed', v.reversed],
    ['Outer symbols', int(p.left) ? `${digits[p.left]} ${v.equal ? '=' : '≠'} ${digits[p.right]}` : undefined],
    ['Palindrome', done(frame) ? (frame.result ? 'Yes' : 'No') : undefined]
  ]);
  if (ends) return explain(view, v.equal === false ? 'A single mismatched pair breaks the reflection.' :
    'Compare the two marked symbols. Matching pairs let both pointers move inward. A lone center needs no partner.');
  if (!reflected.length) return explain(view, 'Check the sign and final digit first. A nonzero number ending in zero would need a leading zero.');
  return explain(view, done(frame) ?
    'Check the two numbers for equality, then try dropping the last digit of the reversed half to allow an odd center.' :
    'The rightmost remaining digit folds below the line, joining the reversed number on its right.');
}

// Coordinates derive exclusively from the supplied elevations or prices.
// Cursors, colored segments and answer flags are separate recorded actors.
function chart(view, context, values, label) {
  const width = Math.max(260, Math.min(850, context.width || 650));
  const lo = Math.min(...values), hi = Math.max(...values);
  const x = i => values.length === 1 ? width / 2 : 32 + (width - 64) * i / (values.length - 1);
  const y = i => hi === lo ? 92 : 145 - (values[i] - lo) * 105 / (hi - lo);
  const svg = shape('svg', { width, height: 190, viewBox: `0 0 ${width} 190`, class: 'cs-chart', role: 'img', 'aria-label': label });
  view.append(svg);
  const step = values.length > 1 ? x(1) - x(0) : width;
  const labelGap = Math.ceil((Math.max(...values.map(value => String(value).length)) * 7 + 12) / step);
  const tick = i => {
    if (i % labelGap !== 0) return;
    svg.append(shape('text', { x: x(i), y: 181, class: 'cs-axis' }, i),
      shape('text', { x: x(i), y: y(i) - 11, class: 'cs-reading' }, values[i]));
  };
  const edge = (i, j, cls) => shape('line', { x1: x(i), y1: y(i), x2: x(j), y2: y(j), class: cls });
  return { svg, x, y, tick, edge, step };
}

function ridge(host, frame, input, context = {}) {
  const { nums } = input;
  if (!Array.isArray(nums)) return false;
  const view = scene(host, 'ridge');
  if (!nums.length) return explain(view, 'There are no elevations to compare. An empty ridge has no peak.');
  const p = frame.pointers?.nums || {}, v = frame.vars || {};
  const { svg, x, y, step, tick, edge } = chart(view, context, nums, 'Elevations by index, with the current search area and comparison');
  const binary = !done(frame) && int(p.mid);
  const current = done(frame) ? frame.result : (p.mid ?? p.current);
  const points = nums.map((_, i) => `${x(i)},${y(i)}`).join(' ');
  if (binary) {
    const pad = Math.min(15, step / 2);
    svg.append(moving(shape('rect', { x: x(p.left) - pad, y: 7, width: x(p.right) - x(p.left) + 2 * pad,
      height: 158, rx: 7, class: 'cs-valley' }), 'area', 'window', `${p.left}–${p.right}`));
  }
  svg.append(shape('polygon', { points: `${x(0)},160 ${points} ${x(nums.length - 1)},160`, class: 'cs-land' }),
    shape('polyline', { points, class: 'cs-crest' }));
  if (binary) svg.append(moving(edge(p.mid, p.mid + 1, 'cs-slope'), 'slope', 'edge', p.mid));
  nums.forEach((value, i) => {
    const selected = current === i || (binary && i === p.mid + 1) ||
      (!done(frame) && int(p.current) && Math.abs(i - p.current) === 1);
    svg.append(shape('circle', { cx: x(i), cy: y(i), r: selected ? 5 : Math.min(3, step / 3), class: selected ? 'cs-focus' : 'cs-dot' }));
    tick(i);
  });
  if (int(current)) {
    svg.append(moving(shape('circle', { cx: x(current), cy: y(current), r: 8, class: 'cs-hiker' }), 'hiker', 'pointer', current));
    if (done(frame)) svg.append(shape('path', { d: `M${x(current) + 9} ${y(current)}v-31l15 5 -15 5`, class: 'cs-summit' }));
  }
  if (done(frame)) return explain(view, `The flag marks index ${current} at elevation ${nums[current]}. Only immediate neighbors matter.`);
  if (binary) return explain(view, `Inspect [${p.left}, ${p.right}]. ${nums[p.mid]} ${v.uphill ? '<' : '>'} ${nums[p.mid + 1]} ` +
    (v.uphill ? 'points uphill to the right of mid.' : 'keeps mid and the ridge to its left in play.'));
  if (int(current)) return explain(view, `At index ${current}, compare ${nums[current - 1] ?? '−∞'} · ${nums[current]} · ${nums[current + 1] ?? '−∞'}. ` +
    (v.peak ? 'The center is strictly higher.' : 'A neighbor is higher. Continue along the ridge.'));
  return explain(view, 'Look for a local summit. Beyond each end of the ridge, the elevation is treated as −∞.');
}

function market(host, frame, input, context = {}) {
  const { prices } = input;
  if (!Array.isArray(prices)) return false;
  const view = scene(host, 'market');
  if (!prices.length) return explain(view, 'The market has no trading days. No transaction can take place.');
  const p = frame.pointers?.prices || {}, v = frame.vars || {};
  const day = p.current ?? p.sell;
  const { svg, x, y, tick, edge } = chart(view, context, prices, 'Daily prices with recorded progress and the current trading day');
  for (const level of [40, 92, 145]) svg.append(shape('line', { x1: x(0), x2: x(prices.length - 1), y1: level, y2: level, class: 'cs-gridline' }));
  prices.forEach((price, i) => {
    if (i) svg.append(edge(i - 1, i, i <= day ? 'cs-history' : 'cs-ahead'));
  });
  if (int(day)) {
    svg.append(moving(shape('line', { x1: x(day), x2: x(day), y1: 12, y2: 164, class: 'cs-day' }), 'day', 'pointer', day));
    if (int(p.buy)) svg.append(moving(edge(p.buy, day, v.change > 0 ? 'cs-rise' : 'cs-skip'), 'change', 'edge', v.change));
  }
  prices.forEach((price, i) => {
    svg.append(shape('circle', { cx: x(i), cy: y(i), r: i === day ? 5 : 3, class: i <= day ? 'cs-traded' : 'cs-dot' }));
    tick(i);
  });
  stats(view, [['Day', day], ['Price', prices[day]], ['Gain today', v.change], ['Profit', v.profit], ['No share', v.cash], ['Holding one', v.holding]]);
  if (done(frame)) return explain(view, `End without a share. The best completed profit is ${frame.result}.`);
  if (int(p.sell)) return explain(view, `${prices[p.buy]} → ${prices[p.sell]}. ` +
    (v.change > 0 ? `Add this rise of ${v.change} to the harvest.` : 'Skip this segment. The accumulated profit stays unchanged.'));
  return explain(view, context.approachId === 'holding-dp' || int(p.current) ?
    'Each balance is an alternative after this day. Selling ends with cash. Buying ends with one share.' :
    'Walk the chart one day at a time. Dashed segments are still ahead.');
}

function precedence(host, frame, input, context = {}) {
  if (typeof input.s !== 'string') return false;
  const view = scene(host, 'precedence'), v = frame.vars || {};
  const current = frame.pointers?.tokens?.current;
  const tape = strip(view, 'cs-tape');
  const tokens = frame.arrays?.tokens;
  if (!tokens) tape.append(el('span', 'cs-expression', input.s));
  else tokens.forEach((value, i) => {
    const selected = i === current || i === current - 1;
    const token = el('span', 'cs-token' + (selected ? ' cs-active' : i < current ? ' cs-read-token' : ''), value);
    if (current === i) token.append(moving(el('i', 'cs-needle'), 'needle', 'pointer', i));
    tape.append(token);
  });
  const terms = frame.arrays?.terms;
  if (terms || context.approachId === 'term-stack') {
    const stack = strip(view, 'cs-stack');
    if (!terms?.length) stack.append(el('span', 'cs-empty', 'No signed terms yet'));
    terms?.forEach((value, i) => {
      const top = i === terms.length - 1;
      const term = moving(el('div', 'cs-term' + (top ? ' cs-open' : '')), 'term:' + i, 'cell', value);
      term.append(el('small', '', top ? 'Top' : 'Term ' + (i + 1)), el('strong', '', value));
      stack.append(term);
    });
  } else {
    const row = strip(view, 'cs-registers');
    for (const [label, value] of [['Committed', v.total], ['Pending', v.pending]]) {
      const register = el('div', 'cs-register');
      register.append(el('small', '', label), moving(el('strong', '', value ?? '—'), label, 'value'));
      row.append(register);
    }
  }
  if (done(frame)) return explain(view, (terms ? 'Sum the signed terms' : 'Add the pending term to the committed total') + ` to get ${frame.result}.`);
  if (v.operation === '/') return explain(view, 'Divide the latest term, truncating toward zero. Earlier terms stay unchanged.');
  if (v.operation === '*') return explain(view, 'Multiply into the latest term before adding it to anything else.');
  return explain(view, v.operation ? 'The operand starts a new signed term. A later × or ÷ can still change it.' :
    'Follow each operand together with the operator that precedes it. The first operand starts positive.');
}

// The number of emitted responses identifies the last completed input operation.
// Read only that operation. Never infer membership, eviction or a draw by replay.
function command(view, frame, input) {
  const outputs = frame.arrays?.outputs || [];
  const index = outputs.length - 1;
  const op = input.ops[index];
  const response = outputs[index];
  const header = strip(view, 'cs-command');
  if (op) {
    header.append(el('small', '', `${index + 1} / ${input.ops.length}`),
      moving(el('strong', '', `${op[0]}(${op.slice(1).join(', ')})`), 'op', 'value'),
      el('span', '', '→'), moving(el('strong', 'cs-response', response), 'response', 'value'));
  } else header.append(el('small', '', input.ops.length ? `${input.ops.length} operations ready` : 'No operations'));
  return { op, response };
}

function drawBag(host, frame, input, context = {}) {
  if (!Array.isArray(input.ops)) return false;
  const view = scene(host, 'bag');
  const { op, response } = command(view, frame, input);
  const positions = frame.vars?.positions;
  const mapped = !!positions || context.approachId === 'array-map';
  const values = frame.arrays?.values || [];
  const bag = strip(view, 'cs-pouch');
  if (!values.length) bag.append(el('span', 'cs-empty', 'Empty bag'));
  const drawing = op?.[0] === 'getRandom';
  values.forEach((value, i) => {
    const slot = el('div', 'cs-slot');
    const selected = drawing && response === value;
    const ball = moving(el('strong', 'cs-ball' + (selected ? ' cs-drawn' : ''), value), 'member:' + value);
    slot.append(ball, el('small', '', (mapped ? 'slot ' : 'order ') + i));
    bag.append(slot);
  });
  if (positions && values.length) {
    const directory = strip(view, 'cs-directory');
    directory.append(el('small', '', 'Value → slot'));
    for (const [value, index] of Object.entries(positions)) {
      directory.append(moving(el('span', '', `${value} → ${index}`), 'directory:' + value, 'cell', index));
    }
  }
  if (drawing) return explain(view, `Seed ${input.seed} gives a repeatable draw. ` +
    (mapped ? `Slot ${positions[response]} holds ${response}.` : `Copying the set into array order produced the draw ${response}.`));
  if (op && !response) return explain(view, op[0] === 'remove' ? 'The member was absent. No slot changes.' : 'The member already exists. There is no duplicate entry.');
  if (mapped && op?.[0] === 'remove') return explain(view, 'If deletion leaves a gap, the last member moves into it. The directory keeps each surviving value at its current slot.');
  return explain(view, mapped ? 'Each ball occupies one dense slot. The directory points back to its current slot.' :
    'The set keeps members in insertion order. A random draw requires an indexed copy.');
}

function apartments(host, frame, input, context = {}) {
  if (!Array.isArray(input.ops)) return false;
  const view = scene(host, 'apartments');
  const { op } = command(view, frame, input);
  const { keys = [], values = [], frequencies = [], lastUsed = [] } = frame.arrays || {};
  const { buckets, evicted, minFrequency, clock } = frame.vars || {};
  const bucketMode = !!buckets || context.approachId === 'frequency-buckets';
  const floors = new Map();
  const residentValues = new Map(keys.map((key, i) => [key, values[i]]));
  const timestamps = new Map(keys.map((key, i) => [key, lastUsed[i]]));
  if (buckets) {
    for (const [floor, residents] of Object.entries(buckets)) floors.set(Number(floor), residents);
  } else {
    // Group the scan's records for display. Sort new arrays only, never
    // changing the original traversal order or the runner's eviction choice.
    keys.forEach((key, i) => {
      const floor = frequencies[i];
      if (!floors.has(floor)) floors.set(floor, []);
      floors.get(floor).push(key);
    });
    if (lastUsed.length === keys.length) {
      for (const residents of floors.values()) residents.sort((a, b) => timestamps.get(a) - timestamps.get(b));
    }
  }
  const building = el('div', 'cs-building');
  if (!floors.size) building.append(el('div', 'cs-empty', input.capacity ? 'All rooms vacant' : 'No rooms available'));
  for (const floor of [...floors.keys()].sort((a, b) => b - a)) {
    const level = el('div', 'cs-floor' + (minFrequency === floor ? ' cs-min' : ''));
    level.dataset.frequency = String(floor);
    level.append(el('strong', 'cs-level', floor + '×'));
    const rooms = strip(level, 'cs-rooms');
    for (const key of floors.get(floor)) {
      const value = residentValues.get(key);
      const room = moving(el('div', 'cs-room' + (op?.[1] === key ? ' cs-touched' : '')), 'room:' + key, 'node', `${floor}/${value}`);
      room.dataset.key = String(key);
      room.append(el('small', '', 'Key ' + key), el('strong', '', value));
      if (int(timestamps.get(key))) room.append(el('small', 'cs-timestamp', 'Used at ' + timestamps.get(key)));
      rooms.append(room);
    }
    building.append(level);
  }
  view.append(building);
  stats(view, [['Occupied', `${keys.length} / ${input.capacity}`], ['Clock', clock], ['Lowest use count', minFrequency || undefined], ['Evicted key', evicted ?? undefined]]);
  if (!input.capacity) return explain(view, 'Capacity is zero. A put cannot retain an entry, and every get misses.');
  const event = int(evicted) ? `Key ${evicted} moved out. ` : op?.[0] === 'get' && !residentValues.has(op[1]) ? 'Cache miss. No key changes floors. ' : '';
  return explain(view, event + (bucketMode ?
    'Each floor counts uses. Oldest is first within a floor, so eviction starts at the left of the lowest occupied floor.' :
    'Each floor counts uses. Within a tie, the earliest last access comes first. The scan checks these times on eviction.'));
}

export const definitions = [
  ['find-first-and-last-position-of-element-in-sorted-array', 'range-bookmarks', 'Bookmark the target block', 'Two edges enclose all matching books', bookmarks],
  ['palindrome-number', 'decimal-fold', 'Fold the decimal mirror', 'Opposite digits line up across a fold', mirror],
  ['find-peak-element', 'summit-ridge', 'Follow the ridge to a summit', 'Compare neighboring elevations to find a local high', ridge],
  ['basic-calculator-ii', 'precedence-tape', 'Read the arithmetic tape', 'One signed term stays open for multiplication or division', precedence],
  ['best-time-to-buy-and-sell-stock-ii', 'market-harvest', 'Harvest the rising days', 'Follow a trading day across alternative balances or daily gains', market],
  ['insert-delete-getrandom-o1', 'draw-bag', 'Reach into the draw bag', 'Each member keeps its identity as slots change', drawBag],
  ['lfu-cache', 'frequency-apartments', 'Climb the frequency apartments', 'Each successful access moves one key up a floor', apartments]
];
