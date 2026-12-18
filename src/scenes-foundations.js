// Foundation scenes are views of recorded execution, never alternate solvers.
// Static input supplies the landscape; only frame state can mark work as done.
const NS = 'http://www.w3.org/2000/svg';
const own = (o, k) => Object.hasOwn(o || {}, k);
const fmt = v => v === undefined ? '?' : v === null ? '∅' : typeof v === 'object' ? JSON.stringify(v) : String(v);
const short = (v, n = 16) => { const s = fmt(v); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const finite = n => typeof n === 'number' && Number.isFinite(n);
const arr = (f, ...names) => { for (const name of names) if (Array.isArray(f.arrays?.[name])) return f.arrays[name]; return null; };
const ptr = (f, label, ...names) => { for (const n of names) if (Number.isInteger(f.pointers?.[label]?.[n])) return f.pointers[label][n]; return null; };
const scalar = (f, ...names) => { for (const n of names) if (own(f.vars, n)) return f.vars[n]; return undefined; };
const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = String(text); return e; };
function mark(e, key, role = 'cell', value = '') { e.setAttribute('data-motion-key', key); e.setAttribute('data-motion-role', role); e.setAttribute('data-motion-value', fmt(value)); return e; }
function shape(tag, attrs = {}, text) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); if (text !== undefined) e.textContent = String(text); return e; }
const railSpan = (length, min = 350) => Math.min(800,Math.max(min, length*53 + 36));
function board(host, title, height = 240, span = 800) {
  const size = span <= 440 ? 'compact' : span <= 620 ? 'medium' : 'wide';
  host.setAttribute('class', `${host.className || ''} foundation-scene`); const e = shape('svg', { viewBox: `${400 - span / 2} 0 ${span} ${height}`, role: 'img', 'aria-label': title, class: `fd-canvas fd-${size}` }); const defs = shape('defs'); for (const [id, fill] of [['fd-arrow-head', '#94aecb'], ['fd-random-head', '#73a69c']]) { const marker = shape('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }); marker.append(shape('path', { d: 'M0 0 L10 5 L0 10 Z', fill })); defs.append(marker); } e.append(defs); const scroll = node('div', 'fd-scroll'); scroll.setAttribute('tabindex', '0'); scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', `${title}. Scroll horizontally on a narrow screen.`); scroll.append(e); host.append(scroll); return e; }
function label(s, x, y, text, cls = '', anchor = 'middle') { const e = shape('text', { x, y, class: `fd-text ${cls}`, 'text-anchor': anchor }, short(text, 48)); s.append(e); return e; }
function rect(s, x, y, w, h, cls, key, value) { const e = shape('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), rx: 7, class: cls }); if (key) mark(e, key, 'window', value); s.append(e); return e; }
function line(s, x1, y1, x2, y2, cls = 'fd-line', key) { const e = shape('line', { x1, y1, x2, y2, class: cls }); if (key) mark(e, key, 'edge'); s.append(e); return e; }
function path(s, d, cls, key) { const e = shape('path', { d, class: cls }); if (key) mark(e, key, 'edge'); s.append(e); return e; }
function tile(s, x, y, value, key, active = false, sub = '', cls = '', width = 46) { const g = mark(shape('g', { class: `fd-tile ${active ? 'fd-active' : ''} ${cls}` }), key, 'cell', value); g.append(shape('rect', { x: x - width/2, y: y - 20, width, height: 40, rx: 8 })); const text = label(g,x,y+5,short(value,10));
  if (text.textContent.length*10 > width-5) {
    text.setAttribute('textLength', width-5);
    text.setAttribute('lengthAdjust','spacingAndGlyphs');
  } if (sub !== '') g.append(shape('text', { x, y: y + 35, class: 'fd-text fd-small', 'text-anchor': 'middle' }, short(sub, 18))); s.append(g); return g; }
function rail(s, values, y, key, active = [], options = {}) { const list = Array.isArray(values) ? values : [], cap = options.cap || 14, shown = list.slice(0, cap), gap = Math.min(53, 700 / Math.max(1, shown.length)), start = 400 - (shown.length - 1) * gap / 2; const points = []; shown.forEach((v, i) => { const x = start + i * gap; const width = Math.min(46, gap-4); points.push({ x, y, width }); tile(s, x, y, v, `${key}:${i}`, active.includes(i), options.indices === false ? '' : i, options.cls || '', width); }); if (list.length > cap) label(s, start+shown.length*gap-9, y + 3, `+${list.length - cap}`, 'fd-small'); if (!list.length) label(s, 400, y + 5, 'empty', 'fd-muted'); return points; }
function pointer(s, p, name, key, offset = -35) { if (!p) return; const g = mark(shape('g', { class: 'fd-pointer' }), key, 'pointer', name); g.append(shape('text', { x: p.x, y: p.y + offset, 'text-anchor': 'middle', class: 'fd-text fd-accent' }, name)); s.append(g); }
function notes(host, fields, caption) { const row = node('div', 'fd-metrics'); for (const [name, value] of fields) if (value !== undefined && value !== null && (typeof value !== 'number' || finite(value))) { const e = node('span'); e.append(node('small', '', name), mark(node('strong', '', short(value, 45)), `fd:metric:${name}`, 'value', value)); row.append(e); } if (row.children.length) host.append(row); if (caption) host.append(node('p', 'fd-caption', caption)); }
function output(host, f) { const value = own(f, 'result') ? f.result : scalar(f, 'answer'); if (value !== undefined) { const e = node('p', 'fd-result'); e.append(node('small', '', 'Returns '), mark(node('strong', '', short(value, 160)), 'fd:return', 'value', value)); host.append(e); } }
function ledger(s, records, y, key, title) { label(s, 400, y - 22, title, 'fd-small'); const entries = Array.isArray(records) ? records : Object.entries(records || {}).map(([k, v]) => `${k}: ${fmt(v)}`); rail(s, entries, y + 10, key, [], { indices: false, cap: 10 }); }
function activeIndices(f, name) { return Object.values(f.pointers?.[name] || {}).filter(Number.isInteger); }
function setup(host, frame, input, context, render) { if (!input || typeof input !== 'object' || !frame || typeof frame !== 'object') return false; render(host, frame, input, context || {}); output(host, frame); return true; }

function duplicateGate(host, f, input) {
  const values = arr(f, 'sorted', 'nums') || input.nums || [], name = arr(f, 'sorted') ? 'sorted' : 'nums';
  const s = board(host, 'Check for a value seen twice', 280, railSpan(values.length));
  rail(s, values, 55, 'gate:queue', activeIndices(f, name));
  rect(s, 360, 113, 80, 62, 'fd-gate', 'gate:body'); line(s, 400, 115, 400, 170);
  const repeat = scalar(f, 'duplicate', 'equal'); path(s, repeat === true ? 'M375 137 L425 137' : 'M378 148 L422 123', repeat === true ? 'fd-stop' : 'fd-flow', 'gate:arm');
  label(s, 400, 196, repeat === true ? 'repeat observed' : repeat === false ? 'different so far' : 'Look for a repeated value', 'fd-small');
  const seen = arr(f, 'seen', 'distinct');
  if (seen) ledger(s, seen, 237, 'gate:seen', 'Values already seen');
  else if (typeof repeat === 'boolean' && activeIndices(f, name).length === 2) {
    const [a,b] = activeIndices(f,name);
    label(s, 400, 235, `${values[a]} ${repeat ? '=' : '≠'} ${values[b]}`, 'fd-accent');
  }
  notes(host, [['Input count', scalar(f, 'inputLength')], ['Unique values', scalar(f, 'setSize')]], name === 'sorted' ? 'After sorting, any two equal values sit next to each other. Compare neighbors.' : seen ? 'A repeated value closes the gate. Each new value joins the set for future checks.' : 'Two different positions with the same value are enough to prove a duplicate.');
}

function anagramBalance(host, f, input) {
  const s = board(host, 'Two word trays balance recorded character counts', 285);
  rail(s, arr(f, 's') || [...(input.s || '')], 48, 'anagram:first', activeIndices(f, 's'));
  rail(s, arr(f, 't') || [...(input.t || '')], 234, 'anagram:second', activeIndices(f, 't'));
  const balances = arr(f, 'balances'), alphabet = arr(f, 'alphabet'); const entries = balances ? balances.map((n, i) => [alphabet?.[i] ?? i, n]) : Object.entries(f.vars?.balance || {});
  line(s, 130, 141, 670, 141, 'fd-axis');
  entries.slice(0, 14).forEach(([char, value], i) => { const x = 160 + i * 480 / Math.max(1, Math.min(14, entries.length) - 1), h = Math.min(47, Math.abs(Number(value)) * 9); rect(s, x - 11, value >= 0 ? 141 - h : 141, 22, h, value >= 0 ? 'fd-positive' : 'fd-negative', `balance:${char}`, value); label(s, x, 202, `${char}: ${value}`, 'fd-small'); });
  if (!entries.length) label(s, 400, 146, 'Do the letters match?', 'fd-muted');
  notes(host, [['Current character', scalar(f, 'character')], ['Current comparison', scalar(f, 'equal')]], entries.length ? 'Add one per letter from the first word and subtract one from the second. Matching letters cancel all the way to zero.' : 'Anagrams contain the same letters in the same amounts. After sorting, each position should match.');
}

// A long input can have two active positions very far apart. Keep both
// visible and fill the remaining seats with their nearest neighbors.
function pairPositions(length, capacity, active) {
  const all = Array.from({ length }, (_, i) => i);
  if (length <= capacity) return all;
  const nearby = index => Math.min(...active.map(i => Math.abs(index - i)));
  if (active.length) all.sort((a,b) => nearby(a) - nearby(b));
  return all.slice(0,capacity).sort((a,b) => a-b);
}

function complementPartners(host, f, input, context) {
  const sorted = arr(f, 'sortedValues');
  const values = sorted || arr(f, 'nums') || input.nums || [];
  const original = arr(f, 'originalIndices') || values.map((_, index) => index);
  const p = f.pointers?.[sorted ? 'sortedValues' : 'nums'] || {};
  const i = p.i ?? p.left, j = p.j ?? p.right;
  const active = [i,j].filter(index => Number.isInteger(index) && index >= 0 && index < values.length);
  const method = context.approachId, sorting = method === 'sorting' || !!sorted;
  const table = f.vars?.indices, twoPass = method === 'two-pass-map' || own(f.vars, 'found');
  const mapping = twoPass || method === 'one-pass-map' || !!table;
  const same = Number.isInteger(i) && i === j;
  const storing = mapping && Number.isInteger(i) && (twoPass
    ? !own(f.vars, 'found') && !own(f.vars, 'complement')
    : table?.[values[i]] === i);
  const looking = !storing && own(f.vars, 'complement') && Number.isInteger(i);
  const hasPair = Number.isInteger(i) && Number.isInteger(j) && !same;
  const hit = hasPair && (looking || f.vars?.sum === input.target);
  const target = input.target;
  const fmtTerm = n => n < 0 ? `(${n})` : String(n);
  let equation = mapping ? `${target} − ? = ?` : `? + ? = ${target}`;
  let status = 'Two distinct indices';
  let hint = 'Fix one index and try every position to its right. Each pair gets one turn.';
  if (sorting) {
    status = 'Sort with original indices';
    hint = 'Follow the original indices below the tiles as the values move into sorted order.';
  }
  if (mapping) {
    status = twoPass ? 'Build the index first' : 'Look up before saving';
    hint = twoPass ? 'Store the last index of every value. Then look for each missing partner.'
      : 'Subtract the current value from the target. Search earlier entries for the missing partner.';
  }
  if (storing) {
    equation = `${values[i]}  →  index ${i}`;
    status = twoPass ? 'Pass 1 · save the index' : 'Save for a later lookup';
    hint = twoPass ? 'If a value appears again, its newest index replaces the previous one.'
      : 'The lookup came up empty. A later value can now use this position.';
  } else if (looking) {
    equation = `${target} − ${fmtTerm(values[i])} = ${f.vars.complement}`;
    status = same ? 'Same index · skip' : hit ? `Partner at index ${j}` : 'No partner here';
    hint = same ? `Index ${i} would be used twice. We need a different position with that value.`
      : hit ? `${values[i]} + ${fmtTerm(values[j])} = ${target}. Return the two positions, ${Math.min(i,j)} and ${Math.max(i,j)}.`
      : twoPass ? 'This complement is absent. Move to the next starting index.'
      : 'No earlier position supplies this complement. The current value can help a later one.';
  } else if (hasPair && finite(f.vars?.sum)) {
    const sum = f.vars.sum;
    equation = `${values[i]} + ${fmtTerm(values[j])} = ${sum}`;
    status = hit ? `Matches target ${target}` : `${sum < target ? 'Below' : 'Above'} target ${target}`;
    hint = hit ? `The highlighted values add up. Their original indices are ${original[i]} and ${original[j]}.`
      : !sorting ? 'This pair misses the target. The next comparison tries a different pair.'
      : sum < target ? 'The sum is too small. Move the left pointer right to increase the smaller value.'
      : 'The sum is too large. Move the right pointer left to decrease the larger value.';
  }
  if (values.length < 2) hint = 'Fewer than two positions are available. A single index cannot form a pair with itself.';
  if ((f.result ?? f.vars?.answer)?.length === 0) {
    status = 'No valid pair';
    hint = 'The search is complete. No two different positions add up to the target.';
  }

  host.setAttribute('class', `${host.className || ''} foundation-scene`);
  const w = Math.max(228, Math.min(660, (context.width || 580) - 12)), center = w / 2;
  const svg = shape('svg', { class: 'fd-pair', role:'img', viewBox:`0 0 ${w} 180`,
    'aria-label':`Target ${target}. ${equation}. ${status}.` });
  host.append(svg);
  const cell = Math.max(48, Math.max(0,...values.map(v => String(v).length)) * 8 + 18);
  const shown = pairPositions(values.length, Math.max(2,Math.floor(w / cell)), active);
  const gap = Math.min(cell + 16, w / Math.max(1,shown.length));
  const xAt = index => center + (index - (shown.length - 1) / 2) * gap;
  if (!values.length) label(svg,center,56,'Empty input','fd-pair-index');
  shown.forEach((pos, index) => {
    const x = xAt(index), id = original[pos], itemWidth = Math.min(gap-9,cell);
    const color = pos === i ? ' fd-pair-first' : pos === j ? ' fd-pair-second' : '';
    const group = mark(shape('g', {class:'fd-pair-item'+color, 'data-original':id}),
      `partner:item:${id}`, 'node', values[pos]);
    group.append(shape('rect',{x:x-itemWidth/2,y:25,width:itemWidth,height:53,rx:9}));
    label(group,x,47,values[pos],'fd-pair-number');
    label(group,x,66,`#${id}`,'fd-pair-index');
    svg.append(group);
    if (index && pos > shown[index-1]+1) label(svg,x-gap/2,56,'⋮','fd-pair-index');
    if (!color) return;
    const first = pos === i;
    const tag = same ? 'i = j' : sorting ? (first ? 'L' : 'R') : first ? 'i' : 'j';
    mark(label(svg,x,17,tag,'fd-pair-pointer'+color),`partner:pointer:${first?'i':'j'}`,'pointer',tag);
    const meet = center + (hasPair ? (pos === Math.min(i, j) ? -35 : 35) : 0);
    path(svg,`M${x} 78 C${x} 96 ${meet} 86 ${meet} 105`, 'fd-flow'+color, `partner:wire:${id}`);
  });
  const plateWidth = Math.min(w-10,292);
  rect(svg,center-plateWidth/2,104,plateWidth,68,'fd-equation-box'+(hit?' is-match':''),'partner:plate',status);
  const formula = mark(label(svg,center,133,equation,'fd-pair-formula'), 'partner:equation','value',equation);
  if (equation.length*10 > plateWidth-20) {
    formula.setAttribute('textLength',plateWidth-20);
    formula.setAttribute('lengthAdjust','spacingAndGlyphs');
  }
  mark(label(svg,center,156,status,'fd-pair-status'), 'partner:status','value',status);
  if (shown.length < values.length) host.append(node('p','fd-focus-note',`Showing ${shown.length} of ${values.length} values. # marks the original index.`));
  if (mapping) {
    const ledger = node('div','fd-index-map');
    ledger.append(node('small','',`Target ${target} · Value → index`));
    const entries = Object.entries(table || {}).sort((a,b) => a[1]-b[1]);
    if (!entries.length) ledger.append(node('span','fd-map-empty',looking && twoPass ? 'Lookup pass' : 'Empty'));
    for (const [value, position] of entries) {
      const match = looking && Number(value) === f.vars.complement;
      const cls = match ? (same ? ' is-self' : ' is-hit') : storing && position === i ? ' is-new' : '';
      const entry = node('span','fd-map-item' + cls,`${value} → ${position}`);
      ledger.append(mark(entry,`partner:map:${value}`,'cell',position));
    }
    host.append(ledger);
  }
  notes(host,[],hint);
}

function anagramMail(host, f, input) {
  const s = board(host, 'Words enter signature mailboxes only when assigned', 300), words = arr(f, 'words') || input.strs || [];
  rail(s, words, 46, 'mail:words', activeIndices(f, 'words'), { cap: 9 });
  const groups = Object.entries(f.vars?.groups || {});
  if (!groups.length) { path(s, 'M260 172 L260 125 L400 90 L540 125 L540 172 Z', 'fd-mail-outline'); label(s, 400, 151, 'mailboxes not assigned yet', 'fd-muted'); }
  groups.slice(0, 6).forEach(([signature, group], i) => { const x = 48 + i * 119; rect(s, x, 123, 108, 126, 'fd-mailbox', `mailbox:${signature}`); path(s, `M${x} 143 L${x + 54} 174 L${x + 108} 143`, 'fd-line'); label(s, x + 54, 115, short(signature, 14), 'fd-small'); (Array.isArray(group) ? group : []).slice(0, 4).forEach((word, j) => label(s, x + 54, 190 + j * 17, word, 'fd-small')); });
  notes(host, [['Current signature', scalar(f, 'key')], ['Word being filed', scalar(f, 'word')]], 'Words with exactly the same letters and counts get the same signature. Put them in one mailbox.');
}

function frequencyPodium(host, f, input) {
  const s = board(host, 'Recorded frequencies compete for a limited winner platform', 275); let entries = Object.entries(f.vars?.frequencies || {});
  if (arr(f, 'heapValues')) entries = arr(f, 'heapValues').map((value, i) => [value, arr(f, 'heapCounts')?.[i] ?? 0]);
  if (Array.isArray(f.vars?.buckets)) entries = f.vars.buckets.flatMap((bucket, count) => (Array.isArray(bucket) ? bucket : []).map(v => [v, count]));
  if (!entries.length && own(f.vars, 'count')) entries = [[f.vars.value, f.vars.count]];
  const max = Math.max(1, ...entries.map(([, count]) => Number(count) || 0));
  line(s, 75, 154, 725, 154, 'fd-axis');
  entries.slice(0, 18).forEach(([value, count], i) => { const gap = 650 / Math.max(1, Math.min(entries.length, 18)), x = 75 + gap * (i + .5), h = count / max * 105; rect(s, x - Math.min(18, gap * .35), 154 - h, Math.min(36, gap * .7), h, 'fd-frequency', `frequency:${value}`, count); label(s, x, 175, value, 'fd-small'); label(s, x, 143 - h, count, 'fd-small'); });
  if (!entries.length) {
    label(s, 400, 39, 'How often does each value appear?', 'fd-muted');
    rail(s,input.nums,91,'frequency:source',[],{indices:false});
  }
  rect(s, 190, 205, 420, 49, 'fd-podium'); label(s, 400, 196, `${input.k} winner slot${input.k === 1 ? '' : 's'}`, 'fd-small');
  rail(s, arr(f, 'answer') || [], 231, 'podium:winner', [], { indices: false, cap: 8 });
  notes(host, [['Current frequency bucket', scalar(f, 'frequency')], ['Candidate removed', scalar(f, 'removed')]], 'Each bar shows a count. The podium has room for the k values with the highest counts.');
}

function productConveyor(host, f, input) {
  const values = arr(f, 'nums') || input.nums || [], span = railSpan(values.length), s = board(host, 'Multiply around the excluded position', 305, span), p = f.pointers?.nums || {};
  const points = rail(s, values, 62, 'product:input', [p.i, p.j, p.excluded]);
  if (points[p.excluded]) { const q = points[p.excluded]; line(s, q.x - 20, 40, q.x + 20, 83, 'fd-stop'); }
  path(s, `M${420-span/2} 119 L350 119 M450 119 L${380+span/2} 119`, 'fd-flow'); rect(s, 356, 95, 88, 48, 'fd-machine'); label(s, 400, 125, '×');
  ledger(s, arr(f, 'prefix') || (own(f.vars, 'leftProduct') ? [f.vars.leftProduct] : []), 172, 'product:prefix', 'Products to the left');
  ledger(s, arr(f, 'suffix') || (own(f.vars, 'rightProduct') ? [f.vars.rightProduct] : []), 250, 'product:suffix', 'Products to the right');
  const working = arr(f, 'answer'); if (working) { const e = node('div', 'fd-output-rail'); e.append(node('small', '', 'Output so far'), node('span', '', working.map(fmt).join(' · '))); host.append(e); }
  notes(host, [['Current multiplication', scalar(f, 'product')], ['Zeroes', scalar(f, 'zeros')]], 'For each position, skip its own value and multiply all the others. An empty side contributes 1.');
}

function sudokuBoard(host, f, input) {
  const b = Array.isArray(f.matrix) ? f.matrix : input.board; if (!Array.isArray(b)) return;
  const s = board(host, 'Check the highlighted row, column and box', 355, 340), size = 34, ox = 247, oy = 30;
  let r = scalar(f, 'row'), c = scalar(f, 'column'); const unit = scalar(f, 'unit'), kind = scalar(f, 'kind');
  for (let row = 0; row < Math.min(9, b.length); row++) for (let col = 0; col < Math.min(9, b[row]?.length || 0); col++) {
    const sameBox = Number.isInteger(r) && Number.isInteger(c) && Math.floor(row / 3) === Math.floor(r / 3) && Math.floor(col / 3) === Math.floor(c / 3);
    const selected = row === r || col === c || sameBox || kind === 'row' && row === unit || kind === 'column' && col === unit || kind === 'box' && Math.floor(row / 3) * 3 + Math.floor(col / 3) === unit;
    const x = ox + col * size, y = oy + row * size; rect(s, x, y, size - 2, size - 2, selected ? 'fd-sudoku-lit' : 'fd-sudoku-cell', `sudoku:${row}:${col}`, b[row][col]); if (b[row][col] !== '.') label(s, x + 16, y + 22, b[row][col]);
  }
  for (let i = 0; i <= 9; i += 3) { line(s, ox + i * size - 2, oy - 2, ox + i * size - 2, oy + 9 * size - 2, 'fd-grid-major'); line(s, ox - 2, oy + i * size - 2, ox + 9 * size - 2, oy + i * size - 2, 'fd-grid-major'); }
  notes(host, [['Digit checked', scalar(f, 'digit')], ['Duplicate observed', scalar(f, 'duplicate')], ['Unit valid', scalar(f, 'valid')], ['Bit being tested', scalar(f, 'bit')]], 'Each digit may appear once per row, column and 3 × 3 box. Skip empty cells.');
}

function codecParcels(host, f, input) {
  const s = board(host, 'Payload parcels cross an explicit length boundary', 270), words = arr(f, 'strings') || input.strs || [];
  words.slice(0, 9).forEach((word, i) => { const x = 55 + i * 78; rect(s, x, 30, 68, 54, 'fd-parcel', `parcel:${i}`, word); path(s, `M${x} 45 L${x + 34} 62 L${x + 68} 45`, 'fd-line'); label(s, x + 34, 78, word === '' ? 'empty' : word, 'fd-small'); });
  const encoded = scalar(f, 'encoded'), lengths = arr(f, 'lengths');
  rect(s, 60, 116, 680, 51, 'fd-tape'); label(s, 80, 146, encoded === undefined ? 'Encoded tape has not been written yet' : short(encoded, 78), 'fd-small', 'start');
  if (finite(f.vars?.cursor) && typeof encoded === 'string') { const x = 70 + Math.min(1, f.vars.cursor / Math.max(1, encoded.length)) * 660; line(s, x, 108, x, 176, 'fd-flow', 'codec:cursor'); }
  if (lengths) label(s, 400, 103, `Recorded header: ${lengths.join(', ')}`, 'fd-small');
  rail(s, arr(f, 'decoded') || [], 223, 'codec:decoded', [], { indices: false, cap: 9 });
  notes(host, [['Decoder cursor', scalar(f, 'cursor')], ['Payload units consumed', scalar(f, 'length')]], 'Read the length first. Then take exactly that many characters, even if the text contains a delimiter.');
}

function consecutiveBridge(host, f, input) {
  const values = arr(f, 'sorted', 'nums') || input.nums || [], s = board(host, 'Number-line islands connect only along the currently explored run', 255), lo = Math.min(0, ...values), hi = Math.max(1, ...values), x = value => 75 + (value - lo) / Math.max(1, hi - lo) * 650;
  line(s, 65, 115, 735, 115, 'fd-axis'); values.slice(0, 40).forEach((value, i) => { const cy = 97 - i % 3 * 21; line(s, x(value), cy, x(value), 115, 'fd-muted-line'); const dot = shape('circle', { cx: x(value), cy, r: 7, class: 'fd-number-island' }); mark(dot, `integer-island:${i}`, 'node', value); s.append(dot); label(s, x(value), cy - 12, value, 'fd-small'); });
  const run = arr(f, 'run'); if (run?.length) { path(s, `M${x(run[0])} 140 L${x(run.at(-1))} 140`, 'fd-bridge', 'consecutive:bridge'); label(s, 400, 178, `Explored run: ${run.join(' → ')}`, 'fd-small'); }
  else if (own(f.vars, 'current')) { const current = x(f.vars.current); pointer(s, { x: current, y: 115 }, 'search', 'consecutive:walker', 41); }
  const boundaries = f.vars?.boundaryLengths; if (boundaries) label(s, 400, 217, `Stored endpoint lengths: ${short(boundaries, 83)}`, 'fd-small');
  notes(host, [['Run start', scalar(f, 'start')], ['Current run length', scalar(f, 'length')], ['Best run proved', scalar(f, 'best')]], 'A run connects consecutive integers. Repeats leave its length unchanged, and a missing integer breaks the run.');
}

function mirrorCharacters(host, f, input) {
  const chars = arr(f, 'characters') || [...(input.s || '')], p = f.pointers?.characters || {}, s = board(host, 'Characters face each other across a comparison mirror', 245, railSpan(chars.length)), points = rail(s, chars, 89, 'mirror:source', [p.left, p.right, p.i], { cap: 22 });
  line(s, 400, 18, 400, 172, 'fd-mirror');
  if (points[p.left] && points[p.right]) path(s, `M${points[p.left].x} 65 Q400 -4 ${points[p.right].x} 65`, 'fd-flow', 'mirror:comparison');
  const reversed = arr(f, 'reversed'); if (reversed) rail(s, reversed, 197, 'mirror:reversed', [], { cap: 22 });
  notes(host, [['Current endpoints agree', scalar(f, 'equal')]], 'Ignore punctuation and case. One mismatched pair of letters or digits rules out a palindrome.');
}

function sortedPairBalance(host, f, input) {
  const p = f.pointers?.numbers || {}, values = arr(f, 'numbers') || input.numbers || [], left = p.i ?? p.left, right = p.j ?? p.mid ?? p.right, s = board(host, 'Sorted endpoint weights meet at a target balance', 237, railSpan(values.length,420)), points = rail(s, values, 58, 'sorted-pair:value', [left, right]);
  path(s, 'M400 192 L382 226 L418 226 Z', 'fd-fulcrum'); line(s, 220, 174, 580, 174, 'fd-beam');
  for (const [index, panX, key] of [[left, 250, 'left'], [right, 550, 'right']]) { path(s, `M${panX - 40} 185 Q${panX} 232 ${panX + 40} 185`, 'fd-pan'); if (points[index]) { path(s, `M${points[index].x} 83 L${panX} 168`, 'fd-flow', `sorted-pair:wire:${key}`); label(s, panX, 201, values[index]); } }
  label(s, 400, 159, `target ${input.target}`, 'fd-small');
  notes(host, [['Tested sum', scalar(f, 'sum')], ['Complement sought', scalar(f, 'need')]], 'The values are sorted. A smaller left value lowers the sum, and a larger right value raises it. Return positions starting at 1.');
}

function tripleWorkbench(host, f, input) {
  const values = arr(f, 'sorted', 'nums') || input.nums || [], name = arr(f, 'sorted') ? 'sorted' : 'nums', p = f.pointers?.[name] || {}, indices = [p.i, p.j ?? p.left, p.k ?? p.right], s = board(host, 'Three selected values meet at a zero-sum triangle', 262, railSpan(values.length));
  rail(s, values, 47, 'triple:source', indices);
  const vertices = [[400, 116], [290, 212], [510, 212]]; path(s, 'M400 116 L290 212 L510 212 Z', 'fd-triangle');
  vertices.forEach(([x, y], i) => tile(s, x, y, Number.isInteger(indices[i]) && indices[i] < values.length ? values[indices[i]] : '?', `triple:vertex:${i}`, Number.isInteger(indices[i]), Number.isInteger(indices[i]) ? `index ${indices[i]}` : 'not selected'));
  label(s, 400, 187, own(f.vars, 'sum') ? `sum ${f.vars.sum}` : 'target 0', 'fd-small');
  notes(host, [['Third value needed', scalar(f, 'need')], ['Recorded matches', scalar(f, 'triples')]], 'Choose three different positions whose values add to zero. Reordering the same values gives the same triple.');
}

function windowStage(host, f, input, mode) {
  const isPermutation = mode === 'permutation', name = isPermutation ? 'text' : 'characters', chars = arr(f, name) || [...(isPermutation ? input.s2 || '' : input.s || '')], p = f.pointers?.[name] || {}, left = p.left, right = p.right, span = Math.max(380,Math.min(800,chars.length*53+32)), s = board(host, `${mode} window over the input`, 282,span), cap = 24,
    offset = Math.min(Math.max(0,chars.length-cap), Number.isInteger(right) ? Math.max(0,right-cap+1) : 0),
    shown = chars.slice(offset, offset+cap), gap = Math.min(29, 700 / Math.max(1, shown.length)), start = 400 - (shown.length - 1) * gap / 2;
  if (Number.isInteger(left) && Number.isInteger(right) && left <= right && left < offset+shown.length && right >= offset) rect(s, start + Math.max(0, left-offset) * gap - 14, 49, (Math.min(offset+shown.length - 1, right) - Math.max(offset, left) + 1) * gap, 68, `fd-glass fd-glass-${mode}`, `window:${mode}`, `${left}:${right}`);
  shown.forEach((char, index) => { const i = offset + index, x = start + index * gap, selected = Number.isInteger(left) && Number.isInteger(right) && i >= left && i <= right; const g = mark(shape('g', { class: selected ? 'fd-window-letter fd-active' : 'fd-window-letter' }), `window-letter:${i}`, 'cell', char); g.append(shape('text', { x, y: 87, 'text-anchor': 'middle', class: 'fd-text' }, char === ' ' ? '␣' : char), shape('text', { x, y: 106, 'text-anchor': 'middle', class: 'fd-small fd-text' }, i)); s.append(g); });
  if (chars.length > cap) label(s, 400, 139, `Indices ${offset}–${offset+shown.length-1} of ${chars.length} · window ${fmt(left)}…${fmt(right)}`, 'fd-small');
  const ledgerValues = f.vars?.counts || f.vars?.window || f.vars?.last || f.vars?.seen || {};
  ledger(s, ledgerValues, 188, `window:${mode}:counts`, mode === 'distinct' ? 'Characters seen so far' : mode === 'replace' ? 'Letter counts' : mode === 'permutation' ? 'Pattern counts' : 'Required counts');
  if (mode === 'replace') { path(s, 'M512 269 l26 -28 l7 8 l-26 28 Z', 'fd-brush'); label(s, 400, 267, `Replacement budget k = ${input.k}`, 'fd-small'); }
  if (mode === 'permutation' || mode === 'cover') { const target = isPermutation ? input.s1 : input.t; label(s, 400, 263, `${isPermutation ? 'Key pattern' : 'Required characters'}: ${short(target || 'empty', Math.floor(span/10)-20)}`, 'fd-accent'); }
  notes(host, [[mode === 'cover' ? 'Best window' : 'Best length', scalar(f, 'best')], ['Missing occurrences', scalar(f, 'missing')], ['Current replacement count', scalar(f, 'replacements')], ['Historical frequency bound', scalar(f, 'historicalPeak')], ['Matched kinds', scalar(f, 'matchedKinds')], ['Current window matches', scalar(f, 'match', 'valid')], ['Best start', scalar(f, 'bestLeft')], ['Best length so far', scalar(f, 'bestLength')]], { distinct: 'A repeated character breaks the window. Move the start past its earlier occurrence to make all characters unique again.', replace: 'Keep the most frequent letter and replace the others. A window fits if those replacements cost at most k.', permutation: 'A permutation changes order while preserving every character count. Compare a window the same length as the pattern.', cover: 'Cover every required character, including repeats. Then trim the left side while the window still covers them all.' }[mode]);
}
function distinctWindow(h, f, i) { windowStage(h, f, i, 'distinct'); }
function replacementWindow(h, f, i) { windowStage(h, f, i, 'replace'); }
function permutationWindow(h, f, i) { windowStage(h, f, i, 'permutation'); }
function coverWindow(h, f, i) { windowStage(h, f, i, 'cover'); }

function maximumSkyline(host, f, input) {
  const values = arr(f, 'nums') || input.nums || [], p = f.pointers?.nums || {}, right = p.right, left = p.left ?? (Number.isInteger(right) ? Math.max(0, right - input.k + 1) : null), span = railSpan(values.length), s = board(host, 'Find the tallest bar in each window', 295, span), cap = 32, n = Math.min(cap, values.length), gap = (span-40) / Math.max(1, n);
  const origin = 420-span/2, lo = Math.min(0,...values), hi = Math.max(0,...values);
  const scale = 138 / Math.max(1,hi-lo), baseline = 36 + hi*scale;
  line(s,origin,baseline,800-origin,baseline,'fd-axis');
  if (Number.isInteger(left) && Number.isInteger(right) && left < n) rect(s, origin + left * gap, 27, Math.max(0, Math.min(n, right + 1) - left) * gap, 155, 'fd-glass', 'max:viewport', `${left}:${right}`);
  values.slice(0, cap).forEach((v, i) => { const h = Math.abs(v) * scale, x = origin + i * gap; rect(s, x + 2, v >= 0 ? baseline - h : baseline, Math.max(2, gap - 4), h, i === p.maximum ? 'fd-maximum' : 'fd-skyline', `max:bar:${i}`, v); label(s, x + gap / 2, 201, v, 'fd-small'); });
  const candidates = arr(f, 'deque', 'heapValues', 'leftMax', 'rightMax'); if (candidates) ledger(s, candidates, 249, 'max:candidates', arr(f, 'deque') ? 'Deque candidates' : 'Working values');
  notes(host, [['Current maximum', scalar(f, 'maximum')], ['Current tree node', scalar(f, 'node')], ['Window maxima', arr(f, 'answer')]], 'The shaded region spans one window. Its highest value wins, even when all the numbers are negative.');
}

function minimumElevator(host, f) {
  const values = arr(f, 'values', 'valueMinimumPairs') || [], minima = arr(f, 'minima') || [], s = board(host, 'Stack values and their saved minima', 290, 350), shown = values.slice(-8), start = values.length - shown.length;
  rect(s, 253, 29, 294, 215, 'fd-stack-shaft');
  shown.forEach((value, j) => { const i = start + j, y = 224 - j * 24; rect(s, 273, y - 18, 148, 22, 'fd-stack-plate', `minimum:plate:${i}`, value); label(s, 347, y - 2, value, 'fd-small'); if (minima[i] !== undefined) { line(s, 424, y - 7, 480, y - 7, 'fd-muted-line'); rect(s, 480, y - 18, 60, 22, 'fd-saved-minimum', `minimum:saved:${i}`, minima[i]); label(s, 510, y - 2, minima[i], 'fd-small'); } });
  if (!shown.length) label(s, 400, 150, 'The stack is empty', 'fd-muted');
  label(s, 347, 272, arr(f, 'valueMinimumPairs') ? '[value, minimum]' : 'Stack values', 'fd-small'); if (minima.length) label(s, 510, 272, 'Minima', 'fd-small');
  notes(host, [['Scanned minimum so far', scalar(f, 'minimum')], ['Operation responses', arr(f, 'output')]], minima.length || arr(f, 'valueMinimumPairs') ? 'Save the smallest value so far with each push. Popping the top restores the previous minimum.' : 'The last value pushed sits on top. Finding the smallest value by scanning can take one comparison per entry.');
}

function postfixFurnace(host, f, input) {
  const s = board(host, 'Postfix operands enter a two-input arithmetic furnace', f.graph ? 460 + Math.ceil(Math.min(45, f.graph.nodes?.length || 0) / 14) * 69 : 300), tokens = arr(f, 'tokens') || input.tokens || [];
  rail(s, tokens, 43, 'rpn:tokens', activeIndices(f, 'tokens'), { cap: 18 });
  rect(s, 338, 112, 124, 79, 'fd-furnace'); path(s, 'M350 191 L367 158 L382 184 L403 152 L430 191', 'fd-flame');
  tile(s, 242, 137, scalar(f, 'left') ?? '?', 'furnace:left', own(f.vars, 'left')); tile(s, 558, 137, scalar(f, 'right') ?? '?', 'furnace:right', own(f.vars, 'right'));
  line(s, 270, 137, 332, 137, 'fd-flow'); line(s, 530, 137, 468, 137, 'fd-flow');
  const stack = arr(f, 'stack', 'calls'); if (stack) ledger(s, stack, 238, 'rpn:stack', arr(f, 'stack') ? 'Actual operand stack' : 'Current recursive calls');
  if (f.graph) { graphDrawing(s, f.graph, 'postfix:links', { y: 354 }); label(s, 400, 285, 'Live linked token identities · only recorded reconnections', 'fd-small'); }
  notes(host, [['Computed value', scalar(f, 'value', 'result')]], 'An operator uses the two most recent operands. Take the right operand first, especially for subtraction and division.');
}

function parenthesesSkyline(host, f, input) {
  const span = railSpan(input.n*2), s = board(host, 'Nesting depth as brackets open and close', 255, span), candidate = arr(f, 'prefix', 'candidate'), parts = candidate || (arr(f, 'inside') && arr(f, 'after') ? [...`(${arr(f, 'inside').join('')})${arr(f, 'after').join('')}`] : []); let balance = 0; const origin = 422-span/2, points = [`${origin},190`];
  parts.slice(0, 22).forEach((char, i) => { balance += char === '(' ? 1 : -1; const x = origin + (i + 1) * (span-44) / Math.max(1, input.n*2), y = 190 - balance * 23; points.push(`${x},${y}`); const dot = mark(shape('circle', { cx: x, cy: y, r: 5, class: balance < 0 ? 'fd-invalid-node' : 'fd-prefix-node' }), `bracket-prefix:${i}`, 'node', `${char}:${balance}`); s.append(dot); label(s, x, 231, char, ''); });
  line(s, origin, 190, 800-origin, 190, 'fd-axis'); s.append(mark(shape('polyline', { points: points.join(' '), class: 'fd-nesting-path' }), 'bracket:nesting-path', 'edge', points.join(' ')));
  if (!parts.length) label(s, 400, 152, 'Start at depth zero', 'fd-muted');
  notes(host, [['Pairs requested', input.n], ['Openings used', scalar(f, 'opens')], ['Closings used', scalar(f, 'closes')], ['Candidate accepted', scalar(f, 'valid')], ['Balanced strings produced', arr(f, 'answers')]], 'An opening climbs and a closing descends. A valid path stays at or above zero and ends at zero after n pairs.');
}

function histogramConstruction(host, f, input) {
  const values = arr(f, 'heights') || input.heights || [], span = railSpan(values.length), s = board(host, 'Measure a rectangle under the histogram', 265, span), n = Math.min(32, values.length), origin = 420-span/2, gap = (span-40) / Math.max(1, n), scale = 150 / Math.max(1, ...values), p = f.pointers?.heights || {}, i = p.i ?? p.index;
  values.slice(0, n).forEach((v, k) => { rect(s, origin + k * gap + 1, 195 - v * scale, Math.max(2, gap - 2), v * scale, 'fd-building', `histogram:bar:${k}`, v); label(s, origin + (k + .5) * gap, 218, v, 'fd-small'); });
  let left = f.vars?.left ?? p.left, right = f.vars?.rightExclusive !== undefined ? f.vars.rightExclusive - 1 : p.right, height = f.vars?.minimum ?? f.vars?.height;
  const lb = arr(f, 'left'), rb = arr(f, 'right'); if (Number.isInteger(i) && lb && rb && lb[i] !== undefined && rb[i] !== undefined) { left = lb[i] + 1; right = rb[i] - 1; height = values[i]; }
  if (finite(f.vars?.area) && Number.isInteger(left) && Number.isInteger(right) && right >= left && left < n) { if (!finite(height) && right >= left) height = f.vars.area / (right - left + 1); if (finite(height)) rect(s, origin + left * gap, 195 - height * scale, Math.max(0, Math.min(n, right + 1) - left) * gap, height * scale, 'fd-survey', 'histogram:rectangle', `${left}:${right}:${height}`); }
  if (Number.isInteger(i) && i < n) pointer(s, { x: origin + (i + .5) * gap, y: 240 }, 'inspect', 'histogram:surveyor', 8);
  notes(host, [['Candidate area measured', scalar(f, 'area')], ['Best area proved', scalar(f, 'best')], ['Current minimum', scalar(f, 'minimum')]], 'The shortest bar limits a rectangle’s height. Multiply that height by the number of bars it spans.');
}

function searchShutters(host, f, input) {
  const values = arr(f, 'nums') || input.nums || [], p = f.pointers?.nums || {}, left = p.left ?? p.low, right = p.right ?? (p.rightExclusive !== undefined ? p.rightExclusive - 1 : p.highExclusive !== undefined ? p.highExclusive - 1 : undefined), middle = p.mid ?? p.middle ?? p.i, s = board(host, 'Search the remaining candidate interval', 167, railSpan(values.length)), points = rail(s, values, 108, 'search:value', [middle], { cap: 18 });
  if (Number.isInteger(left) && Number.isInteger(right)) points.forEach((q, i) => { if (i < left || i > right) rect(s, q.x - q.width/2 - 1, 77, q.width + 2, 64, 'fd-shutter', `search:shutter:${i}`, true); });
  if (points[middle]) pointer(s, points[middle], 'probe', 'search:probe', -40);
  label(s, 400, 33, `Find ${input.target}`, 'fd-accent');
  notes(host, [['Leftmost index', left], ['Rightmost index', right], ['Returned insertion candidate', scalar(f, 'index')]], Number.isInteger(left) && Number.isInteger(right) ? 'Shaded positions have been ruled out. Compare the probe to the target to decide which half to keep.' : 'Compare the highlighted value with the target. Return its index if the values match.');
}

function matrixShelves(host, f, input) {
  const m = input.matrix || [], rows = Math.min(12, m.length), cols = Math.min(12, m[0]?.length || 0), s = board(host, 'Translate a position into a row and column', 78+Math.min(280,rows*39), Math.max(370,cols*48+32)), w = Math.min(48, 650 / Math.max(1, cols)), h = Math.min(39, 280 / Math.max(1, rows)), ox = 400 - cols * w / 2, p = f.pointers?.flattened || {}, flatIndex = p.mid ?? p.i ?? p.cell;
  const r = f.vars?.row ?? (Number.isInteger(flatIndex) && cols ? Math.floor(flatIndex / cols) : null), c = f.vars?.col ?? (Number.isInteger(flatIndex) && cols ? flatIndex % cols : null);
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) { rect(s, ox + col * w, 33 + row * h, w - 3, h - 3, row === r && col === c ? 'fd-shelf-current' : 'fd-shelf-cell', `matrix-shelf:${row}:${col}`, m[row][col]); label(s, ox + col * w + (w - 3) / 2, 33 + row * h + h * .64, m[row][col], 'fd-small'); }
  label(s, 400, 59 + rows*h, `target ${input.target} · row ${fmt(r)} / column ${fmt(c)}`, 'fd-small');
  notes(host, [['Row search top', scalar(f, 'top')], ['Row search bottom', scalar(f, 'bottom')]], 'Rows run left to right. Divide a flat index by the column count for the row and use the remainder for the column.');
}

function rotatedTerrain(host, f, input) {
  const values = arr(f, 'nums') || input.nums || [], span = railSpan(values.length,390), s = board(host, 'Look for the drop between sorted runs', 265, span), n = Math.min(values.length, 28), gap = (span-50) / Math.max(1, n), min = Math.min(0, ...values), max = Math.max(1, ...values), p = f.pointers?.nums || {};
  const points = values.slice(0, n).map((v, i) => ({ x: 425 - span/2 + (i + .5) * gap, y: 181 - (v - min) / Math.max(1, max - min) * 105 }));
  if (points.length) s.append(shape('polyline', { points: points.map(q => `${q.x},${q.y}`).join(' '), class: 'fd-ridge' }));
  points.forEach((q, i) => { const dot = mark(shape('circle', { cx: q.x, cy: q.y, r: 7, class: 'fd-ridge-stone' }), `ridge:${i}`, 'node', values[i]); s.append(dot); label(s, q.x, q.y - 13, values[i], 'fd-small'); label(s, q.x, 247, i, 'fd-small'); });
  for (const name of ['left', 'mid', 'right', 'i']) if (points[p[name]]) pointer(s, points[p[name]], name, `ridge:scout:${name}`, name === 'mid' || name === 'i' ? -33 : 32);
  notes(host, [['Minimum observed', scalar(f, 'minimum', 'best')]], 'Look for the drop in the sorted values. The smallest value follows the drop, or comes first if the array is already sorted.');
}

function rotatedCompass(host, f, input) {
  const values = arr(f, 'nums') || input.nums || [], rx = values.length > 10 ? 279 : 162, s = board(host, 'A circular index compass preserves the supplied rotation', 285, rx*2+85), p = f.pointers?.nums || {}, n = Math.min(24, values.length), points = [];
  s.append(shape('ellipse', { cx: 400, cy: 142, rx, ry: 92, class: 'fd-compass-track' }));
  values.slice(0, n).forEach((value, i) => { const angle = i * 2 * Math.PI / Math.max(1, n) - Math.PI / 2, x = 400 + Math.cos(angle) * rx, y = 142 + Math.sin(angle) * 92; points.push({ x, y }); tile(s, x, y, value, `compass:value:${i}`, [p.left, p.mid, p.right, p.i].includes(i), i, 'fd-mini'); });
  label(s, 400, 139, `find ${input.target}`); label(s, 400, 162, own(f.vars, 'mapped') ? `virtual value ${fmt(f.vars.mapped)}` : 'Original indices', 'fd-small');
  if (points[p.mid]) { const q = points[p.mid], dx=q.x-400,dy=q.y-142; path(s, `M${400+dx*.36} ${142+dy*.36} L${q.x-dx*.23} ${q.y-dy*.23}`, 'fd-flow', 'compass:needle'); }
  notes(host, [['Pivot index', scalar(f, 'pivot')], ['Target belongs to high region', scalar(f, 'targetHigh')]], 'The numbers wrap around a pivot. Follow their original indices as you search for the target.');
}

function versionArchive(host, f) {
  const s = board(host, 'Only stored versions occupy the timeline archive', 275), times = arr(f, 'timestamps') || [], values = arr(f, 'values') || [], query = scalar(f, 'queryTime'), p = f.pointers?.timestamps || {}, max = Math.max(1, ...times, finite(query) ? query : 0), x = t => 90 + t / max * 620;
  line(s, 78, 175, 724, 175, 'fd-axis');
  times.slice(0, 30).forEach((time, i) => { const at = x(time), y = 110 - i % 2 * 48; line(s, at, y + 18, at, 175, 'fd-muted-line'); tile(s, at, y, values[i], `version:${time}`, [p.mid, p.i, scalar(f, 'candidate')].includes(i), `t=${time}`); });
  if (f.graph) graphDrawing(s, f.graph, 'version-tree', { mode: 'tree', y: 53, height: 130 });
  if (finite(query)) { const at = x(query); line(s, at, 35, at, 203, 'fd-query', 'version:query'); label(s, at, 226, `query ${query}`, 'fd-small'); }
  if (!times.length && !f.graph) label(s, 400, 120, 'No version is recorded for this frame', 'fd-muted');
  notes(host, [['Current key', scalar(f, 'key')], ['Eligible version candidate', scalar(f, 'candidate')], ['Value returned', scalar(f, 'value')]], 'For the requested key, choose its latest version at or before the query time. Return an empty string if none qualifies.');
}

function medianPartition(host, f, input) {
  const first = arr(f, 'A', 'nums1') || input.nums1 || [], second = arr(f, 'B', 'nums2') || input.nums2 || [], firstName = arr(f, 'A') ? 'A' : 'nums1', secondName = arr(f, 'B') ? 'B' : 'nums2', s = board(host, 'Two sorted trays meet at the currently tested median partition', 305);
  const pointsA = rail(s, first, 65, 'median-tray:A', activeIndices(f, firstName)), pointsB = rail(s, second, 145, 'median-tray:B', activeIndices(f, secondName));
  for (const [name, points, y] of [[firstName, pointsA, 65], [secondName, pointsB, 145]]) { const cut = ptr(f, name, 'partition'); if (cut !== null) { const x = points[cut]?.x - 27 || (points.length ? points.at(-1).x + 27 : 400); line(s, x, y - 30, x, y + 30, 'fd-partition-cut', `median:cut:${name}`); } }
  path(s, 'M385 259 L400 224 L415 259 Z', 'fd-fulcrum'); line(s, 250, 221, 550, 221, 'fd-beam');
  const work = arr(f, 'merged', 'combined'); if (work) rail(s, work, 224, 'median:working', [], { indices: false, cap: 12 });
  notes(host, [['Left A boundary', scalar(f, 'leftA')], ['Right A boundary', scalar(f, 'rightA')], ['Left B boundary', scalar(f, 'leftB')], ['Right B boundary', scalar(f, 'rightB')], ['Remaining rank', scalar(f, 'remainingK')], ['Median proved', scalar(f, 'median')]], 'Find the middle of both arrays combined. An even total needs the average of the two middle values.');
}

function graphDrawing(s, graph, key, { mode = 'rail', y = 90, height = 150, k = 1 } = {}) {
  const nodes = Array.isArray(graph?.nodes) ? graph.nodes.slice(0, 45) : [], edges = Array.isArray(graph?.edges) ? graph.edges : [], active = new Set((graph?.active || []).map(String)), positions = new Map();
  const groups = new Map();
  for (const n of nodes) { let group = 'main'; if (mode === 'copy') group = String(n.id).startsWith('c') ? 'copy' : 'original'; if (mode === 'addition') group = String(n.id).startsWith('a') ? 'first' : String(n.id).startsWith('b') ? 'second' : 'sum'; if (mode === 'merge') group = String(n.id).match(/^(?:l\d+|[ab])/)?.[0] || 'result'; if (!groups.has(group)) groups.set(group, []); groups.get(group).push(n); }
  const depths = new Map(); if (mode === 'tree') { const incoming = new Set(edges.map(edge => String(edge[1]))), roots = nodes.filter(n => !incoming.has(String(n.id))); const queue = roots.map(n => [String(n.id), 0]); for (let at = 0; at < queue.length && at < 100; at++) { const [id, depth] = queue[at]; if (depths.has(id)) continue; depths.set(id, depth); for (const [from, to] of edges) if (String(from) === id) queue.push([String(to), depth + 1]); } }
  let row = 0;
  for (const [group, members] of groups) { const cols = Math.min(14, members.length), gap = Math.min(51, 650 / Math.max(1, cols)), start = 400 - (cols - 1) * gap / 2; members.forEach((n, i) => { let x = start + i % 14 * gap, cy = y + row * 88 + Math.floor(i / 14) * 69; if (mode === 'circle') { const angle = i / Math.max(1, members.length) * 2 * Math.PI - Math.PI / 2; x = 400 + Math.cos(angle) * 275; cy = y + height / 2 + Math.sin(angle) * height / 2; } if (mode === 'tree') { x = 110 + i * 580 / Math.max(1, members.length - 1); cy = y + (depths.get(String(n.id)) || 0) * 44; } if (mode === 'weave') cy += i % 2 ? 60 : 0; positions.set(String(n.id), { x, y: cy, node: n }); }); if (groups.size > 1) label(s, 43, y + row * 88 + 5, group, 'fd-small', 'start'); row += Math.max(1, Math.ceil(members.length / 14)); }
  for (const [from, to] of edges) { const a = positions.get(String(from)), b = positions.get(String(to)); if (!a || !b) continue; let d; if (from === to) d = `M${a.x - 8} ${a.y - 19} C${a.x - 63} ${a.y - 80} ${a.x + 63} ${a.y - 80} ${a.x + 8} ${a.y - 19}`; else if (Math.abs(a.y - b.y) < 2 && Math.abs(a.x - b.x) < 70) d = `M${a.x + Math.sign(b.x - a.x) * 23} ${a.y} L${b.x - Math.sign(b.x - a.x) * 25} ${b.y}`; else d = `M${a.x} ${a.y - 20} Q${(a.x + b.x) / 2} ${Math.min(a.y, b.y) - 52} ${b.x} ${b.y - 23}`; const e = path(s, d, `fd-next-edge ${active.has(String(from)) ? 'fd-edge-active' : ''}`, `${key}:edge:${from}->${to}`); e.setAttribute('data-from', from); e.setAttribute('data-to', to); }
  for (const [id, p] of positions) { const e = tile(s, p.x, p.y, String(p.node.label ?? id).replace(/^[^:]+:\s*/, ''), `${key}:node:${id}`, active.has(id), id, String(id).startsWith('c') ? 'fd-copy-node' : ''); e.setAttribute('data-node-id', id); e.setAttribute('data-motion-role', 'node'); }
  return positions;
}

function suppliedGraph(input, mode) {
  const values = input.values || input.nums || [], nodes = values.map((value, i) => ({ id: `n${i}`, label: `n${i}: ${value}` }));
  // Showing original input links is allowed. We never create a mutated link here.
  const edges = nodes.slice(0, -1).map((_, i) => [`n${i}`, `n${i + 1}`]);
  if (mode === 'cycle' && Number.isInteger(input.pos) && input.pos >= 0 && nodes.length) edges.push([`n${nodes.length - 1}`, `n${input.pos}`]);
  return { nodes, edges, active: [] };
}

function linkedRail(host, f, input, context) {
  const id = context.problemId, mode = id === 'reorder-list' ? 'weave' : id === 'linked-list-cycle' ? 'circle' : id === 'merge-two-sorted-lists' || id === 'merge-k-sorted-lists' ? 'merge' : id === 'add-two-numbers' ? 'addition' : 'rail';
  let graph = f.graph;
  if (!graph) {
    if (input.list1 && input.list2) { const nodes = [], edges = []; for (const [prefix, values] of [['a', input.list1], ['b', input.list2]]) { values.forEach((value, i) => { nodes.push({ id: `${prefix}${i}`, label: `${prefix}${i}: ${value}` }); if (i) edges.push([`${prefix}${i - 1}`, `${prefix}${i}`]); }); } graph = { nodes, edges, active: [] }; }
    else if (Array.isArray(input.lists)) { const nodes = [], edges = []; input.lists.forEach((list, l) => list.forEach((value, i) => { nodes.push({ id: `l${l}n${i}`, label: `l${l}n${i}: ${value}` }); if (i) edges.push([`l${l}n${i - 1}`, `l${l}n${i}`]); })); graph = { nodes, edges, active: [] }; }
    else graph = suppliedGraph(input, id === 'linked-list-cycle' ? 'cycle' : mode);
  }
  const groupCount = mode === 'merge' ? Math.max(2, input.lists?.length || 2) : mode === 'addition' ? 3 : 1, extraRows = Math.max(0, Math.ceil(Math.min(45, graph.nodes?.length || 0) / 14) - groupCount), height = mode === 'circle' ? 325 : Math.max(245, 125 + (groupCount + extraRows) * 88), s = board(host, `Next links for ${id}`, height, mode === 'rail' || mode === 'weave' ? railSpan(graph.nodes?.length || 0,390) : 800), points = graphDrawing(s, graph, `linked:${id}`, { mode, y: mode === 'circle' ? 55 : 85, height: 170 });
  if (id === 'reverse-linked-list') { label(s, 400, height - 28, 'Arrow = next node', 'fd-small'); }
  if (id === 'reorder-list') line(s,Math.max(84,400-points.size*25),198,Math.min(716,400+points.size*25),198,'fd-weave-guide');
  if (id === 'remove-nth-node-from-end-of-list') { label(s, 400, height - 28, `Remove position ${input.n} from the end`, 'fd-small'); }
  if (id === 'reverse-nodes-in-k-group') { const all = [...points.values()]; for (let start = 0; start < all.length; start += Math.max(1, input.k || 1)) { const group = all.slice(start, start + input.k); if (group.length) { const first = group[0], last = group.at(-1); path(s, `M${first.x - 25} ${first.y + 51} L${first.x - 25} ${first.y + 58} L${last.x + 25} ${first.y + 58} L${last.x + 25} ${first.y + 51}`, 'fd-group-guide', `k-group:guide:${start}`); } } }
  if (id === 'linked-list-cycle') for (const name of ['slow', 'fast']) { const target = f.vars?.[name]; if (target !== undefined && points.has(String(target))) pointer(s, points.get(String(target)), name, `cycle:${name}`, name === 'slow' ? -37 : 49); }
  notes(host, [['Visible node preview', (graph.nodes?.length || 0) > 45 ? `45 of ${graph.nodes.length} identities` : undefined], ['Carry in current column', scalar(f, 'carry', 'carryIn')], ['Carry passed onward', scalar(f, 'carryOut')], ['Digit-column total', scalar(f, 'sum')], ['Gap steps established', scalar(f, 'step')], ['Position from tail', scalar(f, 'fromEnd')], ['Nodes counted', scalar(f, 'length', 'count')], ['Merge round', scalar(f, 'round')], ['Current list', scalar(f, 'listIndex')], ['Front heap', arr(f, 'heap')], ['Merged values recorded', arr(f, 'merged')]], {
    'reverse-linked-list': 'Save the next node before turning an arrow around. Otherwise you lose the rest of the list.',
    'merge-two-sorted-lists': 'Take the smaller head and advance just that list. When one list runs out, the remaining nodes are already sorted.',
    'reorder-list': 'Follow the links from the head. Alternate between the first and last remaining nodes until you reach the middle.',
    'remove-nth-node-from-end-of-list': 'Count from the tail, starting at 1. Link the previous node around the one to remove. If the head goes, its successor becomes the head.',
    'add-two-numbers': 'Each lane is a reversed-digit number. A sum node appears only after that column and carry are computed.',
    'linked-list-cycle': 'Follow the arrows. Revisiting the same node proves a cycle, even if other nodes have the same value.',
    'merge-k-sorted-lists': 'Each input list is sorted. Its smallest remaining value is at the front, so compare the heads to pick the next node.',
    'reverse-nodes-in-k-group': 'Reverse the links in groups of k. A shorter group at the end keeps its original order.'
  }[id]);
}

function randomCopy(host, f, input) {
  let graph = f.graph; if (!graph) { const pairs = input.nodes || []; graph = { nodes: pairs.map((pair, i) => ({ id: `o${i}`, label: `o${i}: ${pair[0]}` })), edges: pairs.slice(0, -1).map((_, i) => [`o${i}`, `o${i + 1}`]), active: [] }; }
  const s = board(host, 'Original and copied identities with independently recorded random pointers', 335), points = graphDrawing(s, graph, 'random-copy', { mode: 'copy', y: 90 });
  const links = typeof f.vars?.randomLinks === 'string' ? [...f.vars.randomLinks.matchAll(/([^,\s]+)\s*→\s*([^,\s]+)/g)].map(match => [match[1], match[2]]) : !f.graph ? (input.nodes || []).flatMap((pair, i) => pair[1] === null ? [] : [[`o${i}`, `o${pair[1]}`]]) : [];
  links.forEach(([from, to]) => { const a = points.get(from), b = points.get(to); if (!a || !b) return; const d = from === to ? `M${a.x - 8} ${a.y + 20} C${a.x - 47} ${a.y + 69} ${a.x + 47} ${a.y + 69} ${a.x + 8} ${a.y + 20}` : `M${a.x} ${a.y + 20} Q${(a.x + b.x) / 2} ${Math.max(a.y, b.y) + 57} ${b.x} ${b.y + 22}`; const edge = path(s, d, 'fd-random-edge', `random:${from}->${to}`); edge.setAttribute('data-from', from); edge.setAttribute('data-to', to); });
  label(s, 400, 313, 'solid: next pointer    ·    dotted teal: recorded random pointer', 'fd-small');
  notes(host, [['Visible node preview', (graph.nodes?.length || 0) > 45 ? `45 of ${graph.nodes.length} identities` : undefined]], 'A copy needs its own nodes. Both next and random links must point to copies, including links that loop back.');
}

function duplicateIndexMaze(host, f, input) {
  const s = board(host, 'Duplicate evidence follows value-index links or the current counting proof', 310);
  if (f.graph) graphDrawing(s, f.graph, 'duplicate-maze', { mode: 'circle', y: 42, height: 175 });
  else { const name = arr(f, 'marked') ? 'marked' : arr(f, 'sorted') ? 'sorted' : 'nums'; rail(s, arr(f, name) || input.nums || [], 90, 'duplicate-maze:values', activeIndices(f, name), { cap: 22 }); const counts = arr(f, 'counts', 'seen'); if (counts) ledger(s, counts, 202, 'duplicate-maze:ledger', 'Actual counting or seen-value evidence'); else if (own(f.vars, 'bit')) { label(s, 400, 190, `bit mask ${f.vars.bit}`, 'fd-accent'); label(s, 285, 226, `input ones: ${fmt(f.vars.actual)}`, 'fd-small'); label(s, 515, 226, `range ones: ${fmt(f.vars.expected)}`, 'fd-small'); } else if (own(f.vars, 'mid')) { line(s, 175, 199, 625, 199, 'fd-axis'); label(s, 400, 229, `Value domain [${f.vars.left}, ${f.vars.right}] · midpoint ${f.vars.mid}`, 'fd-small'); } }
  notes(host, [['Values counted below midpoint', scalar(f, 'count')], ['Repeat observed', scalar(f, 'repeated', 'equal')], ['Value being marked', scalar(f, 'value')]], 'There are n + 1 positions but only n possible values. At least one value repeats. As links, equal values point to the same destination.');
}

const wrap = render => (host, frame, input, context) => setup(host, frame, input, context, render);
export const definitions = [
  ['contains-duplicate', 'entry-gate', 'The repeat turnstile', 'An arriving value meets recorded membership', wrap(duplicateGate)],
  ['valid-anagram', 'letter-balance', 'The letter balance', 'Every letter adds or removes a measured unit', wrap(anagramBalance)],
  ['two-sum', 'complement-partners', 'Find a pair that adds up', 'The values add up to a target. Return their indices.', wrap(complementPartners)],
  ['group-anagrams', 'signature-mailboxes', 'Signature post office', 'Words are filed by a recorded character fingerprint', wrap(anagramMail)],
  ['top-k-frequent-elements', 'frequency-podium', 'The frequency finalists', 'Observed counts compete for k reserved places', wrap(frequencyPodium)],
  ['product-of-array-except-self', 'product-conveyor', 'The bypass conveyor', 'Multiplication travels around one excluded position', wrap(productConveyor)],
  ['valid-sudoku', 'sudoku-inspector', 'The Sudoku inspection lamp', 'One cell belongs to three independently checked units', wrap(sudokuBoard)],
  ['encode-and-decode-strings', 'payload-parcels', 'The self-describing parcel tape', 'Length boundaries keep payload punctuation safe', wrap(codecParcels)],
  ['longest-consecutive-sequence', 'integer-bridges', 'Bridge the integer islands', 'A recorded run joins adjacent number-line positions', wrap(consecutiveBridge)],
  ['valid-palindrome', 'comparison-mirror', 'The punctuation mirror', 'Current symmetric characters face one another', wrap(mirrorCharacters)],
  ['two-sum-ii-input-array-is-sorted', 'endpoint-balance', 'The sorted endpoint balance', 'Ordered weights guide a tested target pair', wrap(sortedPairBalance)],
  ['3sum', 'zero-sum-triangle', 'The zero-sum triangle', 'Three selected positions meet at one arithmetic center', wrap(tripleWorkbench)],
  ['longest-substring-without-repeating-characters', 'uniqueness-glass', 'A window with no repeats', 'A moving glass frame maintains a uniqueness ledger', wrap(distinctWindow)],
  ['longest-repeating-character-replacement', 'replacement-paint', 'The repainting allowance', 'The current window trades frequency against a paint budget', wrap(replacementWindow)],
  ['permutation-in-string', 'permutation-key', 'Fit the letter key', 'A fixed pattern tests current text-window inventory', wrap(permutationWindow)],
  ['minimum-window-substring', 'coverage-measure', 'The smallest coverage lens', 'Current missing occurrences control a tightening measurement', wrap(coverWindow)],
  ['sliding-window-maximum', 'maximum-observatory', 'The skyline observatory', 'A moving deck surveys recorded maximum candidates', wrap(maximumSkyline)],
  ['min-stack', 'minimum-elevator', 'The minimum elevator', 'Each stack depth can preserve its own earlier minimum', wrap(minimumElevator)],
  ['evaluate-reverse-polish-notation', 'postfix-furnace', 'The two-input arithmetic furnace', 'Operands are consumed only when their operator is reached', wrap(postfixFurnace)],
  ['generate-parentheses', 'nesting-skyline', 'Build a balanced bracket skyline', 'A recorded opening climbs and a closing descends', wrap(parenthesesSkyline)],
  ['largest-rectangle-in-histogram', 'histogram-surveyor', 'The histogram construction survey', 'A recorded rectangle spans only its current supporting bars', wrap(histogramConstruction)],
  ['binary-search', 'search-shutters', 'The narrowing search shutters', 'Recorded interval bounds hide the eliminated candidates', wrap(searchShutters)],
  ['search-a-2d-matrix', 'matrix-shelves', 'An address in the matrix shelves', 'The current flat probe becomes a row and column', wrap(matrixShelves)],
  ['find-minimum-in-rotated-sorted-array', 'rotated-ridge', 'Scouts on a rotated ridge', 'Current endpoint comparisons narrow the pivot region', wrap(rotatedTerrain)],
  ['search-in-rotated-sorted-array', 'rotated-compass', 'The rotated index compass', 'The target is searched without changing original index order', wrap(rotatedCompass)],
  ['time-based-key-value-store', 'version-archive', 'The timestamp archive', 'A query cursor searches only versions already stored', wrap(versionArchive)],
  ['median-of-two-sorted-arrays', 'median-partition', 'Meet at the median boundary', 'Two recorded cuts balance the left and right sorted trays', wrap(medianPartition)],
  ['reverse-linked-list', 'reversal-rail', 'Turn the chain arrows around', 'Node identities stay fixed while next links reverse', wrap(linkedRail)],
  ['merge-two-sorted-lists', 'two-river-merge', 'The two-list confluence', 'Smaller live front nodes join one recorded chain', wrap(linkedRail)],
  ['reorder-list', 'alternating-weave', 'The first-and-last weaving loom', 'Original alternating levels expose the changing weave links', wrap(linkedRail)],
  ['remove-nth-node-from-end-of-list', 'predecessor-bypass', 'Bridge around one node', 'A recorded predecessor bypass follows the chosen removal proof', wrap(linkedRail)],
  ['copy-list-with-random-pointer', 'identity-copy-lanes', 'An identity-safe copy studio', 'Fresh copied identities receive separately translated pointer links', wrap(randomCopy)],
  ['add-two-numbers', 'digit-column-addition', 'The reversed-digit adding lanes', 'Actual result nodes grow one computed column and carry at a time', wrap(linkedRail)],
  ['linked-list-cycle', 'cycle-race-track', 'Walk the actual pointer track', 'A circular layout reveals only the loop established by live arrows', wrap(linkedRail)],
  ['find-the-duplicate-number', 'duplicate-index-maze', 'The value-index evidence maze', 'Cycle links or recorded counts establish the repeated value', wrap(duplicateIndexMaze)],
  ['merge-k-sorted-lists', 'tributary-merge', 'The many-list river junction', 'Original tributaries join through actual heap and relinking decisions', wrap(linkedRail)],
  ['reverse-nodes-in-k-group', 'group-arrow-workshop', 'Reverse a complete group of arrows', 'Static group guides frame only the links actually reversed', wrap(linkedRail)]
];
