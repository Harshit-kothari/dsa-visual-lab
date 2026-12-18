// Original problem-shaped scenes. Every changing mark comes from the current
// execution frame; these renderers never solve the rest of the problem ahead.
import { definitions as foundationScenes } from './scenes-foundations.js';
import { definitions as structureScenes } from './scenes-structures.js';
import { definitions as optimizationScenes } from './scenes-optimization.js';
import { definitions as companyNextScenes } from './scenes-company-next.js';
import { definitions as companyWords } from './scenes-company-words.js';
import { definitions as companyArrays } from './scenes-company-arrays.js';
import { definitions as companyState } from './scenes-company-state.js';
const NS = 'http://www.w3.org/2000/svg';
const make = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = String(text); return node; };
const svg = (tag, attributes = {}, text) => { const node = document.createElementNS(NS, tag); for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value)); if (text !== undefined) node.textContent = String(text); return node; };
const finite = value => typeof value === 'number' && Number.isFinite(value);
const format = value => value === null ? 'null' : typeof value === 'object' ? JSON.stringify(value) : String(value);
const at = (frame, label, ...names) => { for (const name of names) { const value = frame.pointers?.[label]?.[name] ?? frame.vars?.[name]; if (Number.isInteger(value)) return value; } return null; };
function actor(node, key, role = 'cell', value = node.textContent) { node.dataset.motionKey = key; node.dataset.motionRole = role; node.dataset.motionValue = String(value ?? ''); return node; }
function label(text) { return make('div', 'story-label', text); }
function caption(host, text) { host.append(make('p', 'story-caption', text)); }
function metric(name, value) { const node = make('div', 'story-metric'); node.append(make('span', '', name), actor(make('strong', '', format(value)), `metric:${name}`, 'value', format(value))); return node; }
function metrics(host, fields) { const row = make('div', 'story-metrics'); for (const [name, value] of fields) if (value !== undefined && value !== null && (finite(value) || typeof value === 'string' || typeof value === 'boolean')) row.append(metric(name, value)); if (row.children.length) host.append(row); }
function begin(container, definition) { const host = make('section', `story-scene story-${definition.kind}`); host.dataset.sceneId = definition.problemId; host.dataset.sceneKind = definition.kind; const heading = make('div', 'story-heading'); heading.append(make('h3', '', definition.title), make('span', '', definition.identity)); host.append(heading); container.append(host); return host; }
function chart(host, width, height, description) { const drawing = svg('svg', { width, height, viewBox: `0 0 ${width} ${height}`, class: 'story-svg', role: 'img', 'aria-label': description }); host.append(drawing); return drawing; }
function listFrame(frame, ...names) { for (const name of names) if (Array.isArray(frame.arrays?.[name])) return frame.arrays[name]; return null; }
function knownResult(frame) { return Object.hasOwn(frame, 'result') ? frame.result : undefined; }
function tokens(host, values, active = [], key = 'token', className = '') { const row = make('div', `story-tokens ${className}`), selected = new Set(active.filter(Number.isInteger)); values.slice(0, 64).forEach((value, index) => { const tile = actor(make('div', `story-token${selected.has(index) ? ' is-current' : ''}`, format(value)), `${key}:${index}`); tile.append(make('small', '', index)); row.append(tile); }); host.append(row); return row; }
function squareGrid(host, rows, cols, drawCell, className = '') { const board = make('div', `story-board ${className}`); board.style.gridTemplateColumns = `repeat(${Math.max(1, cols)}, minmax(24px, 1fr))`; board.style.setProperty('--columns', cols); board.style.setProperty('--rows', rows); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) board.append(drawCell(r, c)); host.append(board); return board; }

function rainwater(host, frame, input) {
  const height = input.height;
  if (!Array.isArray(height)) return false;
  const story = frame.story?.type === 'rainwater' ? frame.story : {};
  const water = story.water || listFrame(frame, 'water') || [];
  const phase = story.phase || (water.length ? 'settle' : 'setup');
  const { current, left, right, leftMax, rightMax, added } = story;
  const { width, depth } = frame.vars || {};
  const active = new Set(story.active || [current].filter(Number.isInteger));
  const n = height.length, unit = 174 / Math.max(1, ...height);
  const total = story.total ?? frame.vars?.total ?? water.reduce((sum, v) => sum + (finite(v) ? v : 0), 0);
  const scanning = phase === 'left-scan' || phase === 'right-scan';
  // Both the repeated scan and prefix pass use left-scan. Only the former
  // holds i still and moves a second index j all the way across the map.
  const j = scanning ? frame.pointers?.height?.scan : undefined;
  const repeated = Number.isInteger(j);
  const cursor = repeated ? j : scanning ? current : null;
  const reverse = phase === 'right-scan';
  const stack = listFrame(frame, 'stack');
  const prefix = listFrame(frame, 'leftMax'), suffix = listFrame(frame, 'rightMax');

  const scroll = make('div', 'pool-scroll');
  const plot = make('div', 'pool-plot');
  plot.style.setProperty('--columns', Math.max(1, n));
  // A long custom skyline can scroll without squeezing labels into one another.
  const digits = String(Math.max(0, ...height)).length;
  plot.style.minWidth = `${n * Math.max(19, 7 * digits + 5)}px`;
  const landscape = make('div', 'rain-landscape');
  if (!n) landscape.append(make('div', 'pool-empty', 'No walls to hold water.'));
  if (repeated) {
    const target = actor(make('div', 'pool-target'), 'rain-target', 'pointer', current);
    target.style.left = `${100 * current / n}%`;
    target.style.width = `${100 / n}%`;
    target.dataset.index = String(current);
    target.setAttribute('aria-label', `Target column i = ${current}`);
    target.append(make('b', '', 'i'));
    landscape.append(target);
  }
  if (Number.isInteger(cursor) && n) {
    const sweep = actor(make('div', 'pool-sweep'), 'rain-sweep', 'window', cursor);
    const from = reverse ? cursor : 0, to = reverse ? n - 1 : cursor;
    sweep.dataset.from = String(from);
    sweep.dataset.to = String(to);
    sweep.style.left = `${100 * from / n}%`;
    sweep.style.width = `${100 * (to - from + 1) / n}%`;
    landscape.append(sweep);
    const inspector = actor(make('span', 'pool-inspector', reverse ? '←' : '→'), 'rain-inspector', 'pointer', cursor);
    inspector.dataset.index = String(cursor);
    inspector.style.left = `${100 * (cursor + .5) / n}%`;
    inspector.setAttribute('aria-label', `Inspect column ${cursor} moving ${reverse ? 'left' : 'right'}`);
    landscape.append(inspector);
  }

  height.forEach((h, i) => {
    const column = make('div', `rain-column${active.has(i) ? ' is-current' : ''}${story.settled?.[i] ? ' is-settled' : ''}`);
    const ground = make('div', 'rain-ground');
    ground.style.height = `${h * unit}px`;
    ground.setAttribute('aria-label', `Column ${i}, ground height ${h}`);
    const d = finite(water[i]) ? Math.max(0, water[i]) : 0;
    const fill = actor(make('div', 'rain-water'), `rain-water:${i}`, 'window', d);
    fill.style.bottom = `${h * unit}px`;
    fill.style.height = `${d * unit}px`;
    fill.setAttribute('aria-label', `Column ${i}, ${d} units of water`);
    if (d * unit >= 17) fill.append(make('span', '', d));
    if (h * unit >= 20 || !d) ground.append(make('span', h * unit >= 20 ? 'rain-height' : 'rain-height pool-low', h));
    if (left === i || right === i) {
      const marker = left === right ? 'LR' : left === i ? 'L' : 'R';
      column.append(actor(make('span', 'rain-pointer', marker), `rain-pointer:${marker}`, 'pointer', i));
    }
    if (i === cursor) column.append(make('span', 'pool-cursor'));
    if (phase === 'layer' && active.has(i) && depth > 0) {
      const layer = make('i', 'pool-new-layer');
      layer.style.height = `${depth * unit}px`;
      fill.append(layer);
    }
    column.append(fill, ground, make('small', 'rain-index', i));
    landscape.append(column);
  });
  // Show only the search regions already covered by the sweep. Before j
  // reaches i there is no sampled right wall, even though its accumulator is 0.
  function boundary(side, first, last, level) {
    if (!n || !finite(level) || first > last) return;
    const mark = actor(make('i', `pool-measure pool-${side}`), `rain-measure:${side}`, 'window', level);
    mark.dataset.from = String(first);
    mark.dataset.to = String(last);
    mark.style.left = `${100 * first / n}%`;
    mark.style.width = `${100 * (last - first + 1) / n}%`;
    mark.style.bottom = `${level * unit}px`;
    landscape.append(mark);
  }
  if (scanning || phase === 'settle') {
    boundary('west', 0, repeated ? Math.min(current, j) : left ?? current, leftMax);
    boundary('east', right ?? current, repeated ? j : n - 1, rightMax);
  }
  if (added > 0 && active.size) {
    const drops = make('div', 'rain-drops');
    drops.setAttribute('aria-hidden', 'true');
    drops.style.left = `${100 * Math.min(...active) / n}%`;
    drops.style.right = `${100 * (n - 1 - Math.max(...active)) / n}%`;
    for (let i = 0; i < 5; i++) {
      const drop = make('i');
      drop.style.left = `${12 + i * 19}%`;
      drop.style.animationDelay = `${i * 38}ms`;
      drops.append(drop);
    }
    landscape.append(drops);
  }
  plot.append(landscape);
  // The suffix array is allocated with zeros. Only the part that has
  // actually been traversed is a cache; cells to the left remain blank.
  if (prefix) {
    for (const [name, values] of [['left', prefix], ['right', suffix]]) {
      const row = make('div', `pool-cache pool-cache-${name}`);
      row.setAttribute('aria-label', `Saved maxima from the ${name}`);
      height.forEach((_, i) => {
        const ready = finite(values?.[i]) && !(name === 'right' && reverse && i < current);
        const cell = actor(make('span', i === current && ready ? 'pool-cache-read' : '', ready ? values[i] : '·'),
          `rain-cache:${name}:${i}`, 'cell', ready ? values[i] : '');
        row.append(cell);
      });
      plot.append(row);
    }
  }
  scroll.append(plot);
  host.append(scroll);
  const focus = cursor ?? current;
  if (Number.isInteger(focus) && scroll.scrollWidth > scroll.clientWidth)
    scroll.scrollLeft = (focus + .5) * plot.offsetWidth / n - scroll.clientWidth / 2;
  if (stack && phase !== 'complete') {
    const ledge = make('div', 'pool-stack');
    ledge.append(make('span', '', 'Wall stack'));
    stack.forEach(index => ledge.append(actor(make('b', '', index), `rain-stack:${index}`, 'cell', index)));
    if (!stack.length) ledge.append(make('span', '', 'Empty'));
    host.append(ledge);
  }
  const detail = repeated ? [['Target i', current], ['Scan j', j], ['Wall visits', current * n + j + 1]] :
    scanning ? [['Column', current]] : [['Added', added]];
  metrics(host, [['Water', total], ...detail, ['Left max', leftMax], ['Right max', repeated && j < current ? '—' : rightMax]]);

  let hint = 'Start dry. Water needs a wall on both sides, and spills over the lower one.';
  if (!n) hint = 'An empty skyline has no basins.';
  else if (repeated) {
    const side = j === current ? 'both sides' : j < current ? 'the left side' : 'the right side';
    hint = `Hold column ${current} fixed. Scan → across the whole map. Height ${height[j]} counts toward ${side}.`;
    if (j === 0 && current > 0) hint = `Restart at column 0 for target ${current}. Even the earlier walls must be checked again.`;
  } else if (scanning) {
    hint = reverse ? '← Save the tallest wall seen from the right in the bottom row. Dots still need a visit.'
                   : '→ Save the tallest wall seen from the left in the top row. Reuse it for the next column.';
  } else if (phase === 'settle' && finite(leftMax) && finite(rightMax) && finite(added)) {
    hint = `Column ${current} holds min(${leftMax}, ${rightMax}) − ${height[current]} = ${added}.`;
    if (Number.isInteger(left)) hint += ` Move the ${current === left ? 'left' : 'right'} pointer inward.`;
    else if (prefix) hint += ' Both limits come from the saved rows.';
  } else if (phase === 'layer') {
    hint = finite(width) && finite(depth) ? `A horizontal basin layer adds ${depth} high × ${width} wide = ${added} units.`
                                         : 'Only this horizontal basin layer fills now.';
  } else if (phase === 'stack') {
    hint = current === right ? `Keep column ${current} as a possible wall. A taller bar may close a basin.`
                             : 'With no left wall remaining, water can escape.';
  } else if (phase === 'complete') {
    hint = total ? `The blue depths add up to ${total} unit${total === 1 ? '' : 's'} of trapped water.`
                 : 'No column has a higher wall on both sides. The water drains away.';
  }
  caption(host, hint);
  return true;
}

function containerTank(host, frame, input) {
  const h = input.height; if (!Array.isArray(h)) return false;
  const left = at(frame, 'height', 'left', 'l'), right = at(frame, 'height', 'right', 'r');
  const valid = Number.isInteger(left) && Number.isInteger(right) && left >= 0 && right < h.length && left < right;
  const unit = 170 / Math.max(1, ...h), stage = make('div', 'tank-stage');
  if (valid) { const fill = actor(make('div', 'tank-fill'), 'container-water', 'window', `${left}:${right}:${Math.min(h[left], h[right])}`); fill.style.left = `${(left + .5) / h.length * 100}%`; fill.style.width = `${(right - left) / h.length * 100}%`; fill.style.height = `${Math.min(h[left], h[right]) * unit}px`; stage.append(fill); }
  const walls = make('div', 'tank-walls'); walls.style.gridTemplateColumns = `repeat(${Math.max(h.length, 1)}, minmax(0, 1fr))`;
  h.forEach((value, i) => { const column = make('div', 'tank-column'); const wall = actor(make('div', `tank-wall${i === left || i === right ? ' is-current' : ''}`), `tank-wall:${i}`, 'value', value); wall.style.height = `${value * unit}px`; column.append(wall, make('span', 'tank-height', value), make('small', 'tank-index', i)); if (i === left || i === right) column.append(actor(make('strong', 'tank-pointer', i === left ? 'L' : 'R'), `tank-pointer:${i === left ? 'L' : 'R'}`, 'pointer')); walls.append(column); }); stage.append(walls); host.append(stage);
  metrics(host, [['Width', valid ? right - left : undefined], ['Water level', valid ? Math.min(h[left], h[right]) : undefined], ['Candidate area', frame.vars?.area], ['Best area proved', frame.vars?.best]]);
  caption(host, 'Only the two selected walls form this container. The shorter wall sets the waterline.'); return true;
}

function market(host, frame, input, width) {
  const prices = input.prices; if (!Array.isArray(prices)) return false;
  const drawing = chart(host, width, 210, 'Stock prices over the supplied days, with the current buy and sell candidates');
  const pad = 28, span = Math.max(1, Math.max(...prices, 1) - Math.min(...prices, 0));
  const point = i => ({ x: pad + i * (width - 2 * pad) / Math.max(1, prices.length - 1), y: 165 - (prices[i] - Math.min(...prices, 0)) / span * 125 });
  drawing.append(svg('line', {x1:pad,y1:176,x2:width-pad,y2:176,class:'story-axis'}));
  if (prices.length) drawing.append(svg('polyline', { points:prices.map((_,i)=>`${point(i).x},${point(i).y}`).join(' '), class:'market-line' }));
  const buy = at(frame,'prices','buy','minIndex','minimumIndex'), sell = at(frame,'prices','sell','day','i','current');
  prices.forEach((price,i)=>{const p=point(i);drawing.append(svg('circle',{cx:p.x,cy:p.y,r:3,class:'market-point'}));if(prices.length<=18)drawing.append(svg('text',{x:p.x,y:193,class:'story-svg-label'},i));});
  for(const [name,index] of [['buy',buy],['sell',sell]]) if(Number.isInteger(index)&&index>=0&&index<prices.length){const p=point(index);drawing.append(svg('circle',{cx:p.x,cy:p.y,r:7,class:`market-${name}`,'data-motion-key':`market:${name}`,'data-motion-role':'node'}),svg('text',{x:p.x,y:p.y-17,class:'story-svg-label','data-motion-key':`market-label:${name}`,'data-motion-role':'node'},`${name} ${prices[index]}`));}
  metrics(host,[['Current profit',frame.vars?.profit??frame.vars?.sellProfit],['Best profit proved',frame.vars?.best??listFrame(frame,'bestProfit')?.at(-1)],['Recorded cheapest prefix',listFrame(frame,'prefixMinimum')?.at(-1)]]);caption(host,'Pick a buy day, then a later sell day. The markers follow the actual candidate pair.');return true;
}

function stairs(host, frame, input, definition) {
  const costMode = definition.problemId === 'min-cost-climbing-stairs';
  const count = costMode ? input.cost?.length : input.n;
  if (!Number.isInteger(count)) return false;
  const vars = frame.vars || {};
  const done = Object.hasOwn(frame, 'result');
  const current = at(frame, costMode ? 'dp' : 'ways', 'current', 'position', 'i', 'step', 'index', 'remaining');
  const suffix = costMode && Number.isInteger(vars.index);
  const table = listFrame(frame, 'ways', 'dp');
  // Both rolling algorithms emit *after* shifting the pair. At that point
  // oneBack is the current total and twoBack belongs to the preceding step.
  const saved = index => {
    if (current === null || index < 0 || index > current) return undefined;
    if (table) return table[index];
    if (vars.memo) return vars.memo[index];
    if (index === current) return vars.ways ?? vars.oneBack ?? (suffix ? vars.cost : undefined);
    if (index === current - 1) return vars.twoBack;
  };

  if (!costMode && frame.matrix && finite(vars.exponent)) {
    const row = make('div', 'stride-matrix-panel');
    const power = make('div', 'stride-power');
    power.append(make('span', '', 'Exponent'), actor(make('strong', '', vars.exponent), 'stride-exponent', 'value'),
      make('span', '', vars.exponent % 2 ? 'Odd · multiply' : 'Even · skip'));
    const matrix = make('div', 'stride-matrix');
    frame.matrix.forEach((values, r) => values.forEach((v, c) => {
      matrix.append(actor(make('span', done && !r && !c ? 'stride-answer' : '', v), `stride-matrix:${r}:${c}`, 'cell', v));
    }));
    row.append(power, matrix);
    host.append(row);
    caption(host, done ? `The top-left entry gives ${frame.result} routes for ${count} steps.` :
      'The matrix stores a combined jump. Square the jump and halve the exponent to cover more stairs in fewer rounds.');
    return true;
  }
  const focus = current ?? (done ? count : 0);
  const visible = Math.min(7, count + 1);
  const start = Math.max(0, Math.min(count + 1 - visible, focus - (suffix ? 2 : 4)));
  const end = start + visible - 1;
  const stair = make('div', 'story-staircase stride-board');
  stair.style.setProperty('--visible', visible);
  stair.dataset.first = String(start);
  stair.dataset.last = String(end);
  const tileHeight = i => (costMode ? 75 : 52) + (i - start) * 13;
  // A bounded, moving viewport keeps the incoming steps in sight even when
  // the input contains fifty treads. Hidden treads are never renumbered.
  const arrivals = current >= 2 && !suffix;
  for (let i = start; i <= end; i++) {
    let state = '';
    if (i === current) state = ' stride-now';
    else if (arrivals && i === current - 1) state = ' stride-near';
    else if (arrivals && i === current - 2) state = ' stride-far';
    const step = actor(make('div', 'story-step' + state), `stride:${i}`, 'cell', i);
    step.style.height = `${tileHeight(i)}px`;
    step.dataset.index = String(i);
    step.append(make('span', 'step-number', i));
    if (costMode) step.append(make('small', 'step-cost', i === count ? 'top' : `toll ${input.cost[i]}`));
    const recorded = saved(i);
    if (finite(recorded)) {
      const value = actor(make('strong', 'step-ways', recorded), `stair-count:${i}`, 'value', recorded);
      value.dataset.digits = String(recorded).length > 4 ? 'long' : 'short';
      value.title = String(recorded);
      step.append(value);
    }
    if (i === current) step.append(actor(make('span', 'step-traveler', '●'), 'stair-traveler', 'pointer', i));
    stair.append(step);
  }

  // The arrows explain legal dependencies. Numeric route counts appear only
  // when the current frame contains the corresponding values.
  function jump(from, to, span) {
    if (from < start || to > end) return;
    const edge = svg('svg', {viewBox:'0 0 100 100', preserveAspectRatio:'none',
      class:`stride-arc stride-hop-${span}`, role:'img', 'aria-label':`From step ${from} to step ${to}`});
    edge.style.left = `${(from - start + .5) / visible * 100}%`;
    edge.style.width = `${span / visible * 100}%`;
    edge.style.bottom = `${tileHeight(from) + 7}px`;
    edge.dataset.from = String(from);
    edge.dataset.to = String(to);
    const y = 100 - 13 * span;
    const d = span === 1 ? `M 0 100 Q 51 35 96 ${y}` : `M 0 100 Q 42 -61 99 ${y}`;
    edge.append(actor(svg('path', {d, 'vector-effect':'non-scaling-stroke'}), `stride-jump:${from}:${to}`, 'edge', span));
    stair.append(edge);
  }
  if (arrivals) {
    jump(current - 2, current, 2);
    jump(current - 1, current, 1);
  } else if (suffix || current === null && !done && !finite(vars.estimate)) {
    const from = suffix ? current : 0;
    jump(from, from + 1, 1);
    jump(from, from + 2, 2);
  }
  host.append(stair);
  if (count + 1 > visible) host.append(label(`Showing positions ${start}–${end} of 0–${count}`));

  let hint;
  if (costMode) {
    hint = 'Start on step 0 or 1. Pay the marked toll when leaving a step, then climb one or two positions.';
    if (suffix) {
      hint = `From step ${current}, pay ${input.cost[current]} and choose the cheaper continuation. The cost from here is ${vars.cost}.`;
    } else if (arrivals && table) {
      hint = `Reach ${current} for min(${table[current-1]} + ${input.cost[current-1]}, ${table[current-2]} + ${input.cost[current-2]}) = ${table[current]}.`;
    } else if (arrivals) {
      hint = `The cheaper arrival costs ${saved(current)}. Keep only this cost and the cost at step ${current - 1}.`;
    }
    if (done) hint = `The cheapest climb to position ${count} costs ${frame.result}. The top itself is free.`;
  } else if (finite(vars.estimate)) {
    hint = done ? `Rounding the estimate gives ${frame.result} routes.` : 'The formula combines two powers, then rounds the estimate to the nearest whole route count.';
    metrics(host, [['φ', vars.phi?.toFixed(4)], ['ψ', vars.psi?.toFixed(4)], ['Estimate', vars.estimate]]);
  } else if (arrivals) {
    const near = saved(current - 1), far = saved(current - 2);
    const formula = make('div', 'stride-equation');
    function term(index, value, cls) {
      const piece = actor(make('span', `stride-term ${cls}`), `stride-term:${cls}`, 'value', value ?? index);
      piece.append(make('small', '', `Step ${index}`), make('strong', '', finite(value) ? value : `ways(${index})`));
      return piece;
    }
    formula.append(term(current - 2, far, 'stride-far'), make('span', '', '+'), term(current - 1, near, 'stride-near'),
      make('span', '', '='), term(current, saved(current), 'stride-now'));
    host.append(formula);
    hint = vars.memo ? `Cache the count for step ${current}. Whenever another branch asks, reuse it.` :
      finite(vars.ways) ? `The last jump into ${current} starts at ${current-2} or ${current-1}. This recursive call recomputes its branches.` :
      finite(vars.oneBack) ? `The pair now holds steps ${current-1} and ${current}. The older count has already been dropped.` :
      `The longer arc adds every route ending at ${current-2}. The shorter arc adds every route ending at ${current-1}.`;
  } else if (done) {
    hint = count === 0 ? 'Staying at the start is one way to climb zero steps.' : `There is one route to step ${count}.`;
  } else {
    hint = !count ? 'You are already at the top. Does standing still count as a route?' :
      count === 1 ? 'Only a single step fits. A double step would overshoot.' :
      'Start at zero. A short jump climbs one stair, a long jump climbs two. Changing their order creates a different route.';
  }
  caption(host, hint);
  return true;
}

function houses(host, frame, input, definition) {
  const values=listFrame(frame,'houses')||input.nums;if(!Array.isArray(values))return false;const current=at(frame,'houses','current','i','index','house'),street=make('div',`story-street${definition.problemId.endsWith('-ii')?' is-circular':''}`);
  values.slice(0,28).forEach((value,i)=>{const excluded=(finite(frame.vars?.start)&&i<frame.vars.start)||(finite(frame.vars?.end)&&i>frame.vars.end),house=actor(make('div',`story-house${i===current?' is-current':''}${excluded?' is-excluded':''}`),`house:${i}`,'cell',value);house.append(make('div','house-roof'),make('strong','house-value',value),make('small','house-index',`house ${i}`));street.append(house);});host.append(street);
  const recorded=listFrame(frame,'prefixBest','suffixBest');if(recorded){host.append(label('Recorded optimal totals for this working range'));tokens(host,recorded,[],'house-optimum');}
  metrics(host,[['Skip this house',frame.vars?.skip],['Take with legal prefix',frame.vars?.take],['Best proved',frame.vars?.best]]);caption(host,definition.problemId.endsWith('-ii')?'The first and last houses are neighbors. A working street excludes one end before comparing legal choices.':'Taking this house excludes its neighbor. Compare that choice with keeping the best earlier haul.');return true;
}

function fuelRoute(host, frame, input, width) {
  if(!Array.isArray(input.gas)||!Array.isArray(input.cost))return false;const n=input.gas.length,drawing=chart(host,width,250,'Circular fuel-station route');const cx=width/2,cy=119,radius=83,current=frame.vars?.station??at(frame,'cost','current','i','end'),start=frame.vars?.candidateStart??frame.vars?.start;
  drawing.append(svg('circle',{cx,cy,r:radius,class:'fuel-track'}));
  input.gas.slice(0,24).forEach((gas,i)=>{const a=i*2*Math.PI/Math.max(1,n)-Math.PI/2,x=cx+Math.cos(a)*radius,y=cy+Math.sin(a)*radius; drawing.append(svg('circle',{cx:x,cy:y,r:18,class:i===current?'fuel-stop is-current':i===start?'fuel-stop is-start':'fuel-stop','data-motion-key':`fuel:${i}`,'data-motion-role':'node','data-motion-value':`${gas}:${i===current}`}));drawing.append(svg('text',{x,y,class:'story-svg-label'},i),svg('text',{x:x+Math.cos(a)*31,y:y+Math.sin(a)*31,class:'fuel-supply'},`+${gas} / −${input.cost[i]}`));});
  metrics(host,[['Fuel in tank now',frame.vars?.tank??frame.vars?.fuel],['Candidate start',start],['Net fuel counted',frame.vars?.total]]);caption(host,'At each stop, collect its gas and pay the next road cost. A negative tank invalidates the tested starting segment.');return true;
}

function calendar(host, frame, input, definition) {
  if(!Array.isArray(input.intervals))return false;const supplied=listFrame(frame,'meetings','sorted','ordered','intervals'),intervals=supplied?.every(v=>Array.isArray(v)&&v.length===2)?supplied:input.intervals,all=[...input.intervals,...(input.newInterval?[input.newInterval]:[])],low=Math.min(0,...all.flat()),high=Math.max(1,...all.flat()),span=Math.max(1,high-low),view=make('div','story-calendar');
  const current=at(frame,'meetings','current','i','index')??at(frame,'intervals','current'),clock=frame.vars?.time??frame.vars?.point??frame.vars?.start;
  const row=(interval,i,kind='meeting')=>{if(!Array.isArray(interval))return;const lane=make('div','calendar-lane');lane.append(make('span','calendar-label',kind==='new'?'new':`M${i+1}`));const track=make('div','calendar-track'),bar=actor(make('div',`calendar-event${i===current?' is-current':''}${kind==='new'?' is-new':''}`,`${interval[0]}–${interval[1]}`),`calendar:${kind}:${i}`,'window',interval.join(':'));bar.style.left=`${(interval[0]-low)/span*100}%`;bar.style.width=`${Math.max(1,(interval[1]-interval[0])/span*100)}%`;track.append(bar);if(finite(clock)){const cursor=actor(make('span','calendar-clock'),'calendar-clock:'+i,'pointer',clock);cursor.style.left=`${(clock-low)/span*100}%`;track.append(cursor);}lane.append(track);return lane;};
  intervals.slice(0,25).forEach((interval,i)=>view.append(row(interval,i)));if(input.newInterval)view.append(row(frame.vars?.newInterval||input.newInterval,0,'new'));host.append(view);
  const merged=listFrame(frame,'merged','result','output');if(merged?.length&&merged.every(Array.isArray)){host.append(label('Intervals produced so far'));tokens(host,merged.map(v=>`[${v.join(', ')}]`),[],'merged-interval');}
  metrics(host,[['Clock',clock],['Rooms in use',frame.vars?.active],['Rooms needed so far',frame.vars?.roomsNeeded??frame.vars?.peak??listFrame(frame,'roomEndTimes')?.length],['Room being reused',frame.vars?.room],['Kept intervals',frame.vars?.kept],['Overlap found',frame.vars?.overlap]]);
  const captions={'meeting-rooms':'Each row is one supplied meeting, not an invented room assignment. Look for times that overlap.','meeting-rooms-ii':'The sweep clock changes room demand only when an actual start or finish is processed.','insert-interval':'The new appointment grows only when the algorithm merges an observed overlap.','merge-intervals':'Watch the output blocks grow as overlapping appointments are joined.','non-overlapping-intervals':'Keep compatible appointments according to this method’s current end-time decision.'};caption(host,captions[definition.problemId]);return true;
}

function scheduler(host, frame, input) {
  if(!Array.isArray(input.tasks))return false;const counts=new Map();input.tasks.forEach(t=>counts.set(t,(counts.get(t)||0)+1));const queue=make('div','task-buckets');for(const [task,count]of counts){const bucket=make('div','task-bucket');bucket.append(make('strong','',task),make('small','',`${count} tasks`));queue.append(bucket);}host.append(queue);
  const timeline=listFrame(frame,'timeline');
  if(timeline){host.append(label('Executed slots only'));const tape=make('div','task-timeline');timeline.slice(0,80).forEach((task,i)=>{const tile=actor(make('div',`task-slot${task==='idle'?' is-idle':''}`,task==='idle'?'·':task),`task-slot:${i}`,'cell',task);tile.append(make('small','',i));tape.append(tile);});host.append(tape);}else{const gap=make('div','task-cooldown');gap.append(make('span','task-slot','A'));for(let i=0;i<Math.min(input.n,10);i++)gap.append(make('span','cooldown-space',i===0?'cooldown':'·'));gap.append(make('span','task-slot','A'));host.append(gap);caption(host,'This is the cooldown rule, not a proposed completed schedule. Formula approaches reveal bounds rather than fabricate execution.');}
  metrics(host,[['Required cooldown',input.n],['Executed clock',frame.vars?.time??frame.vars?.slot],['Recorded lower bound',frame.vars?.cooldownBound],['Most common count',frame.vars?.maximum]]);return true;
}

function jumping(host, frame, input, definition) {
  if(!Array.isArray(input.nums))return false;const current=at(frame,'nums','current','i','index'),farthest=frame.vars?.farthest??frame.vars?.nextEnd,reachable=listFrame(frame,'reachable'),distances=listFrame(frame,'minimumJumps'),stones=make('div','jump-stones');
  input.nums.slice(0,45).forEach((reach,i)=>{const reached=finite(farthest)&&i<=farthest||reachable?.[i]===true||(distances&&distances[i]<frame.vars?.unreachable),stone=actor(make('div',`jump-stone${i===current?' is-current':''}${reached?' is-reachable':''}`),`jump-stone:${i}`,'cell',`${reach}:${reached}`);stone.append(make('strong','',`+${reach}`),make('small','',i));if(distances&&distances[i]<frame.vars?.unreachable)stone.append(make('small','stone-distance',`${distances[i]} jumps`));if(i===current)stone.append(actor(make('span','jump-traveler','●'),'jump-traveler','pointer'));stones.append(stone);});host.append(stones);
  metrics(host,[['Farthest proved reachable',farthest],['Current jump boundary',frame.vars?.currentEnd],['Jumps committed',frame.vars?.jumps]]);caption(host,definition.problemId==='jump-game-ii'?'Each expansion collects the stones reachable in the next jump. Commit a jump only at the recorded layer boundary.':'A stone’s number is its maximum jump. Colored stones lie inside the reach actually proved so far.');return true;
}

function chess(host, frame, input) {
  const n=input.n;if(!Number.isInteger(n))return false;const positions=listFrame(frame,'queenColumns','path')||[],board=frame.matrix||Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>positions[r]===c?'Q':'.')),queens=[];board.forEach((row,r)=>row.forEach((v,c)=>{if(v==='Q')queens.push([r,c]);}));
  squareGrid(host,n,n,(r,c)=>{const occupied=board[r]?.[c]==='Q',threat=!occupied&&queens.some(([qr,qc])=>qr===r||qc===c||Math.abs(qr-r)===Math.abs(qc-c));const tile=make('div',`chess-square${(r+c)%2?' is-dark':''}${threat?' is-threat':''}`);if(occupied)tile.append(actor(make('span','queen-piece','♛'),`queen:${r}`,'node',c));tile.setAttribute('aria-label',`Row ${r}, column ${c}${occupied?', queen':threat?', attacked by a placed queen':''}`);return tile;},'chess-board');
  metrics(host,[['Queens currently placed',queens.length],['Row under consideration',frame.vars?.row],['Column',frame.vars?.column],['Candidate conflicts',frame.vars?.conflict]]);caption(host,'Only currently placed queens attack the tinted squares. Removing a queen restores those choices during backtracking.');return true;
}

function oranges(host, frame, input) {
  const grid=frame.matrix||input.grid;if(!Array.isArray(grid))return false;let fresh=0;
  squareGrid(host,grid.length,grid[0]?.length||0,(r,c)=>{const value=grid[r][c];if(value===1)fresh++;const tile=make('div','orange-cell');if(value){const orange=actor(make('div',`orange-fruit${value===2?' is-rotten':''}`),`orange:${r}:${c}`,'cell',value);orange.append(make('i','orange-leaf'));tile.append(orange);}else tile.append(make('span','orange-empty','·'));return tile;},'orange-crate');
  metrics(host,[['Minutes processed',frame.vars?.minutes],['Fresh oranges now',frame.vars?.fresh??fresh]]);caption(host,'Infection spreads to neighboring fresh oranges in the recorded BFS layer. Empty crate slots cannot carry it.');return true;
}

function islands(host, frame, input, definition) {
  const original=input.grid,current=frame.matrix||original;if(!Array.isArray(original))return false;const row=frame.vars?.row??(finite(frame.vars?.from)?Math.floor(frame.vars.from/(original[0]?.length||1)):null),column=frame.vars?.column??(finite(frame.vars?.from)?frame.vars.from%(original[0]?.length||1):null);
  squareGrid(host,original.length,original[0]?.length||0,(r,c)=>{const land=original[r][c]===1||original[r][c]==='1',seen=current[r]?.[c]==='✓'||(land&&(current[r]?.[c]===2||current[r]?.[c]==='2'));const tile=actor(make('div',`island-tile${land?' is-land':''}${seen?' is-explored':''}${r===row&&c===column?' is-current':''}`,land?(seen?'✓':''):'≈'),`island:${r}:${c}`,'cell',`${land}:${seen}:${r===row&&c===column}`);return tile;},'archipelago');
  metrics(host,[['Islands proved',frame.vars?.islands??frame.vars?.components],['Current island area',frame.vars?.currentArea??frame.vars?.area],['Largest area proved',frame.vars?.best??frame.vars?.largest],['Connected cell',frame.vars?.to]]);caption(host,definition.problemId==='max-area-of-island'?'The expedition measures one connected landmass at a time. Blue explored tiles belong to work already recorded.':'Water separates land. Explore one orthogonally connected island before starting another.');return true;
}

function wordTrail(host, frame, input, width) {
  const board=frame.matrix||input.board;if(!Array.isArray(board))return false;const path=(listFrame(frame,'path')||[]).map(v=>Array.isArray(v)?v:String(v).split(',').map(Number)).filter(v=>v.length===2&&v.every(Number.isInteger));const current=path.at(-1),selected=new Set(path.map(p=>p.join(',')));
  const goal=typeof input.word==='string'?input.word:frame.vars?.word||input.words?.join(' · ')||'';host.append(make('div','word-goal',goal));
  const grid=squareGrid(host,board.length,board[0]?.length||0,(r,c)=>actor(make('div',`word-tile${selected.has(`${r},${c}`)?' is-selected':''}${current&&current[0]===r&&current[1]===c?' is-current':''}`,board[r][c]),`letter:${r}:${c}`,'cell',board[r][c]),'word-board');
  if(path.length>1){const overlay=svg('svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none',class:'word-trail-lines','aria-hidden':'true'}),cols=board[0]?.length||1,rows=board.length||1;for(let i=1;i<path.length;i++){const [r1,c1]=path[i-1],[r2,c2]=path[i];overlay.append(svg('line',{x1:(c1+.5)*100/cols,y1:(r1+.5)*100/rows,x2:(c2+.5)*100/cols,y2:(r2+.5)*100/rows,'data-motion-key':`word-edge:${r1}:${c1}:${r2}:${c2}`,'data-motion-role':'edge'}));}grid.append(overlay);}
  metrics(host,[['Letters on current path',path.length],['Letter being matched',frame.vars?.letterIndex]]);caption(host,'The trail uses only the cells reserved by this search branch. Backtracking releases a cell before another branch tries it.');return true;
}

function brackets(host, frame, input) {
  const reduced=listFrame(frame,'after','remainder');
  if(reduced){const before=listFrame(frame,'before')||[...(input.s||'')];host.append(label('Before removing adjacent matching gates'));tokens(host,before,[],'bracket-before');host.append(label('Recorded remainder'));tokens(host,reduced,[],'bracket-remainder');caption(host,'Each pass removes only adjacent matching pairs. The remaining gates must become adjacent before a later pass can remove them.');return true;}
  const chars=listFrame(frame,'input','characters','tokens')||[...(input.s||'')],stack=listFrame(frame,'stack')||[],current=at(frame,'input','i','current')??at(frame,'characters','current','i','index');
  tokens(host,chars,[current],'bracket-input','bracket-input');const table=make('div','bracket-workbench'),stackView=make('div','bracket-stack');stackView.append(label('Opening brackets · top first'));
  [...stack].reverse().slice(0,15).forEach((value,i)=>stackView.append(actor(make('div','bracket-plate',value),`bracket-stack:${stack.length-1-i}`,'cell',value)));if(!stack.length)stackView.append(make('div','empty-bracket-stack','empty stack'));table.append(stackView);
  if(frame.vars?.expected!==undefined){const gate=make('div','bracket-gate');gate.append(label('Closing gate expects'),actor(make('strong','',frame.vars.expected),'bracket-expected','value',frame.vars.expected));if(frame.vars.actual!==undefined)gate.append(make('small','',`Found ${frame.vars.actual}`));table.append(gate);}host.append(table);caption(host,'An opening bracket waits on the stack. A closing bracket must match the most recent waiting opener.');return true;
}

function weather(host, frame, input) {
  const temperatures=input.temperatures;if(!Array.isArray(temperatures))return false;const current=at(frame,'temperatures','i','current'),day=at(frame,'temperatures','day'),waits=listFrame(frame,'waits','answer','result')||[],complete=knownResult(frame)!==undefined,row=make('div','weather-days'),lo=Math.min(...temperatures,0),span=Math.max(1,...temperatures.map(v=>v-lo));
  temperatures.slice(0,28).forEach((temp,i)=>{const card=actor(make('div',`weather-day${i===current?' is-current':''}${i===day?' is-resolved':''}`),`weather:${i}`,'cell',`${temp}:${waits[i]}`);const tube=make('div','thermometer'),mercury=make('div','thermometer-mercury');mercury.style.height=`${25+(temp-lo)/span*65}%`;tube.append(mercury);card.append(make('strong','',`${temp}°`),tube,make('span','',`day ${i}`),make('small','',waits[i]>0?`${waits[i]} day wait`:complete?'no warmer day':'waiting…'));row.append(card);});host.append(row);caption(host,'A warmer day resolves an earlier waiting thermometer. Dots remain unresolved until the method proves their wait.');return true;
}

function cars(host, frame, input) {
  if(!Array.isArray(input.position))return false;const ordered=listFrame(frame,'position')||input.position,index=at(frame,'position','i','current'),current=frame.vars?.position??ordered[index],times=listFrame(frame,'arrivalTimes','fleetTimes')||[],road=make('div','car-roads');
  input.position.slice(0,18).forEach((position,i)=>{const lane=make('div','car-lane'),car=actor(make('div',`story-car${position===current?' is-current':''}`),`car:${i}`,'node',position);car.style.left=`${Math.max(0,Math.min(92,position/Math.max(1,input.target)*92))}%`;car.append(make('span','car-roof'),make('strong','car-number',i),make('i','wheel wheel-left'),make('i','wheel wheel-right'));lane.append(make('span','car-distance',`speed ${input.speed?.[i]}`),car,make('span','car-finish','⚑'));road.append(lane);});host.append(road);
  if(times.length){host.append(label('Arrival times actually compared'));tokens(host,times,[],'car-eta');}metrics(host,[['Fleet count proved',frame.vars?.fleets],['Current fleet arrival time',frame.vars?.envelope??frame.vars?.time]]);caption(host,'Cars cannot pass. Positions show the supplied starting road; the scan compares only arrival times already recorded.');return true;
}

function bananas(host, frame, input) {
  if(!Array.isArray(input.piles))return false;const hours=listFrame(frame,'perPile')||[],current=at(frame,'piles','i','current')??(hours.length?hours.length-1:null),view=make('div','banana-grove');
  input.piles.slice(0,24).forEach((count,i)=>{const pile=actor(make('div',`banana-pile${i===current?' is-current':''}`),`banana:${i}`,'cell',`${count}:${hours[i]}`),fruit=make('div','banana-bunch');for(let b=0;b<Math.min(count,7);b++)fruit.append(make('i','banana-shape'));pile.append(fruit,make('strong','',count),make('small','',hours[i]===undefined?'not timed':`${hours[i]} hour${hours[i]===1?'':'s'}`));view.append(pile);});host.append(view);
  metrics(host,[['Trial speed / hour',frame.vars?.speed],['Hours counted so far',frame.vars?.hours],['Deadline',input.h]]);caption(host,'Try an eating speed, then time each pile. The clock contains only the piles processed by this step.');return true;
}

function cards(host, frame, input) {
  if(!Array.isArray(input.hand))return false;const actualCards=listFrame(frame,'remaining','remainingHeap'),remaining=frame.vars?.remaining??frame.vars?.counts??(actualCards?actualCards.reduce((counts,value)=>{counts[value]=(counts[value]||0)+1;return counts;},Object.fromEntries(input.hand.map(v=>[v,0]))):null),seen=new Map(),total=new Map();input.hand.forEach(v=>total.set(v,(total.get(v)||0)+1));const row=make('div','playing-hand');
  input.hand.slice(0,45).forEach((value,i)=>{const occurrence=seen.get(value)||0;seen.set(value,occurrence+1);const used=remaining&&finite(remaining[value])&&occurrence<total.get(value)-remaining[value];const card=actor(make('div',`playing-card${used?' is-used':''}`),`playing-card:${i}`,'cell',`${value}:${Boolean(used)}`);card.append(make('small','card-corner',value),make('strong','',value));row.append(card);});host.append(row);
  const group=listFrame(frame,'group');if(group){host.append(label('Current consecutive group'));tokens(host,group,[],'straight-group');}metrics(host,[['Cards per group',input.groupSize],['Current group starts at',frame.vars?.start]]);caption(host,'Build each straight from the smallest remaining card. Faded cards have been consumed in the recorded remaining-count map.');return true;
}

function partitions(host, frame, input) {
  if(typeof input.s!=='string')return false;const result=knownResult(frame),sizes=Array.isArray(result)?result:listFrame(frame,'partSizes')||[],current=at(frame,'characters','current','i'),start=frame.vars?.start??frame.vars?.currentSpan?.[0],end=frame.vars?.end??frame.vars?.currentSpan?.[1];let boundary=0;const completed=[];sizes.forEach(size=>{completed.push([boundary,boundary+size-1]);boundary+=size;});const ribbon=make('div','partition-ribbon');
  [...input.s].slice(0,80).forEach((char,i)=>{const part=completed.findIndex(([l,r])=>i>=l&&i<=r),tile=actor(make('div',`partition-letter${part>=0?' is-complete':''}${i>=start&&i<=end?' is-open':''}${i===current?' is-current':''}`,char),`partition-letter:${i}`,'cell',`${char}:${part}`);if(part>=0)tile.style.setProperty('--part',part%3);tile.append(make('small','',i));ribbon.append(tile);});host.append(ribbon);metrics(host,[['Current partition begins',start],['Must remain open through',end],['Partitions closed',sizes.length]]);caption(host,'A part closes only after the last occurrence of every letter seen in that part. Completed parts use the sizes already recorded.');return true;
}

function digitCarry(host, frame, input) {
  const digits=listFrame(frame,'digits')||input.digits;if(!Array.isArray(digits))return false;const current=at(frame,'digits','current','index'),odometer=make('div','digit-odometer');digits.slice(0,40).forEach((digit,i)=>{const reel=actor(make('div',`digit-reel${i===current?' is-current':''}`,digit),`digit-reel:${i}`,'cell',digit);if(i===current)reel.append(actor(make('span','digit-carry-arrow','← carry'),'carry-position','pointer'));odometer.append(reel);});host.append(odometer);metrics(host,[['Digit under update',current],['Carry',frame.vars?.carry]]);caption(host,'A nine rolls to zero and passes the carry left. A smaller digit absorbs the carry and ends the update.');return true;
}

function coinPurse(host, frame, input, definition) {
  if(!Array.isArray(input.coins))return false;const purse=make('div','coin-purse');input.coins.forEach((coin,i)=>purse.append(actor(make('div',`story-coin${coin===frame.vars?.coin?' is-current':''}`,coin),`denomination:${i}`,'cell',coin)));host.append(purse);
  const table=listFrame(frame,'minimum','ways','dp','distance','currentRow');const current=at(frame,table===frame.arrays?.minimum?'minimum':'ways','current','amount','i');
  if(table){const totals=make('div','coin-totals');table.slice(0,65).forEach((value,i)=>{const tile=actor(make('div',`coin-total${i===current?' is-current':''}`),`coin-total:${i}`,'cell',value);tile.append(make('small','',i),make('strong','',value===frame.vars?.unreachable?'∞':value));totals.append(tile);});host.append(totals);}metrics(host,[['Requested amount',input.amount],['Amount being updated',frame.vars?.amount??frame.vars?.current],['Remaining to pay',frame.vars?.remaining],['Minimum proved here',frame.vars?.minimum],['Combinations proved here',frame.vars?.ways],['Current denomination',frame.vars?.coin??input.coins[frame.vars?.coinIndex]]]);caption(host,definition.problemId==='coin-change-ii'?'Every table update adds the combinations recorded for this denomination. Future amounts are not declared final.':'Each amount compares possible last coins. The table is the current recorded work, not a precomputed final purse.');return true;
}

function targetBalance(host, frame, input, width) {
  if(!Array.isArray(input.nums))return false;const counts=frame.vars?.counts,sum=frame.vars?.sum??frame.vars?.currentSum,drawing=chart(host,width,135,'Target balance and current recorded running sum');const cx=width/2;
  drawing.append(svg('path',{d:`M${cx-14},122 L${cx},76 L${cx+14},122 Z`,class:'balance-stand'}));
  const tilt=finite(sum)?Math.max(-14,Math.min(14,(sum-input.target)*3)):0;const beam=svg('g',{transform:`rotate(${tilt} ${cx} 68)`});beam.append(svg('line',{x1:cx-100,y1:68,x2:cx+100,y2:68,class:'balance-beam'}),svg('path',{d:`M${cx-125},83 Q${cx-100},110 ${cx-75},83 M${cx+75},83 Q${cx+100},110 ${cx+125},83`,class:'balance-pans'}));drawing.append(beam,svg('text',{x:cx-100,y:45,class:'story-svg-label'},`target ${input.target}`),svg('text',{x:cx+100,y:45,class:'story-svg-label'},finite(sum)?`sum ${sum}`:'reachable sums'));
  if(counts&&typeof counts==='object'){host.append(label('Recorded running-sum states'));tokens(host,Object.entries(counts).map(([value,count])=>`${value}: ${count} way${count===1?'':'s'}`),[],'target-state');}else if(frame.matrix&&finite(frame.vars?.zeroColumn)){const row=frame.matrix[frame.vars.prefix]||[];host.append(label('Recorded sum counts for this prefix'));tokens(host,row.map((value,i)=>[value,i-frame.vars.zeroColumn]).filter(([count])=>count>0).map(([count,sum])=>`${sum}: ${count}`),[],'target-state');}else tokens(host,input.nums,[frame.vars?.position??frame.vars?.index],'signed-number');metrics(host,[['Numbers processed',frame.vars?.prefix??frame.vars?.position],['Ways from this state',frame.vars?.ways]]);caption(host,'Each processed number can tip the balance with a plus or minus sign. Equal running sums share their recorded assignment count.');return true;
}

function robotRoutes(host, frame, input) {
  const rows=input.m,cols=input.n;if(!Number.isInteger(rows)||!Number.isInteger(cols))return false;const matrix=frame.matrix,currentR=frame.vars?.row,currentC=frame.vars?.column;
  squareGrid(host,rows,cols,(r,c)=>{const count=matrix?.[r]?.[c]??(r===currentR&&c===currentC?frame.vars?.ways:undefined),tile=actor(make('div',`robot-tile${r===currentR&&c===currentC?' is-current':''}`),`robot-tile:${r}:${c}`,'cell',count??'');if(r===0&&c===0)tile.append(make('small','robot-flag','start'));if(r===rows-1&&c===cols-1)tile.append(make('small','robot-flag','finish'));if(count!==undefined)tile.append(make('strong','',count));if(r===currentR&&c===currentC)tile.append(actor(make('i','robot-token'),'route-robot','pointer'));return tile;},'robot-grid');
  const rolling=listFrame(frame,'pathCounts','currentRow');if(rolling){host.append(label('Recorded rolling row · indexed by column'));tokens(host,rolling,[currentC],'robot-row');}metrics(host,[['Routes counted',frame.vars?.routes],['Moves chosen so far',frame.vars?.chosenMoves]]);caption(host,'The route planner may enter a cell only from above or from the left. Numbers are the table state recorded by this method.');return true;
}

function palindromeMirror(host, frame, input) {
  if(typeof input.s!=='string')return false;const chars=[...input.s],left=frame.vars?.left??frame.vars?.start??at(frame,'characters','left'),right=frame.vars?.right??frame.vars?.end??at(frame,'characters','right'),row=make('div','mirror-string');chars.slice(0,70).forEach((char,i)=>{const tile=actor(make('div',`mirror-letter${i===left||i===right?' is-current':''}`,char),`mirror-letter:${i}`,'cell',char);tile.append(make('small','',i));row.append(tile);});host.append(row);const transformed=listFrame(frame,'transformed');if(transformed){host.append(label('Recorded separator mirror · the active transformed center'));tokens(host,transformed,[frame.vars?.transformedCenter],'mirror-transformed');}metrics(host,[['Left mirror',left],['Right mirror',right],['Proved mirror radius',frame.vars?.radius],['Best string proved',typeof frame.vars?.best==='string'?frame.vars.best:undefined],['Palindromes counted',frame.vars?.count]]);caption(host,'The selected ends face each other across a mirror. Their equality is one recorded comparison, not a declaration about future substrings.');return true;
}

function happyMachine(host, frame, input) {
  const seen=listFrame(frame,'seen')||[],current=frame.vars?.current,next=frame.vars?.next;const machine=make('div','happy-machine');machine.append(actor(make('div','machine-number',finite(current)?current:input.n),'happy-current','value',current??input.n),make('div','square-machine','digits² → sum'),actor(make('div','machine-number',finite(next)?next:'?'),'happy-next','value',next??'?'));host.append(machine);if(seen.length){host.append(label('Numbers visited by this method'));tokens(host,seen,[],'happy-seen');}metrics(host,[['Slow walker',frame.vars?.slow],['Fast walker',frame.vars?.fast],['Checkpoint',frame.vars?.checkpoint],['Moving walker',frame.vars?.moving]]);caption(host,'The machine squares digits and adds them. Only a recorded next value is shown; repeated states explain a cycle.');return true;
}

function cacheShelf(host, frame, input) {
  const entries=listFrame(frame,'leastToMostRecent')||((frame.arrays?.keys&&frame.arrays?.values)?frame.arrays.keys.map((key,i)=>`${key}:${frame.arrays.values[i]}`):[]),shelf=make('div','cache-shelf');const capacity=Math.min(20,Math.max(0,input.capacity||0));
  for(let i=0;i<Math.max(capacity,entries.length);i++){const value=entries[i],key=value===undefined?`empty:${i}`:String(value).split(':')[0];const tile=actor(make('div',`cache-book${value===undefined?' is-empty':''}`,value===undefined?'empty':value),`cache-book:${key}`,'cell',value??'empty');shelf.append(tile);}host.append(shelf);const ends=make('div','cache-ends');ends.append(make('span','','least recent · evict here'),make('span','','most recent · touched here'));host.append(ends);metrics(host,[['Shelf capacity',input.capacity],['Stored entries',entries.length]]);caption(host,'A read or update moves its book toward the most-recent end. The shelf shows only entries actually recorded by this method.');return true;
}

function socialFeed(host, frame) {
  const posts=listFrame(frame,'posted','feed','history')||[],following=listFrame(frame,'following')||[],user=frame.vars?.user;const profile=make('div','social-profile');profile.append(make('div','social-avatar',user??'?'),make('div','social-action',frame.vars?.operation||'recorded feed activity'));host.append(profile);const feed=make('div','social-feed');posts.slice(-12).reverse().forEach((post,i)=>{const item=actor(make('div','social-post'),`post:${String(post)}:${i}`,'cell',post);item.append(make('span','social-post-dot'),make('strong','',format(post)));feed.append(item);});if(!posts.length)feed.append(make('p','story-caption','No posts have been recorded in this frame yet.'));host.append(feed);metrics(host,[['Following shown',following.length]]);caption(host,'The feed is assembled from recorded posts and follow changes. Future operations are not played early.');return true;
}

function medianBalance(host, frame) {
  const sorted=listFrame(frame,'sorted'),lower=listFrame(frame,'lowerMaxHeap')||(sorted?sorted.slice(0,Math.ceil(sorted.length/2)):[]),upper=listFrame(frame,'upperMinHeap')||(sorted?sorted.slice(Math.ceil(sorted.length/2)):[]),balance=make('div','median-balance');
  for(const [name,values]of [['lower half',lower],['upper half',upper]]){const pan=make('div','median-pan');pan.append(label(name));const pieces=make('div','median-pieces');values.forEach((value,i)=>pieces.append(actor(make('span','median-weight',value),`median:${name}:${i}`,'cell',value)));pan.append(pieces);balance.append(pan);}host.append(balance);metrics(host,[['Median recorded',frame.vars?.median??listFrame(frame,'medians')?.at(-1)],['Lower size',lower.length],['Upper size',upper.length]]);caption(host,'Keep the two recorded halves balanced. Their boundary values determine the median of the processed stream.');return true;
}

const definitions = [
  ['trapping-rain-water','rainwater','The rain garden','Retaining walls and proved pools',rainwater],
  ['container-with-most-water','tank','Choose a water tank','The shorter wall sets the level',containerTank],
  ['best-time-to-buy-and-sell-stock','market','The trading window','Buy first, sell later',market],
  ['climbing-stairs','stairs','Routes up the staircase','One step or two',stairs],
  ['min-cost-climbing-stairs','stairs','The toll staircase','Compare the two landing costs',stairs],
  ['house-robber','houses','A street of choices','Neighbors cannot both be taken',houses],
  ['house-robber-ii','houses','The circular neighborhood','The street wraps around',houses],
  ['gas-station','fuel','The refueling circuit','Refuel, then pay for the next road',fuelRoute],
  ['meeting-rooms','calendar','One calendar, one attendee','Find overlapping appointments',calendar],
  ['meeting-rooms-ii','calendar','The room-demand clock','Starts add demand; endings release it',calendar],
  ['merge-intervals','calendar','Join appointment blocks','Merge only observed overlaps',calendar],
  ['insert-interval','calendar','Make room for a new booking','Grow the inserted block through overlaps',calendar],
  ['non-overlapping-intervals','calendar','Keep a compatible diary','Decisions about which meeting survives',calendar],
  ['task-scheduler','scheduler','The cooldown workbench','Identical tasks need breathing room',scheduler],
  ['jump-game','jumping','Stepping stones to the finish','Grow the proved reachable shore',jumping],
  ['jump-game-ii','jumping','Cross in the fewest jumps','Commit a new jump frontier',jumping],
  ['n-queens','chess','The queens’ negotiation','Current queens constrain future squares',chess],
  ['rotting-oranges','oranges','The orange crate','Infection spreads one recorded minute at a time',oranges],
  ['number-of-islands','islands','An island expedition','Finish one landmass before the next',islands],
  ['max-area-of-island','islands','Survey the largest island','Measure land already explored',islands],
  ['word-search','words','A trail through letters','Reserve a cell, then release it on backtrack',wordTrail],
  ['word-search-ii','words','The word-hunt atlas','Explore only the current search branch',wordTrail],
  ['valid-parentheses','brackets','The closing-bracket gate','The latest opener gets matched first',brackets],
  ['daily-temperatures','weather','Waiting for a warmer day','A later thermometer resolves an earlier wait',weather],
  ['car-fleet','cars','Cars on a no-passing road','Compare recorded arrivals into fleets',cars],
  ['koko-eating-bananas','bananas','Koko’s timed tasting','Trial speed versus the deadline',bananas],
  ['hand-of-straights','cards','Deal the consecutive hands','The smallest unused card starts a straight',cards],
  ['partition-labels','partitions','Cut the letter ribbon','Close a piece only when its letters finish',partitions],
  ['plus-one','digits','The decimal odometer','A carry rolls left through nines',digitCarry],
  ['coin-change','coins','The smallest coin purse','Compare recorded ways to pay each amount',coinPurse],
  ['coin-change-ii','coins','Count the coin purses','Add combinations one denomination at a time',coinPurse],
  ['target-sum','balance','The sign balance','Plus and minus create recorded sum states',targetBalance],
  ['unique-paths','robot','The robot’s route planner','Only right and down can enter a cell',robotRoutes],
  ['longest-palindromic-substring','mirror','Find the longest mirror','Compare reflected character boundaries',palindromeMirror],
  ['palindromic-substrings','mirror','Count the little mirrors','Each recorded reflected span contributes',palindromeMirror],
  ['happy-number','machine','The digit-square machine','Follow recorded number transformations',happyMachine],
  ['lru-cache','cache','The recency bookshelf','Touched books move away from eviction',cacheShelf],
  ['design-twitter','social','A miniature social feed','Recorded posts meet recorded follow rules',socialFeed],
  ['find-median-from-data-stream','median','Balance the number stream','Two recorded halves meet at the median',medianBalance]
];

const extensionDefinitions = [
  ...foundationScenes, ...structureScenes, ...optimizationScenes,
  ...companyWords, ...companyArrays, ...companyState, ...companyNextScenes
];
const contextualScenes = new Set(extensionDefinitions.map(([id]) => id));
const allDefinitions = [...definitions, ...extensionDefinitions];
export const storySceneDefinitions = allDefinitions.map(([problemId,kind,title,identity])=>({problemId,kind,title,identity}));
const byId = new Map(allDefinitions.map(([problemId,kind,title,identity,render])=>[problemId,{problemId,kind,title,identity,render}]));
if (byId.size !== allDefinitions.length) throw new Error('Duplicate semantic scene definition.');
export function getSceneDefinition(problemId) { const definition=byId.get(problemId); if(!definition)return null; const {render,...metadata}=definition;return metadata; }

/** Append a supported semantic scene; return false so the generic view can take over. */
export function renderStoryScene(container, frame, input, context = {}) {
  const definition = byId.get(context.problemId); if(!definition)return false;
  const host = begin(container,definition);
  const width = Math.max(260, Math.min(1000, context.width || container.clientWidth || 700));
  const rendered = contextualScenes.has(definition.problemId)
    ? definition.render(host,frame,input,{...context,width,definition})
    : definition.render(host,frame,input,definition.kind==='market'||definition.kind==='fuel'||definition.kind==='balance'||definition.kind==='words'?width:definition,definition);
  if(!rendered){host.remove();return false;}
  return true;
}
