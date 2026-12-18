// The player can jump in either direction. Build each board only from the
// current snapshot and the supplied input, without relying on previous DOM.
function el(tag, cls, text) {
  const n = document.createElement(tag);
  n.className = cls;
  if (text !== undefined) n.textContent = String(text);
  return n;
}

function actor(node, key, role = 'cell', state = node.textContent) {
  node.dataset.motionKey = 'ca:' + key;
  node.dataset.motionRole = role;
  node.dataset.motionValue = String(state);
  return node;
}

// A value can occur more than once. When the runner doesn't emit item IDs,
// preserve occurrence order across lanes to avoid ambiguous motion keys.
function identities(group) {
  const seen = new Map();
  return value => {
    const count = seen.get(value) || 0;
    seen.set(value, count + 1);
    return group + ':' + value + ':' + count;
  };
}

function row(host, name, cls, empty) {
  if (name) host.append(el('div', 'ca-label', name));
  const line = el('div', 'ca-row ' + cls);
  if (empty) line.append(el('span', 'ca-empty', empty));
  host.append(line);
  return line;
}

function flag(parent, text, key = text) {
  parent.append(actor(el('small', 'ca-flag', text), 'flag:' + key, 'pointer'));
}

function explain(host, text) {
  host.append(el('p', 'ca-explain', text));
  return true;
}

function ledger(host, frame, { nums, k }, { approachId } = {}) {
  if (!Array.isArray(nums)) return false;
  const { prefix, needed, counts, matches, sum, total } = frame.vars || {};
  const { start, end } = frame.pointers?.nums || {};
  const scan = approachId === 'enumerate' || Number.isInteger(start);
  const tape = row(host, 'Target sum  ' + k, 'ca-tape', !nums.length && 'Empty sequence');
  nums.forEach((value, i) => {
    const active = i >= (start ?? 0) && i <= end;
    const tile = el('div', 'ca-amount' + (active ? ' ca-selected' : ''), value);
    tile.dataset.selected = String(active);
    tile.append(el('small', '', i));
    if (i === start && i === end) flag(tile, 'L · R', 'R');
    else if (i === start) flag(tile, 'L');
    else if (i === end) flag(tile, 'R');
    tape.append(tile);
  });
  if (!scan) {
    const book = row(host, 'Earlier prefix sums × occurrences', 'ca-book', !counts && 'The empty prefix will count once.');
    for (const [key, count] of Object.entries(counts || {})) {
      const hit = Number(key) === needed;
      const entry = el('div', 'ca-entry' + (hit ? ' ca-hit' : ''));
      entry.dataset.sum = key;
      entry.dataset.count = String(count);
      entry.append(el('strong', '', key), el('span', '', '× ' + count));
      book.append(actor(entry, 'entry:' + key, 'cell', count + '/' + hit));
    }
  }
  const bill = row(host, '', 'ca-bill');
  if (prefix !== undefined) {
    bill.append(actor(el('b', '', prefix + ' − (' + k + ') = ' + needed), 'difference', 'value'));
    bill.append(actor(el('span', '', '+' + matches + ' here'), 'matches', 'value'));
  }
  if (sum !== undefined) bill.append(actor(el('b', '', 'Interval sum  ' + sum), 'range', 'value'));
  bill.append(actor(el('strong', '', 'Matches  ' + (frame.result ?? total ?? 0)), 'total', 'value'));
  if (!nums.length) return explain(host, 'A match needs at least one number.');
  if (Number.isInteger(frame.result)) return explain(host, 'Every right endpoint has been checked. The tally counts each distinct pair of endpoints once.');
  if (scan) return explain(host, sum === undefined ? 'Choose a left edge and extend the right edge one number at a time.'
    : sum === k ? 'The highlighted interval reaches the target. Count it once.' : 'The highlighted interval adds ' + sum + ' instead of ' + k + '. Keep the tally unchanged.');
  return explain(host, prefix === undefined ? 'Each prefix sum leaves a record. The difference between two prefixes gives the sum in between.'
    : 'Look up ' + needed + ' before recording ' + prefix + '. Each earlier occurrence gives one start for an interval ending at index ' + end + '.');
}

function parking(host, frame, { nums }, { approachId } = {}) {
  if (!Array.isArray(nums)) return false;
  const p = frame.pointers?.nums || {};
  const buffered = approachId === 'buffer' || Array.isArray(frame.arrays?.result);
  const done = Array.isArray(frame.result);
  // composeScenes retains a previous read pointer on the buffer padding step.
  const padding = !done && (buffered ? frame.line === 1 : frame.line === 2);
  const reading = !done && !padding && Number.isInteger(p.read);
  const work = done ? frame.result : buffered ? frame.arrays?.result || [] : frame.arrays?.nums || nums;
  const fixed = done || buffered ? work.length : padding ? p.write + 1 : p.write ?? 0;
  const lane = row(host, 'Source lane', 'ca-lane', !nums.length && 'No cars');
  const dest = row(host, buffered ? 'New lane' : 'Working lane', 'ca-lane ca-output', !nums.length && 'No slots');
  const carId = identities('car');
  // Place settled cars first, then give unread cars the following identities.
  nums.forEach((_, i) => {
    const value = work[i], settled = i < fixed;
    const space = el('div', 'ca-space' + (settled ? ' ca-parked' : ''));
    space.dataset.settled = String(settled);
    if (settled && value !== 0) space.append(actor(el('b', 'ca-car', value), carId(value), 'node'));
    else space.append(el('span', settled ? 'ca-zero' : 'ca-residue', value ?? '·'));
    if (!done && (padding && !buffered ? i === p.write : i === fixed)) flag(space, padding ? 'fill' : 'next', 'write');
    dest.append(space);
  });
  nums.forEach((value, i) => {
    const passed = done || padding || i <= p.read;
    const space = el('div', 'ca-space' + (passed ? ' ca-past' : ''));
    if (value === 0 || passed) space.append(el('span', '', value));
    else space.append(actor(el('b', 'ca-car', value), carId(value), 'node'));
    if (reading && i === p.read) flag(space, 'read');
    lane.append(space);
  });
  if (done) return explain(host, 'All ' + work.length + ' slots are settled. Read the nonzero cars in their original order.');
  if (padding) return explain(host, fixed === nums.length ? 'Every nonzero car is parked and the lane is full.' : 'Every nonzero car is parked. Fill the remaining slots with zeros.');
  if (!reading) return explain(host, 'Nonzero cars take the next open slot from the left. A zero leaves that slot free.');
  return explain(host, nums[p.read] === 0 ? 'Skip this zero. The next parking place stays open.'
    : 'Park ' + nums[p.read] + ' in slot ' + (fixed - 1) + '. ' + (buffered ? 'The new lane grows by one.' : 'Only green slots are settled. Faded values are still in the buffer.'));
}

function paint(host, frame, { nums }, { approachId } = {}) {
  if (!Array.isArray(nums)) return false;
  const colors = frame.arrays?.nums || nums, counts = frame.arrays?.counts;
  const counting = approachId === 'counting' || Array.isArray(counts);
  const { low, current, high, write } = frame.pointers?.nums || {};
  const done = Array.isArray(frame.result);
  const palette = row(host, counting ? 'Count each color, then repaint the strip' : '0 on the left   ·   1 in the middle   ·   2 on the right', 'ca-swatches', !colors.length && 'Empty strip');
  const paintId = identities('pigment');
  colors.forEach((color, i) => {
    const placed = done || (counting ? i <= write : i < current || i > high);
    const swatch = el('div', 'ca-swatch' + (placed ? ' ca-dry' : ''));
    swatch.dataset.placed = String(placed);
    const drop = el('b', 'ca-drop ca-ink-' + color, color);
    // Counting rewrites a fixed position. Dutch flag physically swaps colors.
    swatch.append(actor(drop, counting ? 'paint:' + i : paintId(color), 'node', color));
    swatch.append(el('small', '', placed ? '✓' : '·'));
    if (!done && (counting ? i === (write ?? current) : i === current && current <= high))
      flag(swatch, Number.isInteger(write) ? 'write' : 'look', 'brush');
    palette.append(swatch);
  });
  if (counting) {
    const rack = row(host, 'Paint collected', 'ca-pots');
    for (let c = 0; c < 3; ++c) {
      const count = counts?.[c] ?? 0;
      const pot = el('div', 'ca-pot ca-ink-' + c);
      const fill = actor(el('i', 'ca-fill'), 'pot:' + c, 'window', count);
      fill.style.height = (100 * count / Math.max(1, nums.length)) + '%';
      pot.append(fill, actor(el('span', '', c + ' × ' + count), 'counter:' + c, 'value'));
      rack.append(pot);
    }
  } else {
    const zones = row(host, '', 'ca-zones');
    const length = colors.length;
    const ranges = [low ?? 0, (current ?? 0) - (low ?? 0), (high ?? length - 1) + 1 - (current ?? 0), length - 1 - (high ?? length - 1)];
    const names = ['Zero', 'One', 'Unknown', 'Two'];
    ranges.forEach((size, i) => zones.append(actor(el('span', 'ca-zone', names[i] + '  ' + size), 'zone:' + i, 'value')));
  }
  if (done) return explain(host, 'The strip is grouped. All ' + colors.length + ' positions are settled.');
  if (counting) return explain(host, write === undefined ? 'Each drop adds one to its own pot. Counts describe only the colors read so far.'
    : 'Slot ' + write + ' now holds ' + frame.vars.color + '. The checkmarks show the rewritten prefix.');
  if (!nums.length || current > high) return explain(host, 'The unknown region is empty. Each color now belongs to its own band.');
  return explain(host, frame.vars?.classified === 2 && current <= high ? 'A two moved right. Inspect the drop that arrived in its place before advancing.'
    : 'Checkmarks show the classified regions. Inspect the left edge of the unknown strip next.');
}

function corridor(host, frame, { asteroids }, { approachId } = {}) {
  if (!Array.isArray(asteroids)) return false;
  const stack = approachId === 'stack' || Array.isArray(frame.arrays?.survivors);
  const done = Array.isArray(frame.result);
  const at = frame.pointers?.asteroids?.current;
  const { incoming, alive, leftSize, rightSize } = frame.vars || {};
  const collision = !done && frame.line === 1;
  const survivors = done ? frame.result : stack ? frame.arrays?.survivors || [] : frame.arrays?.asteroids || asteroids;
  const max = Math.max(1, ...asteroids.map(Math.abs));
  const rockId = identities('rock');
  function rock(value, key = rockId(value)) {
    const stone = el('div', 'ca-rock ' + (value < 0 ? 'ca-west' : 'ca-east'));
    stone.dataset.signedSize = String(value);
    const mass = Math.abs(value), body = el('i', 'ca-crater');
    body.style.width = (18 + Math.sqrt(mass / max) * 24) + 'px';
    stone.append(body, el('b', '', value < 0 ? '← ' + mass : mass + ' →'));
    stone.setAttribute('aria-label', 'Mass ' + mass + ' moving ' + (value < 0 ? 'left' : 'right'));
    return actor(stone, key, 'node', value);
  }
  const space = row(host, done ? 'Survivors' : stack ? 'Survivor stack   ·   top on the right' : 'Collision corridor', 'ca-spaceway',
    !survivors.length && (done || !stack ? 'Clear sky' : 'Empty stack'));
  for (const value of survivors) space.append(rock(value));
  if (stack && !done) {
    // Stack frames report the survivors AFTER a collision. The removed top's
    // mass isn't recorded, so show only the incoming rock and its live flag.
    if (collision) {
      const impact = row(host, alive ? 'Still incoming' : 'Incoming asteroid destroyed', 'ca-impact');
      impact.append(rock(incoming));
      if (!alive) impact.append(el('b', 'ca-burst', '×'));
    }
    const waiting = asteroids.slice((at ?? -1) + 1);
    const queue = row(host, 'Waiting to enter', 'ca-queue', !waiting.length && 'No more arrivals');
    for (const value of waiting) queue.append(rock(value));
  } else if (collision) {
    const impact = row(host, 'Pair just resolved', 'ca-impact');
    impact.append(rock(leftSize, 'impact:left'), el('b', 'ca-burst', '×'), rock(-rightSize, 'impact:right'));
  }
  if (done) return explain(host, survivors.length ? 'The remaining asteroids travel without a right mover facing a left mover.' : 'No asteroids remain in the corridor.');
  if (collision && stack) return explain(host, alive ? 'The incoming asteroid survived this impact. Check the new top before pushing it.' : 'The incoming asteroid cannot move on. The stack above already reflects the impact.');
  if (collision) return explain(host, leftSize === rightSize ? 'Equal masses destroy each other. Check the newly exposed neighbors.' : 'The smaller rock disappeared. The row above shows the remaining neighbors.');
  return explain(host, 'Only → followed by ← can cause a collision. The arrows give direction and the numbers give mass.');
}

function dock(host, frame, { nums1, nums2, m }, { approachId } = {}) {
  if (!Array.isArray(nums1) || !Array.isArray(nums2)) return false;
  const forward = approachId === 'buffer' || Array.isArray(frame.arrays?.result);
  const done = Array.isArray(frame.result);
  const size = nums1.length;
  const left = frame.pointers?.nums1?.left ?? (forward ? 0 : m - 1);
  const right = frame.pointers?.nums2?.right ?? (forward ? 0 : nums2.length - 1);
  const write = frame.pointers?.nums1?.write ?? size - 1;
  const output = done ? frame.result : forward ? frame.arrays?.result || [] : frame.arrays?.nums1 || nums1;
  const crateId = identities('crate');
  const a = row(host, 'A   ·   original values', 'ca-conveyor', !m && 'Empty');
  const b = row(host, 'B   ·   second line', 'ca-conveyor', !nums2.length && 'Empty');
  const dest = row(host, forward ? 'New buffer    →' : '←    First buffer', 'ca-conveyor ca-dock', !size && 'Empty');
  function load(line, values, cursor, letter) {
    values.forEach((value, i) => {
      const unread = !done && (forward ? i >= cursor : i <= cursor);
      const slot = el('div', 'ca-cargo');
      if (unread) slot.append(actor(el('b', 'ca-crate', value), crateId(value), 'node'));
      else slot.append(el('span', 'ca-residue', value));
      if (!done && i === cursor) flag(slot, letter);
      line.append(slot);
    });
  }
  function loaded() {
    for (let i = 0; i < size; ++i) {
      const settled = done || (forward ? i < output.length : i > write);
      const retained = !forward && !done && i <= left;
      const slot = el('div', 'ca-cargo' + (settled ? ' ca-loaded' : ''));
      slot.dataset.settled = String(settled);
      if (settled) slot.append(actor(el('b', 'ca-crate', output[i]), crateId(output[i]), 'node'));
      else slot.append(el('span', 'ca-residue', retained ? 'A' : '·'));
      if (!done && (forward ? i === output.length : right >= 0 && i === write)) flag(slot, 'next');
      dest.append(slot);
    }
  }
  // Number duplicate cargo in stable order so the chosen crate travels
  // between lanes even when the two sources have equal values.
  if (forward) loaded();
  load(a, nums1.slice(0, m), left, 'A');
  load(b, nums2, right, 'B');
  if (!forward) loaded();
  if (done) return explain(host, 'The full buffer now contains the two sorted sequences in order.');
  if (!forward && right < 0) return explain(host, 'Line B is empty. Any unread values in A already occupy their final slots.');
  if (forward && output.length === size) return explain(host, 'Both lines have been loaded. The destination is full.');
  return explain(host, forward ? 'Load the smaller front crate into the next open slot. Faded numbers have already moved.'
    : 'Load the larger rear crate from the right. A marks unread cargo in the first buffer. Dots mark free space.');
}

function bays(host, frame, { nums }, { approachId } = {}) {
  if (!Array.isArray(nums)) return false;
  const setMode = approachId === 'set' || Array.isArray(frame.arrays?.present);
  const { candidate, found, expected } = frame.vars || {};
  const { current, home } = frame.pointers?.nums || {};
  const done = Number.isInteger(frame.result);
  const values = frame.arrays?.nums || nums, id = identities('key');
  const list = setMode ? frame.arrays?.present : null;
  const shelf = row(host, setMode ? list ? 'Distinct positive values' : 'Original values' : 'Bay numbers start at 1', 'ca-bays',
    !(list || values).length && (setMode ? 'No values' : 'No bays'));
  (list || values).forEach((value, i) => {
    const active = setMode ? found && value === candidate : i === current || i === home;
    const inspected = !setMode && Number.isInteger(expected) && i < expected - 1;
    const box = el('div', 'ca-bay' + (setMode ? ' ca-tag' : '') + (active ? ' ca-check' : '') + (inspected ? ' ca-checked' : ''));
    if (!setMode) box.append(el('small', 'ca-number', 'Bay ' + (i + 1)));
    box.append(actor(el('strong', 'ca-key', value), id(value), 'node'));
    if (i === home) flag(box, 'home');
    if (i === current) flag(box, home !== undefined ? 'from' : 'test', 'inspect');
    shelf.append(box);
  });
  const lookup = row(host, '', 'ca-lookup');
  if (done) lookup.append(actor(el('b', 'ca-verdict', 'First missing  ' + frame.result), 'check', 'value'));
  else if (setMode && candidate !== undefined)
    lookup.append(actor(el('b', 'ca-verdict', candidate + (found ? '  ✓  present' : '  ×  missing')), 'check', 'value'));
  else if (expected !== undefined)
    lookup.append(actor(el('b', 'ca-verdict', 'Expect ' + expected + '   ·   Found ' + values[current]), 'check', 'value'));
  else if (home !== undefined)
    lookup.append(actor(el('b', 'ca-verdict', 'Bay ' + (current + 1) + ' ↔ bay ' + (home + 1)), 'check', 'value'));
  if (done && !nums.length) return explain(host, 'The sequence is empty, so the first positive integer is missing.');
  if (done) return explain(host, frame.result > nums.length ? 'All labels from 1 through the array length are accounted for. The next integer is missing.' : 'Every smaller positive label was found before this gap.');
  if (setMode) return explain(host, 'Check one candidate at a time from 1 upward. The first absent label ends the search.');
  return explain(host, expected !== undefined ? 'Check bays in order after placement. The first mismatch gives the missing number.'
    : 'Send each useful value to its numbered bay. A swap can reveal a new value to place from the same slot.');
}

function reels(host, frame, { nums }, { approachId } = {}) {
  if (!Array.isArray(nums)) return false;
  const { candidate, best, nums: current } = frame.arrays || {};
  const { pivot, successor, left, right } = frame.pointers?.nums || {};
  const compare = approachId === 'enumerate-small' || Array.isArray(candidate);
  const done = Array.isArray(frame.result);
  function dial(label, values, group, working = false) {
    const track = row(host, label, 'ca-dials', !values.length && 'Empty ordering');
    const id = identities(group);
    values.forEach((value, i) => {
      const tag = !working || done ? '' : i === pivot ? 'pivot' : i === successor ? 'swap' : i === left ? '→' : i === right ? '←' : '';
      const reel = el('div', 'ca-reel' + (tag ? ' ca-cranked' : ''));
      reel.append(actor(el('b', '', value), id(value), 'node'));
      if (tag) flag(reel, tag);
      track.append(reel);
    });
  }
  dial('Original ordering', nums, 'initial');
  if (compare) {
    if (candidate && !done) dial('Current candidate', candidate, 'trial');
    if (done || best?.length) dial(done ? 'Returned ordering' : 'Smallest larger candidate so far', done ? frame.result : best, 'best');
    else row(host, '', 'ca-dials', 'No larger ordering recorded yet');
  } else dial(done ? 'Returned ordering' : 'Working reels', done ? frame.result : current || nums, 'work', true);
  if (done) return explain(host, compare && !best?.length ? 'No larger candidate was found. Wrap to the smallest ordering.' : 'The reels have advanced by one ordering, wrapping to the beginning when needed.');
  if (compare) return explain(host, 'Compare the first position that differs. Keep a larger ordering only if it improves the best one so far.');
  if (pivot < 0) return explain(host, 'No position can increase. Reverse the entire sequence to wrap around.');
  if (Number.isInteger(successor)) return explain(host, 'The pivot traded places with its smallest larger successor. Reversing the suffix gives the smallest ending.');
  if (Number.isInteger(left)) return explain(host, 'The marked reels have swapped. Reversing from both ends puts the suffix in ascending order.');
  return explain(host, 'The pivot is the rightmost position that can increase. Every reel to its left can stay unchanged.');
}

export const definitions = [
  ['subarray-sum-equals-k', 'sum-ledger', 'The running-total ledger', 'Each matching start earns one tally', ledger],
  ['move-zeroes', 'zero-parking', 'The zero parking lane', 'Nonzero cars keep their arrival order', parking],
  ['sort-colors', 'three-paints', 'The three paint zones', 'Group color drops into three bands', paint],
  ['asteroid-collision', 'asteroid-corridor', 'The collision corridor', 'Direction decides who meets and mass decides who survives', corridor],
  ['merge-sorted-array', 'merge-dock', 'The loading dock', 'Two sorted cargo lines fill one destination', dock],
  ['first-missing-positive', 'positive-bays', 'The numbered bays', 'Find the first positive label without a match', bays],
  ['next-permutation', 'permutation-reels', 'The arrangement odometer', 'Advance one ordering with the smallest possible change', reels]
];
