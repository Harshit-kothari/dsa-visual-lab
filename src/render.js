import { renderStoryScene } from './scenes.js';
export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function pretty(value, limit = 1500) {
  let text;
  try { text = JSON.stringify(value, (_, v) => v instanceof Map ? Object.fromEntries(v) : v instanceof Set ? [...v] : typeof v === 'bigint' ? v.toString() : v); }
  catch { text = String(value); }
  text ??= String(value);
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

const svgNS = 'http://www.w3.org/2000/svg';
function svgElement(tag, attributes, text) {
  const node = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderArray(label, values, pointers, highlights, options = {}) {
  const section = element('div', 'visual-state');
  section.append(element('div', 'array-label', `${label} · ${values.length} ${values.length === 1 ? 'item' : 'items'}`));
  const strip = element('div', `array-strip${options.bars ? ' bars-strip' : ''}`);
  strip.dataset.arrayLabel = label;
  const channel = options.primary ? 'primary' : label;
  const occurrences = new Map();
  const maximum = Math.max(1, ...values.filter(Number.isFinite).map(Math.abs));
  const indices = new Set(Array.isArray(highlights) ? highlights : []);
  const entries = Object.entries(pointers || {}).filter(([, v]) => Number.isInteger(v));
  for (const [i, value] of values.slice(0, 64).entries()) {
    const at = entries.filter(([, index]) => index === i);
    const cell = element('div', `array-cell${options.bars ? ' bar-cell' : ''}${at.length || indices.has(i) ? ' highlight' : ''}`);
    cell.dataset.index = i;
    const encoded = pretty(value, 120), occurrence = occurrences.get(encoded) || 0;
    occurrences.set(encoded, occurrence + 1);
    cell.dataset.motionKey = options.sorting ? `cell:${channel}:${encoded}:${occurrence}` : `cell:${channel}:${i}`;
    cell.dataset.motionRole = 'cell'; cell.dataset.motionValue = encoded;
    const tags = element('div', 'pointer-tags');
    at.forEach(([name], n) => { const pointer = element('span', `pointer-tag${n % 2 ? ' second' : ''}`, `${name} ↓`); pointer.dataset.motionKey = `pointer:${channel}:${name}`; pointer.dataset.motionRole = 'pointer'; tags.append(pointer); });
    cell.append(tags);
    if (options.bars && Number.isFinite(value) && value >= 0) {
      const track = element('div', 'bar-track'), bar = element('div', 'bar-fill');
      bar.style.setProperty('--bar-height', `${Math.max(2, 120 * value / maximum)}px`);
      bar.dataset.motionKey = `${cell.dataset.motionKey}:bar`; bar.dataset.motionRole = 'value'; bar.dataset.motionValue = String(value);
      const barLabel = element('span', '', String(value)); if (value / maximum < .15) barLabel.style.top = '-18px';
      bar.append(barLabel); track.append(bar); cell.append(track);
    } else cell.append(element('div', 'cell-value', typeof value === 'string' ? value || '∅' : pretty(value, 55)));
    cell.append(element('span', 'cell-index', String(i)));
    strip.append(cell);
  }
  section.append(strip);
  const left = pointers?.left ?? pointers?.l ?? pointers?.start;
  const right = pointers?.right ?? pointers?.r ?? pointers?.end;
  if (options.window && Number.isInteger(left) && Number.isInteger(right)) {
    strip.dataset.windowLeft = left; strip.dataset.windowRight = right;
    for (const cell of strip.children) if (Number(cell.dataset.index) >= left && Number(cell.dataset.index) <= right) cell.classList.add('in-window');
  }
  if (!values.length) section.append(element('p', 'diagram-note', 'Empty collection'));
  if (values.length > 64) section.append(element('p', 'diagram-note', `Showing the first 64 of ${values.length} values.`));
  const outside = entries.filter(([, index]) => index < 0 || index >= values.length);
  if (outside.length) section.append(element('p', 'diagram-note', outside.map(([key, v]) => `${key} = ${v} (outside the array)`).join(' · ')));
  return section;
}

function renderMatrix(matrix, frame, label = 'grid') {
  const section = element('div', 'visual-state');
  const width = Math.max(0, ...matrix.filter(Array.isArray).map(row => row.length));
  section.append(element('div', 'array-label', `Grid / table · ${matrix.length} × ${width}`));
  if (!matrix.length || !width) { section.append(element('p', 'diagram-note', 'Empty grid')); return section; }
  const grid = element('div', 'matrix');
  grid.style.gridTemplateColumns = `26px repeat(${Math.min(width, 20) || 1}, minmax(31px, auto))`;
  grid.append(element('div', 'matrix-axis', 'r/c'));
  for (let c = 0; c < Math.min(width, 20); c++) grid.append(element('div', 'matrix-axis', String(c)));
  const row = frame.vars?.row ?? frame.vars?.r ?? frame.vars?.i;
  const column = frame.vars?.column ?? frame.vars?.col ?? frame.vars?.c ?? frame.vars?.j;
  for (let r = 0; r < Math.min(matrix.length, 20); r++) {
    grid.append(element('div', 'matrix-axis', String(r)));
    for (let c = 0; c < Math.min(width, 20); c++) {
      const active = r === row && c === column;
      const cell = element('div', `matrix-cell${active ? ' highlight' : ''}`, pretty(matrix[r]?.[c] ?? '', 30));
      cell.dataset.motionKey = `matrix:${label}:${r}:${c}`; cell.dataset.motionRole = 'cell'; cell.dataset.motionValue = `${pretty(matrix[r]?.[c])}:${active}`;
      cell.title = `Row ${r}, column ${c}`;
      grid.append(cell);
    }
  }
  section.append(grid);
  if (matrix.length > 20 || width > 20) section.append(element('p', 'diagram-note', 'Showing the first 20 rows and columns. Use a smaller example to inspect every cell.'));
  return section;
}

function graphDiagram(graph, width, context = {}) {
  const all = graph.nodes || [];
  const nodes = all.slice(0, 32).map((node, i) => typeof node === 'object' && node !== null ? { ...node, id: String(node.id ?? i), label: String(node.label ?? node.id ?? i) } : { id: String(node), label: String(node) });
  const linear = context.category === 'Linked List';
  const columns = Math.max(1, Math.min(8, Math.floor(width / 85)));
  const trie = context.category === 'Tries';
  const levels = new Map();
  if (trie && nodes.length) {
    const indegree = new Map(nodes.map(node => [node.id, 0]));
    for (const [u, v] of graph.edges || []) indegree.set(String(v), (indegree.get(String(v)) || 0) + 1);
    const queue = nodes.filter(node => !indegree.get(node.id)).map(node => node.id);
    queue.forEach(id => levels.set(id, 0));
    for (let p = 0; p < queue.length; p++) for (const [u, v] of graph.edges || []) if (String(u) === queue[p] && !levels.has(String(v))) { levels.set(String(v), levels.get(queue[p]) + 1); queue.push(String(v)); }
  }
  const height = trie ? Math.max(180, (Math.max(0, ...levels.values()) + 1) * 65 + 25) : linear ? Math.max(165, Math.ceil(nodes.length / columns) * 95 + 40) : nodes.length > 12 ? 310 : 230;
  const svg = svgElement('svg', { width, height, viewBox: `0 0 ${width} ${height}`, class: 'diagram-svg visual-state', role: 'img', 'aria-label': `Graph with ${all.length} nodes` });
  const radius = Math.min(width * .36, height * .36);
  const positions = new Map(nodes.map((n, i) => {
    if (linear) return [n.id, { x: width / (Math.min(nodes.length, columns) + 1) * (i % columns + 1), y: Math.floor(i / columns) * 95 + 70 }];
    if (trie) { const level = levels.get(n.id) || 0, peers = nodes.filter(node => (levels.get(node.id) || 0) === level); return [n.id, { x: width / (peers.length + 1) * (peers.findIndex(node => node.id === n.id) + 1), y: level * 65 + 32 }]; }
    const angle = 2 * Math.PI * i / Math.max(nodes.length, 1) - Math.PI / 2;
    return [n.id, { x: width / 2 + (nodes.length === 1 ? 0 : Math.cos(angle) * radius), y: height / 2 + (nodes.length === 1 ? 0 : Math.sin(angle) * radius) }];
  }));
  const active = new Set((graph.active || []).map(String));
  const markerId = `graph-arrow-${++graphDiagram.count}`;
  if (graph.directed) {
    const defs = svgElement('defs', {});
    const marker = svgElement('marker', { id: markerId, markerWidth: 7, markerHeight: 7, refX: 6, refY: 3.5, orient: 'auto' });
    marker.append(svgElement('path', { d: 'M0,0 L7,3.5 L0,7', style: 'fill:#91a5c6;stroke:none' })); defs.append(marker); svg.append(defs);
  }
  for (const edge of (graph.edges || []).slice(0, 120)) {
    const u = Array.isArray(edge) ? edge[0] : edge.from ?? edge.source;
    const v = Array.isArray(edge) ? edge[1] : edge.to ?? edge.target;
    const from = positions.get(String(u)), to = positions.get(String(v));
    if (!from || !to) continue;
    if (String(u) === String(v)) {
      const direction = from.y > 70 ? -1 : 1;
      const attrs = { d: `M ${from.x - 12} ${from.y + direction * 14} C ${from.x - 55} ${from.y + direction * 70}, ${from.x + 55} ${from.y + direction * 70}, ${from.x + 12} ${from.y + direction * 14}` };
      if (graph.directed) attrs['marker-end'] = `url(#${markerId})`;
      svg.append(svgElement('path', { ...attrs, 'data-motion-key': `edge:${u}:${v}`, 'data-motion-role': 'edge' }));
      continue;
    }
    const dx = to.x - from.x, dy = to.y - from.y, distance = Math.hypot(dx, dy) || 1;
    const attrs = { x1: from.x + dx / distance * 19, y1: from.y + dy / distance * 19, x2: to.x - dx / distance * 22, y2: to.y - dy / distance * 22 };
    if (graph.directed) attrs['marker-end'] = `url(#${markerId})`;
    svg.append(svgElement('line', { ...attrs, 'data-motion-key': `edge:${u}:${v}`, 'data-motion-role': 'edge' }));
    const weight = Array.isArray(edge) ? edge[2] : edge.weight;
    if (weight !== undefined) svg.append(svgElement('text', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - 9, class: 'edge-label' }, String(weight)));
  }
  for (const node of nodes) {
    const p = positions.get(node.id);
    svg.append(svgElement('circle', { cx: p.x, cy: p.y, r: 21, class: active.has(node.id) ? 'active' : '', 'data-motion-key': `node:${node.id}`, 'data-motion-role': 'node', 'data-motion-value': String(active.has(node.id)) }));
    const label = node.label.length > 10 ? `${node.label.slice(0, 9)}…` : node.label;
    const text = svgElement('text', { x: p.x, y: p.y, class: active.has(node.id) ? 'active-label' : '', 'data-motion-key': `node-label:${node.id}`, 'data-motion-role': 'node', 'data-motion-value': node.label }, label);
    text.append(svgElement('title', {}, node.label)); svg.append(text);
    if (linear && !(graph.edges || []).some(edge => String(Array.isArray(edge) ? edge[0] : edge.from ?? edge.source) === node.id)) svg.append(svgElement('text', { x: p.x, y: p.y + 35, class: 'null-label' }, 'next = null'));
  }
  return { svg, omitted: all.length > nodes.length };
}
graphDiagram.count = 0;

function treeDiagram(values, width, frame, namespace = 'tree') {
  const nodes = [], edges = [];
  if (values.length && values[0] !== null) {
    nodes.push({ value: values[0], left: 0, right: width, depth: 0, index: 0 });
    let offset = 1;
    for (let p = 0; p < nodes.length && offset < values.length && nodes.length < 63; p++) {
      const parent = nodes[p], middle = (parent.left + parent.right) / 2;
      for (const side of [0, 1]) {
        if (offset >= values.length) break;
        const value = values[offset], index = offset++;
        if (value === null) continue;
        const child = { value, left: side ? middle : parent.left, right: side ? parent.right : middle, depth: parent.depth + 1, index };
        nodes.push(child); edges.push([parent, child]);
      }
    }
  }
  const height = Math.max(160, (Math.max(0, ...nodes.map(n => n.depth)) + 1) * 65 + 20);
  const svg = svgElement('svg', { width, height, viewBox: `0 0 ${width} ${height}`, class: 'diagram-svg visual-state', role: 'img', 'aria-label': `Binary tree, ${nodes.length} visible nodes` });
  for (const [a, b] of edges) svg.append(svgElement('line', { x1: (a.left + a.right) / 2, y1: a.depth * 65 + 30, x2: (b.left + b.right) / 2, y2: b.depth * 65 + 30, 'data-motion-key': `${namespace}-edge:${a.index}:${b.index}`, 'data-motion-role': 'edge' }));
  const current = frame.vars?.node ?? frame.vars?.value ?? frame.vars?.current;
  const occurrences = new Map();
  for (const node of nodes) {
    const x = (node.left + node.right) / 2, y = node.depth * 65 + 30;
    const occurrence = occurrences.get(node.value) || 0; occurrences.set(node.value, occurrence + 1);
    const key = `${node.value}:${occurrence}`;
    svg.append(svgElement('circle', { cx: x, cy: y, r: 19, class: node.value === current ? 'active' : '', 'data-motion-key': `${namespace}:${key}`, 'data-motion-role': 'node' }));
    svg.append(svgElement('text', { x, y, 'data-motion-key': `${namespace}-label:${key}`, 'data-motion-role': 'node' }, pretty(node.value, 9)));
  }
  return { svg, omitted: values.filter(v => v !== null).length > nodes.length };
}

export function renderFrame(container, variables, frame, input, context = {}) {
  container.replaceChildren(); variables.replaceChildren();
  container.dataset.kind = context.problemId === 'two-sum' && /map/.test(context.approachId || '') ? 'map' : 'standard';
  let hasVisual = false;
  const style = typeof getComputedStyle === 'function' ? getComputedStyle(container) : {};
  const width = Math.max(240, (container.clientWidth || 500) - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0));
  const storyRendered = context.storyMode !== false && renderStoryScene(container, frame, input, { ...context, width });
  if (storyRendered) container.dataset.kind = 'story';
  hasVisual = storyRendered;
  if (!storyRendered) {
  if (Array.isArray(frame.tree)) {
    const section = element('div'); section.append(element('div', 'array-label', 'Binary tree · compact level-order input'));
    const result = treeDiagram(frame.tree, width, frame); section.append(result.svg);
    if (result.omitted) section.append(element('p', 'diagram-note', 'Some nodes are omitted; use a smaller tree for a readable view.'));
    container.append(section); hasVisual = true;
  }
  if (frame.graph?.nodes) {
    const section = element('div'); section.append(element('div', 'array-label', 'Nodes & connections'));
    const result = graphDiagram(frame.graph, width, context); section.append(result.svg);
    if (result.omitted) section.append(element('p', 'diagram-note', 'Showing the first 32 nodes.'));
    container.append(section); hasVisual = true;
  }
  if (Array.isArray(frame.matrix)) { container.append(renderMatrix(frame.matrix, frame)); hasVisual = true; }
  let arrays = Object.entries(frame.arrays || {}).filter(([, v]) => Array.isArray(v));
  if (!hasVisual && !arrays.length) arrays = Object.entries(input).filter(([, v]) => Array.isArray(v) && !v.some(Array.isArray));
  for (const [arrayIndex, [label, values]] of arrays.slice(0, 6).entries()) {
    if (/heap/.test(context.approachId || '') && /heap|lower|upper|small|large/i.test(label) && values.length > 0 && values.length <= 31 && values.every(Number.isFinite)) {
      const section = element('div', 'visual-state'); section.append(element('div', 'array-label', `Heap · ${label}`), treeDiagram(values, width, frame, `heap-${label}`).svg); container.append(section); hasVisual = true; continue;
    }
    const nested = values.length && values.every(Array.isArray) && values.every(row => row.length === values[0].length);
    if (nested && values[0].length > 2) { container.append(renderMatrix(values, frame, label)); hasVisual = true; continue; }
    const pointers = frame.pointers?.[label] || (Object.values(frame.pointers || {}).some(Number.isInteger) ? frame.pointers : {});
    const highlights = frame.highlights?.[label] || [];
    const bars = ['height', 'prices'].includes(label) && values.length <= 25 && values.every(v => Number.isFinite(v) && v >= 0);
    const sorting = /sort|quick|permut|heap/i.test(context.approachId || '') && !/dp|count|prefix|suffix|cost|leftMax|rightMax/i.test(label);
    container.append(renderArray(label, values, pointers, highlights, { primary: arrayIndex === 0, sorting, bars, window: context.category === 'Sliding Window' || /binary|rotated/.test(context.problemId || '') })); hasVisual = true;
  }
  if (context.problemId === 'two-sum' && /map/.test(context.approachId || '')) {
    const section = element('div', 'visual-state'); section.append(element('div', 'array-label', 'Seen values → original indices'));
    const map = element('div', 'hash-map'), entries = Object.entries(frame.vars?.indices || {});
    for (const [value, index] of entries) {
      const item = element('div', 'map-entry'); item.dataset.motionKey = `map:${value}`; item.dataset.motionRole = 'cell'; item.dataset.motionValue = String(index);
      item.append(element('span', '', value), element('span', 'map-arrow', '→'), element('span', '', String(index))); map.append(item);
    }
    if (!entries.length) map.append(element('span', 'map-empty', 'Empty — no earlier values yet'));
    section.append(map); container.append(section); hasVisual = true;
  }
  }
  const tray = element('div', 'state-tray');
  if (context.problemId === 'two-sum' && frame.vars?.complement !== undefined) {
    const index = frame.pointers?.nums?.i;
    if (Number.isInteger(index) && input.nums[index] !== undefined) {
      const equation = element('div', 'state-equation', `${input.target} − ${input.nums[index]} = ${frame.vars.complement}`);
      equation.dataset.motionKey = 'complement-equation'; equation.dataset.motionRole = 'value'; equation.dataset.motionValue = equation.textContent;
      equation.append(element('span', '', 'complement to look up')); tray.append(equation);
    }
  } else {
    const useful = /^(current|curr|previous|prev|savedNext|head|newHead|row|column|total|best|area|profit|remaining|median|position)$/;
    for (const [name, value] of Object.entries(frame.vars || {}).filter(([key, v]) => useful.test(key) && (v === null || ['number', 'string', 'boolean'].includes(typeof v))).slice(-4)) {
      const chip = element('div', 'state-chip'); chip.dataset.motionKey = `state:${name}`; chip.dataset.motionRole = 'value'; chip.dataset.motionValue = pretty(value, 80);
      chip.append(element('span', '', name), element('strong', '', pretty(value, 80))); tray.append(chip);
    }
  }
  if (tray.children.length && !storyRendered) container.append(tray);
  for (const [label, value] of Object.entries(frame.vars || {}).filter(([key]) => key !== 'input').slice(0, 16)) {
    const cell = element('div', 'variable'); cell.append(element('span', '', label), element('code', '', pretty(value, 1000))); variables.append(cell);
  }
  if (!hasVisual) {
    const current = Object.entries(frame.vars || {}).filter(([key]) => key !== 'input').slice(0, 4);
    if (current.length) {
      const strip = element('div', 'scene-stats');
      for (const [name, value] of current) {
        const cell = element('div', 'scene-stat'); cell.dataset.motionKey = `stat:${name}`; cell.dataset.motionRole = 'value'; cell.dataset.motionValue = pretty(value, 250); cell.append(element('span', '', name), element('code', '', pretty(value, 250))); strip.append(cell);
      }
      container.append(strip);
    } else container.append(element('p', 'empty-state', 'Inspect the decision and algorithm state below.'));
  }
  for (const strip of container.querySelectorAll('[data-window-left]')) {
    const cells = [...strip.children], left = cells.find(cell => Number(cell.dataset.index) === Number(strip.dataset.windowLeft)), right = cells.find(cell => Number(cell.dataset.index) === Number(strip.dataset.windowRight));
    if (!left || !right || Number(strip.dataset.windowLeft) > Number(strip.dataset.windowRight) || left.offsetTop !== right.offsetTop) continue;
    const band = element('div', 'window-band'); band.dataset.motionKey = `window:${strip.dataset.arrayLabel}`; band.dataset.motionRole = 'window';
    band.style.left = `${left.offsetLeft - 4}px`; band.style.top = `${left.offsetTop + 19}px`; band.style.width = `${right.offsetLeft + right.offsetWidth - left.offsetLeft + 8}px`; band.style.height = `${left.offsetHeight - 24}px`; strip.prepend(band);
  }
}

export function composeScenes(frames) {
  let visual = {}, vars = {};
  return frames.map(frame => {
    if (['matrix', 'graph', 'tree'].some(key => frame[key] !== undefined && visual[key] === undefined) && !Object.keys(frame.arrays || {}).length) visual = { ...visual, arrays: {} };
    if (Object.keys(frame.arrays || {}).length) visual = { ...visual, arrays: frame.arrays };
    for (const key of ['matrix', 'graph', 'tree', 'pointers', 'highlights', 'story']) if (frame[key] !== undefined && (key !== 'pointers' || Object.keys(frame[key]).length)) visual = { ...visual, [key]: frame[key] };
    vars = { ...vars, ...frame.vars };
    return { ...visual, ...frame, arrays: Object.keys(frame.arrays || {}).length ? frame.arrays : visual.arrays, pointers: Object.keys(frame.pointers || {}).length ? frame.pointers : visual.pointers, vars };
  });
}
