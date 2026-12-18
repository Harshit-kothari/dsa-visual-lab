import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packs } from '../src/packs/foundations.js';
import { execute } from '../src/trace.js';
import { composeScenes } from '../src/render.js';
import { definitions } from '../src/scenes-foundations.js';

// Deliberately no layout engine or animation timer: geometry and recorded-state
// correspondence are verified here; shared motion interpolation has its own tests.
class Element {
  constructor(tag) { this.tagName = tag; this.children = []; this.attributes = {}; this.dataset = {}; this.className = ''; this._text = ''; }
  append(...children) { for (const child of children) { child.parentElement = this; this.children.push(child); } }
  setAttribute(name, value) { this.attributes[name] = String(value); if (name === 'class') this.className = String(value); if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  get textContent() { return this._text + this.children.map(child => child.textContent).join(''); }
  set textContent(value) { this._text = String(value); this.children = []; }
}
globalThis.document = { createElement: name => new Element(name), createElementNS: (_, name) => new Element(name) };
const descendants = root => root.children.flatMap(child => [child, ...descendants(child)]);
const actors = root => descendants(root).filter(child => child.dataset.motionKey);
const classes = (root, name) => descendants(root).filter(child => child.className.split(' ').includes(name));
const actor = (root, key) => actors(root).find(child => child.dataset.motionKey === key);
const renderers = new Map(definitions.map(([id, , , , render]) => [id, render]));
function render(id, frame, input, approachId = '', width = 360) { const host = new Element('section'); assert.equal(renderers.get(id)(host, frame, input, { problemId: id, approachId, width }), true); return host; }
const existingFoundationIds = new Set(['trapping-rain-water', 'container-with-most-water', 'best-time-to-buy-and-sell-stock', 'valid-parentheses', 'daily-temperatures', 'car-fleet', 'koko-eating-bananas', 'lru-cache']);

test('all 37 missing foundation problems have unique meaningful scene identities', () => {
  assert.equal(definitions.length, 37);
  assert.deepEqual([...renderers.keys()].sort(), packs.filter(pack => !existingFoundationIds.has(pack.id)).map(pack => pack.id).sort());
  for (const column of [0, 1, 2, 3]) assert.equal(new Set(definitions.map(row => row[column])).size, 37, `column ${column} must be unique`);
  assert.ok(definitions.every(([, , title, identity, renderer]) => title.length > 10 && identity.length > 30 && typeof renderer === 'function'));
});

test('every current frame, approach and published fixture renders without mutation or ambiguous keys', () => {
  let count = 0;
  const geometry = new Set(['x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'width', 'height', 'viewBox', 'd', 'points']);
  for (const [id] of definitions) {
    const pack = packs.find(pack => pack.id === id);
    for (const approach of pack.approaches) for (const input of [pack.input, ...pack.tests.map(fixture => fixture.input)]) {
      const trace = execute(pack, approach.id, input), original = JSON.stringify(trace);
      for (const frame of trace.frames) {
        const before = JSON.stringify(input), host = render(id, frame, input, approach.id), all = descendants(host), keyed = actors(host);
        const where = `${id}/${approach.id}: ${frame.message}`;
        assert.ok(all.some(child => child.tagName === 'svg'), where);
        assert.ok(classes(host, 'fd-caption').length, `${where}: explain the visual marks`);
        assert.equal(new Set(keyed.map(child => child.dataset.motionKey)).size, keyed.length, where);
        assert.ok(keyed.every(child => ['cell', 'node', 'edge', 'window', 'pointer', 'value'].includes(child.dataset.motionRole)), where);
        for (const child of all) for (const [name, value] of Object.entries(child.attributes)) if (geometry.has(name)) assert.doesNotMatch(value, /NaN|Infinity|undefined/, `${where}: ${name}=${value}`);
        assert.equal(JSON.stringify(input), before);
        count++;
      }
      assert.equal(JSON.stringify(trace), original, `${id}/${approach.id}: frames must remain immutable`);
    }
  }
  assert.ok(count > 3500, `exercised ${count} current frames`);
});

const pairRun = (approach, input, width) => {
  const pack = packs.find(p => p.id === 'two-sum');
  return composeScenes(execute(pack, approach, input).frames).map(frame => render(pack.id, frame, input, approach, width));
};

test('Two Sum teaches each method from the first frame with no look-ahead', () => {
  const input = { nums: [9, 4, -1, 6], target: 5 };
  const captions = new Set();
  for (const method of ['brute-force','sorting','one-pass-map','two-pass-map']) {
    const frames = pairRun(method, input, 320);
    const first = frames[0];
    captions.add(classes(first,'fd-caption')[0].textContent);
    assert.equal(classes(first, 'fd-pair-pointer').length, 0);
    assert.match(actor(first, 'partner:equation').textContent, /\?/);
    assert.equal(classes(first, 'fd-map-item').length, 0);
    assert.ok(frames.every(frame => classes(frame, 'fd-index-map').length === Number(method.endsWith('-map'))));
    assert.equal(actor(frames.at(-1), 'fd:return').textContent, '[2,3]');
  }
  assert.equal(captions.size, 4);
});

test('Two Sum arithmetic and wires follow the chosen terms and original indices through sorting', () => {
  const input = { nums: [9, 4, -1, 6], target: 5 };
  const brute = pairRun('brute-force', input);
  assert.equal(actor(brute[1], 'partner:equation').textContent, '9 + 4 = 13');
  assert.match(actor(brute[1], 'partner:status').textContent, /Above target 5/);
  assert.equal(classes(brute[1],'fd-flow').length,2);
  assert.equal(actor(brute.at(-1), 'partner:equation').textContent, '-1 + 6 = 5');
  const sorted = pairRun('sorting',input);
  assert.deepEqual(classes(sorted[1],'fd-pair-item').map(g=>g.dataset.original), ['2','1','3','0']);
  assert.equal(actor(sorted[1], 'partner:item:2').dataset.motionValue, '-1');
  assert.ok(actor(sorted[1], 'partner:wire:2'));
  assert.ok(actor(sorted[1], 'partner:wire:0'));
  assert.ok(actor(sorted.at(-1), 'partner:wire:3'));
});

test('Two Sum lookup distinguishes a stored value, two equal values and an invalid self-match', () => {
  const one = pairRun('one-pass-map',{nums:[4,1,4],target:8});
  assert.equal(actor(one[1],'partner:equation').textContent,'8 − 4 = 4');
  assert.equal(actor(one[1],'partner:map:4'), undefined);
  assert.equal(actor(one[2],'partner:equation').textContent,'4  →  index 0');
  assert.ok(classes(one[2],'is-new').length);
  assert.equal(classes(one.at(-1),'is-hit').length,1);
  assert.equal(classes(one.at(-1),'fd-pair-pointer').length,2);
  const two = pairRun('two-pass-map',{nums:[4,7],target:8});
  const same = two.find(host=>classes(host,'is-self').length);
  assert.match(actor(same,'partner:status').textContent,/Same index/);
  assert.equal(classes(same,'is-match').length,0);
  assert.equal(actor(two.at(-1),'partner:status').textContent,'No valid pair');
});

test('narrow Two Sum views retain both distant active terms and their full original indices', () => {
  const input = { nums: [...Array.from({ length: 20 }, (_,i)=>i+1), 190], target: 191 };
  for (const width of [260,320,375,414,600]) {
    const host = pairRun('one-pass-map',input,width).at(-1);
    const svg = classes(host,'fd-pair')[0];
    const span = Number(svg.getAttribute('viewBox').split(' ')[2]);
    assert.ok(span <= width);
    assert.ok(actor(host,'partner:wire:0'));
    assert.ok(actor(host,'partner:wire:20'));
    assert.match(actor(host,'partner:item:20').textContent, /#20/);
    for (const tile of classes(host,'fd-pair-item')) {
      const box = tile.children[0], x = Number(box.getAttribute('x'));
      assert.ok(x >= 0 && x + Number(box.getAttribute('width')) <= span);
    }
  }
});

test('small input scenes fit centered content and negative bars stay above their labels', () => {
  for (const id of ['valid-sudoku','min-stack','binary-search','search-a-2d-matrix','reverse-linked-list']) {
    const pack = packs.find(p=>p.id===id), input=pack.input, method=pack.approaches[0].id;
    const host=render(id,execute(pack, method, input).frames[0], input, method, 320);
    assert.equal(classes(host, 'fd-compact').length,1,id);
  }
  const host = render('sliding-window-maximum', {}, {nums: [4,-100,-2], k: 2});
  const negative = actor(host, 'max:bar:1');
  assert.ok(Number(negative.getAttribute('y'))+Number(negative.getAttribute('height'))<180);
});

test('long window traces keep a late active endpoint in view', () => {
  const input = { s: 'abcdefghijklmnopqrstuvwxyzabcdefghijk' };
  const host = render('longest-substring-without-repeating-characters', {pointers:{characters:{left:30,right:36}}},input);
  assert.ok(actor(host, 'window-letter:36'));
  assert.equal(actor(host, 'window:distinct').dataset.motionValue,'30:36');
});

test('the duplicate turnstile follows actual tests and never opens a future verdict', () => {
  const pack = packs.find(pack => pack.id === 'contains-duplicate'), input = { nums: [1, 2, 1] }, frames = execute(pack, 'set', input).frames;
  const initial = render(pack.id, frames[0], input), repeated = frames.find(frame => frame.vars?.duplicate === true), final = render(pack.id, repeated, input);
  assert.equal(classes(initial, 'fd-stop').length, 0);
  assert.equal(classes(final, 'fd-stop').length, 1);
  assert.equal(actor(initial, 'gate:arm').dataset.motionKey, actor(final, 'gate:arm').dataset.motionKey);
  assert.notEqual(actor(initial, 'gate:arm').getAttribute('d'), actor(final, 'gate:arm').getAttribute('d'));
  assert.equal(classes(initial, 'fd-result').length, 0);
  assert.match(final.textContent, /repeat observed/);
});

test('letter balances change magnitude only with recorded count updates', () => {
  const input = { s: 'aab', t: 'aba' }, pack = packs.find(pack => pack.id === 'valid-anagram'), frames = execute(pack, 'frequency', input).frames;
  const two = frames.find(frame => frame.vars?.balance?.a === 2), zero = frames.find(frame => frame.vars?.balance?.a === 0);
  const first = actor(render(pack.id, two, input), 'balance:a'), last = actor(render(pack.id, zero, input), 'balance:a');
  assert.equal(first.dataset.motionValue, '2'); assert.equal(last.dataset.motionValue, '0');
  assert.ok(Number(first.getAttribute('height')) > 0); assert.equal(Number(last.getAttribute('height')), 0);
});

test('glass windows use recorded endpoints rather than computing an optimal future substring', () => {
  const input = { s: 'abcabcbb' }, id = 'longest-substring-without-repeating-characters', frames = execute(packs.find(pack => pack.id === id), 'last-seen', input).frames;
  const dry = render(id, frames[0], input); assert.equal(actor(dry, 'window:distinct'), undefined);
  const early = frames.find(frame => frame.pointers?.characters?.left === 0 && frame.pointers?.characters?.right === 0);
  const moved = frames.find(frame => frame.pointers?.characters?.left === 1 && frame.pointers?.characters?.right === 3);
  const first = actor(render(id, early, input), 'window:distinct'), second = actor(render(id, moved, input), 'window:distinct');
  assert.equal(first.dataset.motionValue, '0:0'); assert.equal(second.dataset.motionValue, '1:3');
  assert.notEqual(first.getAttribute('x'), second.getAttribute('x'));
  assert.ok(Number(second.getAttribute('width')) > Number(first.getAttribute('width')));
});

test('search shutters reflect inclusive, exclusive and linear-search pointer fields', () => {
  const id = 'binary-search', input = { nums: [1, 3, 5, 7, 9], target: 7 }, pack = packs.find(pack => pack.id === id);
  for (const method of ['halve-range', 'lower-bound', 'bundled-library-bisect']) {
    const frames = execute(pack, method, input).frames.filter(frame => Object.keys(frame.pointers || {}).length), roots = frames.map(frame => render(id, frame, input, method));
    assert.ok(roots.some(root => classes(root, 'fd-shutter').length > 0));
    assert.ok(roots.some(root => actor(root, 'search:probe')));
  }
  const frame = execute(pack, 'linear-scan', input).frames.find(frame => frame.pointers?.nums?.i === 2), host = render(id, frame, input);
  assert.equal(classes(host, 'fd-shutter').length, 0);
  assert.ok(actor(host, 'search:probe'));
});

test('node identity actors stay stable while actual linked arrows reverse', () => {
  const id = 'reverse-linked-list', input = { values: [1, 2, 3] }, frames = execute(packs.find(pack => pack.id === id), 'iterative-links', input).frames;
  const before = frames.find(frame => frame.graph?.edges.some(([a, b]) => a === 'n0' && b === 'n1'));
  const after = frames.find(frame => frame.graph?.edges.some(([a, b]) => a === 'n1' && b === 'n0'));
  const first = render(id, before, input), second = render(id, after, input);
  assert.ok(actor(first, `linked:${id}:edge:n0->n1`));
  assert.equal(actor(second, `linked:${id}:edge:n0->n1`), undefined);
  assert.ok(actor(second, `linked:${id}:edge:n1->n0`));
  assert.deepEqual(actors(first).filter(child => child.dataset.nodeId).map(child => child.dataset.motionKey), actors(second).filter(child => child.dataset.nodeId).map(child => child.dataset.motionKey));
});

test('random-copy links and clone identities are never fabricated before allocation', () => {
  const id = 'copy-list-with-random-pointer', input = { nodes: [[7, null], [13, 0]] }, pack = packs.find(pack => pack.id === id), frames = execute(pack, 'identity-map', input).frames;
  const initial = render(id, frames[0], input);
  assert.equal(descendants(initial).filter(child => child.dataset.nodeId?.startsWith('c')).length, 0);
  const recorded = frames.find(frame => frame.vars?.randomLinks?.includes('c1 → c0'));
  const complete = render(id, recorded, input);
  assert.ok(actor(complete, 'random:c1->c0'));
  assert.equal(descendants(complete).filter(child => child.dataset.nodeId?.startsWith('c')).length, 2);
});

test('histogram outlines use recorded candidates, while input bars appear immediately', () => {
  const id = 'largest-rectangle-in-histogram', input = { heights: [2, 1, 2] }, frames = execute(packs.find(pack => pack.id === id), 'all-intervals', input).frames;
  const empty = render(id, frames[0], input); assert.equal(classes(empty, 'fd-building').length, 3); assert.equal(classes(empty, 'fd-survey').length, 0);
  const candidate = frames.find(frame => frame.vars?.area === 3 && frame.pointers?.heights?.left === 0 && frame.pointers?.heights?.right === 2);
  const outline = actor(render(id, candidate, input), 'histogram:rectangle'); assert.ok(outline); assert.equal(outline.dataset.motionValue, '0:2:1');
});

test('scoped CSS provides responsive SVGs and reduced-motion support without perpetual effects', () => {
  const css = readFileSync(new URL('../src/scenes-foundations.css', import.meta.url), 'utf8');
  assert.match(css, /@media\(max-width:600px\)/); assert.match(css, /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(css, /@keyframes|animation:[^;]*infinite/);
  assert.ok(css.split('\n').filter(line => line.includes('{') && !line.startsWith('@') && !line.startsWith('/*')).every(line => line.startsWith('.foundation-scene')));
});
