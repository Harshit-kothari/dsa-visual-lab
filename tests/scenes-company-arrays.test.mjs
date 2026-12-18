import test from 'node:test';
import assert from 'node:assert/strict';
import { packs } from '../src/packs/company-priority.js';
import { definitions } from '../src/scenes-company-arrays.js';
import { execute } from '../src/trace.js';
import { composeScenes } from '../src/render.js';

class Element {
  children = [];
  dataset = {};
  attributes = {};
  className = '';
  style = {};
  text = '';
  constructor(tag) { this.tagName = tag; }
  append(...children) { this.children.push(...children); }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  get textContent() { return this.text + this.children.map(c => c.textContent).join(''); }
  set textContent(value) { this.text = String(value); }
}
globalThis.document = { createElement: tag => new Element(tag) };
const all = node => node.children.flatMap(child => [child, ...all(child)]);
const find = (node, cls) => all(node).filter(c => c.className.split(' ').includes(cls));
const packFor = id => packs.find(p => p.id === id);
function render(id, approachId, input, frame) {
  const host = new Element('div');
  const draw = definitions.find(d => d[0] === id)[4];
  assert.equal(draw(host, frame, input, { problemId: id, approachId, width: 314 }), true);
  return host;
}
function run(id, approachId, input = packFor(id).input) {
  return composeScenes(execute(packFor(id), approachId, input).frames)
    .map(f => ({ f, board: render(id, approachId, input, f) }));
}

test('seven company sequence boards handle all raw and composed snapshots with distinct keys and no mutation', () => {
  assert.equal(definitions.length, 7);
  for (let i = 0; i < 4; ++i) assert.equal(new Set(definitions.map(d => d[i])).size, 7);
  let approaches = 0;
  for (const [id] of definitions) {
    const p = packFor(id);
    for (const a of p.approaches) {
      approaches++;
      for (const input of [p.input, ...p.tests.map(t => t.input)]) {
        const trace = execute(p, a.id, input);
        const frames = [...trace.frames, ...composeScenes(trace.frames)];
        const before = structuredClone({ input, frames });
        for (const f of frames) {
          const board = render(id, a.id, input, f);
          const actors = all(board).filter(n => n.dataset.motionKey);
          const label = id + '/' + a.id;
          assert.equal(new Set(actors.map(n => n.dataset.motionKey)).size, actors.length, label);
          assert.equal(find(board, 'ca-explain').length, 1);
          assert.doesNotMatch(board.textContent, /NaN|undefined|Infinity|null/, label);
          for (const n of all(board)) assert.doesNotMatch(JSON.stringify(n.style), /NaN|Infinity/, label);
        }
        assert.deepEqual({ input, frames }, before);
      }
    }
  }
  assert.equal(approaches, 14);
});

test('the ledger shows earlier occurrences only and the brute-force board follows its actual interval', () => {
  const id = 'subarray-sum-equals-k', input = { nums: [0, 0, 0], k: 0 };
  const steps = run(id, 'prefix-counts', input);
  assert.equal(find(steps[0].board, 'ca-entry').length, 0);
  assert.deepEqual(steps.slice(1, -1).map(({ board }) => find(board, 'ca-hit')[0].dataset.count), ['1', '2', '3']);
  for (const { f, board } of run(id, 'enumerate', input).slice(1)) {
    const { start, end } = f.pointers.nums;
    assert.deepEqual(find(board, 'ca-amount').map(n => n.dataset.selected === 'true'), input.nums.map((_,i) => i >= start && i <= end));
  }
});

test('cars move with stable identities and no buffered zero gets filled early', () => {
  const input = { nums: [0, 3, 0, 3, -1] };
  for (const method of ['buffer', 'write-pointer']) {
    const steps = run('move-zeroes', method, input);
    const cars = board => find(board, 'ca-car').map(c => c.dataset.motionKey).sort();
    const ids = cars(steps[0].board);
    assert.equal(ids.length, 3);
    for (const { board } of steps) assert.deepEqual(cars(board), ids);
    assert.equal(find(steps[5].board, 'ca-zero').length, 0);
    assert.equal(find(steps.at(-1).board, 'ca-zero').length, 2);
    assert.equal(find(steps.at(-2).board, 'ca-flag').some(n => n.textContent === 'read'), false);
  }
});

test('Dutch flag keeps the swapped-in color unclassified and paint pots follow each counted occurrence', () => {
  const id = 'sort-colors', input = { nums: [2, 1, 0] };
  const step = run(id, 'dutch-flag', input)[1];
  assert.deepEqual(find(step.board, 'ca-swatch').map(n => n.dataset.placed), ['false', 'false', 'true']);
  assert.equal(find(step.board, 'ca-flag')[0].textContent, 'look');
  const pots = run(id, 'counting', input);
  assert.deepEqual(find(pots[1].board, 'ca-fill').map(n => n.dataset.motionValue), ['0', '0', '1']);
  assert.equal(find(pots[3].board, 'ca-dry').length, 0);
  assert.equal(find(pots[4].board, 'ca-dry').length, 1);
});

test('collision frames keep incoming and survivor lanes separate, including ties and chained impacts', () => {
  const id = 'asteroid-collision', signed = board => find(board, 'ca-rock').map(n => Number(n.dataset.signedSize));
  for (const { f, board } of run(id, 'stack', { asteroids: [10, 2, -5] })) {
    assert.deepEqual(signed(find(board, 'ca-spaceway')[0]), f.arrays.survivors || []);
    if (f.line === 1) assert.deepEqual(signed(find(board, 'ca-impact')[0]), [-5]);
    else assert.equal(find(board, 'ca-impact').length, 0);
  }
  const tie = run(id, 'repeat-pairs', { asteroids: [8, -8] });
  assert.deepEqual(signed(find(tie[1].board, 'ca-spaceway')[0]), []);
  assert.deepEqual(signed(find(tie[1].board, 'ca-impact')[0]), [8, -8]);
  assert.equal(find(tie[2].board, 'ca-impact').length, 0);
});

test('merge crates preserve duplicates and ignore spare data, even nonzero placeholders', () => {
  const input = { nums1: [-1, 4, 4, 99, 88], nums2: [-1, 4], m: 3, n: 2 };
  for (const method of ['buffer','backward']) {
    const steps = run('merge-sorted-array', method, input);
    const ids = board => find(board, 'ca-crate').map(n => n.dataset.motionKey).sort();
    const initial = ids(steps[0].board);
    assert.equal(initial.length, 5);
    for (const { board } of steps) {
      assert.deepEqual(ids(board), initial);
      assert.doesNotMatch(board.textContent, /99|88/);
    }
    assert.deepEqual(find(steps.at(-1).board, 'ca-crate').map(n => Number(n.textContent)), [-1,-1,4,4,4]);
  }
});

test('numbered bays show swaps before testing and distinguish a missing label from a misplaced value', () => {
  const steps = run('first-missing-positive', 'cyclic-placement');
  assert.equal(find(steps[0].board, 'ca-verdict').length, 0);
  assert.equal(find(steps[1].board, 'ca-key')[2].textContent, '3');
  assert.match(find(steps.at(-2).board, 'ca-verdict')[0].textContent, /Expect 2/);
  assert.match(find(steps.at(-1).board, 'ca-verdict')[0].textContent, /First missing  2/);
  const empty = run('first-missing-positive', 'set', {nums: []});
  assert.match(empty[1].board.textContent, /1  ×  missing/);
});

test('reels show the actual post-swap state and keep the exhaustive best empty until a larger candidate exists', () => {
  const id = 'next-permutation';
  const steps = run(id, 'pivot-reverse', { nums: [1,3,2] });
  const digits = n => find(n, 'ca-reel').map(d => Number(d.children[0].textContent));
  assert.deepEqual(digits(find(steps[2].board, 'ca-dials')[1]), [2,3,1]);
  assert.deepEqual(digits(find(steps[3].board, 'ca-dials')[1]), [2,1,3]);
  const wrap = run(id, 'enumerate-small', { nums: [3,2,1] });
  for (const { board } of wrap.slice(0, -1)) assert.match(board.textContent, /No larger ordering/);
  assert.deepEqual(digits(find(wrap.at(-1).board, 'ca-dials')[1]), [1,2,3]);
});
