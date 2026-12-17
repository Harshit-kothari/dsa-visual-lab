import test from 'node:test';
import assert from 'node:assert/strict';
import { packs } from '../src/packs/company-priority.js';
import { execute, MAX_FRAMES } from '../src/trace.js';

const expectedIds = ['longest-common-prefix', 'decode-string', 'subarray-sum-equals-k', 'string-compression', 'move-zeroes', 'sort-colors', 'asteroid-collision', 'insert-delete-getrandom-o1', 'merge-sorted-array', 'roman-to-integer', 'text-justification', 'first-missing-positive', 'find-first-and-last-position-of-element-in-sorted-array', 'next-permutation', 'palindrome-number', 'find-peak-element', 'integer-to-roman', 'lfu-cache', 'basic-calculator-ii', 'best-time-to-buy-and-sell-stock-ii'];
const byId = new Map(packs.map(p => [p.id, p]));
function rng(seed = 48271) { return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; }; }
const random = rng(), ri = n => Math.floor(random() * n), ints = (n, max = 15) => Array.from({ length: n }, () => ri(max) - Math.floor(max / 2));
function answers(id, input) { return byId.get(id).approaches.map(a => a.run(structuredClone(input), () => {})); }
function compare(id, input, expected) { const results = answers(id, input); for (const actual of results) assert.deepEqual(actual, expected === undefined ? results[0] : expected, `${id}: ${JSON.stringify(input)}`); return results[0]; }

test('the first company-priority batch contains exactly 20 complete original lessons', () => {
  assert.deepEqual([...byId.keys()].sort(), [...expectedIds].sort());
  assert.equal(packs.length, 20);
  assert.equal(packs.flatMap(p => p.approaches).length, 39);
  for (const p of packs) {
    assert.ok(p.title && p.category && ['Easy', 'Medium', 'Hard'].includes(p.difficulty));
    assert.ok(p.statement.goal.length > 50);
    assert.deepEqual(p.statement.input.map(f => f.name).sort(), Object.keys(p.input).sort());
    assert.ok(p.statement.input.every(f => f.description.length > 10));
    assert.ok(p.statement.output && Array.isArray(p.statement.notes));
    assert.ok(p.questions.length >= 3 && p.questions.every(q => q.question && q.answer));
    assert.ok(!p.sourceSolution, 'a question URL must not masquerade as an editorial');
    for (const a of p.approaches) {
      assert.equal(a.sourceCode, a.run.toString());
      assert.ok(a.time && a.space && a.idea && a.steps.length >= 3);
    }
  }
});

for (const p of packs) for (const a of p.approaches) {
  test(`${p.id}: ${a.id}: fixtures, original input and actual teaching frames`, () => {
    for (const fixture of p.tests) {
      const input = structuredClone(fixture.input), before = structuredClone(input), frames = [];
      const actual = a.run(input, frame => {
        assert.ok(Number.isInteger(frame.line) && frame.line >= 0 && frame.line < a.steps.length);
        assert.equal(typeof frame.message, 'string');
        frames.push(structuredClone(frame));
      });
      assert.deepEqual(input, before, 'runners must not mutate the caller input');
      if (fixture.check) assert.ok(fixture.check(actual, input), JSON.stringify(actual));
      else assert.deepEqual(actual, fixture.expected);
      assert.ok(frames.length < MAX_FRAMES);
      const replay = execute(p, a.id, fixture.input);
      assert.deepEqual(replay.answer, actual);
      assert.equal(replay.frames.at(-1).message, 'Finished. Compare the result with the original goal.');
    }
    const trace = execute(p, a.id, p.input);
    assert.ok(trace.frames.length > 2, 'default must teach intermediate operations');
    assert.ok(trace.frames.some(frame => frame.message !== trace.frames[0].message));
  });
}

test('array, prefix, interval, compression and merge algorithms agree with independent references', () => {
  for (let trial = 0; trial < 100; trial++) {
    const a = ints(ri(16)), k = ri(15) - 7;
    const words = Array.from({ length: ri(8) }, () => Array.from({ length: ri(9) }, () => 'ab😀'[ri(2)]).join(''));
    let prefix = words[0] || ''; while (prefix && !words.every(w => w.startsWith(prefix))) prefix = prefix.slice(0, -1);
    compare('longest-common-prefix', { strs: words }, prefix);
    let subarrays = 0; for (let lo = 0; lo < a.length; lo++) for (let hi = lo + 1; hi <= a.length; hi++) if (a.slice(lo, hi).reduce((x, y) => x + y, 0) === k) subarrays++;
    compare('subarray-sum-equals-k', { nums: a, k }, subarrays);
    const chars = Array.from({ length: ri(25) }, () => ['a', 'b', '😀'][ri(3)]), compressed = [];
    for (let i = 0; i < chars.length;) { let j = i + 1; while (chars[j] === chars[i]) j++; compressed.push(chars[i]); if (j - i > 1) compressed.push(...String(j - i)); i = j; }
    compare('string-compression', { chars }, { length: compressed.length, chars: compressed });
    compare('move-zeroes', { nums: a }, [...a.filter(x => x !== 0), ...a.filter(x => x === 0)]);
    const colors = a.map(x => Math.abs(x) % 3); compare('sort-colors', { nums: colors }, [...colors].sort());
    const positives = new Set(a); let missing = 1; while (positives.has(missing)) missing++;
    compare('first-missing-positive', { nums: a }, missing);
    const sorted = [...a].sort((x, y) => x - y), first = sorted.indexOf(k), last = sorted.lastIndexOf(k);
    compare('find-first-and-last-position-of-element-in-sorted-array', { nums: sorted, target: k }, [first, last]);
    const b = ints(ri(12)).sort((x, y) => x - y);
    compare('merge-sorted-array', { nums1: [...sorted, ...Array(b.length).fill(999)], m: sorted.length, nums2: b, n: b.length }, [...sorted, ...b].sort((x, y) => x - y));
  }
});

test('asteroid collisions agree with a time-position event simulation', () => {
  // Adjacent right/left pairs meet after distance/2; resolve the earliest actual collision.
  for (let trial = 0; trial < 150; trial++) {
    const asteroids = Array.from({ length: ri(14) }, () => (1 + ri(9)) * (ri(2) ? 1 : -1));
    let bodies = asteroids.map((mass, x) => ({ mass, x }));
    while (true) {
      let next = Infinity, at = -1;
      for (let i = 0; i + 1 < bodies.length; i++) if (bodies[i].mass > 0 && bodies[i + 1].mass < 0) { const dt = (bodies[i + 1].x - bodies[i].x) / 2; if (dt < next) { next = dt; at = i; } }
      if (at < 0) break;
      bodies.forEach(body => { body.x += Math.sign(body.mass) * next; });
      const left = bodies[at], right = bodies[at + 1];
      bodies.splice(at, 2, ...((left.mass === -right.mass) ? [] : [left.mass > -right.mass ? left : right]));
    }
    compare('asteroid-collision', { asteroids }, bodies.map(body => body.mass));
  }
});

test('next permutation, numeric palindrome, valid peaks and stock trading have independent small-case checks', () => {
  function permutations(a) { if (!a.length) return [[]]; return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map(rest => [x, ...rest])); }
  function lex(a, b) { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; }
  function profit(prices, day = 0, held = false, memo = new Map()) {
    if (day === prices.length) return held ? -Infinity : 0;
    const key = `${day}:${held}`; if (memo.has(key)) return memo.get(key);
    const best = Math.max(profit(prices, day + 1, held, memo), (held ? prices[day] : -prices[day]) + profit(prices, day + 1, !held, memo)); memo.set(key, best); return best;
  }
  for (let trial = 0; trial < 65; trial++) {
    const nums = ints(ri(7), 5), all = permutations(nums).sort(lex), next = all.find(p => lex(p, nums) > 0) || all[0];
    compare('next-permutation', { nums }, next);
    const x = ri(200000) - 5000, s = String(x); compare('palindrome-number', { x }, x >= 0 && s === [...s].reverse().join(''));
    const peaks = ints(1 + ri(20)); for (let i = 1; i < peaks.length; i++) if (peaks[i] === peaks[i - 1]) peaks[i]++;
    for (const result of answers('find-peak-element', { nums: peaks })) assert.ok((result === 0 || peaks[result] > peaks[result - 1]) && (result === peaks.length - 1 || peaks[result] > peaks[result + 1]));
    const prices = ints(ri(10)).map(Math.abs); compare('best-time-to-buy-and-sell-stock-ii', { prices }, profit(prices));
  }
});

test('all 3999 canonical Roman values round trip through both distinct algorithms', () => {
  for (let num = 1; num <= 3999; num++) { const roman = compare('integer-to-roman', { num }); compare('roman-to-integer', { s: roman }, num); }
});

test('nested decode algorithms match generated expression meanings', () => {
  function encoded(depth) { let source = '', output = ''; for (let i = 0, count = 1 + ri(3); i < count; i++) { if (depth && ri(2)) { const [inner, expanded] = encoded(depth - 1), repeats = 1 + ri(2); source += `${repeats}[${inner}]`; output += expanded.repeat(repeats); } else { const c = 'abc'[ri(3)]; source += c; output += c; } } return [source, output]; }
  for (let trial = 0; trial < 80; trial++) { const [s, expected] = encoded(3); compare('decode-string', { s }, expected); }
});

test('text justification obeys width, ordering, greedy packing and left-biased gap rules', () => {
  for (let trial = 0; trial < 100; trial++) {
    const maxWidth = 1 + ri(20), words = Array.from({ length: ri(20) }, () => 'a'.repeat(1 + ri(maxWidth)));
    const lines = answers('text-justification', { words, maxWidth })[0];
    assert.deepEqual(lines.flatMap(line => line.split(/ +/).filter(Boolean)), words);
    let consumed = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i], group = line.trimEnd().split(/ +/), letters = group.join('').length;
      assert.equal(line.length, maxWidth); consumed += group.length;
      if (consumed < words.length) assert.ok(letters + group.length + words[consumed].length > maxWidth, 'each line greedily fits as many words as possible');
      if (i === lines.length - 1 || group.length === 1) assert.equal(line, group.join(' ').padEnd(maxWidth));
      else { const gaps = [...line.matchAll(/ +/g)].map(m => m[0].length); assert.ok(Math.max(...gaps) - Math.min(...gaps) <= 1); assert.ok(gaps.every((gap, j) => j === 0 || gaps[j - 1] >= gap)); }
    }
  }
});

test('calculator respects precedence and truncation using a recursive-descent reference', () => {
  function reference(s) {
    const ts = s.match(/\d+|[+\-*/]/g); let i = 0;
    function term() { let value = Number(ts[i++]); while (ts[i] === '*' || ts[i] === '/') { const op = ts[i++], next = Number(ts[i++]); value = op === '*' ? value * next : Math.trunc(value / next); } return value; }
    let value = term(); while (i < ts.length) { const op = ts[i++], next = term(); value += op === '+' ? next : -next; } return value;
  }
  for (let trial = 0; trial < 200; trial++) { let s = String(ri(50)); for (let i = 0, n = ri(10); i < n; i++) { const op = '+-*/'[ri(4)]; s += ` ${op} ${1 + ri(15)}`; } compare('basic-calculator-ii', { s }, reference(s)); }
});

test('LFU matches an independent access-history model with frequency and recency ties', () => {
  for (let trial = 0; trial < 150; trial++) {
    const capacity = ri(7), ops = Array.from({ length: 70 }, () => ri(3) ? ['put', ri(10), ri(201) - 100] : ['get', ri(10)]), state = {}, history = [], expected = [];
    for (const op of ops) {
      const key = op[1];
      if (op[0] === 'get') { expected.push(Object.hasOwn(state, key) ? state[key] : -1); if (Object.hasOwn(state, key)) history.push(key); }
      else { expected.push(null); if (!capacity) continue;
        if (!Object.hasOwn(state, key) && Object.keys(state).length === capacity) {
          const resident = Object.keys(state).map(Number).sort((a, b) => history.filter(k => k === a).length - history.filter(k => k === b).length || history.lastIndexOf(a) - history.lastIndexOf(b));
          const victim = resident[0]; delete state[victim]; for (let i = history.length - 1; i >= 0; i--) if (history[i] === victim) history.splice(i, 1);
        }
        state[key] = op[2]; history.push(key);
      }
    }
    compare('lfu-cache', { capacity, ops }, expected);
  }
});

test('randomized set validates every response and replays each seeded implementation deterministically', () => {
  for (let trial = 0; trial < 100; trial++) {
    const state = new Set(), ops = [], seed = ri(2 ** 32);
    for (let i = 0; i < 80; i++) { const type = ri(3), value = ri(12); if (!type || !state.size) { ops.push(['insert', value]); state.add(value); } else if (type === 1) { ops.push(['remove', value]); state.delete(value); } else ops.push(['getRandom']); }
    for (const a of byId.get('insert-delete-getrandom-o1').approaches) {
      const output = a.run({ ops, seed }, () => {}); assert.deepEqual(a.run({ ops, seed }, () => {}), output); const live = new Set();
      ops.forEach(([op, value], i) => { if (op === 'insert') { assert.equal(output[i], !live.has(value)); live.add(value); } else if (op === 'remove') assert.equal(output[i], live.delete(value)); else assert.ok(live.has(output[i])); });
    }
  }
});

test('teaching limits reject malformed inputs and unsafe workloads with useful errors', () => {
  const bad = [
    ['decode-string', { s: '2[a' }], ['decode-string', { s: 'a]' }], ['decode-string', { s: '0[a]' }], ['decode-string', { s: 'a2b' }], ['decode-string', { s: '30[30[a]]' }],
    ['sort-colors', { nums: [0, 3] }], ['asteroid-collision', { asteroids: [0] }], ['string-compression', { chars: ['ab'] }],
    ['find-peak-element', { nums: [1, 1] }], ['roman-to-integer', { s: 'IIII' }], ['integer-to-roman', { num: 4000 }],
    ['basic-calculator-ii', { s: '2*(3+1)' }], ['basic-calculator-ii', { s: '1/0' }], ['basic-calculator-ii', { s: '1000000*1000000*1000000' }], ['basic-calculator-ii', { s: '1000000*1000000*9000+1000000*1000000*9000-1000000*1000000*9000' }],
    ['best-time-to-buy-and-sell-stock-ii', { prices: [-1] }], ['text-justification', { words: ['toolong'], maxWidth: 3 }],
    ['find-first-and-last-position-of-element-in-sorted-array', { nums: [2, 1], target: 1 }], ['merge-sorted-array', { nums1: [2, 1, 0], m: 2, nums2: [1], n: 1 }],
    ['insert-delete-getrandom-o1', { ops: [['getRandom']], seed: 1 }], ['lfu-cache', { capacity: -1, ops: [] }], ['move-zeroes', { nums: Array(61).fill(0) }]
  ];
  for (const [id, input] of bad) for (const a of byId.get(id).approaches) assert.throws(() => a.run(input, () => {}), { name: 'Error' }, `${id}:${a.id}`);
  assert.throws(() => byId.get('next-permutation').approaches.find(a => a.id === 'enumerate-small').run({ nums: Array(7).fill(1) }, () => {}), /at most 6/);
});

test('maximum bounded quadratic and exhaustive teaching inputs stay below trace limits', () => {
  for (const [id, input] of [['subarray-sum-equals-k', { nums: Array(60).fill(0), k: 0 }], ['next-permutation', { nums: [6, 5, 4, 3, 2, 1] }], ['longest-common-prefix', { strs: Array.from({ length: 20 }, (_, i) => 'a'.repeat(79) + String(i % 10)) }]]) {
    for (const a of byId.get(id).approaches) assert.ok(execute(byId.get(id), a.id, input).frames.length < MAX_FRAMES);
  }
});
