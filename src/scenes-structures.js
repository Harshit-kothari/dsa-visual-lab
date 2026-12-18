// Original structure scenes. Geometry may use the supplied input; algorithm
// decisions, paths, ranks and completed work come only from the current frame.
const NS = 'http://www.w3.org/2000/svg';
const finite = value => typeof value === 'number' && Number.isFinite(value);
const text = value => value === null ? '∅' : typeof value === 'object' ? JSON.stringify(value) : String(value ?? '');
function el(tag, cls = '', value) { const node = document.createElement(tag); if (cls) node.className = cls; if (value !== undefined) node.textContent = text(value); return node; }
function svg(tag, attrs = {}, value) { const node = document.createElementNS(NS, tag); for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, String(val)); if (value !== undefined) node.textContent = text(value); return node; }
function actor(node, key, role = 'cell', value = node.textContent) { node.dataset.motionKey = `structure:${key}`; node.dataset.motionRole = role; node.dataset.motionValue = text(value); return node; }
function arr(frame, ...names) { for (const name of names) if (Array.isArray(frame.arrays?.[name])) return frame.arrays[name]; return null; }
function value(frame, ...names) { for (const name of names) if (frame.vars?.[name] !== undefined) return frame.vars[name]; return undefined; }
function note(host, message) { host.append(el('p', 'ss-caption', message)); }
function label(host, message) { host.append(el('div', 'ss-label', message)); }
function meters(host, entries) { const row = el('div', 'ss-meters'); for (const [name, v] of entries) if (v !== undefined && v !== null) { const item = el('div', 'ss-meter'); item.append(el('span', '', name), actor(el('strong', '', v), `meter:${name}`, 'value', v)); row.append(item); } if (row.children.length) host.append(row); }
function chips(host, values, ns, options = {}) { const row = el('div', `ss-chips ${options.className || ''}`); values.slice(0, 64).forEach((v, i) => { const node = actor(el('span', `ss-chip${options.active?.includes(i) ? ' is-active' : ''}`, v), `${ns}:${i}`, 'cell', v); if (options.indices) node.append(el('small', '', i)); row.append(node); }); if (!values.length) row.append(el('span', 'ss-empty', options.empty || 'No recorded items yet')); host.append(row); return row; }
function drawingWidth(context) { return Math.max(280, Math.min(900, Number(context?.width) || 640)); }
function drawing(host, context, height, description) { const width = drawingWidth(context); const node = svg('svg', { viewBox: `0 0 ${width} ${height}`, width, height, class: 'ss-drawing', role: 'img', 'aria-label': description }); host.append(node); return { node, width }; }
function line(root, x1, y1, x2, y2, key, cls = 'ss-link') { const node = actor(svg('line', { x1, y1, x2, y2, class: cls }), key, 'edge', `${x1}:${y1}:${x2}:${y2}`); root.append(node); return node; }

function treeModel(values) {
  if (!Array.isArray(values) || !values.length || values[0] === null) return [];
  const nodes = [{ v: values[0], index: 0, depth: 0, low: 0, high: 1, parent: null }]; let at = 1;
  for (let p = 0; p < nodes.length && at < values.length; p++) {
    const parent = nodes[p], mid = (parent.low + parent.high) / 2;
    for (const side of ['left', 'right']) if (at < values.length) {
      const index = at++, v = values[index];
      if (v !== null) nodes.push({ v, index, depth: parent.depth + 1, low: side === 'left' ? parent.low : mid, high: side === 'left' ? mid : parent.high, parent: parent.index, side });
    }
  }
  return nodes;
}

function orchard(host, values, frame, context, options = {}) {
  const model = treeModel(values), depth = Math.max(0, ...model.map(n => n.depth)), { node: canvas, width } = drawing(host, context, 270, options.description || 'Recorded tree branches and current traversal position');
  const shown = model.slice(0, 63), positions = new Map(shown.map(n => [n.index, { x: 22 + (width - 44) * (n.low + n.high) / 2, y: 34 + n.depth * Math.min(62, 205 / Math.max(1, depth)) }]));
  const current = value(frame, 'node', 'candidate', 'current', 'value', 'visible', 'ancestor'), selected = new Set(options.selected || []), ns = options.ns || 'tree';
  if (options.levels) for (let d = 0; d <= Math.min(depth, 8); d++) { const y = 34 + d * Math.min(62, 205 / Math.max(1, depth)); canvas.append(svg('line', { x1: 5, y1: y, x2: width - 5, y2: y, class: 'ss-level-guide' }), svg('text', { x: 8, y: y - 10, class: 'ss-axis' }, `level ${d}`)); }
  for (const n of shown) if (positions.has(n.parent)) { const p = positions.get(n.parent), q = positions.get(n.index); line(canvas, p.x, p.y, q.x, q.y, `${ns}:branch:${n.index}`, options.highlightBranches ? 'ss-link ss-branch-live' : 'ss-link'); }
  const occurrences = new Map();
  for (const n of shown) {
    const p = positions.get(n.index), occurrence = occurrences.get(n.v) || 0; occurrences.set(n.v, occurrence + 1);
    const key = `${ns}:fruit:${text(n.v)}:${occurrence}`, active = n.v === current || selected.has(n.v);
    const group = svg('g', { class: `ss-fruit${active ? ' is-active' : ''}` });
    group.append(actor(svg(options.square ? 'rect' : 'circle', options.square ? { x: p.x - 17, y: p.y - 16, width: 34, height: 32, rx: 6 } : { cx: p.x, cy: p.y, r: 17 }), key, 'node', `${n.v}:${active}`), actor(svg('text', { x: p.x, y: p.y + 4, class: 'ss-node-label' }, n.v), `${key}:label`, 'node', n.v));
    if (options.badge) group.append(svg('text', { x: p.x, y: p.y + 31, class: 'ss-axis' }, options.badge(n)));
    canvas.append(group);
  }
  if (!model.length) canvas.append(svg('text', { x: width / 2, y: 120, class: 'ss-empty-text' }, 'Empty tree · no branches to inspect'));
  if (current !== undefined && shown.filter(n => n.v === current).length > 1) note(host, 'This trace records a value rather than a node identity; every matching value is outlined.');
  if (model.length > shown.length) note(host, `Showing ${shown.length} of ${model.length} recorded nodes. Use a smaller tree for individual branches.`);
  return model;
}

function mirrorOrchard(host, frame, input, context) {
  const pair = el('div', 'ss-twins'); const before = el('div', 'ss-twin'), after = el('div', 'ss-twin');
  label(before, 'Input orchard'); orchard(before, input.tree, {}, { ...context, width: 360 }, { ns: 'mirror-before' });
  label(after, 'Swaps recorded so far'); orchard(after, frame.tree || input.tree, frame, { ...context, width: 360 }, { ns: 'mirror-after' }); pair.append(before, el('div', 'ss-mirror-divider', '↔'), after); host.append(pair);
  chips(host, arr(frame, 'queue', 'stack') || [], 'mirror-frontier', { empty: 'The next branch has not been queued in this frame' });
  note(host, 'Each recorded swap exchanges the two branches at one fruit. The right orchard changes only when the algorithm emits its transformed tree.'); return true;
}

function depthClimber(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'climber', levels: true });
  const d = value(frame, 'depth', 'height'), tower = el('div', 'ss-depth-tower'); const steps = finite(d) ? Math.min(16, Math.max(0, d)) : 0;
  for (let i = 0; i < steps; i++) tower.append(actor(el('span', 'ss-altitude-step', i + 1), `depth:rung:${i}`, 'cell', i + 1));
  host.append(tower); meters(host, [['Recorded depth / height', d], ['Deepest depth proved', frame.vars?.maximum], ['Left return', frame.vars?.leftHeight], ['Right return', frame.vars?.rightHeight]]);
  note(host, 'The climber uses depth bands to locate the current node. A height return or finished BFS layer adds only the rungs already counted.'); return true;
}

function diameterBridge(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'diameter' });
  const left = value(frame, 'left', 'leftHeight'), right = value(frame, 'right', 'rightHeight'), span = el('div', 'ss-bridge');
  span.append(el('span', 'ss-bridge-bank', left === undefined ? '?' : `${left} left edges`), el('div', 'ss-bridge-joint', 'turn'), el('span', 'ss-bridge-bank', right === undefined ? '?' : `${right} right edges`)); host.append(span);
  meters(host, [['Longest bridge proved', frame.vars?.diameter]]);
  note(host, 'A candidate bridge joins two child trails through one turning node. Only returned heights form its two spans; no unvisited branch is counted early.'); return true;
}

function branchBalance(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'balance' });
  const left = frame.vars?.left, right = frame.vars?.right, beam = el('div', 'ss-seesaw');
  const angle = finite(left) && finite(right) ? Math.max(-12, Math.min(12, (right - left) * 4)) : 0; beam.style.transform = `rotate(${angle}deg)`;
  for (const [side, v] of [['left branch', left], ['right branch', right]]) { const pan = actor(el('div', 'ss-seesaw-pan', v === undefined ? '?' : v < 0 ? 'unbalanced branch' : `${v} high`), `balance:${side}`, 'window', v); pan.append(el('small', '', side)); beam.append(pan); } host.append(beam, el('div', 'ss-fulcrum', '△'));
  meters(host, [['Recorded difference', frame.vars?.difference], ['Balance verdict', value(frame, 'balanced', 'result')]]);
  note(host, 'The pans show the two returned branch heights. A sentinel failure stays a failure rather than being drawn as a negative physical height.'); return true;
}

function twinTrees(host, frame, input, context) {
  const pair = el('div', 'ss-twins'); for (const [name, values, ns] of [['First blueprint', frame.tree || input.p, 'same-p'], ['Second blueprint', arr(frame, 'otherTree', 'other') || input.q, 'same-q']]) { const side = el('div', 'ss-twin'); label(side, name); orchard(side, values, frame, { ...context, width: 360 }, { ns }); pair.append(side); } host.append(pair);
  meters(host, [['First node under inspection', value(frame, 'a', 'left')], ['Second node under inspection', value(frame, 'b', 'right')]]);
  note(host, 'Both shapes are visible, but the comparison spotlight follows only the recorded pair. A missing branch is part of the blueprint, not an ignored value.'); return true;
}

function subtreeTemplate(host, frame, input, context) {
  const tray = el('div', 'ss-template-tray'); label(tray, 'The complete branch template'); orchard(tray, input.subRoot, {}, { ...context, width: 300 }, { ns: 'template-small', square: true }); host.append(tray);
  orchard(host, frame.tree || input.root, frame, context, { ns: 'template-candidate', selected: [frame.vars?.candidate] });
  if (arr(frame, 'rootTokens')) { label(host, 'Recorded structural tokens · # closes a missing branch'); chips(host, arr(frame, 'targetTokens') || [], 'template-tokens'); }
  meters(host, [['Candidate root', frame.vars?.candidate], ['Current structural identity', frame.vars?.identity], ['Tokens matched', frame.vars?.matched], ['Recorded exact match', frame.vars?.match]]);
  note(host, 'The template includes all descendants and null positions. Candidate equality, structural IDs and KMP progress are displayed only when recorded by this approach.'); return true;
}

function ancestorJunction(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'lca', selected: [input.p, input.q] });
  const paths = el('div', 'ss-twins'); for (const [name, values, ns] of [['Route to p', arr(frame, 'pathP') || [], 'lca-p'], ['Route to q', arr(frame, 'pathQ') || [], 'lca-q']]) { const side = el('div', 'ss-twin'); label(side, name); chips(side, values, ns); paths.append(side); } host.append(paths);
  meters(host, [['Target p', input.p], ['Target q', input.q], ['Current junction', value(frame, 'ancestor', 'node')]]);
  note(host, 'The two requested values are signposts. Path ribbons appear only for paths the selected method has recorded; the shared junction is never inferred ahead.'); return true;
}

function levelFerry(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'level-ferry', levels: true });
  const deck = el('div', 'ss-ferry'); label(deck, `Current ferry deck${finite(frame.vars?.depth) ? ` · depth ${frame.vars.depth}` : ''}`); chips(deck, arr(frame, 'layer') || [], 'ferry-passenger'); deck.append(el('div', 'ss-ferry-hull', 'one depth per crossing')); host.append(deck);
  note(host, 'One ferry carries one recorded depth bucket. DFS may add a passenger to an existing bucket; BFS boards a whole layer together.'); return true;
}

function rightViewpoint(host, frame, input, context) {
  const stage = el('div', 'ss-viewpoint'); orchard(stage, frame.tree || input.tree, frame, context, { ns: 'right-view', levels: true, selected: [frame.vars?.visible] }); stage.append(el('div', 'ss-observer', '◉\nview from right')); host.append(stage);
  label(host, 'Silhouette recorded so far'); chips(host, arr(frame, 'view') || (frame.vars?.visible !== undefined ? [frame.vars.visible] : []), 'silhouette');
  note(host, 'The observer collects one visible value per depth. Only the recorded rightmost or first-right-first value enters the silhouette.'); return true;
}

function recordTrail(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'good-record', selected: frame.vars?.good ? [frame.vars?.node] : [] });
  const gate = el('div', 'ss-record-gate'); gate.append(el('span', '', 'ancestor high-water mark'), actor(el('strong', '', value(frame, 'previousMax', 'pathMaximum') ?? '?'), 'good:record', 'value')); host.append(gate);
  meters(host, [['Node being tested', frame.vars?.node], ['Qualifies in this frame', frame.vars?.good], ['Good nodes counted', frame.vars?.count]]);
  note(host, 'A trail record belongs to this node’s own ancestor path. Equal values can reach the gate; no unseen node receives a good-node badge.'); return true;
}

function bstCheckpoint(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'bst-security', square: true });
  const gate = el('div', 'ss-bounds'); for (const [name, v] of [['strict lower border', frame.vars?.lower], ['node passport', value(frame, 'node', 'current', 'ancestor')], ['strict upper border', frame.vars?.upper]]) { const panel = el('div', 'ss-bound'); panel.append(el('small', '', name), actor(el('strong', '', v ?? '?'), `bst:${name}`, 'value', v)); gate.append(panel); } host.append(gate);
  if (arr(frame, 'leftDescendants')) { chips(host, arr(frame, 'leftDescendants'), 'bst-left'); chips(host, arr(frame, 'rightDescendants') || [], 'bst-right'); }
  meters(host, [['Previous inorder passport', frame.vars?.previous], ['Recorded check', frame.vars?.valid]]);
  note(host, 'Ancestor borders are open: equality fails a strict BST. Some approaches inspect descendants or the previous inorder value instead, so only their recorded evidence is shown.'); return true;
}

function kthVisitor(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'kth-bst' });
  const visits = arr(frame, 'sorted', 'visitedValue', 'collected') || [], rank = value(frame, 'position', 'rank'); label(host, 'The ordered arrival desk'); chips(host, visits, 'rank-arrival', { indices: true });
  const ticket = el('div', 'ss-rank-ticket'); ticket.append(el('span', '', 'requested arrival'), el('strong', '', `#${input.k}`), el('small', '', rank === undefined ? 'waiting for recorded visits' : `now serving #${rank}`)); host.append(ticket);
  meters(host, [['Remaining rank', frame.vars?.remaining], ['Current value', value(frame, 'value', 'answer')]]);
  note(host, 'The ticket names a rank, not a preselected value. Morris threads, recursive visits and collected values all advance this desk only through recorded traversal state.'); return true;
}

function assemblyTree(host, frame, input, context) {
  const belts = el('div', 'ss-assembly-belts'); for (const [name, values, ns] of [['Root-order conveyor', arr(frame, 'preorder') || input.preorder || [], 'pre-build'], ['Inorder floor plan', arr(frame, 'inorder') || input.inorder || [], 'in-build']]) { const belt = el('div', 'ss-assembly-belt'); label(belt, name); chips(belt, values, ns, { indices: true }); belts.append(belt); } host.append(belts);
  label(host, 'Only the assembled structure recorded by the method'); orchard(host, frame.tree || (Array.isArray(frame.result) ? frame.result : []), frame, context, { ns: 'assembly-current', square: true });
  meters(host, [['Root just chosen', value(frame, 'root', 'created')], ['Preorder cursor', frame.vars?.preorderCursor], ['Inorder cursor', frame.vars?.inorderCursor], ['Subtree stop', frame.vars?.stop]]);
  note(host, 'The conveyors contain the given traversals. The building area stays empty until this approach records a partial tree or returns its completed construction.'); return true;
}

function pathCircuit(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'path-circuit', highlightBranches: true });
  const circuit = el('div', 'ss-circuit'); for (const [name, v] of [['left gain', frame.vars?.leftGain], ['turning node', frame.vars?.node], ['right gain', frame.vars?.rightGain]]) circuit.append(actor(el('span', 'ss-circuit-part', v === undefined ? name : `${name}: ${v}`), `circuit:${name}`, 'value', v)); host.append(circuit);
  const path = arr(frame, 'path'); if (path) chips(host, path, 'sum-route'); meters(host, [['Current route sum', frame.vars?.sum], ['Best complete route', frame.vars?.best], ['Gain passed upward', frame.vars?.upward]]);
  note(host, 'A complete circuit may turn through two branches, but the upward connector can carry one branch only. Negative or unfinished routes are never silently replaced by future gains.'); return true;
}

function shippingCrates(host, frame, input, context) {
  orchard(host, frame.tree || input.tree, frame, context, { ns: 'shipping' });
  const tokens = arr(frame, 'tokens') || []; label(host, 'Packed tokens so far · null / # preserves an empty child'); const dock = chips(host, tokens, 'shipping-crate', { className: 'ss-crates' }); dock.append(el('span', 'ss-crate-reader', '→ reader'));
  if (frame.result?.serialized !== undefined) { label(host, 'Completed shipment encoding'); host.append(el('code', 'ss-shipment', frame.result.serialized)); }
  note(host, 'A crate sequence is filled only from recorded tokens. Empty-child markers travel with values so decoding can rebuild the same shape.'); return true;
}

function choices(host, frame, input, context) {
  const duplicate = context.problemId === 'subsets-ii', numbers = input.nums || [], path = arr(frame, 'path') || [], closet = el('div', duplicate ? 'ss-copy-rack' : 'ss-choice-closet');
  const counts = new Map(); for (const v of path) counts.set(text(v), (counts.get(text(v)) || 0) + 1);
  numbers.forEach((v, i) => { const id = text(v), chosen = (counts.get(id) || 0) > 0; if (chosen) counts.set(id, counts.get(id) - 1); const hanger = actor(el('div', `ss-hanger${chosen ? ' is-selected' : ''}`, v), `closet:item:${i}`, 'cell', `${v}:${chosen}`); hanger.append(el('small', '', duplicate ? `copy ${i + 1}` : `choice ${i}`)); closet.append(hanger); }); host.append(closet);
  label(host, duplicate ? 'One count choice per repeated value · current selection' : 'Take or leave · current selection'); chips(host, path, 'closet-basket', { className: 'ss-basket' });
  meters(host, [['Occurrence mask', frame.vars?.mask], ['Decision index', value(frame, 'index', 'start')], ['Duplicate branch', frame.vars?.duplicate], ['Subsets recorded', frame.vars?.subsets]]);
  note(host, duplicate ? 'The copy rack distinguishes available occurrences. The basket is one recorded subset; matching values can appear together only when enough copies exist.' : 'Each hanger is one input choice. Only the current recorded basket is selected; the scene does not generate the remaining subsets.'); return true;
}

function combinationPurse(host, frame, input, context) {
  const reusable = context.problemId === 'combination-sum', candidates = input.candidates || [], purse = el('div', reusable ? 'ss-coin-fountain' : 'ss-voucher-book');
  candidates.forEach((v, i) => { const token = actor(el('div', reusable ? 'ss-reusable-coin' : 'ss-voucher', v), `candidate:${i}`, 'cell', v); token.append(el('small', '', reusable ? '↻ reuse' : `one use · ${i + 1}`)); purse.append(token); }); host.append(purse);
  const wallet = el('div', 'ss-purse'); label(wallet, reusable ? 'Reusable coins currently chosen' : 'Single-use vouchers currently chosen'); chips(wallet, arr(frame, 'path', 'latest') || [], 'purse-path'); host.append(wallet);
  const ways = arr(frame, 'waysPerSum'); if (ways) { label(host, 'Recorded dynamic-programming purses per amount'); chips(host, ways, 'purse-dp', { indices: true }); }
  const available = arr(frame, 'available'); if (available) chips(host, available, 'purse-available');
  meters(host, [['Target bill', input.target], ['Unpaid remainder', frame.vars?.remaining], ['Amount being extended', frame.vars?.sum], ['Candidate index', value(frame, 'candidateIndex', 'index')]]);
  note(host, reusable ? 'The fountain may supply a denomination again. The purse shows a real search path or the latest recorded DP combination, never a future payment.' : 'Each voucher is an input occurrence that can be punched once in one path. Duplicate values remain separate available copies.'); return true;
}

function seatingPlan(host, frame, input) {
  const path = arr(frame, 'path', 'permutation') || [], seats = el('div', 'ss-seat-plan');
  for (let i = 0; i < (input.nums?.length || 0); i++) { const seat = actor(el('div', `ss-seat${i < path.length ? ' is-occupied' : ''}`, path[i] ?? '·'), `seat:${i}`, 'cell', path[i] ?? 'empty'); seat.append(el('small', '', `seat ${i + 1}`)); seats.append(seat); } host.append(seats);
  label(host, 'The given guest list'); chips(host, input.nums || [], 'seat-guests'); meters(host, [['Used-index mask', frame.vars?.usedMask], ['Insertion slot', frame.vars?.insertionIndex], ['Source index', frame.vars?.sourceIndex], ['Layer size', frame.vars?.layerSize]]);
  note(host, 'A permutation assigns guests to ordered seats. Backtracking fills a prefix; insertion approaches rearrange a recorded smaller plan. Empty seats stay unfilled until recorded.'); return true;
}

function mirrorCuts(host, frame, input) {
  const s = input.s || '', path = arr(frame, 'path') || [], row = el('div', 'ss-cut-ribbon'); let consumed = 0; const cuts = new Set(path.map(piece => consumed += String(piece).length));
  [...s].forEach((ch, i) => { const tile = actor(el('span', `ss-cut-letter${cuts.has(i + 1) ? ' has-cut' : ''}`, ch), `cut-letter:${i}`, 'cell', `${ch}:${cuts.has(i + 1)}`); row.append(tile); }); host.append(row);
  label(host, 'Mirror pieces already cut on this branch'); const pieces = el('div', 'ss-mirror-pieces'); path.forEach((piece, i) => pieces.append(actor(el('span', 'ss-mirror-piece', piece), `mirror-piece:${i}`, 'cell', piece))); host.append(pieces);
  meters(host, [['Candidate start', frame.vars?.start], ['Candidate end', frame.vars?.end], ['Recorded palindrome test', value(frame, 'palindrome', 'isPalindrome')], ['Next suffix start', frame.vars?.suffixStarts]]);
  note(host, 'Cut marks come only from recorded partition pieces. A table cell may prove one candidate mirror, but it does not create the rest of the partition in advance.'); return true;
}

function phoneGarden(host, frame, input) {
  const keypad = el('div', 'ss-keypad'); const alphabet = { 2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl', 6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz' };
  for (let d = 2; d <= 9; d++) { const key = el('div', `ss-phone-key${String(input.digits || '').includes(String(d)) ? ' is-relevant' : ''}`); key.append(el('strong', '', d), el('small', '', alphabet[d])); keypad.append(key); } host.append(keypad);
  label(host, 'Recorded letter shoots'); const prefixes = arr(frame, 'prefixes') || (arr(frame, 'path') ? [arr(frame, 'path').join('')] : []); chips(host, prefixes, 'phone-shoot', { className: 'ss-shoots' });
  meters(host, [['Given digits', input.digits], ['Choosing digit position', frame.vars?.index], ['Prefix count recorded', frame.vars?.count]]);
  note(host, 'The keypad is the input rule, not a prediction. Each shoot is a letter path actually recorded by DFS or the current Cartesian-product layer.'); return true;
}

function graphModel(frame, input, context) {
  if (frame.graph?.nodes) return { nodes: frame.graph.nodes.map((n, i) => n && typeof n === 'object' ? { id: n.id ?? i, label: n.label ?? n.id ?? i } : { id: n, label: n }), edges: frame.graph.edges || [], active: frame.graph.active || [] };
  if (Array.isArray(input.adj)) return { nodes: input.adj.map((_, i) => ({ id: i, label: i })), edges: input.adj.flatMap((row, i) => row.map(v => [i, v])), active: [] };
  const n = input.numCourses ?? input.n ?? (input.edges?.length ? Math.max(-1, ...input.edges.flat()) + 1 : 0);
  let edges = input.edges || input.prerequisites?.map(([course, prerequisite]) => [prerequisite, course]) || input.times?.map(([u, v, w]) => [u - 1, v - 1, w]) || input.flights || [];
  return { nodes: Array.from({ length: Math.max(0, Math.min(64, n)) }, (_, i) => ({ id: i, label: context.problemId === 'network-delay-time' ? i + 1 : i })), edges, active: [] };
}

function network(host, frame, input, context, options = {}) {
  const model = options.model || graphModel(frame, input, context), ns = options.ns || 'network';
  const nodes = model.nodes.slice(0, 40), positions = new Map(), active = new Set((model.active || []).map(String));
  const grid = options.layout === 'classrooms';
  const columns = Math.max(1, Math.min(7, Math.floor(drawingWidth(context) / 92), Math.ceil(Math.sqrt(nodes.length))));
  // Keep the last row inside the SVG and avoid a fixed, empty lower half on small graphs.
  const height = grid ? (nodes.length ? 12 + Math.ceil(nodes.length / columns) * 90 : 90) : options.height || 280;
  const { node: canvas, width } = drawing(host, context, height, options.description || 'Current recorded network and active vertices');
  nodes.forEach((n, i) => {
    const angle = 2 * Math.PI * i / Math.max(1, nodes.length) - Math.PI / 2;
    const p = options.positions?.get(String(n.id)) || (grid
      ? { x: width / columns * (i % columns + .5), y: 48 + Math.floor(i / columns) * 90 }
      : options.layout === 'alphabet'
        ? { x: 35 + i * (width - 70) / Math.max(1, nodes.length - 1), y: 140 }
        : { x: width / 2 + (nodes.length === 1 ? 0 : Math.cos(angle) * (width * .36)), y: height / 2 + (nodes.length === 1 ? 0 : Math.sin(angle) * (height * .34)) });
    positions.set(String(n.id), p);
  });
  const edgeOccurrences = new Map();
  for (const edge of (model.edges || []).slice(0, 160)) {
    const [u, v, weight] = Array.isArray(edge) ? edge : [edge.from ?? edge.source, edge.to ?? edge.target, edge.weight], p = positions.get(String(u)), q = positions.get(String(v)); if (!p || !q) continue;
    const pair = `${u}:${v}`, occurrence = edgeOccurrences.get(pair) || 0; edgeOccurrences.set(pair, occurrence + 1);
    if (String(u) === String(v)) canvas.append(actor(svg('path', { d: `M${p.x - 10},${p.y - 9} C${p.x - 49},${p.y - 65} ${p.x + 49},${p.y - 65} ${p.x + 10},${p.y - 9}`, class: 'ss-link' }), `${ns}:edge:${pair}:${occurrence}`, 'edge'));
    else { line(canvas, p.x, p.y, q.x, q.y, `${ns}:edge:${pair}:${occurrence}`, options.edgeClass || 'ss-link'); if (options.arrows) { const x = p.x + (q.x - p.x) * .65, y = p.y + (q.y - p.y) * .65, angle = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI; canvas.append(svg('path', { d: 'M-5,-4 L2,0 L-5,4', transform: `translate(${x} ${y}) rotate(${angle})`, class: 'ss-arrow' })); } }
    if (weight !== undefined) canvas.append(svg('text', { x: (p.x + q.x) / 2 + 8, y: (p.y + q.y) / 2 - 7, class: 'ss-axis' }, weight));
  }
  for (const [i, n] of nodes.entries()) {
    const p = positions.get(String(n.id)), state = options.state?.(n, i), group = svg('g', { class: `ss-vertex${active.has(String(n.id)) ? ' is-active' : ''}${state?.className ? ` ${state.className}` : ''}` });
    const inline = grid && state?.label !== undefined, halfWidth = inline ? 29 : 23;
    group.append(actor(svg(options.squares ? 'rect' : 'circle', options.squares ? { x: p.x - halfWidth, y: p.y - 20, width: 2*halfWidth, height: 40, rx: 7 } : { cx: p.x, cy: p.y, r: 20 }), `${ns}:node:${n.id}`, 'node', `${n.label}:${active.has(String(n.id))}:${state?.label ?? ''}`), actor(svg('text', { x: p.x, y: p.y + (inline ? -3 : 4), class: 'ss-node-label' }, String(n.label).slice(0, 12)), `${ns}:label:${n.id}`, 'node', n.label));
    if (state?.label !== undefined) group.append(svg('text', { x: p.x, y: p.y + (inline ? 12 : 36), class: 'ss-axis' }, state.label));
    canvas.append(group);
  }
  if (!nodes.length) canvas.append(svg('text', { x: width / 2, y: height / 2, class: 'ss-empty-text' }, options.empty || 'No graph state recorded yet'));
  if (model.nodes.length > nodes.length) label(host, 'Showing the first ' + nodes.length + ' of ' + model.nodes.length + ' nodes. Open the trace for the full state.');
  return model;
}

function letterRoads(host, frame, input, context) {
  if (frame.graph) network(host, frame, input, context, { ns: 'trie-roads', arrows: true, squares: true, layout: 'classrooms', description: 'Recorded letter junctions in the trie' });
  else if (arr(frame, 'occupiedSlots')) { label(host, 'Current junction · lowercase child exits'); const exits = el('div', 'ss-letter-exits'); arr(frame, 'occupiedSlots').forEach((v, i) => exits.append(actor(el('span', `ss-exit${v !== '·' ? ' is-open' : ''}`, `${String.fromCharCode(97 + i)} ${v === '·' ? '·' : '→'}`), `trie-exit:${i}`, 'cell', v))); host.append(exits); }
  else { label(host, 'Whole words recorded in the alternative directory'); chips(host, arr(frame, 'words') || [], 'trie-directory', { className: 'ss-road-signs' }); }
  const word = value(frame, 'word', 'pattern'); if (word !== undefined) { label(host, 'Signpost currently being followed'); chips(host, [...String(word)], 'trie-current-word', { active: [frame.vars?.index] }); }
  meters(host, [['Operation', frame.vars?.operation], ['Current letter', frame.vars?.letter], ['Child-array exit', frame.vars?.slot], ['Nodes actually allocated', frame.vars?.nodeCount]]);
  note(host, 'Roads are built only from recorded trie nodes, child exits or stored words. Later insertions in the input operation list are never drawn early.'); return true;
}

function wildcardRoads(host, frame, input, context) {
  if (frame.graph) network(host, frame, input, context, { ns: 'wildcard-roads', layout: 'classrooms', arrows: true, squares: true });
  const pattern = arr(frame, 'pattern') || [...String(frame.vars?.pattern ?? '')], candidate = arr(frame, 'candidate') || [];
  const gate = el('div', 'ss-wildcard-gate'); label(gate, 'Pattern gates · a dot opens every next-letter exit'); chips(gate, pattern, 'wildcard-pattern', { active: [frame.vars?.index] }); if (candidate.length) chips(gate, candidate, 'wildcard-candidate'); host.append(gate);
  meters(host, [['Pattern position', frame.vars?.index], ['Letter under test', frame.vars?.character], ['Recorded match', frame.vars?.match]]);
  note(host, 'A wildcard fans out at exactly one recorded trie depth. The length-bucket method instead shows the actual candidate being checked against the same gate sequence.'); return true;
}

function heapTree(host, values, ns, context) {
  const { node: canvas, width } = drawing(host, context, 230, 'Recorded heap slots, with the boundary value at the root');
  const positions = values.slice(0, 31).map((_, i) => { const d = Math.floor(Math.log2(i + 1)), first = 2 ** d - 1; return { x: (i - first + .5) * width / 2 ** d, y: 30 + d * 43 }; });
  positions.forEach((p, i) => { if (i) { const parent = positions[Math.floor((i - 1) / 2)]; line(canvas, parent.x, parent.y, p.x, p.y, `${ns}:link:${i}`); } });
  positions.forEach((p, i) => { canvas.append(actor(svg('circle', { cx: p.x, cy: p.y, r: i ? 15 : 20, class: i ? 'ss-heap-node' : 'ss-heap-root' }), `${ns}:slot:${i}`, 'node', values[i]), actor(svg('text', { x: p.x, y: p.y + 4, class: 'ss-node-label' }, values[i]), `${ns}:label:${i}`, 'node', values[i])); });
  if (!values.length) canvas.append(svg('text', { x: width / 2, y: 115, class: 'ss-empty-text' }, 'The retained heap is empty at this step'));
}

function streamPodium(host, frame, input, context) {
  const heap = arr(frame, 'heap'), stream = arr(frame, 'stream');
  if (heap) heapTree(host, heap, 'stream-heap', context); else { label(host, 'Recorded descending stream stands'); chips(host, stream || [], 'stream-standing', { indices: true, active: [input.k - 1] }); }
  const podium = el('div', 'ss-podium'); podium.append(el('span', '', 'top-k boundary'), el('strong', '', `rank ${input.k}`), el('small', '', 'only retained / sorted values count')); host.append(podium);
  label(host, 'Answers recorded after additions'); chips(host, arr(frame, 'answers') || [], 'stream-answers'); meters(host, [['Latest arrival', frame.vars?.added]]);
  note(host, 'The podium cutoff is the smallest retained top-k value, or the kth sorted standing. Initial and future additions are not pre-sorted into a completed ranking.'); return true;
}

function stoneArena(host, frame, input) {
  const stones = arr(frame, 'maxHeap', 'remaining', 'sortedStones') || (!Object.keys(frame.vars || {}).length ? input.stones || [] : []), arena = el('div', 'ss-stone-arena');
  stones.slice(0, 40).forEach((weight, i) => { const rock = actor(el('span', 'ss-stone', weight), `arena:stone:${i}`, 'cell', weight); const size = finite(weight) ? 30 + Math.min(35, Math.sqrt(Math.max(0, weight)) * 5) : 36; rock.style.width = `${size}px`; rock.style.height = `${size}px`; arena.append(rock); }); host.append(arena);
  const impact = el('div', 'ss-impact'); impact.append(actor(el('strong', '', frame.vars?.heavier ?? '?'), 'impact:heavy', 'value'), el('span', '', '↔ smash ↔'), actor(el('strong', '', frame.vars?.lighter ?? '?'), 'impact:light', 'value')); host.append(impact);
  if (arr(frame, 'occupied')) { label(host, 'Weight quarry buckets actually recorded'); chips(host, arr(frame, 'occupied'), 'stone-buckets'); }
  meters(host, [['Surviving difference', frame.vars?.difference], ['Stones remaining', frame.vars?.remaining]]);
  note(host, 'Rock sizes represent the recorded remaining weights. The impact pair and its difference appear only after that smash; the arena never plays the rest of the collisions.'); return true;
}

function parsePoint(v) { if (Array.isArray(v) && v.length === 2 && v.every(finite)) return v; if (typeof v === 'string') { const m = v.match(/^\(?(-?[\d.e+]+),(-?[\d.e+]+)\)?$/i); if (m && finite(Number(m[1])) && finite(Number(m[2]))) return [Number(m[1]), Number(m[2])]; } return null; }
function pointsRadar(host, frame, input, context) {
  const points = input.points || [], all = points.filter(p => Array.isArray(p) && p.every(finite)), max = Math.max(1, ...all.flat().map(Math.abs)), { node: canvas, width } = drawing(host, context, 300, 'Point radar centered at the origin; only recorded retained points are highlighted'), scale = Math.min(width - 70, 240) / (2 * max), ox = width / 2, oy = 145;
  for (const radius of [40, 80, 120]) canvas.append(svg('circle', { cx: ox, cy: oy, r: radius, class: 'ss-radar-ring' })); canvas.append(svg('line', { x1: 15, y1: oy, x2: width - 15, y2: oy, class: 'ss-level-guide' }), svg('line', { x1: ox, y1: 10, x2: ox, y2: 280, class: 'ss-level-guide' }));
  const selected = (arr(frame, 'retained', 'selected') || []).map(parsePoint).filter(Boolean).map(p => p.join(',')), measured = parsePoint(arr(frame, 'point'));
  all.forEach((p, i) => { const x = ox + p[0] * scale, y = oy - p[1] * scale, active = selected.includes(p.join(',')) || measured?.join(',') === p.join(','); canvas.append(actor(svg('circle', { cx: x, cy: y, r: active ? 9 : 5, class: `ss-radar-point${active ? ' is-active' : ''}` }), `radar:point:${i}`, 'node', `${p}:${active}`), svg('text', { x: x + 10, y: y - 7, class: 'ss-axis' }, `(${p})`)); });
  meters(host, [['Requested points', input.k], ['Current squared distance', value(frame, 'squaredDistance', 'distance')], ['Partition boundary', frame.vars?.pivotIndex]]);
  note(host, 'Gray dots are the supplied map. Colored echoes are points explicitly retained, selected or measured by this step; the scene does not calculate the nearest set.'); return true;
}

function rankSieve(host, frame, input, context) {
  const heap = arr(frame, 'heap'); if (heap) { heapTree(host, heap, 'rank-heap', context); label(host, 'The root is the retained top-k cutoff'); }
  else { const values = arr(frame, 'nums', 'sorted') || input.nums || [], pointers = frame.pointers?.nums || frame.pointers?.sorted || {}; const row = el('div', 'ss-rank-sieve'); values.slice(0, 64).forEach((v, i) => { const tile = actor(el('div', `ss-sieve-slot${Object.values(pointers).includes(i) ? ' is-active' : ''}`, v), `sieve:${i}`, 'cell', v); tile.append(el('small', '', Object.entries(pointers).filter(([, at]) => at === i).map(([name]) => name).join(' · ') || i)); row.append(tile); }); host.append(row); }
  meters(host, [['Wanted rank', input.k], ['Pivot currently separating the sieve', frame.vars?.pivot], ['Incoming candidate', frame.vars?.incoming]]);
  note(host, 'The sieve either retains k candidates or partitions the active value range. Colors follow actual pointers, not a precomputed kth answer.'); return true;
}

function gridCells(host, board, frame, options = {}) {
  const stage = el('div', `ss-grid-stage ${options.className || ''}`), grid = el('div', 'ss-terrain'); const width = board[0]?.length || 0; grid.style.gridTemplateColumns = `repeat(${Math.max(1, width)}, minmax(30px, 1fr))`;
  const activeR = value(frame, 'row', 'startRow'), activeC = value(frame, 'column', 'startColumn'), selected = options.selected || new Set();
  board.forEach((row, r) => row.forEach((v, c) => { const info = options.cell?.(v, r, c) || {}, key = `${r},${c}`, tile = actor(el('div', `ss-terrain-cell${r === activeR && c === activeC ? ' is-active' : ''}${selected.has(key) ? ' is-visited' : ''}${info.className ? ` ${info.className}` : ''}`), `${options.ns || 'terrain'}:${r}:${c}`, 'cell', `${v}:${info.value ?? ''}:${selected.has(key)}`); tile.append(el('strong', '', info.label ?? v), el('small', '', info.detail ?? `${r},${c}`)); if (info.height !== undefined) tile.style.setProperty('--ss-ground', `${Math.max(0, Math.min(100, info.height))}%`); grid.append(tile); }));
  if (!board.length || !width) grid.append(el('p', 'ss-empty', 'Empty terrain')); stage.append(grid); host.append(stage); return stage;
}

function cellSet(values, board) { const out = new Set(), width = board[0]?.length || 0; if (!values) return out; values.forEach((v, i) => { if (typeof v === 'string' && /^\d+,\d+$/.test(v)) out.add(v); else if (Array.isArray(v) && v.length === 2) out.add(v.join(',')); else if ((v === 0 || v === 1) && values.length === board.length * width && v) out.add(`${Math.floor(i / Math.max(1, width))},${i % Math.max(1, width)}`); }); return out; }

function watershed(host, frame, input) {
  const board = frame.matrix || input.heights || [], selected = cellSet(arr(frame, 'reachable'), board), max = Math.max(1, ...board.flat().filter(finite));
  const coast = el('div', `ss-watershed${frame.vars?.ocean === 'Atlantic' ? ' is-atlantic' : ''}`); coast.append(el('div', 'ss-pacific-coast', 'Pacific · top / left')); gridCells(coast, board, frame, { ns: 'watershed', selected, className: 'ss-height-map', cell: v => ({ height: finite(v) ? v / max * 100 : 0 }) }); coast.append(el('div', 'ss-atlantic-coast', 'Atlantic · bottom / right')); host.append(coast);
  meters(host, [['Ocean being surveyed', frame.vars?.ocean], ['This start reaches Pacific', frame.vars?.pacific], ['This start reaches Atlantic', frame.vars?.atlantic]]);
  note(host, 'Land elevations are the input. Tide colors show only a recorded reverse-reachable set or the verdict for one forward start; the full watershed is not solved by the renderer.'); return true;
}

function safeCoast(host, frame, input) {
  const board = frame.matrix || input.board || [], safe = cellSet(arr(frame, 'safe'), board), region = cellSet(arr(frame, 'region'), board), parents = arr(frame, 'parents'), width = board[0]?.length || 0, outside = board.length * width;
  function root(i) { let steps = 0; while (parents && parents[i] !== undefined && parents[i] !== i && steps++ <= parents.length) i = parents[i]; return i; }
  if (parents) board.forEach((row, r) => row.forEach((v, c) => { if (v === 'O' && root(r * width + c) === root(outside)) safe.add(`${r},${c}`); }));
  const enclosure = el('div', 'ss-enclosure'); gridCells(enclosure, board, frame, { ns: 'coast', selected: safe, cell: (v, r, c) => ({ className: `${v === 'X' ? 'is-wall' : v === 'safe' ? 'is-safe' : 'is-open'}${region.has(`${r},${c}`) ? ' is-surveyed-region' : ''}`, label: v === 'safe' ? 'O' : v, detail: v === 'safe' ? 'marked safe' : v === 'X' ? 'wall / captured' : 'open region' }) }); host.append(enclosure);
  meters(host, [['Recorded region reaches border', frame.vars?.touchesBoundary], ['Region size', frame.vars?.size]]);
  note(host, 'The enclosing wall surrounds an actual board snapshot. A dashed outline marks a surveyed component; green/blue protection appears only for recorded safe cells or a recorded DSU outside connection.'); return true;
}

function gateMaze(host, frame, input) {
  const board = frame.matrix || input.rooms || [], path = cellSet(arr(frame, 'path'), board);
  gridCells(host, board, frame, { ns: 'gate-maze', selected: path, className: 'ss-maze', cell: v => ({ className: v === -1 ? 'is-wall' : v === 0 ? 'is-gate' : v === 2147483647 ? 'is-unknown' : 'is-distance', label: v === -1 ? '■' : v === 0 ? 'EXIT' : v === 2147483647 ? '?' : v, detail: v === -1 ? 'wall' : v === 0 ? 'gate' : v === 2147483647 ? 'unmeasured room' : 'steps to gate' }) });
  meters(host, [['Distance just measured', frame.vars?.distance], ['Start row', frame.vars?.startRow], ['Start column', frame.vars?.startColumn]]);
  note(host, 'Exit signs are given gates. Rooms receive numbers only from the recorded grid; a backtracking path highlights its visited corridor without inventing distances for other rooms.'); return true;
}

function cloneAtlas(host, frame, input, context) {
  const pair = el('div', 'ss-twins'), original = el('div', 'ss-twin'), copies = el('div', 'ss-twin'); label(original, 'Original atlas · immutable objects'); network(original, frame, input, { ...context, width: 360 }, { ns: 'clone-original' });
  label(copies, 'Copy desk · recorded allocation evidence'); const cloned = arr(frame, 'cloned');
  if (cloned) network(copies, frame, input, { ...context, width: 360 }, { ns: 'clone-copies', model: { nodes: cloned.map(id => ({ id, label: `copy ${id}` })), edges: [], active: [frame.vars?.node].filter(v => v !== undefined) }, squares: true });
  else { const count = finite(frame.vars?.clones) ? frame.vars.clones : 0; chips(copies, Array.from({ length: Math.min(30, count) }, (_, i) => `new object ${i + 1}`), 'clone-allocation', { className: 'ss-copy-objects' }); note(copies, 'This method records allocation count, not every copied edge.'); } pair.append(original, copies); host.append(pair);
  note(host, 'The two desks use different actor namespaces. No original node is relabelled as its clone, and an unrecorded clone neighbor is never guessed.'); return true;
}

function classrooms(host, frame, input, context) {
  const orderMode = context.problemId === 'course-schedule-ii', ready = new Set(arr(frame, 'ready') || []), order = arr(frame, 'order', 'resolved') || [], colors = arr(frame, 'colors') || [];
  network(host, frame, input, context, { ns: orderMode ? 'course-calendar' : 'course-gates', layout: 'classrooms', squares: true, arrows: true, state: (node, i) => {
    if (order.includes(node.id) || colors[i] === 2) return { className: 'is-complete', label: 'done' };
    if (ready.has(node.id)) return { className: 'is-ready', label: 'ready' };
    const remaining = arr(frame, 'indegree')?.[i];
    return { label: colors[i] === 1 ? 'active' : remaining !== undefined ? remaining + ' left' : 'pending' };
  } });
  if (orderMode) { label(host, 'Recorded term calendar · prerequisites first'); chips(host, order, 'course-term', { className: 'ss-term-calendar', indices: true }); }
  else { label(host, 'Classroom gates currently ready'); chips(host, [...ready], 'course-ready', { className: 'ss-gate-row' }); }
  const active = arr(frame, 'active'); if (active) chips(host, active, 'course-active'); meters(host, [['Completed courses', frame.vars?.completed], ['Course under inspection', frame.vars?.course]]);
  note(host, orderMode ? 'The calendar grows from a recorded topological order or resolved prerequisite list. DFS colors represent its own traversal, not a computed future semester plan.' : 'Prerequisite arrows connect the given classrooms. Ready signs and closed/active gates come from recorded indegrees or DFS colors; cycles are not diagnosed in advance.'); return true;
}

function cycleCable(host, frame, input, context) {
  network(host, frame, input, context, { ns: 'cycle-cable', edgeClass: 'ss-link ss-cable', state: (node, i) => ({ className: arr(frame, 'peeled')?.[i] ? 'is-peeled' : '', label: arr(frame, 'lowLink')?.[i] !== undefined ? `low ${frame.arrays.lowLink[i]}` : arr(frame, 'degree')?.[i] !== undefined ? `degree ${frame.arrays.degree[i]}` : '' }) });
  const splice = el('div', 'ss-splice'); splice.append(el('span', '', `socket ${frame.vars?.u ?? '?'}`), el('strong', '', frame.vars?.cycle === true || frame.vars?.removable === true ? 'alternate route proved' : 'checking this cable'), el('span', '', `socket ${frame.vars?.v ?? '?'}`)); host.append(splice);
  const bridges = arr(frame, 'bridgeEdgeIDs'); if (bridges) { label(host, 'Bridge IDs recorded by low-link DFS'); chips(host, bridges, 'cycle-bridges'); }
  note(host, 'The cable board shows the actual graph snapshot. DSU cycle flags, alternate-path checks, low-link numbers and peeled leaves remain distinct forms of recorded evidence.'); return true;
}

function districtMap(host, frame, input, context) {
  const parents = arr(frame, 'parents'), visited = new Set(arr(frame, 'visited') || []), palette = ['district-a', 'district-b', 'district-c', 'district-d'];
  function root(i) { let steps = 0; while (parents && parents[i] !== undefined && parents[i] !== i && steps++ <= parents.length) i = parents[i]; return i; }
  network(host, frame, input, context, { ns: 'district-map', state: (node, i) => ({ className: parents ? palette[Math.abs(root(i)) % palette.length] : visited.has(node.id) ? 'is-complete' : '', label: parents ? `district ${root(i)}` : visited.has(node.id) ? 'visited' : 'unvisited' }) });
  label(host, 'Survey frontier'); chips(host, arr(frame, 'frontier', 'queue') || [], 'district-frontier'); meters(host, [['Districts counted so far', frame.vars?.components]]);
  note(host, 'District colors represent the recorded union-find groups. Traversal methods instead shade visited addresses; unseen addresses are not assigned a future component.'); return true;
}

function treeNetwork(host, frame, input, context) {
  network(host, frame, input, context, { ns: 'tree-network', layout: 'classrooms', edgeClass: 'ss-link ss-root-cable', squares: true, state: node => ({ className: (arr(frame, 'visited') || []).includes(node.id) ? 'is-complete' : '' }) });
  const tests = el('div', 'ss-inspection-seals'); tests.append(el('div', 'ss-seal', `${input.n ?? 0} given junctions`), el('div', 'ss-seal', `${input.edges?.length || 0} given cables`), el('div', `ss-seal${frame.vars?.cycle === true ? ' is-failed' : ''}`, frame.vars?.cycle === undefined ? 'cycle inspection in progress' : frame.vars.cycle ? 'cycle found' : 'latest union has no cycle')); host.append(tests);
  meters(host, [['Components still recorded', frame.vars?.components]]);
  note(host, 'A network tree needs one connected piece and no loop. The seals distinguish the given edge inventory from checks actually completed by the chosen algorithm.'); return true;
}

function wordRelay(host, frame, input, context) {
  if (frame.graph) network(host, frame, input, context, { ns: 'word-relay-graph' });
  else { const relay = el('div', 'ss-relay-track'); for (const [name, values, ns] of [['Start-side runners', arr(frame, 'front', 'frontier', 'queue') || [], 'relay-front'], ['Goal-side runners / current bucket', arr(frame, 'opposite', 'bucket') || [], 'relay-back']]) { const lane = el('div', 'ss-relay-lane'); label(lane, name); chips(lane, values, ns, { className: 'ss-word-runners' }); relay.append(lane); } host.append(relay); }
  const endpoint = el('div', 'ss-relay-endpoints'); endpoint.append(el('strong', '', input.beginWord), el('span', '', 'one-letter relay →'), el('strong', '', input.endWord)); host.append(endpoint);
  meters(host, [['Runner being expanded', frame.vars?.word], ['Sequence length recorded', value(frame, 'sequenceLength', 'combinedDepth')], ['Wildcard letter position', frame.vars?.omittedIndex]]);
  note(host, 'The relay uses recorded frontiers, buckets or explicit word edges. A line is never added merely because the renderer thinks two unseen words should connect.'); return true;
}

function flightMap(host, frame, input, context) {
  const tickets = input.tickets || [], airports = [...new Set([input.start || 'JFK', ...tickets.flat()])], model = { nodes: airports.map(id => ({ id, label: id })), edges: tickets, active: [frame.vars?.from, frame.vars?.to].filter(v => v !== undefined) };
  network(host, frame, input, context, { ns: 'itinerary-airports', model, arrows: true, squares: true, edgeClass: 'ss-link ss-flight-arc' });
  label(host, 'Current recorded boarding route'); chips(host, arr(frame, 'route', 'walk', 'currentWalk') || [], 'itinerary-walk', { className: 'ss-boarding-passes' });
  label(host, 'Finished-airport stack · may still need reversal'); chips(host, arr(frame, 'reverseRoute') || [], 'itinerary-finished');
  note(host, 'All shown flights are given tickets, including separate duplicate occurrences. Boarding passes follow the current recorded walk; finish order stays visibly separate from a completed route.'); return true;
}

function cableCrew(host, frame, input, context) {
  const points = input.points || [], xs = points.map(p => p[0]).filter(finite), ys = points.map(p => p[1]).filter(finite), lowX = Math.min(0, ...xs), lowY = Math.min(0, ...ys), rangeX = Math.max(1, Math.max(0, ...xs) - lowX), rangeY = Math.max(1, Math.max(0, ...ys) - lowY), width = Math.max(280, Math.min(900, Number(context.width) || 640)), positions = new Map(points.map((p, i) => [String(i), { x: 35 + (width - 70) * (p[0] - lowX) / rangeX, y: 230 - 190 * (p[1] - lowY) / rangeY }]));
  const current = frame.graph || { nodes: points.map((p, i) => ({ id: i, label: i })), edges: [], active: [] };
  network(host, frame, input, context, { ns: 'mst-map', model: current, positions, edgeClass: 'ss-link ss-copper-cable', state: (node, i) => ({ className: (arr(frame, 'inTree', 'used') || [])[i] ? 'is-complete' : '', label: `(${points[i] || []})` }) });
  const frontier = arr(frame, 'frontierCost'); if (frontier) { label(host, 'Recorded cheapest offers for each point'); chips(host, frontier, 'mst-offer', { indices: true }); }
  meters(host, [['Cable just priced', value(frame, 'addedCost', 'edgeCost')], ['Cost committed so far', frame.vars?.total], ['Candidate cable accepted', frame.vars?.accepted]]);
  note(host, 'Cables appear only from recorded chosen edges. The crew’s quote board and total show actual Prim/Kruskal state; no minimum spanning tree is computed for the picture.'); return true;
}

function signalClocks(host, frame, input, context) {
  let arrival = arr(frame, 'arrival'); if (!arrival && frame.matrix && finite(input.k)) arrival = frame.matrix[input.k - 1];
  network(host, frame, input, context, { ns: 'signal-clocks', arrows: true, state: (node, i) => ({ className: arrival && finite(arrival[i]) ? 'is-signaled' : '', label: arrival ? `clock ${text(arrival[i])}` : 'clock ?' }) });
  const wave = el('div', 'ss-signal-wave'); wave.append(el('span', '', `source ${input.k}`), actor(el('strong', '', value(frame, 'arrivalTime', 'time') ?? '?'), 'signal:clock', 'value'), el('span', '', 'recorded arrival')); host.append(wave);
  meters(host, [['Intermediate waypoint', frame.vars?.intermediate], ['Relaxation pass', frame.vars?.pass]]);
  note(host, 'Node clocks light only when a finite arrival is recorded. Floyd–Warshall displays the selected source row of its current matrix; the renderer does not run shortest paths.'); return true;
}

function risingRoute(host, frame, input) {
  const board = input.grid || [], threshold = value(frame, 'threshold', 'waterLevel'), visited = cellSet(arr(frame, 'visited', 'path'), board), max = Math.max(1, ...board.flat().filter(finite));
  const tank = el('div', 'ss-route-tank'); gridCells(tank, board, frame, { ns: 'swim-route', selected: visited, className: 'ss-height-map', cell: (v, r, c) => ({ height: finite(v) ? v / max * 100 : 0, className: finite(threshold) && v <= threshold ? 'is-submerged' : '', detail: r === 0 && c === 0 ? 'START' : r === board.length - 1 && c === board.length - 1 ? 'GOAL' : `height ${v}` }) }); host.append(tank);
  const water = actor(el('div', 'ss-level-gauge', finite(threshold) ? `trial / proved level ${threshold}` : 'no level tested yet'), 'swim:level', 'window', threshold); if (finite(threshold)) water.style.setProperty('--ss-water', `${Math.max(0, Math.min(100, threshold / max * 100))}%`); host.append(water);
  meters(host, [['Reachability verdict for this trial', frame.vars?.reachable], ['Current cell threshold', frame.vars?.threshold]]);
  note(host, 'Blue means a cell is physically submerged at the recorded trial level, not that a path to it has been proved. The brighter trail is the method’s recorded visited/path set only.'); return true;
}

function alphabetConstraints(host, frame, input, context) {
  const graph = frame.graph || { nodes: [...new Set((input.words || []).join(''))].sort().map(id => ({ id, label: id })), edges: [], active: [] };
  network(host, frame, input, context, { ns: 'alien-alphabet', model: graph, layout: 'alphabet', squares: true, arrows: true, height: 240 });
  label(host, 'Letter order / finish stack recorded by this method'); chips(host, arr(frame, 'order', 'finished') || [], 'alphabet-order', { className: 'ss-alphabet-slots' });
  label(host, 'Letters currently available / active'); chips(host, arr(frame, 'ready', 'active') || [], 'alphabet-active');
  note(host, 'Arrows are only the constraints recorded by the runner, not alphabet guesses made from the input words. DFS finish order and Kahn output remain explicitly labelled current state.'); return true;
}

function flightBudget(host, frame, input, context) {
  network(host, frame, input, context, { ns: 'flight-budget-map', arrows: true, squares: true, edgeClass: 'ss-link ss-fare-arc' });
  const layers = frame.matrix || (arr(frame, 'cost') ? [arr(frame, 'cost')] : []), budget = el('div', 'ss-flight-layers');
  layers.slice(0, 12).forEach((costs, i) => { const layer = el('div', 'ss-flight-layer'); label(layer, frame.matrix ? `${i} flights used` : `at most ${frame.vars?.flightsAllowed ?? '?'} flights`); chips(layer, costs, `fare-layer:${i}`, { indices: true, active: [input.dst] }); budget.append(layer); }); host.append(budget);
  meters(host, [['Allowed intermediate stops', input.k], ['Flights used in current state', frame.vars?.flightsUsed], ['Current fare', frame.vars?.cost]]);
  note(host, 'Each fare row is a recorded flight-count state. A cheap ticket cannot silently travel across several rows in one update; the picture preserves the method’s remaining stop budget.'); return true;
}

export const definitions = [
  ['invert-binary-tree', 'mirror-orchard', 'The branching mirror orchard', 'One recorded child swap at a time', mirrorOrchard],
  ['maximum-depth-of-binary-tree', 'depth-climber', 'The depth climber', 'Rungs from recorded heights and layers', depthClimber],
  ['diameter-of-binary-tree', 'diameter-bridge', 'The longest branch bridge', 'Two child trails meet at one turn', diameterBridge],
  ['balanced-binary-tree', 'branch-seesaw', 'The branch-height seesaw', 'Every fork must balance', branchBalance],
  ['same-tree', 'twin-blueprints', 'The paired blueprint inspection', 'Shape and value travel together', twinTrees],
  ['subtree-of-another-tree', 'branch-template', 'Fit the complete branch template', 'A template includes every descendant', subtreeTemplate],
  ['lowest-common-ancestor-of-a-binary-search-tree', 'ancestor-junction', 'The shared route junction', 'Two targets split at one ancestor', ancestorJunction],
  ['binary-tree-level-order-traversal', 'level-ferry', 'The level ferry', 'One depth per crossing', levelFerry],
  ['binary-tree-right-side-view', 'right-observer', 'The far-side observer', 'One visible fruit per depth', rightViewpoint],
  ['count-good-nodes-in-binary-tree', 'record-trail', 'The ancestor record trail', 'Meet the path high-water mark', recordTrail],
  ['validate-binary-search-tree', 'bst-checkpoint', 'The ancestor passport checkpoint', 'Every inherited border stays strict', bstCheckpoint],
  ['kth-smallest-element-in-a-bst', 'rank-arrivals', 'The ordered arrival desk', 'A ticket for the kth visit', kthVisitor],
  ['construct-binary-tree-from-preorder-and-inorder-traversal', 'assembly-conveyors', 'The traversal assembly yard', 'Preorder roots meet the inorder floor plan', assemblyTree],
  ['binary-tree-maximum-path-sum', 'gain-circuit', 'The best connected gain circuit', 'One branch rises; two may turn', pathCircuit],
  ['serialize-and-deserialize-binary-tree', 'tree-shipment', 'The tree shipping dock', 'Empty-child crates preserve shape', shippingCrates],
  ['subsets', 'choice-closet', 'The take-or-leave closet', 'One input hanger per choice', choices],
  ['subsets-ii', 'duplicate-copy-rack', 'The duplicate copy rack', 'Count copies without repeating a basket', choices],
  ['combination-sum', 'reusable-purse', 'The refillable coin fountain', 'A denomination may return to the purse', combinationPurse],
  ['combination-sum-ii', 'voucher-purse', 'The single-use voucher book', 'Each occurrence can be punched once', combinationPurse],
  ['permutations', 'seating-plan', 'The ordered seating rehearsal', 'Each guest needs a distinct position', seatingPlan],
  ['palindrome-partitioning', 'mirror-cuts', 'The mirror-piece cutting table', 'Cut only a proved palindrome piece', mirrorCuts],
  ['letter-combinations-of-a-phone-number', 'keypad-garden', 'The keypad letter garden', 'Recorded prefixes grow into shoots', phoneGarden],
  ['implement-trie-prefix-tree', 'letter-roads', 'The prefix-road junctions', 'Build only the word roads already inserted', letterRoads],
  ['design-add-and-search-words-data-structure', 'wildcard-gates', 'The wildcard corridor gates', 'One dot opens one letter depth', wildcardRoads],
  ['kth-largest-element-in-a-stream', 'stream-podium', 'The stream cutoff podium', 'Retain the top-k standing boundary', streamPodium],
  ['last-stone-weight', 'stone-arena', 'The stone collision arena', 'Only the next recorded collision changes the quarry', stoneArena],
  ['k-closest-points-to-origin', 'point-radar', 'The origin distance radar', 'Retained echoes on the given point map', pointsRadar],
  ['kth-largest-element-in-an-array', 'rank-sieve', 'The rank selection sieve', 'Partition or retain the current candidates', rankSieve],
  ['pacific-atlantic-water-flow', 'ocean-watershed', 'The two-ocean watershed', 'Recorded tides climb back through the land', watershed],
  ['surrounded-regions', 'safe-coast', 'The protected border coast', 'Only a recorded escape route keeps a region open', safeCoast],
  ['walls-and-gates', 'exit-maze', 'The nearest-exit corridor', 'Rooms light up with recorded gate distances', gateMaze],
  ['clone-graph', 'clone-atlas', 'The twin graph atlas desks', 'New object identities stay on the copy desk', cloneAtlas],
  ['course-schedule', 'prerequisite-gates', 'The prerequisite classroom gates', 'Open only the recorded available classrooms', classrooms],
  ['course-schedule-ii', 'term-calendar', 'The prerequisite term calendar', 'Recorded resolutions build the course order', classrooms],
  ['redundant-connection', 'cycle-cable', 'The redundant cable inspection', 'An alternate route makes a cable removable', cycleCable],
  ['number-of-connected-components-in-an-undirected-graph', 'district-map', 'The connected district survey', 'Current visits and unions color the map', districtMap],
  ['graph-valid-tree', 'network-inspector', 'The one-piece network inspection', 'Connectivity and no cycles are separate seals', treeNetwork],
  ['word-ladder', 'word-relay', 'The one-letter relay track', 'Only recorded frontier runners advance', wordRelay],
  ['reconstruct-itinerary', 'flight-map', 'The ticket boarding map', 'Current walk and reverse finish order remain separate', flightMap],
  ['min-cost-to-connect-all-points', 'cable-crew', 'The Manhattan cable crew', 'Commit only the edges the method has chosen', cableCrew],
  ['network-delay-time', 'signal-clocks', 'The network arrival clocks', 'Only recorded arrivals light the receivers', signalClocks],
  ['swim-in-rising-water', 'rising-route', 'The rising-water crossing tank', 'Submerged cells and proved paths are different', risingRoute],
  ['alien-dictionary', 'alphabet-constraints', 'The unknown alphabet constraints', 'Recorded arrows constrain the letter desk', alphabetConstraints],
  ['cheapest-flights-within-k-stops', 'flight-budget', 'The bounded-flight fare board', 'Every fare belongs to its own flight-count row', flightBudget]
];
