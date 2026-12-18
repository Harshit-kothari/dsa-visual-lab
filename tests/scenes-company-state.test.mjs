import test from 'node:test';
import assert from 'node:assert/strict';
import { packs } from '../src/packs/company-priority.js';
import { execute } from '../src/trace.js';
import { composeScenes } from '../src/render.js';
import { definitions } from '../src/scenes-company-state.js';

class Element {
  constructor(tagName) {
    Object.assign(this, { tagName, children: [], dataset: {}, attributes: {}, className: '', value: '', style: {} });
  }
  append(...children) {
    for (const child of children) {
      child.parentElement = this;
      this.children.push(child);
    }
  }
  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k === 'class') this.className = String(v);
  }
  set textContent(v) { this.value = String(v); this.children = []; }
  get textContent() { return this.value + this.children.map(n => n.textContent).join(''); }
}
globalThis.document = { createElement: tag => new Element(tag), createElementNS: (_, tag) => new Element(tag) };
const descendants = n => n.children.flatMap(child => [child, ...descendants(child)]);
const find = (root, cls) => descendants(root).filter(n => n.className.split(' ').includes('cs-' + cls));
const actor = (root, key) => descendants(root).find(n => n.dataset.motionKey === 'cs:' + key);
const packFor = id => packs.find(p => p.id === id);
const render = (id, approachId, frame, input, width = 640) => {
  const root = new Element('div');
  const renderer = definitions.find(row => row[0] === id)[4];
  assert.equal(renderer(root, frame, input, { width, approachId, problemId: id }), true);
  return root;
};
const play = (id, approachId, input = packFor(id).input) => composeScenes(execute(packFor(id), approachId, input).frames)
  .map(frame => render(id, approachId, frame, input));

test('seven state lessons render all raw and composed frames with stable, finite, unambiguous actors', () => {
  assert.equal(definitions.length, 7);
  for (const column of [0, 1, 2, 3]) assert.equal(new Set(definitions.map(row => row[column])).size, 7);
  for (const [id] of definitions) {
    const pack = packFor(id);
    for (const { id: approach } of pack.approaches) {
      for (const input of [pack.input, ...pack.tests.map(t => t.input)]) {
        const run = execute(pack, approach, input);
        const original = structuredClone(run);
        for (const [i, frame] of [...run.frames, ...composeScenes(run.frames)].entries()) {
          const root = render(id, approach, frame, input, i % 2 ? 260 : 900);
          const nodes = descendants(root);
          const actors = nodes.filter(n => n.dataset.motionKey);
          assert.equal(actors.length, new Set(actors.map(n => n.dataset.motionKey)).size, id);
          for (const n of actors) assert.match(n.dataset.motionRole, /^(node|cell|edge|pointer|window|value)$/);
          for (const n of nodes) assert.doesNotMatch(JSON.stringify([n.attributes, n.style]), /NaN|Infinity|undefined/, id);
          assert.equal(find(root, 'caption').length, 1);
          assert.doesNotMatch(root.textContent, /NaN|Infinity|undefined/, id);
        }
        assert.deepEqual(run, original);
      }
    }
  }
});

test('the exclusive end bookmark can point beyond the books without revealing unproved matches', () => {
  const id = 'find-first-and-last-position-of-element-in-sorted-array';
  const input = { nums: [4, 4, 4], target: 4 };
  const binary = play(id, 'bounds', input);
  assert.equal(actor(binary[1], 'right').parentElement.dataset.index, '3');
  for (const frame of binary.slice(0, -1)) assert.equal(find(frame, 'match').length, 0);
  assert.equal(find(binary.at(-1), 'match').length, 3);
  assert.equal(find(binary.at(-1), 'stop').length, 0);
  const scan = play(id, 'scan', input);
  assert.deepEqual(scan.map(view => find(view, 'match').length), [0, 1, 2, 3, 3]);
  assert.equal(actor(scan[1], 'first').parentElement, actor(scan[1], 'last').parentElement);
});

test('the fold moves original digit identities including an inner zero, and rejects mismatched symbols', () => {
  const id = 'palindrome-number';
  const half = play(id, 'reverse-half', { x: 1001 });
  assert.equal(actor(half[0], 'digit:3').style.gridRow, '1');
  assert.equal(actor(half[1], 'digit:3').style.gridRow, '2');
  assert.deepEqual(find(half[2], 'reflected').map(n => [n.dataset.origin, n.textContent]), [['3', '1'], ['2', '0']]);
  assert.equal(actor(half[2], 'stat:Palindrome'), undefined);
  assert.equal(actor(half.at(-1), 'stat:Palindrome').textContent, 'Yes');
  const ends = play(id, 'string-ends', { x: -121 });
  assert.deepEqual(find(ends[1], 'differ').map(n => n.dataset.origin), ['0', '3']);
});

test('the ridge spotlights only the current interval and flags a summit on return', () => {
  const id = 'find-peak-element';
  const views = play(id, 'slope-binary', { nums: [-8, -1, -2, -3] });
  assert.deepEqual(views.slice(1, -1).map(v => actor(v, 'area').dataset.motionValue), ['0–3', '0–1']);
  assert.ok(views.slice(0, -1).every(v => !find(v, 'summit').length));
  assert.equal(find(views.at(-1), 'summit').length, 1);
  assert.equal(actor(views.at(-1), 'hiker').dataset.motionValue, '1');
});

test('division modifies the latest signed term without adding pending values early', () => {
  const id = 'basic-calculator-ii', input = { s: '10-3/2' };
  const stack = play(id, 'term-stack', input), registers = play(id, 'last-term', input);
  assert.equal(actor(stack[2], 'term:1').dataset.motionValue, '-3');
  assert.equal(actor(stack[3], 'term:1').dataset.motionValue, '-1');
  assert.equal(actor(registers[3], 'Committed').textContent, '10');
  assert.equal(actor(registers[3], 'Pending').textContent, '-1');
  assert.match(find(registers[3], 'caption')[0].textContent, /toward zero/);
});

test('stock day highlights switch with the recorded gain, while DP shows both balances', () => {
  const id = 'best-time-to-buy-and-sell-stock-ii';
  const rises = play(id, 'positive-differences');
  assert.equal(find(rises[0], 'rise').length, 0);
  assert.equal(find(rises[1], 'skip').length, 1);
  assert.equal(find(rises[2], 'rise').length, 1);
  assert.equal(actor(rises[2], 'stat:Profit').textContent, '4');
  const dp = play(id, 'holding-dp');
  assert.equal(actor(dp[1], 'stat:Holding one').textContent, '-7');
  assert.equal(actor(dp[3], 'stat:No share').textContent, '4');
  assert.ok(dp.every(v => !find(v, 'rise').length));
});

test('draw bag preserves the swapped member key and uses the emitted draw, even zero', () => {
  const id = 'insert-delete-getrandom-o1';
  const input = { seed: 7, ops: [['insert', 5], ['insert', 0], ['remove', 5], ['getRandom']] };
  const views = play(id, 'array-map', input);
  assert.equal(actor(views[2], 'directory:0').dataset.motionValue, '1');
  assert.equal(actor(views[3], 'directory:0').dataset.motionValue, '0');
  assert.equal(actor(views[3], 'member:5'), undefined);
  assert.equal(find(views[3], 'drawn').length, 0);
  assert.equal(find(views[4], 'drawn')[0], actor(views[4], 'member:0'));
  assert.equal(find(play(id, 'set-scan', input).at(-1), 'directory').length, 0);
});

test('LFU orders ties by recorded bucket position or access time, with actual eviction and a valid stored −1', () => {
  const id = 'lfu-cache';
  const input = { capacity: 2, ops: [['put', 0, -1], ['put', 2, 9], ['get', 2], ['get', 0], ['put', 3, 8], ['put', 4, 4]] };
  const bucket = play(id, 'frequency-buckets', input), scan = play(id, 'scan-victim', input);
  assert.deepEqual(find(bucket[4], 'room').map(n => n.dataset.key), ['2', '0']);
  assert.deepEqual(find(scan[4], 'room').map(n => n.dataset.key), ['2', '0']);
  assert.deepEqual(find(scan[4], 'timestamp').map(n => n.textContent), ['Used at 3', 'Used at 4']);
  assert.equal(find(bucket[4], 'timestamp').length, 0);
  assert.equal(actor(scan[4], 'stat:Clock').textContent, '4');
  for (const views of [bucket, scan]) {
    assert.doesNotMatch(views[4].textContent, /Cache miss/);
    assert.equal(actor(views[4], 'stat:Evicted key'), undefined);
    assert.equal(actor(views[5], 'stat:Evicted key').textContent, '2');
    assert.equal(actor(views[5], 'room:2'), undefined);
    assert.equal(actor(views[6], 'stat:Evicted key').textContent, '3');
  }
  const zero = play(id, 'frequency-buckets', { capacity: 1, ops: [['put', 0, 0], ['put', 9, 0]] });
  assert.equal(actor(zero[2], 'stat:Evicted key').textContent, '0');
});
