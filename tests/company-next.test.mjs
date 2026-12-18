import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packs } from '../src/packs/company-next.js';
import { packs as companyPriority } from '../src/packs/company-priority.js';
import { corePacks } from '../src/registry.js';
import { createCompanyIndex } from '../src/company-model.js';
import { execute, MAX_FRAMES } from '../src/trace.js';

const byId = new Map(packs.map(pack => [pack.id, pack]));
function generator(seed) { return n => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return n ? Math.floor(seed / 2 ** 32 * n) : 0; }; }
function longestValid(s) { let best = 0; for (let left = 0; left < s.length; left++) { let balance = 0; for (let right = left; right < s.length; right++) { balance += s[right] === '(' ? 1 : -1; if (balance < 0) break; if (balance === 0) best = Math.max(best, right - left + 1); } } return best; }
function balanced(s) { let depth = 0; for (const c of s) { depth += c === '(' ? 1 : -1; if (depth < 0) return false; } return depth === 0; }
function squareOnes(matrix, q) { return q && Number.isInteger(q.row) && Number.isInteger(q.column) && Number.isInteger(q.side) && q.side > 0 && q.row >= 0 && q.column >= 0 && q.row + q.side <= matrix.length && q.column + q.side <= (matrix[0]?.length || 0) && matrix.slice(q.row, q.row + q.side).every(row => row.slice(q.column, q.column + q.side).every(value => Number(value) === 1)); }
function squareOracle(matrix) {
  const rows = matrix.length, cols = matrix[0]?.length || 0, prefix = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) prefix[r + 1][c + 1] = Number(matrix[r][c]) + prefix[r][c + 1] + prefix[r + 1][c] - prefix[r][c];
  let best = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (let side = 1; r + side <= rows && c + side <= cols; side++) if (prefix[r + side][c + side] - prefix[r][c + side] - prefix[r + side][c] + prefix[r][c] === side * side) best = Math.max(best, side * side);
  return best;
}
function jobOracle(jobs) { let best = 0; for (let mask = 0; mask < 2 ** jobs.length; mask++) { const chosen = jobs.filter((_, i) => mask & 2 ** i).sort((a, b) => a.start - b.start); if (chosen.every((job, i) => !i || chosen[i - 1].end <= job.start)) best = Math.max(best, chosen.reduce((sum, job) => sum + job.profit, 0)); } return best; }
function inputJobs(input) { return input.startTime.map((start, id) => ({ id, start, end: input.endTime[id], profit: input.profit[id] })); }
function rotationOracle(values, k) { const result = Array(values.length); values.forEach((value, i) => { result[(i + k) % values.length] = value; }); return result; }
const wordsOracle = s => s.split(' ').filter(Boolean).reverse();

function checkStories(pack, approach, input, trace) {
  let provedSpan = 0, provedSquare = 0;
  for (const frame of trace.frames) {
    const story = frame.story; if (!story) continue;
    if (story.type === 'bracket-span') {
      assert.ok(Number.isInteger(story.current) && story.current >= -1 && story.current < input.s.length);
      for (const span of [story.candidate, story.bestSpan]) if (span.length) { assert.equal(span.length, 2); assert.ok(span[0] >= 0 && span[0] <= span[1] && span[1] <= story.current); assert.ok(balanced(input.s.slice(span[0], span[1] + 1))); }
      if (story.candidate.length) provedSpan = Math.max(provedSpan, story.candidate[1] - story.candidate[0] + 1);
      assert.equal(frame.vars.best, provedSpan, 'best span must have appeared in a completed recorded candidate');
      assert.equal(story.bestSpan.length ? story.bestSpan[1] - story.bestSpan[0] + 1 : 0, provedSpan);
      assert.equal(provedSpan, longestValid(input.s.slice(0, story.current + 1)), 'no future suffix can enter a prefix proof');
    } else if (story.type === 'square-tiles') {
      const candidate = story.candidate;
      if (candidate) { assert.ok(candidate.row >= 0 && candidate.column >= 0 && candidate.side > 0); assert.ok(candidate.row + candidate.side <= input.matrix.length && candidate.column + candidate.side <= input.matrix[0].length); if (story.valid === false) assert.equal(squareOnes(input.matrix, candidate), false); else { assert.ok(squareOnes(input.matrix, candidate)); provedSquare = Math.max(provedSquare, candidate.side ** 2); } }
      if (story.bestSquare) { assert.ok(squareOnes(input.matrix, story.bestSquare)); assert.equal(story.bestSquare.side ** 2, provedSquare); }
      else assert.equal(provedSquare, 0);
      assert.equal(frame.vars.bestArea, provedSquare, 'area can grow only after a proved all-one candidate');
      if (approach.id === 'corner-dp' && candidate) { assert.equal(candidate.row + candidate.side - 1, story.current[0]); assert.equal(candidate.column + candidate.side - 1, story.current[1]); }
    } else if (story.type === 'word-train') {
      assert.ok(Array.isArray(story.output));
      assert.deepEqual(story.output, wordsOracle(input.s).slice(0, story.output.length), 'only already transferred/restored words appear in the output');
      if (story.characters) assert.deepEqual(story.characters, frame.arrays.characters);
    } else if (story.type === 'rotation-wheel') {
      assert.equal(story.order.length, input.nums.length);
      const ids = story.order.filter(id => id !== null);
      assert.equal(new Set(ids).size, ids.length, 'equal values must retain distinct original identities');
      assert.ok(ids.every(id => Number.isInteger(id) && id >= 0 && id < input.nums.length));
      story.order.forEach((id, destination) => { if (id !== null) assert.equal(frame.arrays.nums[destination], input.nums[id], 'a seat value must belong to its recorded identity'); });
      if (story.carriedId !== undefined && story.carriedId !== null) { assert.ok(!ids.includes(story.carriedId)); ids.push(story.carriedId); assert.equal(frame.vars.carried, input.nums[story.carriedId]); }
      if (story.phase !== 'buffer') assert.deepEqual(ids.sort((a, b) => a - b), input.nums.map((_, i) => i));
      if (story.phase === 'buffer') { assert.equal(ids.length, frame.vars.current + 1); assert.ok(ids.every(id => id <= frame.vars.current)); }
    } else if (story.type === 'job-timeline') {
      assert.deepEqual([...story.jobs].sort((a, b) => a.id - b.id), inputJobs(input));
      assert.equal(new Set(story.chosen).size, story.chosen.length);
      const selected = story.chosen.map(id => { const job = story.jobs.find(job => job.id === id); assert.ok(job); return job; }).sort((a, b) => a.start - b.start);
      assert.ok(selected.every((job, i) => !i || selected[i - 1].end <= job.start));
      assert.equal(selected.reduce((sum, job) => sum + job.profit, 0), frame.vars.best, 'every displayed profit needs a real nonoverlapping witness');
      const available = story.order === 'end' ? story.jobs.slice(0, story.settled) : story.jobs.slice(frame.vars.current);
      if (available.length <= 10) assert.equal(frame.vars.best, jobOracle(available), 'record only this settled prefix/suffix optimum');
      const positions = new Map(story.jobs.map((job, i) => [job.id, i]));
      if (story.order === 'end') assert.ok(story.chosen.every(id => positions.get(id) < story.settled));
      else assert.ok(story.chosen.every(id => story.settled.includes(positions.get(id))));
    } else assert.fail(`Unrecognized company story: ${story.type}`);
  }
  if (pack.id === 'rotate-array') {
    const finalIdentity = trace.frames.filter(frame => frame.story?.type === 'rotation-wheel').at(-1)?.story.order;
    if (finalIdentity) assert.deepEqual(finalIdentity, rotationOracle(input.nums.map((_, id) => id), input.k), 'final identities must follow the index formula even when values are equal');
  }
}
function verify(id, input, expected, stories = true) {
  const pack = byId.get(id);
  for (const approach of pack.approaches) {
    const supplied = structuredClone(input), before = structuredClone(supplied), run = execute(pack, approach.id, supplied);
    assert.deepEqual(run.answer, expected, `${id}/${approach.id}: ${JSON.stringify(input)}`);
    assert.deepEqual(supplied, before); assert.ok(run.frames.length < MAX_FRAMES);
    assert.deepEqual(execute(pack, approach.id, supplied).answer, run.answer, 'custom runs are deterministic');
    if (stories) checkStories(pack, approach, input, run);
  }
}

test('the next batch is exactly the next five distinct-company priorities after core150 and the first20', () => {
  const snapshot = JSON.parse(readFileSync(new URL('../data/company-catalog.json', import.meta.url), 'utf8'));
  const ranked = createCompanyIndex(snapshot, new Set([...corePacks, ...companyPriority].map(pack => pack.id))).expansion(5);
  assert.deepEqual(packs.map(pack => pack.id), ranked.map(problem => problem.id));
  assert.equal(packs.flatMap(pack => pack.approaches).length, 11);
  for (const pack of packs) { const metadata = ranked.find(problem => problem.id === pack.id); assert.equal(pack.title, metadata.title); assert.equal(pack.difficulty, metadata.difficulty); assert.ok(pack.questions.length >= 3); assert.deepEqual(pack.statement.input.map(field => field.name).sort(), Object.keys(pack.input).sort()); }
});

for (const pack of packs) test(`${pack.id}: every production fixture, approach and proof frame is valid`, () => {
  for (const fixture of pack.tests) verify(pack.id, fixture.input, fixture.expected);
  for (const approach of pack.approaches) { assert.equal(approach.sourceCode, approach.run.toString()); const trace = execute(pack, approach.id, pack.input); assert.ok(trace.frames.length > 2); checkStories(pack, approach, pack.input, trace); }
});

test('both longest-valid-parentheses methods agree with exhaustive contiguous-substring checks', () => {
  for (let length = 0; length <= 9; length++) for (let mask = 0; mask < 2 ** length; mask++) { const s = Array.from({ length }, (_, i) => mask & 2 ** i ? '(' : ')').join(''); verify('longest-valid-parentheses', { s }, longestValid(s)); }
  const random = generator(32471);
  for (let trial = 0; trial < 100; trial++) { const s = Array.from({ length: random(35) }, () => random(2) ? '(' : ')').join(''); verify('longest-valid-parentheses', { s }, longestValid(s)); }
});

test('maximal-square agrees with independent two-dimensional prefix sums on mixed binary cells', () => {
  const random = generator(44021);
  for (let trial = 0; trial < 160; trial++) { const rows = random(9), cols = random(9), matrix = Array.from({ length: rows }, () => Array.from({ length: cols }, () => { const bit = random(2); return random(2) ? String(bit) : bit; })); verify('maximal-square', { matrix }, squareOracle(matrix)); }
});

test('word order uses ASCII spaces while preserving tabs, newlines, Unicode and punctuation inside words', () => {
  const random = generator(82191), atoms = ['a', 'word', '😀', 'नमस्ते', '\t', '\n', '\u00a0', 'a#b', '\0', 'e\u0301'];
  for (let trial = 0; trial < 120; trial++) { const s = Array.from({ length: random(9) }, () => ' '.repeat(random(4)) + atoms[random(atoms.length)]).join(' ') + ' '.repeat(random(4)); verify('reverse-words-in-a-string', { s }, wordsOracle(s).join(' ')); }
});

test('all rotations follow the independent original-index formula and conserve carried identities', () => {
  const random = generator(17273);
  for (let trial = 0; trial < 180; trial++) { const nums = Array.from({ length: random(25) }, () => random(9) - 4), k = random(1001); verify('rotate-array', { nums, k }, rotationOracle(nums, k)); }
});

test('job profits and every displayed witness match exhaustive compatible subsets', () => {
  const random = generator(97721);
  for (let trial = 0; trial < 140; trial++) { const n = random(10), startTime = Array.from({ length: n }, () => random(12)), endTime = startTime.map(start => start + 1 + random(6)), profit = startTime.map(() => random(21)), input = { startTime, endTime, profit }; verify('maximum-profit-in-job-scheduling', input, jobOracle(inputJobs(input))); }
});

test('teaching preconditions reject malformed and oversized examples without mutation', () => {
  const invalid = [
    ['longest-valid-parentheses', { s: '(a)' }], ['longest-valid-parentheses', { s: '('.repeat(101) }],
    ['maximal-square', { matrix: Array.from({ length: 9 }, () => [1]) }], ['maximal-square', { matrix: [Array(9).fill(1)] }], ['maximal-square', { matrix: [[1], [1, 0]] }], ['maximal-square', { matrix: [[true]] }], ['maximal-square', { matrix: [[2]] }],
    ['reverse-words-in-a-string', { s: '😀'.repeat(101) }], ['reverse-words-in-a-string', { s: [] }],
    ['rotate-array', { nums: Array(25).fill(0), k: 1 }], ['rotate-array', { nums: [1], k: -1 }], ['rotate-array', { nums: [1], k: 1001 }], ['rotate-array', { nums: [1.5], k: 1 }],
    ['maximum-profit-in-job-scheduling', { startTime: [1], endTime: [], profit: [1] }], ['maximum-profit-in-job-scheduling', { startTime: [1], endTime: [1], profit: [1] }], ['maximum-profit-in-job-scheduling', { startTime: [-1], endTime: [2], profit: [1] }], ['maximum-profit-in-job-scheduling', { startTime: [1], endTime: [2], profit: [-1] }], ['maximum-profit-in-job-scheduling', { startTime: Array(25).fill(1), endTime: Array(25).fill(2), profit: Array(25).fill(1) }]
  ];
  for (const [id, input] of invalid) for (const approach of byId.get(id).approaches) { const before = structuredClone(input); assert.throws(() => execute(byId.get(id), approach.id, input)); assert.deepEqual(input, before); }
});

test('maximum supported workloads produce complete traces within the teaching budget', () => {
  const examples = [['longest-valid-parentheses', { s: '()'.repeat(50) }, 100], ['maximal-square', { matrix: Array.from({ length: 8 }, () => Array(8).fill(1)) }, 64], ['reverse-words-in-a-string', { s: 'a '.repeat(50) }, Array(50).fill('a').join(' ')], ['rotate-array', { nums: Array.from({ length: 24 }, (_, i) => i), k: 1000 }, rotationOracle(Array.from({ length: 24 }, (_, i) => i), 1000)], ['maximum-profit-in-job-scheduling', { startTime: Array.from({ length: 24 }, (_, i) => i), endTime: Array.from({ length: 24 }, (_, i) => i + 1), profit: Array(24).fill(1) }, 24]];
  for (const [id, input, expected] of examples) verify(id, input, expected);
});
