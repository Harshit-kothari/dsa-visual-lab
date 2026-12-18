import test from 'node:test';
import assert from 'node:assert/strict';
import { execute } from '../src/trace.js';
import { composeScenes } from '../src/render.js';
import { packs } from '../src/packs/company-priority.js';
import { definitions } from '../src/scenes-company-words.js';

class Element {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.dataset = {};
    this.attrs = {};
    this.style = { setProperty(name, value) { this[name] = String(value); } };
    this._text = '';
  }
  append(...children) { this.children.push(...children); }
  setAttribute(key, value) { this.attrs[key] = value; }
  set textContent(text) { this._text = String(text); this.children = []; }
  get textContent() { return this._text + this.children.map(n => n.textContent).join(''); }
}
globalThis.document = { createElement: tag => new Element(tag) };
const pack = id => packs.find(p => p.id === id);
const all = root => [root, ...root.children.flatMap(all)];
const byClass = (root, cls) => all(root).filter(n => n.className?.split(' ').includes('cw-' + cls));
const first = (root, cls) => byClass(root, cls)[0];
function draw(id, approachId, input, frame, width = 650) {
  const root = new Element('div');
  const render = definitions.find(([slug]) => slug === id)[4];
  assert.equal(render(root, frame, input, { approachId, width }), true);
  return root;
}
function frames(id, approachId, input, width) {
  return composeScenes(execute(pack(id), approachId, input).frames).map(f => draw(id, approachId, input, f, width));
}

test('word scenes handle each approach and every raw and composed fixture snapshot independently', () => {
  assert.equal(definitions.length, 6);
  for (const key of [0, 1, 2, 3]) assert.equal(new Set(definitions.map(d => d[key])).size, 6);
  for (const [id] of definitions) {
    const p = pack(id);
    for (const { id: approach } of p.approaches) {
      for (const input of [p.input, ...p.tests.map(t => t.input)]) {
        const trace = execute(p, approach, input);
        const snapshots = [...trace.frames, ...composeScenes(trace.frames)];
        const before = JSON.stringify([snapshots, input]);
        for (const [index, frame] of snapshots.entries()) {
          const where = id + '/' + approach + ' frame ' + index;
          const root = draw(id, approach, input, frame, index % 2 ? 260 : 900);
          const nodes = all(root), actors = nodes.filter(n => n.dataset.motionKey);
          assert.equal(new Set(actors.map(n => n.dataset.motionKey)).size, actors.length, where);
          assert.ok(actors.every(n => /^(value|window|pointer|node|cell)$/.test(n.dataset.motionRole)), where);
          assert.doesNotMatch(root.textContent, /undefined|NaN|Infinity/, where);
          for (const n of nodes) assert.doesNotMatch(JSON.stringify(n.style), /undefined|NaN|Infinity/, where);
          assert.ok(first(root, 'note')?.textContent, where);
        }
        assert.equal(JSON.stringify([snapshots, input]), before);
      }
    }
  }
});

test('the ruler accepts a full Unicode column only after the recorded comparisons', () => {
  const rows = frames('longest-common-prefix', 'vertical', { strs: ['😀X', '😀'] });
  assert.equal(first(rows[0], 'measure').dataset.motionValue, '0');
  assert.equal(first(rows[2], 'measure').dataset.motionValue, '0');
  assert.equal(first(rows[3], 'measure').dataset.motionValue, '1');
  assert.equal(first(rows.at(-1), 'readout').children[1].textContent, '😀');
  const long = 'abcd'.repeat(19);
  const narrow = frames('longest-common-prefix', 'horizontal', { strs: [long + 'xx', long] }, 260);
  assert.equal(first(narrow[1], 'trim').dataset.motionValue, '77');
  assert.equal(first(narrow.at(-1), 'measure').dataset.motionValue, '76');
  assert.equal(first(narrow.at(-1), 'readout').children[1].textContent, long);
});

test('nested boxes reveal saved multipliers only when recorded and unwind one level at a time', () => {
  const input = { s: '3[a2[c]]' };
  const stack = frames('decode-string', 'stack', input);
  assert.equal(first(stack[0], 'expanded').textContent, '∅');
  assert.deepEqual(byClass(stack[6], 'count').map(n => n.textContent), ['× 3', '× 2']);
  assert.deepEqual(byClass(stack[6], 'held').map(n => n.textContent), ['∅', 'a']);
  assert.equal(first(stack[6], 'expanded').textContent, 'c');
  assert.equal(first(stack[7], 'expanded').textContent, 'acc');
  assert.equal(first(stack.at(-1), 'expanded').textContent, 'accaccacc');
  const recursive = frames('decode-string', 'recursive', input);
  assert.deepEqual(byClass(recursive[2], 'count').map(n => n.textContent), ['Call 1', 'Call 2']);
});

test('the press never stamps a pending run and removes stale read heads after a flush', () => {
  for (const approach of ['groups', 'read-write']) {
    const strip = frames('string-compression', approach, { chars: Array(12).fill('x') });
    if (approach === 'groups') {
      assert.equal(byClass(strip[12], 'stamp').length, 0);
      assert.equal(byClass(strip.at(-2), 'stop').length, 0);
    }
    assert.deepEqual(byClass(strip.at(-1), 'stamp').map(n => n.textContent), ['x', '1', '2']);
    assert.equal(byClass(strip.at(-1), 'stop').length, 0);
  }
});

test('inscription shows the signed change for each direction including the first subtractive symbol', () => {
  for (const [approach, deltas] of [['look-ahead', [-1, 5]], ['right-to-left', [5, -1]]]) {
    const steps = frames('roman-to-integer', approach, { s: 'IV' });
    assert.equal(byClass(steps[0], 'total').length, 0);
    assert.deepEqual(steps.slice(1, -1).map(r => Number(first(r, 'delta').dataset.motionValue)), deltas);
    assert.equal(first(steps.at(-1), 'total').textContent, '4');
  }
});

test('the typesetting rack preserves queue identity, literal markup, uneven gaps and exact right padding', () => {
  const input = { words: ['a', 'a', 'b', '<code>'], maxWidth: 8 };
  const rows = frames('text-justification', 'greedy-spacing', input);
  assert.equal(byClass(rows[0], 'word').length, 0);
  const ids = root => [...byClass(root, 'word'), ...byClass(root, 'waiting')].map(n => n.dataset.motionKey);
  assert.deepEqual(ids(rows[0]), ['cw:word:0', 'cw:word:1', 'cw:word:2', 'cw:word:3']);
  assert.deepEqual(ids(rows[1]), ids(rows[0]));
  assert.deepEqual(byClass(rows[1], 'space').map(n => n.textContent), ['···', '··']);
  assert.deepEqual(byClass(rows.at(-1), 'line').map(n => n.dataset.line), ['a   a  b', '<code>  ']);
  assert.equal(first(rows.at(-1), 'pad').textContent, '··');
  assert.equal(all(rows.at(-1)).some(n => n.tagName === 'code'), false);
});

test('the mint keeps zero decimal fragments distinct from future lookups and spends only recorded tokens', () => {
  const parts = frames('integer-to-roman', 'place-tables', { num: 1004 });
  assert.deepEqual(byClass(parts[2], 'coin').map(n => n.dataset.motionValue), ['M', '', 'pending', 'pending']);
  assert.equal(byClass(parts.at(-1), 'zero').length, 2);
  const greedy = frames('integer-to-roman', 'greedy-symbols', { num: 1004 });
  assert.equal(first(greedy[0], 'fill').style.width, '100%');
  assert.equal(first(greedy[1], 'fill').dataset.motionValue, '4');
  assert.equal(first(greedy.at(-1), 'fill').style.width, '0%');
  assert.deepEqual(byClass(greedy.at(-1), 'coin').map(n => n.textContent), ['M', 'IV']);
});
