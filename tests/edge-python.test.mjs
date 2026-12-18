import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { corePacks } from '../src/registry.js';
import { execute } from '../src/trace.js';
import { paths } from '../src/learning.js';

// These are the outcomes described by the guided examples. Keeping them
// independent of both implementations catches errors shared by both languages.
// Update the corresponding example here when changing a lesson's edge input.
const expected = {
  'contains-duplicate': true,
  'valid-anagram': false,
  'two-sum': [0, 2],
  'group-anagrams': [[''], ['aab', 'aba'], ['abb', 'bab']],
  'top-k-frequent-elements': [1, 3],
  'product-of-array-except-self': [0, -24, 0, 0],
  'valid-sudoku': false,
  'longest-consecutive-sequence': 4,
  'valid-palindrome': true,
  'two-sum-ii-input-array-is-sorted': [1, 3],
  '3sum': [[-2, 0, 2], [-2, 1, 1]],
  'container-with-most-water': 20,
  'trapping-rain-water': 8,
  'best-time-to-buy-and-sell-stock': 2,
  'longest-substring-without-repeating-characters': 2,
  'longest-repeating-character-replacement': 5,
  'permutation-in-string': true,
  'minimum-window-substring': 'BAA',
  'sliding-window-maximum': [5, 5, 2],
  'valid-parentheses': false,
  'min-stack': [null, null, null, null, 1, null, 4],
  'evaluate-reverse-polish-notation': -3,
  'generate-parentheses': ['(())', '()()'],
  'daily-temperatures': [3, 2, 1, 0],
  'car-fleet': 2,
  'largest-rectangle-in-histogram': 5,
  'binary-search': -1,
  'search-a-2d-matrix': true,
  'koko-eating-bananas': 7,
  'find-minimum-in-rotated-sorted-array': 1,
  'search-in-rotated-sorted-array': 3,
  'time-based-key-value-store': [null, null, '', 'blue', 'gold'],
  'median-of-two-sorted-arrays': 2.5,
  'reverse-linked-list': [9, 6],
  'merge-two-sorted-lists': [1, 1, 1, 2, 4],
  'reorder-list': [10, 50, 20, 40, 30],
  'remove-nth-node-from-end-of-list': [8, 12],
  'copy-list-with-random-pointer': [[7, 1], [7, 0], [7, 2]],
  'add-two-numbers': [0, 0, 1],
  'linked-list-cycle': false,
  'find-the-duplicate-number': 3,
  'lru-cache': [null, null, 10, null, -1, 10],
  'merge-k-sorted-lists': [1, 1, 2, 3, 5],
  'reverse-nodes-in-k-group': [3, 2, 1, 4, 5],

  'invert-binary-tree': [1, null, 2, null, 3],
  'maximum-depth-of-binary-tree': 4,
  'diameter-of-binary-tree': 4,
  'balanced-binary-tree': false,
  'same-tree': false,
  'subtree-of-another-tree': true,
  'lowest-common-ancestor-of-a-binary-search-tree': 3,
  'binary-tree-level-order-traversal': [[1], [2, 3], [4, 5]],
  'binary-tree-right-side-view': [1, 3, 5, 6],
  'count-good-nodes-in-binary-tree': 4,
  'validate-binary-search-tree': false,
  'kth-smallest-element-in-a-bst': 3,
  'construct-binary-tree-from-preorder-and-inorder-traversal': [4, 2, 6, null, 3],
  'binary-tree-maximum-path-sum': -2,
  'subsets': [[], [0]],
  'subsets-ii': [[], [2], [2, 2], [2, 2, 2]],
  'combination-sum': [[2, 2, 2]],
  'combination-sum-ii': [[1, 1, 2], [1, 3]],
  'permutations': [[-1, 0, 2], [-1, 2, 0], [0, -1, 2], [0, 2, -1], [2, -1, 0], [2, 0, -1]],
  'word-search': false,
  'palindrome-partitioning': [['a', 'b', 'b', 'a'], ['a', 'bb', 'a'], ['abba']],
  'letter-combinations-of-a-phone-number': [...'pqrs'].flatMap(a => [...'wxyz'].map(b => a + b)),
  'n-queens': [],
  'implement-trie-prefix-tree': [null, true, false, null, true, true],
  'design-add-and-search-words-data-structure': [null, null, false, true, false],
  'word-search-ii': ['ca', 'cat'],
  'kth-largest-element-in-a-stream': [null, 1, 5, 5],
  'last-stone-weight': 1,
  'k-closest-points-to-origin': [[-1, 0], [0, -1]],
  'kth-largest-element-in-an-array': 7,
  'task-scheduler': 5,
  'design-twitter': [null, null, null, [4, 90], null, [4]],
  'find-median-from-data-stream': [10, 5.5, 2, 2.5],
  'number-of-islands': 5,
  'max-area-of-island': 8,
  'pacific-atlantic-water-flow': [0, 1, 2].flatMap(r => [0, 1, 2].map(c => [r, c])),
  'surrounded-regions': ['XOXX', 'XOXX', 'XXXX', 'XXXX'].map(row => [...row]),
  'rotting-oranges': 2,
  'walls-and-gates': [[0, 1, -1, 2147483647], [1, 0, -1, 2147483647]],
  'clone-graph': [[1, 2], [0, 2], [0, 1], []],
  'course-schedule': false,
  'redundant-connection': [1, 4],
  'number-of-connected-components-in-an-undirected-graph': 3,
  'graph-valid-tree': false,
  'word-ladder': 5,
  'reconstruct-itinerary': ['JFK', 'SFO', 'JFK', 'ATL'],
  'min-cost-to-connect-all-points': 9,
  'network-delay-time': 5,
  'swim-in-rising-water': 6,
  'cheapest-flights-within-k-stops': 6,

  'climbing-stairs': 3,
  'min-cost-climbing-stairs': 2,
  'house-robber': 8,
  'house-robber-ii': 10,
  'longest-palindromic-substring': 'bb',
  'palindromic-substrings': 10,
  'decode-ways': 1,
  'coin-change': 2,
  'maximum-product-subarray': 24,
  'word-break': true,
  'longest-increasing-subsequence': 3,
  'partition-equal-subset-sum': false,
  'unique-paths': 4,
  'longest-common-subsequence': 2,
  'best-time-to-buy-and-sell-stock-with-cooldown': 4,
  'coin-change-ii': 2,
  'target-sum': 4,
  'interleaving-string': true,
  'longest-increasing-path-in-a-matrix': 4,
  'distinct-subsequences': 3,
  'edit-distance': 1,
  'burst-balloons': 15,
  'regular-expression-matching': true,
  'maximum-subarray': -1,
  'jump-game': true,
  'jump-game-ii': 2,
  'gas-station': 2,
  'hand-of-straights': false,
  'merge-triplets-to-form-target-triplet': false,
  'partition-labels': [5, 1],
  'valid-parenthesis-string': false,
  'insert-interval': [[1, 8]],
  'merge-intervals': [[1, 9]],
  'non-overlapping-intervals': 1,
  'meeting-rooms': true,
  'meeting-rooms-ii': 2,
  'minimum-interval-to-include-each-query': [5, 1, -1],
  'rotate-image': [[3, 1], [4, 2]],
  'spiral-matrix': [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7],
  'set-matrix-zeroes': [[0, 0, 0], [4, 0, 6], [7, 0, 9]],
  'happy-number': false,
  'plus-one': [1, 3, 0, 0],
  'powx-n': 1 / 32,
  'multiply-strings': '9801',
  'detect-squares': [null, null, null, 1, null, 2],
  'single-number': 0,
  'number-of-1-bits': 2,
  'counting-bits': [0, 1, 1, 2, 1, 2, 2, 3, 1],
  'reverse-bits': 2 ** 31,
  'missing-number': 3,
  'sum-of-two-integers': 8,
  'reverse-integer': 0
};

const unordered = new Set([
  '3sum', 'group-anagrams', 'top-k-frequent-elements', 'generate-parentheses',
  'subsets', 'subsets-ii', 'combination-sum', 'combination-sum-ii', 'permutations',
  'palindrome-partitioning', 'letter-combinations-of-a-phone-number', 'n-queens',
  'word-search-ii', 'k-closest-points-to-origin', 'pacific-atlantic-water-flow'
]);

function normalized(id, answer) {
  if (!unordered.has(id)) return answer;
  // Compare multisets, keeping duplicates visible and preserving order inside
  // a permutation, coordinate, board, or palindrome partition.
  return answer.map(item => JSON.stringify(id === 'group-anagrams' ? [...item].sort() : item)).sort();
}

function verify(pack, input, answer, label) {
  switch (pack.id) {
    case 'encode-and-decode-strings':
      assert.equal(typeof answer.encoded, 'string', label);
      assert.deepEqual(answer.decoded, input.strs, label);
      return;
    case 'serialize-and-deserialize-binary-tree':
      assert.equal(typeof answer.serialized, 'string', label);
      assert.deepEqual(answer.roundTrip, input.tree, label);
      return;
    case 'course-schedule-ii':
    case 'alien-dictionary':
      // Reuse the input-aware validators so any valid topological order works.
      assert.ok(pack.tests.find(f => f.check).check(answer, input), label);
      return;
    default:
      assert.ok(Object.hasOwn(expected, pack.id), 'Missing guided example outcome for ' + pack.id);
      assert.deepEqual(normalized(pack.id, answer), normalized(pack.id, expected[pack.id]), label);
  }
}

const cases = corePacks.flatMap(pack => pack.approaches.map(({id}) => ({
  pack, approach: id, input: paths.get(pack.id).edge[0]
})));

test('every guided edge example reaches its illustrated outcome through the player', () => {
  assert.equal(corePacks.length, 150);
  for (const {pack, approach, input} of cases) {
    const label = pack.id + '/' + approach;
    const {answer, frames} = execute(pack, approach, input);
    assert.deepEqual(frames.at(-1).result, answer, label);
    verify(pack, input, answer, label);
  }
});

const requests = cases.map(({pack, approach, input}) =>
  JSON.stringify({problem: pack.id, approach, input})).join('\n') + '\n';

for (const [mode, directory, args] of [
  ['Python registry', '../python/', ['-m', 'dsa_visual_lab', '--batch']],
  ['standalone Python downloads', '../', ['scripts/check_python_snippets.py']]
]) {
  test('every guided edge example reaches the same outcome through ' + mode, () => {
    const result = spawnSync(process.env.DSA_PYTHON || 'python', args, {
      cwd: new URL(directory, import.meta.url), input: requests, encoding: 'utf8',
      timeout: 120000, env: {...process.env, PYTHONUTF8: '1'}
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    const outputs = result.stdout.trim().split('\n');
    assert.equal(outputs.length, cases.length);
    cases.forEach(({pack, approach, input}, index) => {
      const {error, answer} = JSON.parse(outputs[index]);
      const label = pack.id + '/' + approach;
      assert.equal(error, undefined, label + ' ' + error);
      verify(pack, input, answer, label);
    });
  });
}
