// Original executable lessons selected by distinct-company coverage in the
// pinned public company catalog. No downloaded code is evaluated.
function requireValue(condition, message) { if (!condition) throw new Error(message); }
function number(value, name, min = -1000000, max = 1000000) { requireValue(Number.isSafeInteger(value) && value >= min && value <= max, `${name} must be an integer from ${min} through ${max}.`); return value; }
function numbers(value, name = 'nums', max = 60) { requireValue(Array.isArray(value) && value.length <= max, `${name} must have at most ${max} integers.`); return value.map(x => number(x, name)); }
function text(value, name = 's', max = 120) { requireValue(typeof value === 'string' && value.length <= max, `${name} must be a string of at most ${max} characters.`); return value; }
function texts(value, name = 'strs', maxItems = 20, maxLength = 80) { requireValue(Array.isArray(value) && value.length <= maxItems, `${name} must contain at most ${maxItems} strings.`); return value.map(v => text(v, name, maxLength)); }
function ordered(values, name = 'nums') { requireValue(values.every((v, i) => i === 0 || values[i - 1] <= v), `${name} must be sorted in ascending order.`); return values; }
function frame(emit, line, message, arrays = {}, vars = {}, pointers = {}) { emit({ line, message, arrays, vars, pointers }); }
function approach(id, name, time, space, idea, steps, run) { return { id, name, time, space, idea, steps: steps.split('|'), sourceCode: run.toString(), run }; }
function pack(id, title, difficulty, category, goal, input, fieldDescriptions, output, notes, approaches, tests, questions) {
  return { id, title, difficulty, category, summary: goal, input, sourceQuestion: `https://leetcode.com/problems/${id}/`, statement: { goal, input: Object.entries(fieldDescriptions).map(([name, description]) => ({ name, description })), output, notes }, approaches, tests, questions: questions.map(([question, answer]) => ({ question, answer })) };
}
const A = approach, P = pack;
export const packs = [];

packs.push(P('longest-common-prefix', 'Longest Common Prefix', 'Easy', 'Arrays & Hashing',
  'Find the longest beginning shared by every string. A match must start at the first character of each word.', { strs: ['flower', 'flow', 'flight'] }, { strs: 'The strings to compare. Empty strings and an empty collection are accepted.' }, 'The shared prefix, or an empty string when no nonempty beginning is shared.', ['This lab compares Unicode code points without accent normalization.'], [
    A('horizontal', 'Trim a candidate prefix', 'O(n × m + m²), n strings of length at most m', 'O(total characters) lab character copies', 'Keep a prefix that is valid for all words processed so far; shorten it until the next word agrees. This deliberately literal trimming version repeats comparisons.', 'Use the first word as the initial prefix|Compare the candidate with each next word|Remove the last character until it matches|Return the surviving prefix', ({ strs }, emit) => {
      const words = texts(strs).map(s => [...s]); let prefix = words[0]?.slice() || [];
      for (let i = 1; i < words.length; i++) {
        while (prefix.some((c, j) => words[i][j] !== c)) { prefix.pop(); frame(emit, 2, 'The next word disagrees, so shorten the candidate.', { words: strs, prefix }, { prefix: prefix.join('') }, { words: { current: i } }); }
        frame(emit, 1, 'This word now starts with the surviving candidate.', { words: strs, prefix }, { prefix: prefix.join('') }, { words: { current: i } });
      }
      return prefix.join('');
    }),
    A('vertical', 'Compare one character column at a time', 'O(total characters)', 'O(total characters) lab character copies', 'A new prefix character is accepted only after every word has the same character in that position.', 'Read the first word character by character|Check that every other word has the same character|Stop at the first mismatch or exhausted word|Return the accepted characters', ({ strs }, emit) => {
      const words = texts(strs).map(s => [...s]), prefix = [];
      for (let j = 0; j < (words[0]?.length || 0); j++) {
        for (let i = 0; i < words.length; i++) {
          frame(emit, 1, 'Check this word in the current character column.', { words: strs, prefix }, { column: j, character: words[i][j] ?? null }, { words: { current: i } });
          if (words[i][j] !== words[0][j]) return prefix.join('');
        }
        prefix.push(words[0][j]);
      }
      return prefix.join('');
    })
  ], [{ input: { strs: ['flower', 'flow', 'flight'] }, expected: 'fl' }, { input: { strs: ['dog', 'racecar', 'car'] }, expected: '' }, { input: { strs: [] }, expected: '' }, { input: { strs: ['😀a', '😀b'] }, expected: '😀' }], [
    ['Why must matching characters start at position zero?', 'A prefix is a beginning, not a substring found later in the words.'], ['When can the answer stop growing?', 'As soon as one word ends or disagrees at the next position.'], ['What invariant does candidate trimming maintain?', 'The candidate is a prefix of every word already processed.']
  ]));

function decodedLimit(value) { requireValue(value.length <= 512, 'Keep the expanded result at most 512 characters for the lesson.'); return value; }
function encodedInput(s) { s = text(s); requireValue(/^[a-zA-Z0-9\[\]]*$/.test(s), 'Use letters and k[segment] groups only.'); return s; }
packs.push(P('decode-string', 'Decode String', 'Medium', 'Stack',
  'Expand repetition groups written as k[segment]. Nested groups are decoded before the enclosing repetition is applied.', { s: '3[a2[c]]' }, { s: 'An encoded string containing letters and positive repetition counts followed by bracketed segments.' }, 'The fully expanded string.', ['Teaching limit: at most 120 encoded characters, nesting depth 12 and 512 expanded characters.'], [
    A('stack', 'Stacks of saved prefixes and counts', 'O(encoded length + output length)', 'O(output length + nesting depth)', 'An opening bracket saves the outer context; a closing bracket repeats the inner result and restores that context.', 'Read letters and repetition digits|At an opening bracket save prefix and count|At a closing bracket repeat the decoded inner string|Return the final expanded text', ({ s }, emit) => {
      s = encodedInput(s); const prefixes = [], counts = []; let current = '', count = '', depth = 0;
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (/\d/.test(c)) count += c;
        else if (c === '[') {
          requireValue(count && Number(count) > 0 && Number(count) <= 30, 'Every opening bracket needs a repetition count from 1 through 30.');
          requireValue(++depth <= 12, 'Use at most 12 nested groups.'); prefixes.push(current); counts.push(Number(count)); current = ''; count = '';
        } else if (c === ']') {
          requireValue(!count && depth > 0, 'Brackets must be balanced and repetition counts must precede groups.');
          current = decodedLimit(prefixes.pop() + current.repeat(counts.pop())); depth--;
        } else { requireValue(!count, 'A repetition count must be followed by an opening bracket.'); current = decodedLimit(current + c); }
        frame(emit, c === '[' ? 1 : c === ']' ? 2 : 0, c === ']' ? 'Fill the saved outer string with this repeated inner result.' : 'Read the next encoded symbol.', { encoded: [...s], prefixes, counts, expanded: [...current] }, { depth, expanded: current }, { encoded: { current: i } });
      }
      requireValue(depth === 0 && !count, 'Finish every repetition group and balance the brackets.'); return current;
    }),
    A('recursive', 'Recursive bracket parser', 'O(encoded length + output length)', 'O(output length + nesting depth)', 'Each recursive call decodes exactly one bracket level and returns the completed segment to its caller.', 'Read the current segment until its closing bracket|Recursively decode a counted inner segment|Append the repeated segment to the current result|Return the top-level decoded string', ({ s }, emit) => {
      s = encodedInput(s); let index = 0; const contexts = [];
      function parse(depth) {
        requireValue(depth <= 12, 'Use at most 12 nested groups.'); let out = '';
        while (index < s.length && s[index] !== ']') {
          const c = s[index];
          if (/[a-zA-Z]/.test(c)) { out = decodedLimit(out + c); index++; }
          else {
            let digits = ''; while (/\d/.test(s[index] || '') && index < s.length) digits += s[index++];
            requireValue(digits && Number(digits) > 0 && Number(digits) <= 30 && s[index] === '[', 'Each repetition needs a count from 1 through 30 and an opening bracket.');
            index++; contexts.push(out); const inner = parse(depth + 1); requireValue(s[index] === ']', 'A repetition group is missing its closing bracket.'); index++; contexts.pop(); out = decodedLimit(out + inner.repeat(Number(digits)));
          }
          frame(emit, 2, 'Append the decoded segment at this bracket level.', { encoded: [...s], contexts, expanded: [...out] }, { depth, expanded: out }, { encoded: { current: index - 1 } });
        }
        return out;
      }
      const result = parse(0); requireValue(index === s.length, 'The string has an unmatched closing bracket.'); return result;
    })
  ], [{ input: { s: '3[a2[c]]' }, expected: 'accaccacc' }, { input: { s: '2[abc]3[cd]ef' }, expected: 'abcabccdcdcdef' }, { input: { s: '' }, expected: '' }, { input: { s: '10[a]' }, expected: 'aaaaaaaaaa' }], [
    ['Why save the outer prefix when entering a bracket?', 'It must wait while the inner segment is decoded, then be restored before concatenation.'], ['Which repetition is resolved first in nested input?', 'The innermost complete bracket group.'], ['Why can a short encoded input still need an output limit?', 'Nested repetition multiplies the expanded length.']
  ]));

packs.push(P('subarray-sum-equals-k', 'Subarray Sum Equals K', 'Medium', 'Arrays & Hashing',
  'Count contiguous nonempty subarrays whose sum equals k. Different start/end positions count as different subarrays.', { nums: [1, 1, 1], k: 2 }, { nums: 'The integer array; negative values and zero are allowed.', k: 'The required subarray sum.' }, 'The number of matching subarrays.', ['Negative values mean a shrinking sliding window is not generally valid.'], [
    A('prefix-counts', 'Count earlier prefix sums', 'O(n)', 'O(n)', 'A prefix ending now has sum k after any earlier prefix equal to currentSum minus k.', 'Start with one empty prefix of sum zero|Add the next value to the current prefix|Count earlier prefixes equal to current minus k|Record this prefix for later positions', ({ nums, k }, emit) => {
      const a = numbers(nums); number(k, 'k'); const counts = new Map([[0, 1]]); let prefix = 0, total = 0;
      for (let i = 0; i < a.length; i++) { prefix += a[i]; const needed = prefix - k, matches = counts.get(needed) || 0; total += matches; frame(emit, 2, 'Each earlier matching prefix creates one subarray ending here.', { nums: a }, { prefix, needed, matches, total, counts: Object.fromEntries(counts) }, { nums: { end: i } }); counts.set(prefix, (counts.get(prefix) || 0) + 1); }
      return total;
    }),
    A('enumerate', 'Extend every starting position', 'O(n²)', 'O(1)', 'Fix a start and add one next value at a time, checking every possible endpoint.', 'Choose a subarray start|Extend its end while maintaining its sum|Count whenever the sum equals k|Return the total', ({ nums, k }, emit) => {
      const a = numbers(nums); number(k, 'k'); let total = 0;
      for (let start = 0; start < a.length; start++) { let sum = 0; for (let end = start; end < a.length; end++) { sum += a[end]; if (sum === k) total++; frame(emit, 2, sum === k ? 'This complete interval contributes one match.' : 'The interval sum is different from k.', { nums: a }, { sum, k, total }, { nums: { start, end } }); } }
      return total;
    })
  ], [{ input: { nums: [1, 1, 1], k: 2 }, expected: 2 }, { input: { nums: [1, -1, 0], k: 0 }, expected: 3 }, { input: { nums: [0, 0, 0, 0], k: 0 }, expected: 10 }, { input: { nums: [], k: 0 }, expected: 0 }], [
    ['Why is the empty prefix initially counted once?', 'It allows a prefix starting at index zero to form a matching subarray.'], ['Why store prefix frequencies rather than just their existence?', 'The same prefix sum at different indices gives several different matching subarrays.'], ['Why do negative values defeat the usual monotone sliding window?', 'Adding or removing a value can change the sum in either direction.']
  ]));

function characters(value) { const chars = texts(value, 'chars', 70, 2); requireValue(chars.every(c => [...c].length === 1), 'Each chars entry must be exactly one Unicode code point.'); return chars; }
packs.push(P('string-compression', 'String Compression', 'Medium', 'Two Pointers',
  'Replace each consecutive run of equal characters by that character and, when the run length exceeds one, its decimal count.', { chars: ['a', 'a', 'b', 'b', 'c', 'c', 'c'] }, { chars: 'An array of individual characters. Runs depend on adjacency, not total frequency.' }, 'An object with the compressed prefix length and its character array.', ['The original task writes into the input buffer and returns its new length. This lab returns that prefix explicitly and preserves the caller input.'], [
    A('read-write', 'Read runs and write their encoding', 'O(n)', 'O(1) algorithm workspace; O(n) lab input copy', 'The write pointer never passes the read pointer because a run encoding is no longer than its source run.', 'Find the end of the current equal-character run|Write its character once|Write count digits only for a repeated run|Return the written prefix', ({ chars }, emit) => {
      const a = characters(chars); let read = 0, write = 0;
      while (read < a.length) { let end = read + 1; while (end < a.length && a[end] === a[read]) end++; const c = a[read], count = end - read; a[write++] = c; if (count > 1) for (const digit of String(count)) a[write++] = digit; frame(emit, 2, 'The read run becomes one character plus its optional count.', { buffer: a, compressed: a.slice(0, write) }, { character: c, count, length: write }, { buffer: { read, end: end - 1, write: write - 1 } }); read = end; }
      return { length: write, chars: a.slice(0, write) };
    }),
    A('groups', 'Build a separate compressed result', 'O(n)', 'O(n)', 'Keep the current group and flush its encoded form whenever the character changes.', 'Accumulate the current consecutive run|Flush a finished run into an output list|Flush the last run|Return the compressed characters and length', ({ chars }, emit) => {
      const a = characters(chars), out = []; let current = null, count = 0;
      function flush() { if (!count) return; out.push(current); if (count > 1) out.push(...String(count)); }
      for (let i = 0; i < a.length; i++) { if (a[i] === current) count++; else { flush(); current = a[i]; count = 1; } frame(emit, 1, 'A changed character finishes the previous run.', { chars: a, compressed: out }, { current, count }, { chars: { read: i } }); }
      flush(); frame(emit, 2, 'Flush the final group.', { chars: a, compressed: out }, { length: out.length }); return { length: out.length, chars: out };
    })
  ], [{ input: { chars: ['a', 'a', 'b', 'b', 'c', 'c', 'c'] }, expected: { length: 6, chars: ['a', '2', 'b', '2', 'c', '3'] } }, { input: { chars: ['a'] }, expected: { length: 1, chars: ['a'] } }, { input: { chars: [] }, expected: { length: 0, chars: [] } }, { input: { chars: Array(12).fill('x') }, expected: { length: 3, chars: ['x', '1', '2'] } }], [
    ['Do separated copies belong to one compressed run?', 'No. Only consecutive equal characters form one run.'], ['Why omit the digit one?', 'A single character is represented by itself.'], ['How is a count such as twelve written?', 'As separate decimal characters, for example x, 1, 2.']
  ]));

packs.push(P('move-zeroes', 'Move Zeroes', 'Easy', 'Two Pointers',
  'Move every zero to the end while preserving the original relative order of all nonzero values.', { nums: [0, 1, 0, 3, 12] }, { nums: 'The integer array to rearrange stably.' }, 'The rearranged array.', ['The lab preserves the caller array and shows the working buffer.'], [
    A('write-pointer', 'Compact nonzero values then fill zeros', 'O(n)', 'O(1) algorithm workspace; O(n) lab copy', 'The prefix before write contains the nonzero values seen so far in their original order.', 'Scan each input position|Copy each nonzero value to the write pointer|Fill the remaining suffix with zeros|Return the buffer', ({ nums }, emit) => {
      const a = numbers(nums); let write = 0;
      for (let read = 0; read < a.length; read++) { if (a[read] !== 0) a[write++] = a[read]; frame(emit, 1, 'Grow the stable nonzero prefix.', { nums: a }, { write }, { nums: { read, write } }); }
      while (write < a.length) { a[write] = 0; frame(emit, 2, 'Fill the unused suffix with zeros.', { nums: a }, {}, { nums: { write } }); write++; } return a;
    }),
    A('buffer', 'Collect nonzeros in a new array', 'O(n)', 'O(n)', 'Preserving encounter order is straightforward when appending each nonzero into a fresh result.', 'Append all nonzero values in encounter order|Append enough zeros to restore the original length|Return the result', ({ nums }, emit) => {
      const a = numbers(nums), out = []; for (let i = 0; i < a.length; i++) { if (a[i] !== 0) out.push(a[i]); frame(emit, 0, 'Only nonzero values enter the compacted prefix.', { nums: a, result: out }, {}, { nums: { read: i } }); } while (out.length < a.length) out.push(0); frame(emit, 1, 'Restore the original length with trailing zeros.', { result: out }); return out;
    })
  ], [{ input: { nums: [0, 1, 0, 3, 12] }, expected: [1, 3, 12, 0, 0] }, { input: { nums: [0, 0] }, expected: [0, 0] }, { input: { nums: [] }, expected: [] }, { input: { nums: [2, -1, 3] }, expected: [2, -1, 3] }], [
    ['What does stable ordering require?', 'Nonzero values must appear in the same relative order as before.'], ['What belongs before the write pointer?', 'Exactly the nonzero values already encountered.'], ['Why can the suffix be filled after scanning?', 'All nonzero values have already been preserved in the compacted prefix.']
  ]));

function colors(value) { const a = numbers(value); requireValue(a.every(v => v === 0 || v === 1 || v === 2), 'Colors must be encoded as 0, 1 or 2.'); return a; }
packs.push(P('sort-colors', 'Sort Colors', 'Medium', 'Two Pointers',
  'Group an array of color codes so that all zeros come first, then ones, then twos.', { nums: [2, 0, 2, 1, 1, 0] }, { nums: 'Color values encoded only as 0, 1 and 2.' }, 'The sorted color-code array.', ['Colors are categories, not arbitrary sortable values.'], [
    A('dutch-flag', 'Dutch national flag partition', 'O(n)', 'O(1) algorithm workspace; O(n) lab copy', 'Maintain a zero prefix, a one region, an unclassified region and a two suffix.', 'Keep low, current and high region boundaries|Move zero to the left and two to the right|Advance past a one; inspect a swapped-in unknown value|Return the partitioned array', ({ nums }, emit) => {
      const a = colors(nums); let low = 0, current = 0, high = a.length - 1;
      while (current <= high) { const value = a[current]; if (value === 0) { [a[low], a[current]] = [a[current], a[low]]; low++; current++; } else if (value === 2) { [a[current], a[high]] = [a[high], a[current]]; high--; } else current++; frame(emit, 1, 'Place one color into its final region.', { nums: a }, { classified: value }, { nums: { low, current, high } }); } return a;
    }),
    A('counting', 'Count three categories and rewrite', 'O(n)', 'O(1) category counts; O(n) lab copy', 'Only three counts are needed because the universe of allowed values is fixed.', 'Count zero, one and two occurrences|Write each category the counted number of times|Return the rewritten array', ({ nums }, emit) => {
      const a = colors(nums), counts = [0, 0, 0]; for (let i = 0; i < a.length; i++) { counts[a[i]]++; frame(emit, 0, 'Count this color.', { nums: a, counts }, {}, { nums: { current: i } }); } let write = 0; for (let color = 0; color < 3; color++) for (let n = 0; n < counts[color]; n++) { a[write] = color; frame(emit, 1, 'Rewrite the next occurrence of this category.', { nums: a, counts }, { color }, { nums: { write } }); write++; } return a;
    })
  ], [{ input: { nums: [2, 0, 2, 1, 1, 0] }, expected: [0, 0, 1, 1, 2, 2] }, { input: { nums: [] }, expected: [] }, { input: { nums: [2, 2] }, expected: [2, 2] }], [
    ['Why must current stay in place after swapping with high?', 'The value moved in from the unknown region has not yet been classified.'], ['Which part is already final after each iteration?', 'The zero prefix and two suffix; values between low and current are ones.'], ['Why is counting constant extra space?', 'There are exactly three counters regardless of array length.']
  ]));

function asteroids(value) { const a = numbers(value, 'asteroids'); requireValue(a.every(v => v !== 0), 'Asteroids must have nonzero signed sizes.'); return a; }
packs.push(P('asteroid-collision', 'Asteroid Collision', 'Medium', 'Stack',
  'Resolve collisions between signed asteroids moving along one line. Positive sizes move right, negative sizes move left; the smaller magnitude disappears and equal magnitudes both disappear.', { asteroids: [5, 10, -5] }, { asteroids: 'Nonzero signed sizes in their left-to-right order.' }, 'The surviving signed asteroid sequence.', ['Only a right-moving asteroid followed by a left-moving asteroid can collide.'], [
    A('stack', 'Stack of surviving asteroids', 'O(n)', 'O(n)', 'A new left-moving asteroid needs to resolve only against the rightmost surviving positive asteroid.', 'Read the next asteroid|Resolve it against the positive stack top while a collision is possible|Push it only if it survives|Return the survivors', ({ asteroids: input }, emit) => {
      const a = asteroids(input), stack = [];
      for (let i = 0; i < a.length; i++) { const current = a[i]; let alive = true; while (alive && current < 0 && stack.at(-1) > 0) { const top = stack.at(-1); if (top < -current) stack.pop(); else { if (top === -current) stack.pop(); alive = false; } frame(emit, 1, 'Resolve the nearest pair moving toward one another.', { asteroids: a, survivors: stack }, { incoming: current, alive }, { asteroids: { current: i } }); } if (alive) stack.push(current); frame(emit, 2, 'Keep the incoming asteroid only when it survives.', { asteroids: a, survivors: stack }, { incoming: current }, { asteroids: { current: i } }); } return stack;
    }),
    A('repeat-pairs', 'Repeated adjacent collision passes', 'O(n²)', 'O(n)', 'Repeatedly remove one adjacent conflicting pair, then reconsider the new neighbors.', 'Find adjacent positive-then-negative asteroids|Remove the smaller magnitude or both on a tie|Restart from the preceding pair|Return the remaining list', ({ asteroids: input }, emit) => {
      const a = asteroids(input); let i = 0;
      while (i + 1 < a.length) { if (a[i] > 0 && a[i + 1] < 0) { const left = a[i], right = -a[i + 1]; if (left === right) a.splice(i, 2); else if (left < right) a.splice(i, 1); else a.splice(i + 1, 1); frame(emit, 1, 'Delete the losing adjacent asteroid and inspect the newly exposed neighbors.', { asteroids: a }, { leftSize: left, rightSize: right }, { asteroids: { current: i } }); i = Math.max(0, i - 1); } else i++; } return a;
    })
  ], [{ input: { asteroids: [5, 10, -5] }, expected: [5, 10] }, { input: { asteroids: [8, -8] }, expected: [] }, { input: { asteroids: [10, 2, -5] }, expected: [10] }, { input: { asteroids: [-2, -1, 1, 2] }, expected: [-2, -1, 1, 2] }], [
    ['Why do two negative asteroids not collide?', 'They move in the same direction at the same speed.'], ['Which adjacent signs create a possible collision?', 'A positive value on the left and a negative value on the right.'], ['Why can a new asteroid pop several stack entries?', 'After destroying one smaller asteroid it may reach another right-moving survivor.']
  ]));

function mergeInput(input) { const a = numbers(input.nums1, 'nums1', 80), b = numbers(input.nums2, 'nums2', 40); const m = number(input.m, 'm', 0, 40), n = number(input.n, 'n', 0, 40); requireValue(a.length === m + n && b.length === n, 'nums1 must have m+n slots and nums2 must have n values.'); ordered(a.slice(0, m), 'nums1 prefix'); ordered(b, 'nums2'); return { a, b, m, n }; }
packs.push(P('merge-sorted-array', 'Merge Sorted Array', 'Easy', 'Two Pointers',
  'Merge two ascending sequences into the first array buffer, whose last n positions are spare storage rather than existing sequence values.', { nums1: [1, 2, 3, 0, 0, 0], m: 3, nums2: [2, 5, 6], n: 3 }, { nums1: 'A buffer with m sorted values followed by n spare positions.', m: 'The number of meaningful sorted values in nums1.', nums2: 'The second sorted sequence.', n: 'The number of values in nums2 and spare slots in nums1.' }, 'The completely merged sorted buffer.', ['Spare entries in nums1 are ignored until overwritten.'], [
    A('backward', 'Fill spare slots from the back', 'O(m + n)', 'O(1) algorithm workspace; O(m + n) lab copies', 'Writing the greatest remaining value at the end avoids overwriting unread nums1 values.', 'Start at the final meaningful values and final buffer slot|Write the larger remaining value at the back|Continue until nums2 is exhausted|Return nums1', (input, emit) => { const { a, b, m, n } = mergeInput(input); let i = m - 1, j = n - 1, write = a.length - 1; while (j >= 0) { if (i >= 0 && a[i] > b[j]) a[write--] = a[i--]; else a[write--] = b[j--]; frame(emit, 1, 'The greatest remaining value reaches its final slot.', { nums1: a, nums2: b }, {}, { nums1: { left: i, write }, nums2: { right: j } }); } return a; }),
    A('buffer', 'Forward merge into a new result', 'O(m + n)', 'O(m + n)', 'Keep each unread prefix intact by appending its smallest available value to a separate result.', 'Read the two sorted prefixes from the front|Append the smaller next value|Append the remaining suffix|Return the merged result', (input, emit) => { const { a, b, m, n } = mergeInput(input), out = []; let i = 0, j = 0; while (i < m || j < n) { if (j === n || (i < m && a[i] <= b[j])) out.push(a[i++]); else out.push(b[j++]); frame(emit, 1, 'Append the smallest available value.', { nums1: a.slice(0, m), nums2: b, result: out }, {}, { nums1: { left: i }, nums2: { right: j } }); } return out; })
  ], [{ input: { nums1: [1, 2, 3, 0, 0, 0], m: 3, nums2: [2, 5, 6], n: 3 }, expected: [1, 2, 2, 3, 5, 6] }, { input: { nums1: [0], m: 0, nums2: [1], n: 1 }, expected: [1] }, { input: { nums1: [1], m: 1, nums2: [], n: 0 }, expected: [1] }], [
    ['Why merge backward for the original buffer method?', 'The spare suffix can be filled without overwriting unread meaningful values.'], ['Do placeholder zeros count as part of nums1?', 'Only the first m positions are meaningful, regardless of placeholder values.'], ['Why may the backward loop stop when nums2 is exhausted?', 'Any remaining nums1 prefix is already in its proper place.']
  ]));

const romanValues = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
function romanInput(s) { s = text(s, 's', 15); requireValue(s.length > 0 && /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s), 'Use a canonical uppercase Roman numeral from I through MMMCMXCIX.'); return s; }
packs.push(P('roman-to-integer', 'Roman to Integer', 'Easy', 'Math & Geometry',
  'Convert a canonical Roman numeral to its decimal value, accounting for subtractive pairs such as IV and IX.', { s: 'MCMXCIV' }, { s: 'An uppercase canonical Roman numeral representing 1 through 3999.' }, 'The represented integer.', ['Malformed or noncanonical Roman strings are rejected instead of guessed.'], [
    A('look-ahead', 'Compare each symbol with its successor', 'O(n)', 'O(1)', 'A smaller symbol before a larger one contributes negatively; other symbols contribute positively.', 'Read the current and next symbol values|Subtract the current value when the next is larger|Otherwise add it|Return the total', ({ s }, emit) => { s = romanInput(s); let total = 0; for (let i = 0; i < s.length; i++) { const value = romanValues[s[i]], next = romanValues[s[i + 1]] || 0, contribution = value < next ? -value : value; total += contribution; frame(emit, 1, contribution < 0 ? 'This symbol is a subtractive prefix.' : 'Add this symbol normally.', { roman: [...s] }, { value, next, contribution, total }, { roman: { current: i } }); } return total; }),
    A('right-to-left', 'Compare against the greatest symbol to the right', 'O(n)', 'O(1)', 'A symbol smaller than the greatest one already scanned on its right is subtractive.', 'Scan from the last symbol toward the first|Track the greatest value seen to the right|Subtract a smaller value and add all others|Return the total', ({ s }, emit) => { s = romanInput(s); let greatest = 0, total = 0; for (let i = s.length - 1; i >= 0; i--) { const value = romanValues[s[i]]; total += value < greatest ? -value : value; greatest = Math.max(greatest, value); frame(emit, 2, 'Compare this value with the strongest symbol to its right.', { roman: [...s] }, { value, greatest, total }, { roman: { current: i } }); } return total; })
  ], [{ input: { s: 'MCMXCIV' }, expected: 1994 }, { input: { s: 'III' }, expected: 3 }, { input: { s: 'LVIII' }, expected: 58 }, { input: { s: 'MMMCMXCIX' }, expected: 3999 }], [
    ['Why is I negative in IV?', 'Its smaller value before V signals the subtractive form four.'], ['Can every smaller-before-larger pair be accepted?', 'Only canonical Roman forms are valid input; validation rejects unsupported subtractive combinations.'], ['What changes in the right-to-left version?', 'It remembers the greatest value already seen instead of looking one symbol ahead.']
  ]));

packs.push(P('text-justification', 'Text Justification', 'Hard', 'Greedy',
  'Pack as many whole words as fit on each line, then distribute spaces so each line has exactly maxWidth characters. Earlier gaps receive extra spaces when the division is uneven.', { words: ['This', 'is', 'an', 'example', 'of', 'text', 'justification.'], maxWidth: 16 }, { words: 'Nonempty ASCII words without internal whitespace, each fitting within maxWidth.', maxWidth: 'The exact line width, from 1 through 50 characters.' }, 'The fully justified lines, including trailing spaces on the last line.', ['The last line and one-word lines are left aligned and padded on the right.'], [
    A('greedy-spacing', 'Greedy line packing and even space distribution', 'O(total output characters)', 'O(total output characters)', 'First fix the maximal word group, then distribute the line’s remaining character budget across its gaps.', 'Pack the largest next group that fits with one space per gap|Left align the last line or a single-word line|Otherwise divide remaining spaces across gaps from left to right|Return every exact-width line', ({ words, maxWidth }, emit) => {
      words = texts(words, 'words', 30, 50); number(maxWidth, 'maxWidth', 1, 50); requireValue(words.every(w => /^[\x21-\x7e]+$/.test(w) && w.length <= maxWidth), 'Use nonempty ASCII words without whitespace, each fitting the width.');
      const lines = []; let start = 0;
      while (start < words.length) {
        let end = start, letters = 0; while (end < words.length && letters + words[end].length + (end - start) <= maxWidth) letters += words[end++].length;
        const count = end - start, gaps = count - 1; let line = '';
        if (end === words.length || count === 1) line = words.slice(start, end).join(' ').padEnd(maxWidth, ' ');
        else { const spaces = maxWidth - letters, each = Math.floor(spaces / gaps), extra = spaces % gaps; for (let i = start; i < end; i++) { line += words[i]; if (i + 1 < end) line += ' '.repeat(each + (i - start < extra ? 1 : 0)); } }
        lines.push(line); frame(emit, 2, 'Fill this exact-width line; leftover spaces go into earlier gaps.', { words, lines }, { width: maxWidth, letters, gaps, spaces: maxWidth - letters }, { words: { start, end: end - 1 } }); start = end;
      }
      return lines;
    })
  ], [{ input: { words: ['This', 'is', 'an', 'example', 'of', 'text', 'justification.'], maxWidth: 16 }, expected: ['This    is    an', 'example  of text', 'justification.  '] }, { input: { words: ['What', 'must', 'be', 'acknowledgment', 'shall', 'be'], maxWidth: 16 }, expected: ['What   must   be', 'acknowledgment  ', 'shall be        '] }, { input: { words: [], maxWidth: 5 }, expected: [] }, { input: { words: ['a', 'b', 'c', 'd'], maxWidth: 3 }, expected: ['a b', 'c d'] }], [
    ['Which words must be included on a line?', 'The largest next consecutive group that fits when gaps have at least one space.'], ['Where do indivisible extra spaces go?', 'Into the leftmost gaps.'], ['How is the final line different?', 'Its words use one separating space and the remaining budget becomes right padding.']
  ]));

packs.push(P('first-missing-positive', 'First Missing Positive', 'Hard', 'Arrays & Hashing',
  'Find the smallest positive integer absent from an unsorted integer array.', { nums: [3, 4, -1, 1] }, { nums: 'The unsorted integer array, including possible zeros, negatives and duplicates.' }, 'The first missing integer starting from one.', ['The original optimal method places values into their indexed slots. This lab shows a working copy.'], [
    A('cyclic-placement', 'Place value v at index v minus one', 'O(n)', 'O(1) algorithm workspace; O(n) lab copy', 'Only values from one through n can affect the first missing positive before n plus one.', 'For each position, swap a useful value into its matching slot|Stop when the value is out of range or already placed|Find the first slot whose value is not index plus one|Return that value, or n plus one', ({ nums }, emit) => {
      const a = numbers(nums), n = a.length;
      for (let i = 0; i < n; i++) while (a[i] >= 1 && a[i] <= n && a[a[i] - 1] !== a[i]) { const target = a[i] - 1; [a[i], a[target]] = [a[target], a[i]]; frame(emit, 0, 'Put one useful positive value into its own home slot.', { nums: a }, { target }, { nums: { current: i, home: target } }); }
      for (let i = 0; i < n; i++) { frame(emit, 2, 'The first incorrect home slot identifies the missing value.', { nums: a }, { expected: i + 1 }, { nums: { current: i } }); if (a[i] !== i + 1) return i + 1; } return n + 1;
    }),
    A('set', 'Remember present positive values', 'O(n)', 'O(n)', 'Store the positive values, then ask which candidate beginning at one is absent.', 'Collect positive values in a set|Check candidates one through n plus one|Return the first absent candidate', ({ nums }, emit) => { const a = numbers(nums), present = new Set(a.filter(v => v > 0)); for (let candidate = 1; candidate <= a.length + 1; candidate++) { const found = present.has(candidate); frame(emit, 1, found ? 'This positive value is present.' : 'This is the first missing positive.', { nums: a, present: [...present] }, { candidate, found }); if (!found) return candidate; } })
  ], [{ input: { nums: [3, 4, -1, 1] }, expected: 2 }, { input: { nums: [1, 2, 0] }, expected: 3 }, { input: { nums: [7, 8, 9, 11, 12] }, expected: 1 }, { input: { nums: [] }, expected: 1 }], [
    ['Why can values greater than n be ignored during placement?', 'The first missing positive is at most n plus one for an array of n entries.'], ['Why check whether a target slot already contains the value?', 'Duplicate values would otherwise swap forever without making progress.'], ['What does a wrong value at index i prove?', 'The positive integer i plus one was not placed and is absent.']
  ]));

packs.push(P('find-first-and-last-position-of-element-in-sorted-array', 'Find First and Last Position of Element in Sorted Array', 'Medium', 'Binary Search',
  'Find the first and last positions occupied by a target in an ascending sorted array.', { nums: [5, 7, 7, 8, 8, 10], target: 8 }, { nums: 'An ascending sorted integer array with possible duplicates.', target: 'The value whose complete range is requested.' }, 'The zero-based inclusive range, or [-1,-1] when the target is absent.', [], [
    A('bounds', 'Two binary searches for half-open bounds', 'O(log n)', 'O(1)', 'The first position at least target begins its range; the first position greater than target ends it.', 'Find the first position whose value is at least target|If it is not target return the missing range|Find the first position whose value is greater than target|Return the lower bound and one before the upper bound', ({ nums, target }, emit) => {
      const a = ordered(numbers(nums, 'nums', 100)); number(target, 'target');
      function bound(strict) { let left = 0, right = a.length; while (left < right) { const mid = Math.floor((left + right) / 2); frame(emit, strict ? 2 : 0, strict ? 'Find the first value strictly greater than target.' : 'Find the first value at least target.', { nums: a }, { target, strict }, { nums: { left, mid, right } }); if (a[mid] < target || (strict && a[mid] === target)) left = mid + 1; else right = mid; } return left; }
      const first = bound(false); if (a[first] !== target) return [-1, -1]; return [first, bound(true) - 1];
    }),
    A('scan', 'Scan and remember matching positions', 'O(n)', 'O(1)', 'Record the first match once and update the last match on every encounter.', 'Scan the array from left to right|Remember the first and most recent target positions|Return their range', ({ nums, target }, emit) => { const a = ordered(numbers(nums, 'nums', 100)); number(target, 'target'); let first = -1, last = -1; for (let i = 0; i < a.length; i++) { if (a[i] === target) { if (first < 0) first = i; last = i; } frame(emit, 1, 'Update the observed target range.', { nums: a }, { first, last, target }, { nums: { current: i } }); } return [first, last]; })
  ], [{ input: { nums: [5, 7, 7, 8, 8, 10], target: 8 }, expected: [3, 4] }, { input: { nums: [5, 7, 7, 8, 8, 10], target: 6 }, expected: [-1, -1] }, { input: { nums: [], target: 0 }, expected: [-1, -1] }, { input: { nums: [2, 2, 2], target: 2 }, expected: [0, 2] }], [
    ['Why does an ordinary binary search not give the whole range?', 'It may stop at any matching position rather than at either boundary.'], ['What is the difference between the two bound searches?', 'One accepts equality as the boundary; the other searches strictly beyond equality.'], ['Why is the returned upper index one less than the upper bound?', 'The upper bound is the first position outside the target range.']
  ]));

function compareLex(a, b) { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; }
packs.push(P('next-permutation', 'Next Permutation', 'Medium', 'Two Pointers',
  'Rearrange the values into the next lexicographically larger permutation. If none exists, wrap around to the smallest ordering.', { nums: [1, 2, 3] }, { nums: 'The integer sequence whose ordering should advance once.' }, 'The next permutation, with the same values and multiplicities.', ['The exhaustive comparison method is limited to at most six values.'], [
    A('pivot-reverse', 'Find pivot, swap successor and reverse suffix', 'O(n)', 'O(1) algorithm workspace; O(n) lab copy', 'Increase the latest possible position by the smallest possible amount, then minimize everything after it.', 'Find the rightmost ascent; its first index is the pivot|Swap the pivot with the smallest larger value in the descending suffix|Reverse the suffix into ascending order|Return the next ordering', ({ nums }, emit) => {
      const a = numbers(nums); let pivot = a.length - 2; while (pivot >= 0 && a[pivot] >= a[pivot + 1]) pivot--;
      frame(emit, 0, pivot < 0 ? 'The sequence is the greatest ordering and must wrap.' : 'This is the latest position that can increase.', { nums: a }, {}, { nums: { pivot } });
      if (pivot >= 0) { let successor = a.length - 1; while (a[successor] <= a[pivot]) successor--; [a[pivot], a[successor]] = [a[successor], a[pivot]]; frame(emit, 1, 'Use the smallest possible increase at the pivot.', { nums: a }, {}, { nums: { pivot, successor } }); }
      for (let left = pivot + 1, right = a.length - 1; left < right; left++, right--) { [a[left], a[right]] = [a[right], a[left]]; frame(emit, 2, 'Minimize the suffix by reversing its descending order.', { nums: a }, {}, { nums: { left, right } }); } return a;
    }),
    A('enumerate-small', 'Enumerate distinct permutations for comparison', 'O(n! × n)', 'O(n)', 'Compare every distinct ordering against the input and keep the smallest strictly larger one.', 'Build all distinct permutations of a small input|Keep the smallest ordering greater than the input|If none exists use the sorted ordering|Return the chosen permutation', ({ nums }, emit) => {
      const a = numbers(nums, 'nums', 6), sorted = [...a].sort((a, b) => a - b), used = Array(a.length).fill(false), path = []; let best = null;
      function visit() { if (path.length === a.length) { if (compareLex(path, a) > 0 && (!best || compareLex(path, best) < 0)) best = [...path]; frame(emit, 1, 'Compare this complete ordering with the current one.', { original: a, candidate: path, best: best || [] }); return; } for (let i = 0; i < sorted.length; i++) if (!used[i] && !(i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1])) { used[i] = true; path.push(sorted[i]); visit(); path.pop(); used[i] = false; } }
      visit(); return best || sorted;
    })
  ], [{ input: { nums: [1, 2, 3] }, expected: [1, 3, 2] }, { input: { nums: [3, 2, 1] }, expected: [1, 2, 3] }, { input: { nums: [1, 1, 5] }, expected: [1, 5, 1] }, { input: { nums: [] }, expected: [] }], [
    ['Why choose the rightmost ascent?', 'It changes the latest possible position, preserving the longest possible prefix.'], ['Why is the suffix reversed after the swap?', 'It is descending; reversal produces its smallest possible ordering.'], ['What does an entirely nonincreasing sequence mean?', 'It is already lexicographically maximal and wraps to the sorted ordering.']
  ]));

packs.push(P('palindrome-number', 'Palindrome Number', 'Easy', 'Math & Geometry',
  'Decide whether an integer reads the same forward and backward in ordinary decimal notation.', { x: 121 }, { x: 'A signed 32-bit integer.' }, 'A boolean indicating whether its decimal representation is a palindrome.', ['Negative signs are part of the representation, so negative integers are not palindromes.'], [
    A('reverse-half', 'Reverse only the lower half of the digits', 'O(log₁₀ x)', 'O(1)', 'Stop when the remaining leading half is no longer larger than the reversed trailing half.', 'Reject negatives and nonzero numbers ending in zero|Move trailing digits into a reversed half|Compare halves, ignoring the middle digit when needed|Return whether they agree', ({ x }, emit) => {
      number(x, 'x', -2147483648, 2147483647); if (x < 0 || (x % 10 === 0 && x !== 0)) { frame(emit, 0, 'The sign or leading-zero implication rules this number out.', {}, { x }); return false; } let remaining = x, reversed = 0;
      while (remaining > reversed) { reversed = reversed * 10 + remaining % 10; remaining = Math.floor(remaining / 10); frame(emit, 1, 'Move one last digit into the reversed half.', {}, { remaining, reversed }); } return remaining === reversed || remaining === Math.floor(reversed / 10);
    }),
    A('string-ends', 'Compare decimal characters from both ends', 'O(log₁₀ |x|)', 'O(log₁₀ |x|)', 'A string exposes the digit sequence so opposing positions can be compared directly.', 'Convert the integer to its decimal representation|Compare the left and right characters|Stop at a mismatch or when pointers meet|Return whether all pairs match', ({ x }, emit) => { number(x, 'x', -2147483648, 2147483647); const digits = [...String(x)]; for (let left = 0, right = digits.length - 1; left < right; left++, right--) { frame(emit, 1, 'Compare the two outer decimal symbols.', { digits }, { equal: digits[left] === digits[right] }, { digits: { left, right } }); if (digits[left] !== digits[right]) return false; } return true; })
  ], [{ input: { x: 121 }, expected: true }, { input: { x: -121 }, expected: false }, { input: { x: 10 }, expected: false }, { input: { x: 0 }, expected: true }, { input: { x: 1221 }, expected: true }], [
    ['Why does a negative number fail?', 'Its leading minus sign has no matching trailing symbol.'], ['Why is reversing half enough?', 'Only symmetric halves need to be compared; the middle digit is irrelevant.'], ['Why reject a nonzero value ending in zero?', 'A matching decimal beginning would require an ordinary representation to start with zero.']
  ]));

function peakInput(value) { const a = numbers(value, 'nums', 100); requireValue(a.every((v, i) => i === 0 || v !== a[i - 1]), 'Adjacent values must differ for the strict-peak contract.'); return a; }
function validPeak(result, input) { const a = input.nums; return a.length ? Number.isInteger(result) && result >= 0 && result < a.length && (result === 0 || a[result] > a[result - 1]) && (result === a.length - 1 || a[result] > a[result + 1]) : result === -1; }
packs.push(P('find-peak-element', 'Find Peak Element', 'Medium', 'Binary Search',
  'Return any position whose value is strictly larger than its immediate neighbors, treating positions outside the array as negative infinity.', { nums: [1, 2, 3, 1] }, { nums: 'An integer array with unequal adjacent values.' }, 'A zero-based index of any strict local peak.', ['Several answers may be valid. Lab extension: an empty array returns -1.'], [
    A('slope-binary', 'Binary search toward an uphill slope', 'O(log n)', 'O(1)', 'When mid is below its right neighbor, a peak exists to the right; otherwise one exists on the left including mid.', 'Keep an interval guaranteed to contain a peak|Compare mid with its right neighbor|Keep the uphill side and repeat|Return the single remaining index', ({ nums }, emit) => { const a = peakInput(nums); if (!a.length) return -1; let left = 0, right = a.length - 1; while (left < right) { const mid = Math.floor((left + right) / 2), uphill = a[mid] < a[mid + 1]; frame(emit, 1, uphill ? 'The slope rises to the right, where some peak must exist.' : 'The left portion including mid still contains a peak.', { nums: a }, { uphill }, { nums: { left, mid, right } }); if (uphill) left = mid + 1; else right = mid; } return left; }),
    A('scan', 'Check each position directly', 'O(n)', 'O(1)', 'Test the strict local-maximum definition at each position until one passes.', 'Read a candidate position|Compare it with each existing neighbor|Return the first strict peak', ({ nums }, emit) => { const a = peakInput(nums); for (let i = 0; i < a.length; i++) { const peak = (i === 0 || a[i] > a[i - 1]) && (i === a.length - 1 || a[i] > a[i + 1]); frame(emit, 1, peak ? 'This position is higher than both existing neighbors.' : 'At least one neighbor is higher.', { nums: a }, { peak }, { nums: { current: i } }); if (peak) return i; } return -1; })
  ], [{ input: { nums: [1, 2, 3, 1] }, expected: 2 }, { input: { nums: [1, 2, 1, 3, 5, 6, 4] }, check: validPeak }, { input: { nums: [1] }, expected: 0 }, { input: { nums: [] }, expected: -1 }], [
    ['Must the returned peak be the global maximum?', 'No. A strict local maximum is sufficient.'], ['Why can the search discard the downhill side?', 'Following the uphill direction must eventually reach a peak or an array boundary.'], ['Why require neighboring values to differ?', 'It guarantees the strict slope argument used by this binary search.']
  ]));

const romanDigits = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
packs.push(P('integer-to-roman', 'Integer to Roman', 'Medium', 'Math & Geometry',
  'Write an integer as its canonical Roman numeral, including subtractive symbols for four and nine in each place.', { num: 1994 }, { num: 'The integer to encode, from 1 through 3999.' }, 'Its uppercase canonical Roman numeral.', [], [
    A('greedy-symbols', 'Greedily take the largest available symbol', 'O(number of output symbols)', 'O(output length)', 'Include subtractive tokens in the denomination list so the greatest usable token is always the next canonical choice.', 'Try Roman tokens from greatest value to smallest|Append a token while it fits in the remaining value|Continue until nothing remains|Return the tokens joined together', ({ num }, emit) => { number(num, 'num', 1, 3999); let remaining = num; const out = []; for (const [value, token] of romanDigits) while (remaining >= value) { remaining -= value; out.push(token); frame(emit, 1, 'Take the largest Roman token still fitting the remainder.', { tokens: out }, { token, value, remaining }); } return out.join(''); }),
    A('place-tables', 'Encode thousands, hundreds, tens and ones', 'O(1) for the fixed input domain', 'O(output length)', 'Each decimal place has a small canonical lookup table, including its own subtractive forms.', 'Split the number into decimal places|Look up the Roman fragment for each place|Join fragments from greatest place to smallest', ({ num }, emit) => { number(num, 'num', 1, 3999); const tables = [['', 'M', 'MM', 'MMM'], ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'], ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'], ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']], divisors = [1000, 100, 10, 1], parts = []; for (let i = 0; i < 4; i++) { const digit = Math.floor(num / divisors[i]) % 10; parts.push(tables[i][digit]); frame(emit, 1, 'Encode this decimal place independently.', { fragments: parts }, { place: divisors[i], digit }); } return parts.join(''); })
  ], [{ input: { num: 1994 }, expected: 'MCMXCIV' }, { input: { num: 3 }, expected: 'III' }, { input: { num: 58 }, expected: 'LVIII' }, { input: { num: 3999 }, expected: 'MMMCMXCIX' }], [
    ['Why include CM and other subtractive forms in the greedy list?', 'They let the greedy choice produce canonical notation rather than repeated smaller symbols.'], ['Why can decimal places be encoded independently?', 'Canonical Roman fragments compose in decreasing place value.'], ['What restricts the thousands table to four entries?', 'The accepted input range stops at 3999.']
  ]));

function calculatorInput(s) { s = text(s); requireValue(/^\s*\d+(?:\s*[+\-*/]\s*\d+)*\s*$/.test(s), 'Use nonnegative integers separated by +, -, * or /; parentheses and unary signs are not supported.'); const tokens = s.match(/\d+|[+\-*/]/g); for (let i = 0; i < tokens.length; i += 2) number(Number(tokens[i]), 'operand', 0, 1000000); return tokens; }
function operation(value, term, op) { requireValue(op === '*' || term !== 0, 'Division by zero is not allowed.'); const result = op === '*' ? value * term : Math.trunc(value / term); requireValue(Number.isSafeInteger(result), 'An intermediate result exceeds the safe integer range.'); return result; }
function safeSum(a, b) { const result = a + b; requireValue(Number.isSafeInteger(result), 'An intermediate total exceeds the safe integer range.'); return result; }
packs.push(P('basic-calculator-ii', 'Basic Calculator II', 'Medium', 'Stack',
  'Evaluate an expression with addition, subtraction, multiplication and division, respecting multiplication/division precedence and truncating integer division toward zero.', { s: '3+2*2' }, { s: 'A valid expression of nonnegative integers and +, -, * or /, with optional spaces.' }, 'The integer result.', ['Parentheses and unary signs are outside this problem. Division by zero is rejected.'], [
    A('term-stack', 'Stack of additive terms', 'O(n)', 'O(n)', 'Delay addition and subtraction; immediately combine multiplication and division with the latest signed term.', 'Read the next operand and preceding operation|Push signed terms for addition and subtraction|Combine multiplication or division with the stack top|Sum all remaining terms', ({ s }, emit) => {
      const tokens = calculatorInput(s), terms = []; let op = '+';
      for (let i = 0; i < tokens.length; i += 2) { const value = Number(tokens[i]); if (op === '+') terms.push(value); else if (op === '-') terms.push(-value); else terms.push(operation(terms.pop(), value, op)); frame(emit, 2, 'Resolve precedence inside the current additive term.', { tokens, terms }, { operation: op, operand: value }, { tokens: { current: i } }); op = tokens[i + 1]; }
      return terms.reduce(safeSum, 0);
    }),
    A('last-term', 'Commit the total and keep one pending term', 'O(n)', 'O(1) algorithm workspace; O(n) tokenized lab input', 'Only the latest multiplicative term can still change; earlier additive terms can be committed to a running total.', 'Keep a committed total and one pending signed term|Commit the old term on addition or subtraction|Apply multiplication or division to the pending term|Return total plus the last term', ({ s }, emit) => {
      const tokens = calculatorInput(s); let total = 0, last = 0, op = '+';
      for (let i = 0; i < tokens.length; i += 2) { const value = Number(tokens[i]); if (op === '+' || op === '-') { total = safeSum(total, last); last = op === '+' ? value : -value; } else last = operation(last, value, op); frame(emit, 2, 'Only the latest term remains open to multiplication or division.', { tokens }, { total, pending: last, operation: op }, { tokens: { current: i } }); op = tokens[i + 1]; }
      return safeSum(total, last);
    })
  ], [{ input: { s: '3+2*2' }, expected: 7 }, { input: { s: ' 3+5 / 2 ' }, expected: 5 }, { input: { s: '0-3/2' }, expected: -1 }, { input: { s: '100/3*3' }, expected: 99 }, { input: { s: '14-3/2' }, expected: 13 }], [
    ['Why cannot addition be evaluated eagerly before multiplication?', 'A later multiplication may belong to the latest additive term.'], ['How does truncation differ from floor division for a negative term?', 'Truncation moves toward zero; for example -3/2 becomes -1.'], ['What state lets the constant-workspace version avoid a stack?', 'The committed total and the one latest signed term that can still be multiplied or divided.']
  ]));

packs.push(P('best-time-to-buy-and-sell-stock-ii', 'Best Time to Buy and Sell Stock II', 'Medium', 'Greedy',
  'Maximize stock trading profit with any number of completed transactions, while holding at most one share at a time.', { prices: [7, 1, 5, 3, 6, 4] }, { prices: 'Nonnegative daily stock prices in chronological order.' }, 'The greatest achievable nonnegative profit.', ['This version has neither transaction fees nor cooldown days.'], [
    A('positive-differences', 'Collect every upward day-to-day change', 'O(n)', 'O(1)', 'Every rising segment can be decomposed into its positive adjacent changes without changing the profit.', 'Scan adjacent days|Add each positive price increase|Ignore flat and decreasing moves|Return the accumulated profit', ({ prices }, emit) => { const a = numbers(prices, 'prices'); requireValue(a.every(v => v >= 0), 'Prices must be nonnegative.'); let profit = 0; for (let i = 1; i < a.length; i++) { const change = Math.max(0, a[i] - a[i - 1]); profit += change; frame(emit, 1, change ? 'Capture this upward price change.' : 'This day-to-day move adds no profit.', { prices: a }, { change, profit }, { prices: { buy: i - 1, sell: i } }); } return profit; }),
    A('holding-dp', 'Track best cash and best holding states', 'O(n)', 'O(1)', 'For each day, choose whether to keep the previous position or finish a buy/sell transition.', 'Start with zero cash and no held stock|Update best cash from keeping cash or selling|Update best holding from keeping stock or buying|Return the final cash state', ({ prices }, emit) => { const a = numbers(prices, 'prices'); requireValue(a.every(v => v >= 0), 'Prices must be nonnegative.'); let cash = 0, holding = -Infinity; for (let i = 0; i < a.length; i++) { const nextCash = Math.max(cash, holding + a[i]), nextHolding = Math.max(holding, cash - a[i]); cash = nextCash; holding = nextHolding; frame(emit, 2, 'Keep the better result for each possible holding state.', { prices: a }, { cash, holding }, { prices: { current: i } }); } return cash; })
  ], [{ input: { prices: [7, 1, 5, 3, 6, 4] }, expected: 7 }, { input: { prices: [1, 2, 3, 4, 5] }, expected: 4 }, { input: { prices: [7, 6, 4, 3, 1] }, expected: 0 }, { input: { prices: [] }, expected: 0 }], [
    ['Why can each positive adjacent increase be collected?', 'Summing adjacent rises equals buying at a valley and selling at the end of the rise.'], ['What does holding represent in the DP?', 'The best balance after all actions so far when one share is held.'], ['Why are the old cash and holding states read before assignment?', 'Both transitions must use the previous day’s states consistently.']
  ]));

function operationList(ops, names, max = 100) { requireValue(Array.isArray(ops) && ops.length <= max, `Use at most ${max} operations.`); for (const op of ops) { requireValue(Array.isArray(op) && Object.hasOwn(names, op[0]) && op.length === names[op[0]] + 1, 'An operation name or argument count is invalid.'); op.slice(1).forEach(v => number(v, 'operation argument')); } return ops; }
function seeded(seed) { let state = number(seed, 'seed', 0, 4294967295); return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; }; }
function randomSetCheck(output, input) { if (!Array.isArray(output) || output.length !== input.ops.length) return false; const values = new Set(); return input.ops.every((op, i) => { if (op[0] === 'insert') { const answer = !values.has(op[1]); values.add(op[1]); return output[i] === answer; } if (op[0] === 'remove') { const answer = values.delete(op[1]); return output[i] === answer; } return values.has(output[i]); }); }
packs.push(P('insert-delete-getrandom-o1', 'Insert Delete GetRandom O(1)', 'Medium', 'Arrays & Hashing',
  'Maintain a set supporting insertion, deletion and random selection of a currently stored value.', { ops: [['insert', 1], ['insert', 2], ['getRandom'], ['remove', 1], ['getRandom']], seed: 7 }, { ops: 'Operations encoded as ["insert",value], ["remove",value] or ["getRandom"].', seed: 'A 32-bit nonnegative seed for repeatable teaching draws.' }, 'One response per operation: insertion/deletion booleans or a selected stored value.', ['getRandom requires a nonempty set. Draws are seeded for replay, not cryptographic. Different valid storage orders can produce different draws across approaches.'], [
    A('array-map', 'Dense array with a value-to-position map', 'O(1) average per operation', 'O(n)', 'Swap the last value into a deleted slot, keeping the array dense so a random index is uniform over stored values.', 'Use a dense value array and index map|Insert absent values at the end|Remove by swapping in the last value|Select a seeded random array index', ({ ops, seed }, emit) => {
      operationList(ops, { insert: 1, remove: 1, getRandom: 0 }); const random = seeded(seed), values = [], positions = new Map(), outputs = [];
      for (const [operation, value] of ops) { if (operation === 'insert') { const fresh = !positions.has(value); if (fresh) { positions.set(value, values.length); values.push(value); } outputs.push(fresh); } else if (operation === 'remove') { const found = positions.has(value); if (found) { const index = positions.get(value), last = values.at(-1); values[index] = last; positions.set(last, index); values.pop(); positions.delete(value); } outputs.push(found); } else { requireValue(values.length > 0, 'getRandom needs at least one stored value.'); outputs.push(values[Math.floor(random() * values.length)]); } frame(emit, operation === 'remove' ? 2 : operation === 'getRandom' ? 3 : 1, `${operation} updates or samples the current set.`, { values, outputs }, { positions: Object.fromEntries(positions) }); }
      return outputs;
    }),
    A('set-scan', 'Set storage with linear-time random indexing', 'O(1) average insert/remove; O(n) getRandom', 'O(n)', 'A plain set simplifies membership changes, but selecting an indexed member requires walking or copying its contents.', 'Store values in a set|Apply insert and remove membership operations|Copy members to choose a seeded random index|Return the operation responses', ({ ops, seed }, emit) => {
      operationList(ops, { insert: 1, remove: 1, getRandom: 0 }); const random = seeded(seed), values = new Set(), outputs = [];
      for (const [operation, value] of ops) { if (operation === 'insert') { const fresh = !values.has(value); values.add(value); outputs.push(fresh); } else if (operation === 'remove') outputs.push(values.delete(value)); else { requireValue(values.size > 0, 'getRandom needs at least one stored value.'); const array = [...values]; outputs.push(array[Math.floor(random() * array.length)]); } frame(emit, operation === 'getRandom' ? 2 : 1, 'The set remains valid; sampling needs an indexed view.', { values: [...values], outputs }, { operation }); } return outputs;
    })
  ], [{ input: { ops: [['insert', 1], ['insert', 2], ['getRandom'], ['remove', 1], ['getRandom']], seed: 7 }, check: randomSetCheck }, { input: { ops: [['insert', 2], ['insert', 2], ['remove', 3], ['remove', 2]], seed: 0 }, expected: [true, false, false, true] }, { input: { ops: [], seed: 1 }, expected: [] }], [
    ['Why swap with the last value during deletion?', 'It removes a hole without shifting the remaining array.'], ['What must change in the position map after the swap?', 'The moved last value must point to its new index.'], ['Why are seeded draws used here?', 'They make a given implementation replayable without pretending to provide cryptographic randomness.']
  ]));

function cacheInput(input) { number(input.capacity, 'capacity', 0, 20); operationList(input.ops, { get: 1, put: 2 }); }
packs.push(P('lfu-cache', 'LFU Cache', 'Hard', 'Linked List',
  'Implement a fixed-capacity cache that evicts the least frequently used key. When frequencies tie, evict the least recently used key among that frequency.', { capacity: 2, ops: [['put', 1, 1], ['put', 2, 2], ['get', 1], ['put', 3, 3], ['get', 2], ['get', 3]] }, { capacity: 'The maximum number of keys, from 0 through 20 in this lesson.', ops: 'Operations encoded as ["put",key,value] or ["get",key].' }, 'An array with null for each put and the returned value or -1 for each get.', ['A successful get and an update of an existing key both increase its frequency. Ties use recency.'], [
    A('frequency-buckets', 'Frequency buckets with ordered key maps', 'O(1) average per operation', 'O(capacity)', 'Each frequency bucket keeps its keys in recency order; the minimum-frequency bucket supplies the next eviction.', 'Map keys to values and frequencies|On access move the key to the next frequency bucket|Evict the oldest key from the minimum-frequency bucket when full|Return the operation results', (input, emit) => {
      cacheInput(input); const values = new Map(), buckets = new Map(), outputs = []; let minFrequency = 0;
      function bucket(frequency) { if (!buckets.has(frequency)) buckets.set(frequency, new Map()); return buckets.get(frequency); }
      function touch(key) { const item = values.get(key), old = buckets.get(item.frequency); old.delete(key); if (!old.size) { buckets.delete(item.frequency); if (minFrequency === item.frequency) minFrequency++; } item.frequency++; bucket(item.frequency).set(key, true); }
      for (const [operation, key, value] of input.ops) {
        let evicted = null;
        if (operation === 'get') { if (!values.has(key)) outputs.push(-1); else { outputs.push(values.get(key).value); touch(key); } }
        else { outputs.push(null); if (input.capacity) { if (values.has(key)) { values.get(key).value = value; touch(key); } else { if (values.size === input.capacity) { const oldest = buckets.get(minFrequency), victim = oldest.keys().next().value; oldest.delete(victim); values.delete(victim); if (!oldest.size) buckets.delete(minFrequency); evicted = victim; } values.set(key, { value, frequency: 1 }); bucket(1).set(key, true); minFrequency = 1; } } }
        const keys = [...values.keys()]; frame(emit, 2, evicted === null ? 'Move accessed keys into their new frequency bucket.' : 'Evict the oldest key among the least frequently used keys.', { keys, values: keys.map(k => values.get(k).value), frequencies: keys.map(k => values.get(k).frequency), outputs }, { operation, key, minFrequency, evicted, buckets: Object.fromEntries([...buckets].map(([f, keys]) => [f, [...keys.keys()]])) });
      }
      return outputs;
    }),
    A('scan-victim', 'Scan frequency and timestamp metadata on eviction', 'O(capacity) worst-case put; O(1) get', 'O(capacity)', 'A straightforward reference model compares every resident key when an eviction is necessary.', 'Track value, access frequency and last-use time per key|Update metadata on successful access|When full scan for lowest frequency then oldest time|Return operation responses', (input, emit) => {
      cacheInput(input); const values = new Map(), outputs = []; let clock = 0;
      for (const [operation, key, value] of input.ops) { clock++; let evicted = null; if (operation === 'get') { const item = values.get(key); outputs.push(item?.value ?? -1); if (item) { item.frequency++; item.time = clock; } } else { outputs.push(null); if (input.capacity) { if (values.has(key)) { const item = values.get(key); item.value = value; item.frequency++; item.time = clock; } else { if (values.size === input.capacity) { let victim = null; for (const [candidate, item] of values) if (victim === null || item.frequency < values.get(victim).frequency || (item.frequency === values.get(victim).frequency && item.time < values.get(victim).time)) victim = candidate; values.delete(victim); evicted = victim; } values.set(key, { value, frequency: 1, time: clock }); } } } const keys = [...values.keys()]; frame(emit, 2, 'Use frequency first and recency only as a tie breaker.', { keys, values: keys.map(k => values.get(k).value), frequencies: keys.map(k => values.get(k).frequency), lastUsed: keys.map(k => values.get(k).time), outputs }, { operation, clock, evicted }); }
      return outputs;
    })
  ], [{ input: { capacity: 2, ops: [['put', 1, 1], ['put', 2, 2], ['get', 1], ['put', 3, 3], ['get', 2], ['get', 3]] }, expected: [null, null, 1, null, -1, 3] }, { input: { capacity: 2, ops: [['put', 1, 10], ['put', 2, 20], ['put', 3, 30], ['get', 1], ['get', 2], ['get', 3]] }, expected: [null, null, null, -1, 20, 30] }, { input: { capacity: 0, ops: [['put', 1, 1], ['get', 1]] }, expected: [null, -1] }, { input: { capacity: 1, ops: [['put', 1, 1], ['put', 1, 2], ['get', 1], ['put', 2, 4], ['get', 1], ['get', 2]] }, expected: [null, null, 2, null, -1, 4] }], [
    ['Which key is evicted when frequencies tie?', 'The least recently used key within the minimum-frequency group.'], ['Does updating an existing value count as use?', 'Yes. Its frequency increases and its recency advances.'], ['Why track the minimum frequency explicitly?', 'It identifies the eviction bucket without scanning every stored key.']
  ]));
