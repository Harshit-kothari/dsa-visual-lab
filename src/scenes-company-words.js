// All marks are projections of one trace snapshot. The same step can be
// entered through autoplay, a seek or a backward step with no hidden history.
function el(tag, cls, text) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}
function mark(node, key, role = 'cell', value = node.textContent) {
  node.dataset.motionKey = 'cw:' + key;
  node.dataset.motionRole = role;
  node.dataset.motionValue = String(value);
  return node;
}
function panel(host, cls) {
  const view = el('div', 'cw-view ' + cls);
  host.append(view);
  return view;
}
function note(view, text) {
  view.append(el('p', 'cw-note', text));
  return true;
}
function readout(view, label, value, key = 'readout') {
  const row = el('div', 'cw-readout');
  row.append(el('span', '', label), mark(el('strong', '', value), key, 'value'));
  view.append(row);
}
const done = frame => Object.hasOwn(frame, 'result');
const glyph = c => ({ ' ': '␣', '\t': '⇥', '\n': '↵', '\r': '␍' })[c] ?? c;
const literal = value => value === '' ? '∅' : value;
const arrow = key => mark(el('i', 'cw-arrow'), key, 'pointer');

function ruler(host, frame, input, context = {}) {
  if (!Array.isArray(input.strs)) return false;
  const view = panel(host, 'cw-prefix');
  const words = input.strs.map(word => [...word]);
  const vertical = context.approachId === 'vertical' || Number.isInteger(frame.vars?.column);
  const row = frame.pointers?.words?.current, column = frame.vars?.column;
  const prefix = done(frame) ? [...frame.result] : frame.arrays?.prefix ?? [];
  const trimming = !vertical && frame.line === 2 && !done(frame);
  // Slide a narrow viewport with the scanner on long inputs. Indices and
  // motion keys always refer to the original code-point positions.
  const count = Math.max(1, ...words.map(word => word.length));
  const size = Math.min(count, Math.max(5, Math.min(18, Math.floor(((context.width || 640) - 90) / 31))));
  const focus = column ?? Math.max(0, prefix.length - 1);
  const first = Math.max(0, Math.min(count - size, focus - Math.floor(size / 2)));
  const columns = Array.from({ length: size }, (_, j) => first + j);
  const grid = el('div', 'cw-grid');
  grid.style.setProperty('--cw-columns', String(size));
  grid.append(el('span', 'cw-index', first ? '…' : ''));
  for (const j of columns) grid.append(el('span', 'cw-index' + (j === column && !done(frame) ? ' cw-on' : ''), j));
  const measure = mark(el('div', 'cw-measure' + (trimming ? ' cw-trim' : '')), 'measure', 'window', prefix.length);
  measure.style.width = Math.max(0, Math.min(size, prefix.length - first)) * 100 / size + '%';
  const track = el('div', 'cw-track');
  track.append(measure);
  grid.append(el('span', 'cw-index', '↔'), track);
  words.forEach((word, index) => {
    const label = el('span', 'cw-index', index + 1);
    if (index === row && !done(frame)) label.append(arrow('word'));
    grid.append(label);
    for (const j of columns) {
      const current = index === row && j === column && !done(frame);
      const kept = j < prefix.length && (done(frame) || vertical || index < row || (index === row && !trimming));
      const cell = el('span', 'cw-letter' + (kept ? ' cw-kept' : '') + (j === column && !done(frame) ? ' cw-column' : ''));
      cell.textContent = glyph(word[j]) ?? (current || j === 0 ? '∅' : '');
      if (current) cell.append(mark(el('i', 'cw-scan'), 'scan', 'pointer'));
      grid.append(cell);
    }
  });
  if (words.length) view.append(grid);
  else view.append(el('div', 'cw-empty', 'No words to compare'));
  const shown = done(frame) || frame.arrays?.prefix ? literal(prefix.join('')) : '—';
  readout(view, done(frame) ? 'Shared prefix' : vertical ? 'Accepted prefix' : 'Candidate', shown);
  if (!words.length) return note(view, 'An empty list has no characters to share.');
  if (done(frame)) return note(view, 'The ruler covers the beginning shared by every row.');
  if (vertical) return note(view, column === undefined ? 'Compare the words in one column at a time.'
    : 'Check column ' + column + ' in word ' + (row + 1) + '. The ruler advances only after every word agrees.');
  return note(view, trimming ? 'One character came off the right end. Check the shorter candidate against this row again.'
    : row === undefined ? 'The first word supplies the initial ruler. Each later word can shorten it.'
    : 'The highlighted beginning fits every row checked so far.');
}

function repeatBoxes(host, frame, input) {
  if (typeof input.s !== 'string') return false;
  const view = panel(host, 'cw-decode'), arrays = frame.arrays || {};
  const pos = frame.pointers?.encoded?.current, saved = arrays.prefixes ?? arrays.contexts ?? [];
  const tape = el('div', 'cw-tape');
  for (const [i, c] of [...input.s].entries()) {
    const cell = el('span', 'cw-symbol' + (c === '[' || c === ']' ? ' cw-bracket' : '') + (i === pos ? ' cw-on' : ''), c);
    if (i === pos) cell.append(arrow('encoded'));
    tape.append(cell);
  }
  if (input.s) view.append(tape);
  const nest = el('div', 'cw-nest');
  let parent = nest;
  for (const [level, prefix] of saved.entries()) {
    const box = mark(el('div', 'cw-box'), 'level:' + level, 'node', prefix);
    const title = el('div', 'cw-box-label');
    title.append(el('small', '', 'Held text'), el('code', 'cw-held', literal(prefix)));
    const multiplier = arrays.counts?.[level];
    title.append(el('span', 'cw-count', multiplier === undefined ? 'Call ' + (level + 1) : '× ' + multiplier));
    box.append(title);
    parent.append(box);
    parent = box;
  }
  const expanded = done(frame) ? frame.result : arrays.expanded?.join('') ?? '';
  const active = mark(el('div', 'cw-inside'), 'inside', 'node', expanded);
  active.append(el('small', '', done(frame) ? 'Decoded text' : saved.length ? 'Inside this group' : 'Outer text'),
    el('code', 'cw-expanded', literal(expanded)));
  parent.append(active);
  view.append(nest);
  return note(view, input.s[pos] === ']' ? 'The inner group closed. Its repeated text is now part of the surrounding text.'
    : saved.length ? 'Each outer box holds its own prefix while the innermost group grows.'
    : 'Read the tape from left to right. A bracket opens a new level, and an empty string appears as ∅.');
}

function press(host, frame, input) {
  if (!Array.isArray(input.chars)) return false;
  const view = panel(host, 'cw-compress'), v = frame.vars || {};
  const output = frame.result?.chars ?? frame.arrays?.compressed ?? [];
  // composeScenes retains old pointers on the groups approach's final flush.
  // Only a live group has a read head and no committed length in that frame.
  const head = frame.pointers?.buffer;
  const end = done(frame) ? undefined : head?.end ?? (v.length === undefined ? frame.pointers?.chars?.read : undefined);
  const start = end === undefined ? undefined : head?.read ?? end - v.count + 1;
  const belt = el('div', 'cw-belt');
  input.chars.forEach((c, i) => {
    const tile = el('span', 'cw-piece' + (i >= start && i <= end ? ' cw-on' : ''), glyph(c));
    if (i === start) tile.append(arrow('read-start'));
    if (i === end) tile.append(mark(el('i', 'cw-stop'), 'read-end', 'pointer'));
    belt.append(tile);
  });
  if (!input.chars.length) belt.append(el('span', 'cw-empty', 'Empty input'));
  view.append(belt);
  const die = el('div', 'cw-die');
  const current = end === undefined ? (done(frame) || v.length !== undefined ? 'Press clear' : 'Ready')
    : glyph(v.character ?? v.current) + ' × ' + v.count;
  die.append(mark(el('strong', '', current), 'die', 'value'));
  view.append(die);
  const strip = el('div', 'cw-stamps');
  output.forEach((c, i) => {
    const stamp = mark(el('span', 'cw-stamp', glyph(c)), 'stamp:' + i);
    if (i === output.length - 1) stamp.append(mark(el('i', 'cw-last'), 'written', 'pointer'));
    strip.append(stamp);
  });
  if (!output.length) strip.append(el('span', 'cw-empty', 'Nothing written yet'));
  view.append(strip);
  readout(view, 'Written length', output.length);
  return note(view, end === undefined ? 'Read the pressed strip one character at a time. A count with two digits takes two slots.'
    : head ? 'The highlighted run has been written. A lone character needs no count.'
    : 'The press holds the highlighted run until the character changes or the input ends.');
}

function inscription(host, frame, input, context = {}) {
  if (typeof input.s !== 'string') return false;
  const view = panel(host, 'cw-inscription'), v = frame.vars || {};
  const right = context.approachId === 'right-to-left' || v.greatest !== undefined;
  const at = frame.pointers?.roman?.current;
  const row = el('div', 'cw-stones');
  for (const [i, c] of [...input.s].entries()) {
    const current = i === at;
    const visited = right ? i > at : i < at;
    const compare = !right && i === at + 1;
    const stone = el('div', 'cw-stone' + (current ? ' cw-on' : visited ? ' cw-kept' : compare ? ' cw-peek' : ''), c);
    if (current) stone.append(arrow('symbol'));
    if (compare) stone.append(mark(el('i', 'cw-next'), 'peek', 'pointer'));
    row.append(stone);
  }
  view.append(row);
  if (v.value !== undefined) {
    // The updated maximum exceeds the current symbol precisely when a
    // greater symbol was already scanned to its right.
    const delta = v.contribution ?? (v.value < v.greatest ? -v.value : v.value);
    const eq = el('div', 'cw-eq');
    eq.append(el('span', '', v.total - delta),
      mark(el('strong', 'cw-delta' + (delta < 0 ? ' cw-minus' : ''), (delta < 0 ? '− ' : '+ ') + Math.abs(delta)), 'delta', 'value', delta),
      el('span', '', '='), mark(el('strong', 'cw-total', v.total), 'total', 'value'));
    view.append(eq);
    return note(view, input.s[at] + ' is worth ' + v.value + '. ' +
      (right ? 'Greatest value seen from the right so far is ' + v.greatest + '.'
        : v.next ? 'The next symbol is worth ' + v.next + '.' : 'There is no next symbol.') +
      (delta < 0 ? ' The smaller value subtracts.' : ' Add the current value.'));
  }
  return note(view, right ? 'Read from the right. A smaller symbol subtracts from the running total.'
    : 'Read from the left. Compare each symbol with the next before adding its value.');
}

function typesetter(host, frame, input) {
  if (!Array.isArray(input.words) || !Number.isInteger(input.maxWidth)) return false;
  const view = panel(host, 'cw-typeset');
  const width = input.maxWidth, lines = frame.result ?? frame.arrays?.lines ?? [];
  const measure = el('div', 'cw-composing');
  const paper = el('div', 'cw-paper');
  paper.style.setProperty('--cw-width', String(width));
  const scale = el('div', 'cw-scale');
  for (let j = 1; j <= width; j++) scale.append(el('span', '', j === width || (j % 5 === 0 && width - j > 1) ? j : ''));
  paper.append(scale);
  let used = 0;
  for (const [index, line] of lines.entries()) {
    const row = el('div', 'cw-line' + (index === lines.length - 1 ? ' cw-live' : ''));
    row.dataset.line = line;
    // Tokenize the actual returned spacing. A word preserves its original ID
    // as it moves from the unplaced queue to a fixed position on the page.
    const runs = line.match(/ +|[^ ]+/g) || [];
    for (const [k, run] of runs.entries()) {
      const gap = run[0] === ' ', padding = gap && k === runs.length - 1;
      const part = el('span', gap ? 'cw-space' + (padding ? ' cw-pad' : '') : 'cw-word', gap ? '·'.repeat(run.length) : run);
      part.style.width = run.length + 'ch';
      if (gap) part.setAttribute('aria-label', run.length + (padding ? ' padding spaces' : ' spaces'));
      row.append(gap ? part : mark(part, 'word:' + used++, 'node', run));
    }
    paper.append(row);
  }
  if (!lines.length) paper.append(el('div', 'cw-line cw-blank'));
  measure.append(paper);
  view.append(measure);
  const queue = el('div', 'cw-queue');
  for (let i = used; i < input.words.length; i++) queue.append(mark(el('span', 'cw-waiting', input.words[i]), 'word:' + i, 'node'));
  if (used < input.words.length) view.append(queue);
  const v = frame.vars || {};
  if (!lines.length) return note(view, input.words.length ? 'The rack holds ' + width + ' characters. Every pair of neighboring words needs at least one space.'
    : 'There are no words to place on the rack.');
  readout(view, 'Newest line', v.letters + ' letters + ' + v.spaces + ' spaces = ' + width);
  return note(view, used === input.words.length || v.gaps === 0
    ? 'The dots mark spaces. Any spare width goes to the right edge on a final or single-word line.'
    : 'Each dot occupies one space. The leftmost gaps receive any extras when the spaces cannot split evenly.');
}

function mint(host, frame, input, context = {}) {
  if (!Number.isInteger(input.num)) return false;
  const view = panel(host, 'cw-mint'), v = frame.vars || {};
  const table = context.approachId === 'place-tables' || Boolean(frame.arrays?.fragments);
  const pieces = frame.arrays?.fragments ?? frame.arrays?.tokens ?? [];
  if (!table) {
    const remaining = v.remaining ?? input.num;
    const gauge = el('div', 'cw-gauge');
    const fill = mark(el('div', 'cw-fill'), 'remainder', 'window', remaining);
    fill.style.width = (100 * remaining / input.num) + '%';
    gauge.append(fill);
    view.append(gauge);
    readout(view, 'Remaining', remaining + ' / ' + input.num, 'remaining-text');
  }
  const tray = el('div', 'cw-tray');
  const places = [1000, 100, 10, 1];
  for (let i = 0; i < (table ? places.length : pieces.length); i++) {
    const issued = i < pieces.length;
    const token = el('div', 'cw-coin' + (issued ? pieces[i] ? ' cw-gold' : ' cw-zero' : ''));
    if (table) token.append(el('small', '', places[i]));
    token.append(el('strong', '', issued ? literal(pieces[i]) : '·'));
    tray.append(mark(token, 'coin:' + i, 'node', issued ? pieces[i] : 'pending'));
  }
  if (!tray.children.length) tray.append(el('span', 'cw-empty', 'No tokens issued yet'));
  view.append(tray);
  readout(view, 'Inscription', literal(frame.result ?? pieces.join('')));
  const placeName = { 1000: 'thousands', 100: 'hundreds', 10: 'tens', 1: 'ones' };
  if (table) return note(view, v.place ? 'The digit ' + v.digit + ' in the ' + placeName[v.place] + ' place contributes ' + (pieces.at(-1) || 'no symbols') + '.'
    : 'Read ' + input.num + ' one decimal place at a time. A zero leaves its place empty.');
  return note(view, v.token ? 'Issue ' + v.token + ' for ' + v.value + '. The bar shows the value still to encode.'
    : 'Issue the largest token that fits. Some tokens carry two letters.');
}

export const definitions = [
  ['longest-common-prefix', 'prefix-ruler', 'Measure the shared beginning', 'Align every word under one ruler', ruler],
  ['decode-string', 'repeat-boxes', 'Unpack nested repeat boxes', 'Outer text waits for an inner group to close', repeatBoxes],
  ['string-compression', 'run-press', 'Press a run into a label', 'A run leaves its character and optional count digits', press],
  ['roman-to-integer', 'numeral-stones', 'Read the Roman inscription', 'Each stone adds to or subtracts from the total', inscription],
  ['text-justification', 'type-rack', 'Set type on a fixed-width page', 'Watch words leave the queue and spaces fill each line', typesetter],
  ['integer-to-roman', 'roman-mint', 'Mint a Roman numeral', 'Issued tokens build the inscription in order', mint]
];
