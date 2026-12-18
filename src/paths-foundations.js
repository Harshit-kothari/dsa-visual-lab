// Each path highlights a useful sequence of approaches from the full lesson.
// Edge inputs can be replayed unchanged throughout the sequence.
export const paths = {
  'contains-duplicate': {
    baseline: 'Compare each number with every number after it. With 100 different values, you need all 4,950 comparisons to rule out a repeat.',
    pattern: 'Set membership',
    notice: 'Every pair comparison asks whether this value appears somewhere else.',
    keep: 'Before each lookup, the set contains exactly the distinct values already visited.',
    pitfall: 'Checking only neighbors misses equal values separated by other numbers.',
    edge: [{ nums: [7, -2, 0, 7] }, 'Distant twins', 'The two sevens start at opposite ends. Watch where each method brings them together.'],
    stages: [
      ['brute-force', 'Compare every pair', 'Fix one position and check all later positions. Different starting points scan much of the same suffix.'],
      ['sort', 'Bring duplicates together', 'Sort a copy so equal values touch. One sweep now suffices after sorting.'],
      ['set', 'Remember earlier values', 'Check membership before inserting each number. A repeat ends the search immediately, at the cost of storing distinct values.']
    ]
  },
  'valid-anagram': {
    baseline: 'Cross off one matching letter in the second word for every letter in the first. Searching for each unused copy can take a full scan.',
    pattern: 'Frequency balance',
    notice: 'Rearranging letters changes their order but preserves every count.',
    keep: 'Each balance counts copies supplied by the first word minus copies used by the second.',
    pitfall: 'Comparing sets loses repeated letters. Even equal lengths and equal sets can hide different counts.',
    edge: [{ s: 'aab', t: 'abb' }, 'Same letters, different counts', 'One extra a and one missing b cancel in the total length but leave two nonzero balances.'],
    stages: [
      ['sort', 'Align sorted letters', 'Sort both words so equal letters line up. A missing copy shifts the alignment.'],
      ['frequency', 'Balance each letter', 'Add for the first word and subtract for the second. Checking every balance for zero avoids sorting.']
    ]
  },
  'two-sum': {
    baseline: 'Pick a number, add each later number to it, then try the next starting position. Twice as many numbers means about four times as many pairs.',
    pattern: 'Complement lookup',
    notice: 'For each number, the inner loop searches for one specific partner.',
    keep: 'In the one-pass method, every stored index lies before the current index.',
    pitfall: 'Inserting a number before checking its complement can pair an index with itself.',
    edge: [{ nums: [4, 1, 4], target: 8 }, 'Two matching fours', 'The first 4 needs another 4. Only the final position can complete the pair with index 0.'],
    stages: [
      ['brute-force', 'Try every pair', 'Check each pair once. Notice how often the same numbers appear in the inner loop.'],
      ['two-pass-map', 'Index the values', 'Build a value-to-index map, then look up each complement. Reject a match at your own index.'],
      ['one-pass-map', 'Combine the passes', 'Look up the complement before storing the current value. The map grows only until a pair appears.']
    ]
  },
  'group-anagrams': {
    baseline: 'Try each new word against one representative from every existing group. When all the words differ in letter counts, the number of comparisons grows quadratically.',
    pattern: 'Canonical keys',
    notice: 'Every rearrangement of a word needs to land in the same group.',
    keep: 'Two words share a key exactly when every character occurs equally often in both.',
    pitfall: 'A key made of distinct letters alone merges words with different numbers of repeated letters.',
    edge: [{ strs: ['abb', 'aba', 'bab', 'aab', ''] }, 'Two kinds of repeats', 'The four nonempty words use a and b. Watch the repeated letter split them into two groups and the empty word form its own.'],
    stages: [
      ['sorted-key', 'Sort each word', 'Use the sorted letters as a key. This replaces comparisons against earlier words with a single group lookup.'],
      ['frequency-key', 'Sort distinct counts', 'Count characters and sort only the distinct character-count pairs. Repeated characters shrink the sort, while short diverse words may gain little.']
    ]
  },
  'top-k-frequent-elements': {
    baseline: 'Count appearances, then rank every distinct number. Even if you need only the winner, you spend time ordering everyone else.',
    pattern: 'Bounded selection',
    notice: 'After counting, only k distinct values need a place in the answer.',
    keep: 'At equal frequency the smaller value wins. The weakest retained candidate has the lowest count, then the largest value.',
    pitfall: 'Choosing the first k values that reach a high count ignores later ties and higher counts.',
    edge: [{ nums: [8, 8, 3, 3, 1, 1], k: 2 }, 'Tie at the cutoff', 'All three values occur twice. The smallest two, 1 and 3, must survive even though 8 arrives first.'],
    stages: [
      ['sort', 'Rank every value', 'Sort the distinct values by descending frequency and then ascending value. This orders even the entries outside the answer.'],
      ['buckets', 'Group equal frequencies', 'Use the count as a bucket index and visit high counts first. Ties still need ordering within a bucket.'],
      ['min-heap', 'Keep only k contenders', 'Evict the weakest entry whenever the heap grows past k. With a small k, few candidates need a final sort.']
    ]
  },
  'product-of-array-except-self': {
    baseline: 'Cover one number and multiply everything still visible. Move the cover one place and nearly all the same factors get multiplied again.',
    pattern: 'Prefix and suffix products',
    notice: 'Removing one position leaves a product on its left and another on its right.',
    keep: 'Both products exclude the current position. An empty side contributes one.',
    pitfall: 'Dividing the total product by each value breaks at zero and violates the no-division constraint.',
    edge: [{ nums: [2, 0, -3, 4] }, 'One zero', 'Only the slot holding zero can avoid that factor. Watch its left and right products combine into −24.'],
    stages: [
      ['brute-force', 'Skip one index', 'Multiply every other value for each output slot. Neighboring answers repeat almost all the same work.'],
      ['prefix-suffix-arrays', 'Cache both sides', 'Build left and right product tables in opposite directions. Multiply matching entries to finish in linear time.'],
      ['prefix-suffix', 'Reuse the output', 'Write left products into the answer itself. A backward sweep multiplies in a running right product using constant extra space.']
    ]
  },
  'valid-sudoku': {
    baseline: 'For each filled square, look for its digit elsewhere in the same row, column and box. Neighbors keep sending you back through the same cells.',
    pattern: 'Overlapping constraints',
    notice: 'Each filled cell belongs to one row, one column and one box.',
    keep: 'A digit is legal only if it is new to all three units. Empty cells impose no constraint.',
    pitfall: 'Checking rows and columns alone misses diagonally placed duplicates in the same box.',
    edge: [{ board: [
      ['7','.','.','.','.','.','.','.','.'],
      ['.','7','.','.','.','.','.','.','.'],
      ['.','.','.','.','.','.','.','.','.'],
      ['.','.','.','.','.','.','.','.','.'],
      ['.','.','.','.','.','.','.','.','.'],
      ['.','.','.','.','.','.','.','.','.'],
      ['.','.','.','.','.','.','.','.','.'],
      ['.','.','.','.','.','.','.','.','.'],
      ['.','.','.','.','.','.','.','.','.']
    ] }, 'Only the box fails', 'The sevens occupy different rows and columns. Follow both into the upper-left box to find the conflict.'],
    stages: [
      ['unit-scan', 'Inspect each unit', 'Check every row, column and box separately. Each filled cell participates in three checks.'],
      ['sets', 'Check three sets', 'Scan the board once and test each digit against its three sets. A conflict becomes visible as soon as the second digit arrives.'],
      ['bitmask', 'Pack digits into bits', 'Give each digit one bit. A bitwise AND tests membership in a compact nine-bit record for each unit.']
    ]
  },
  'encode-and-decode-strings': {
    baseline: 'Join the words with a comma and split them later. A comma inside a word makes the boundary ambiguous.',
    pattern: 'Length framing',
    notice: 'A separator can also appear inside the text being stored.',
    keep: 'After reading a length, consume exactly that many UTF-16 code units, including any separators.',
    pitfall: 'Splitting at every # cuts real text apart. Dropping zero lengths also loses empty strings.',
    edge: [{ strs: ['', '#', '2#', '🙂', ''] }, 'A separator in disguise', 'The text 2# resembles a length field. Watch the decoder consume it as data, then spend two code units on the emoji.'],
    stages: [
      ['length-header', 'List the lengths first', 'Collect lengths in one header. The decoder reads this list before it can separate the joined text.'],
      ['length-prefix', 'Frame each string', 'Put a length and # before each string. Both layouts are linear, but each record now carries its own boundary.']
    ]
  },
  'longest-consecutive-sequence': {
    baseline: 'Follow consecutive numbers from every possible start. After finding 1, 2, 3, 4 you search for 2, 3, 4 all over again.',
    pattern: 'Run starts',
    notice: 'Every value in a run except its first has a predecessor exactly one smaller.',
    keep: 'Start counting only at values with no predecessor. Each distinct value then belongs to exactly one walk.',
    pitfall: 'Starting a walk from every value recounts long suffixes even with fast membership tests.',
    edge: [{ nums: [2, -1, 1, 0, 1, 8] }, 'A run across zero', 'The run from −1 to 2 has length four. The second 1 neither extends it nor starts another run.'],
    stages: [
      ['brute-force', 'Hunt for successors', 'Try each value as a start and search the input again for every next integer. Long runs repeat these searches.'],
      ['sort', 'Line up distinct values', 'Sort the unique values. Adjacent differences now reveal every break in a run.'],
      ['set-starts', 'Walk from true starts', 'Use a set to skip values with a predecessor. Walking once per run gives expected linear time without sorting.']
    ]
  },
  'valid-palindrome': {
    baseline: 'Make a lowercase copy containing only letters and digits, then reverse it to check for a match. Both copies grow with the input.',
    pattern: 'Mirrored pointers',
    notice: 'Punctuation can make matching letters sit at unequal distances from the ends.',
    keep: 'After skipping ignored characters, the next two endpoints must match when lowercased.',
    pitfall: 'Advancing both pointers when only one side has punctuation can skip a mismatch.',
    edge: [{ s: '!Abba' }, 'Uneven punctuation', 'Only the left pointer should skip the exclamation mark. The final a must stay available to match the capital A.'],
    stages: [
      ['reverse', 'Clean and reverse', 'Keep lowercase letters and digits, then compare the cleaned sequence with its reverse. This needs a separate sequence.'],
      ['two-pointers', 'Skip in place', 'Move each endpoint independently past ignored characters. Compare one pair at a time using constant extra space.']
    ]
  },
  'two-sum-ii-input-array-is-sorted': {
    baseline: 'Test every pair against the target. Even when the sum is already too large, this tries still larger partners to the right.',
    pattern: 'Ordered pair elimination',
    notice: 'The two ends give the smallest and largest remaining choices.',
    keep: 'A low sum rules out its left value with every remaining partner. A high sum rules out its right value.',
    pitfall: 'Moving both ends after a miss can throw away the one endpoint that belongs to the answer.',
    edge: [{ numbers: [-3, 1, 6, 9], target: 3 }, 'Keep the left endpoint', 'The outside pair sums to 6. Keep −3, move past 9 and return one-based positions 1 and 3.'],
    stages: [
      ['brute-force', 'Check all pairs', 'Try later partners for each first index. This works even without the ordering guarantee.'],
      ['binary-search', 'Search the suffix', 'Binary-search each complement among later values. This shortens each search but starts a new one for every first index.'],
      ['two-pointers', 'Discard one endpoint', 'Move left forward for a low sum and right backward for a high sum. Each move rules out an entire set of pairs.']
    ]
  },
  '3sum': {
    baseline: 'Choose two positions and try every later position as the third. Doubling the input gives roughly eight times as many triples.',
    pattern: 'Fix one value',
    notice: 'Once the first value is fixed, the other two must add to its negative.',
    keep: 'Each result represents a unique triple of values, even when several index choices produce it.',
    pitfall: 'Discarding all duplicate values before searching loses triples that need two or three equal numbers.',
    edge: [{ nums: [-2, 1, 1, 1, 0, 2] }, 'Two ones required', 'Three index pairs can supply the two ones. Keep the triple [−2, 1, 1] once alongside [−2, 0, 2].'],
    stages: [
      ['brute-force', 'Enumerate index triples', 'Try every three positions and keep each matching value triple once. The third loop makes the search cubic.'],
      ['hash-map', 'Find a complement', 'Fix one number and remember earlier partners in its suffix. A set lookup replaces the innermost search.'],
      ['two-pointers', 'Sweep a sorted suffix', 'Sort a copy and scan inward for each distinct first value. Equal neighbors can be skipped after a match, keeping the search quadratic.']
    ]
  },
  'container-with-most-water': {
    baseline: 'Measure the water between every pair of walls. A shorter distance with the same limiting wall can only reduce the area.',
    pattern: 'Limiting height',
    notice: 'A container loses width whenever one wall moves inward.',
    keep: 'While the shorter wall stays fixed, no narrower partner can improve the current area.',
    pitfall: 'Picking the two tallest walls ignores their distance. Adjacent tall walls can hold less than widely spaced shorter ones.',
    edge: [{ height: [5, 10, 9, 1, 5] }, 'Width beats height', 'The tallest pair holds 9. Reaching from the second wall to the far right gives 15, still below the outside pair’s 20.'],
    stages: [
      ['brute-force', 'Measure every container', 'Multiply the distance by the shorter height for every pair. Watch how often a short wall limits several choices.'],
      ['two-pointers', 'Replace the shorter wall', 'Start as wide as possible. Discard the limiting wall after measuring it, since keeping it can only reduce the width.']
    ]
  },
  'trapping-rain-water': {
    baseline: 'Stand at each column and find the tallest wall on either side. Moving one step makes you scan almost the entire skyline again.',
    pattern: 'Two bounding walls',
    notice: 'Water spills over the lower of the tallest walls on either side.',
    keep: 'Once both sides can support a water level, only the space above the ground counts.',
    pitfall: 'Looking only at immediate neighbors misses water held by distant walls across a flat valley.',
    edge: [{ height: [4, 1, 1, 2, 0, 3] }, 'A submerged ridge', 'The ridge of height 2 still holds one unit above it. Watch the four inner columns collect 2, 2, 1 and 3 units.'],
    stages: [
      ['brute-force', 'Survey each column', 'Look both ways from each bar for its tallest boundaries. Adjacent columns repeat most of these surveys.'],
      ['prefix-suffix', 'Cache the walls', 'Sweep once from each direction to record the tallest walls. Each fill then needs just two table entries.'],
      ['monotonic-stack', 'Fill horizontal layers', 'An incoming taller wall closes a basin above a popped bar. Add only the newly enclosed layer so deeper water counts once.'],
      ['two-pointers', 'Settle the lower side', 'The higher known wall already supports the lower side. Fill there and move inward, keeping only two running maxima.']
    ]
  },
  'best-time-to-buy-and-sell-stock': {
    baseline: 'For every sale day, look back at all earlier prices to find the cheapest purchase. Tomorrow you will search those same days again.',
    pattern: 'Running minimum',
    notice: 'For each possible sale, only the cheapest earlier buy can give the best profit.',
    keep: 'Before evaluating a sale, the minimum price belongs to an earlier day. Doing nothing earns zero.',
    pitfall: 'Subtracting the overall minimum from the maximum can put the sale before the purchase.',
    edge: [{ prices: [9, 6, 8, 1] }, 'Cheap too late', 'The cheapest price comes last. The best legal trade buys at 6 and sells at 8 for a profit of 2.'],
    stages: [
      ['brute-force', 'Try every trade', 'Fix a buy day and compare every later sale. Several buy days compete for the same sale.'],
      ['dynamic-programming', 'Record daily bests', 'Save the cheapest buy and best profit through each day. Each new day builds on the previous entry.'],
      ['minimum-so-far', 'Keep two numbers', 'Carry just the cheapest price and best profit forward. Earlier table entries can be discarded.']
    ]
  },
  'longest-substring-without-repeating-characters': {
    baseline: 'Start at every letter and read until one repeats. On a long stretch of distinct letters, you keep rereading the same stretch.',
    pattern: 'Distinct sliding window',
    notice: 'A new character can cause only one kind of conflict with a window of distinct characters.',
    keep: 'The left edge moves forward past a conflicting copy and never moves backward.',
    pitfall: 'Jumping to one past every previous occurrence can reopen a window that already contained a duplicate.',
    edge: [{ s: 'abba' }, 'A repeat outside', 'The second b pushes the left edge to index 2. The final a last appeared at index 0, so leave that edge alone.'],
    stages: [
      ['brute-force', 'Restart at each character', 'Grow a set until a repeat appears. Starting fresh throws away the distinct suffix you could reuse.'],
      ['set-window', 'Evict through the repeat', 'Remove characters from the left only until the conflict disappears. Each character enters and leaves at most once.'],
      ['last-seen', 'Jump past the conflict', 'Save the last index of each character. A lookup replaces several removals while keeping the same linear time bound.']
    ]
  },
  'longest-repeating-character-replacement': {
    baseline: 'Try each substring and count how many letters differ from its most frequent one. Even keeping counts as you go leaves a quadratic number of substrings.',
    pattern: 'Window with a budget',
    notice: 'Keeping the most common character minimizes how many replacements a window needs.',
    keep: 'The exact cost is window length minus the current highest count. A past peak only bounds the best length.',
    pitfall: 'A historical peak can outlive the characters that created it. Using it to certify the current substring can accept an invalid window.',
    edge: [{ s: 'AAAABC', k: 1 }, 'An old peak', 'AAAAB needs one edit. After C arrives, AAABC needs two even though the old peak of four still supports a best length of five.'],
    stages: [
      ['brute-force', 'Price every substring', 'Count characters from each new start. Compare the cost of changing all minority characters against k.'],
      ['sliding-window', 'Shrink to fit', 'Reuse counts as the window moves. Rechecking the largest count keeps the displayed window valid but scans the frequency table.'],
      ['historical-max', 'Remember the peak', 'Keep the highest count seen so far. A stale peak can preserve an old length, but beating it requires enough matching characters again.']
    ]
  },
  'permutation-in-string': {
    baseline: 'Write out every ordering of the pattern and search for each one. Ten distinct letters already produce over three million orderings.',
    pattern: 'Fixed window counts',
    notice: 'Every permutation has the pattern’s length and the same count of each character.',
    keep: 'A full window matches only when every required character count is exact.',
    pitfall: 'A set can contain every required letter while one letter appears too often and another too rarely.',
    edge: [{ s1: 'aab', s2: 'abbaa' }, 'A count flips', 'The windows abb and bba have an extra b. Only the final baa balances both counts.'],
    stages: [
      ['sorted-windows', 'Sort each window', 'Compare each sorted window with the sorted pattern. A one-character shift forces another sort.'],
      ['independent-counts', 'Count each window', 'Replace sorting with a frequency table. Most characters still get counted again after each shift.'],
      ['frequency-window', 'Update two counts', 'Remove the departing character and add the entering one. Comparing whole tables still scans multiple counts.'],
      ['matched-counts', 'Track exact matches', 'Update the number of matching counts whenever a changed character enters or leaves equality. One number now summarizes the comparison.']
    ]
  },
  'minimum-window-substring': {
    baseline: 'Try a new start at every character and extend until all required copies appear. Each restart forgets which letters the previous window already covered.',
    pattern: 'Expand and contract',
    notice: 'Once a window covers the target, moving its left edge may reveal a shorter answer.',
    keep: 'Record a covering window before removing its left character. An extra copy can leave without breaking coverage.',
    pitfall: 'Counting only distinct letters treats a single A as enough even when the target requires two.',
    edge: [{ s: 'BAACBA', t: 'AAB' }, 'Two copies needed', 'BA has both letters but lacks a second A. BAA covers the target, and dropping its B breaks coverage.'],
    stages: [
      ['brute-force', 'Grow from every start', 'Find the first covering window for each possible left edge. Overlapping windows rebuild the same counts.'],
      ['sliding-window', 'Trim while covered', 'Expand right to restore coverage and shrink left to improve the answer. Updating counts at the two edges avoids restarting.']
    ]
  },
  'sliding-window-maximum': {
    baseline: 'Find the largest number by scanning every window from scratch. When a 100-number window slides one step, 99 numbers are unchanged.',
    pattern: 'Monotonic deque',
    notice: 'A later value at least as large as an earlier one can serve every future window that still contains the earlier value.',
    keep: 'Keep candidate indices in arrival order with the largest live value at the front.',
    pitfall: 'Remembering only the maximum value gives no way to find its replacement when that occurrence leaves.',
    edge: [{ nums: [5, 5, 1, 2], k: 2 }, 'Twin maxima expire', 'The first 5 expires before the second. The maximum stays 5 for one more window, then falls to 2.'],
    stages: [
      ['scan-windows', 'Rescan each window', 'Read all k entries for each answer. A single shift repeats k − 1 inspections.'],
      ['heap', 'Keep a maximum heap', 'Store values with their indices and remove expired leaders. Old entries below the top can accumulate.'],
      ['monotonic-deque', 'Discard weaker candidates', 'Drop weaker values from the back and expired indices from the front. Each index joins and leaves at most once.']
    ]
  },
  'valid-parentheses': {
    baseline: 'Erase adjacent matching pairs and repeat. With deeply nested brackets, each pass may remove just the innermost pair.',
    pattern: 'Last opened, first closed',
    notice: 'The newest unmatched opener is the only one the next closer can finish.',
    keep: 'The stack holds exactly the open brackets that still need partners, in opening order.',
    pitfall: 'Equal counts of each bracket type do not rule out crossed pairs.',
    edge: [{ s: '([)]' }, 'Crossed pairs', 'Each symbol has a partner, yet the first closing parenthesis reaches an open square bracket.'],
    stages: [
      ['eliminate', 'Erase neighboring pairs', 'Remove adjacent matching pairs until nothing changes. Deep nesting can require another full scan for every layer.'],
      ['stack', 'Match the latest opener', 'Push each opener and check only the top for a closer. One pass exposes the first mismatch.']
    ]
  },
  'min-stack': {
    baseline: 'Push and pop as usual, then scan every entry whenever someone asks for the minimum. Repeating the query repeats the whole scan.',
    pattern: 'Minimum at each depth',
    notice: 'Popping a value restores an earlier stack, including its earlier minimum.',
    keep: 'Each depth remembers the smallest value at or below it, even when the minimum occurs twice.',
    pitfall: 'A single minimum variable forgets what to restore when the last copy of the minimum leaves.',
    edge: [{ ops: [['push', 4], ['push', 1], ['push', 1], ['pop'], ['getMin'], ['pop'], ['getMin']] }, 'Pop equal minima', 'One pop leaves a second 1 in place. Only the next pop restores the earlier minimum of 4.'],
    stages: [
      ['scan-minimum', 'Search on demand', 'Keep only values. A minimum query must inspect the entire stack, even when nothing changed since the last query.'],
      ['parallel-minima', 'Save a minimum history', 'Push a running minimum beside every value. Popping both stacks restores the previous minimum immediately.'],
      ['paired-stack', 'Pair value and minimum', 'Store both fields in a single entry. This keeps constant-time queries and makes the two histories move together.']
    ]
  },
  'evaluate-reverse-polish-notation': {
    baseline: 'Find an operator, calculate with the two preceding values and splice the answer back in. Updating the list can shift many tokens after every calculation.',
    pattern: 'Stack of partial results',
    notice: 'An operator arrives only after both of its operands have been produced.',
    keep: 'The first pop gives the right operand. The next pop gives the left operand.',
    pitfall: 'Reversing the operands can pass addition tests but changes subtraction and division.',
    edge: [{ tokens: ['3', '10', '-', '2', '/'] }, 'Negative division', 'Compute 3 minus 10 first. Dividing −7 by 2 truncates toward zero, giving −3.'],
    stages: [
      ['array-reduction', 'Collapse one operation', 'Replace the first operator and its two inputs with their result. Repeated searches and shifts can take quadratic time.'],
      ['stack', 'Carry completed results', 'Push each number. At an operator, pop the two operands and push their result without moving earlier entries.']
    ]
  },
  'generate-parentheses': {
    baseline: 'Write every string of 2n opening or closing brackets and then check it. Half the strings already fail at the first character.',
    pattern: 'Prefix pruning',
    notice: 'No suffix can repair a prefix that closed more pairs than it opened.',
    keep: 'At every step, the number of closes stays at most the number of opens, and opens never exceed n.',
    pitfall: 'Checking only the final counts accepts strings that close a pair before opening it.',
    edge: [{ n: 2 }, 'Two different shapes', 'After the first opening, choose another opening or close it. Only (()) and ()() can finish legally.'],
    stages: [
      ['all-strings', 'Generate then validate', 'Try both symbols at every position and check the finished string. Even a first closing bracket generates an entire useless branch.'],
      ['backtracking', 'Grow valid prefixes', 'Open only when pairs remain and close only when an opening is available. Illegal branches disappear immediately.']
    ]
  },
  'daily-temperatures': {
    baseline: 'Look ahead from each day for the first warmer one. During a steady cooldown, every search reaches the end.',
    pattern: 'Next greater element',
    notice: 'One warmer day can resolve several earlier waits at once.',
    keep: 'The stack contains unresolved day indices with temperatures that never rise from bottom to top.',
    pitfall: 'Popping an equal temperature ends a wait too soon. The answer needs a strictly warmer day.',
    edge: [{ temperatures: [70, 70, 68, 71] }, 'A tie before warmth', 'The second 70 cannot answer the first. The final 71 resolves three waits of lengths 3, 2 and 1.'],
    stages: [
      ['forward-scan', 'Search the forecast', 'From each day, scan until a higher temperature appears. Cool stretches get revisited for several starts.'],
      ['jump-dp', 'Skip solved stretches', 'Work backward and jump by a known wait whenever a candidate is too cool. A zero wait can end the search.'],
      ['monotonic-stack', 'Resolve waiting days', 'Work forward and pop every cooler day exposed by the new temperature. Each index is pushed once and popped at most once.']
    ]
  },
  'car-fleet': {
    baseline: 'Move the cars forward in time and merge them whenever they meet. Large time steps can miss a catch before the destination, while tiny steps require many updates.',
    pattern: 'Arrival times in road order',
    notice: 'A car that would arrive before the car ahead must catch it because passing is forbidden.',
    keep: 'From the target backward, a car starts a fleet only if its solo arrival is later than the slowest arrival ahead.',
    pitfall: 'Treating equal arrival times as separate fleets misses cars that meet exactly at the target.',
    edge: [{ target: 10, position: [8, 4, 0], speed: [1, 3, 2] }, 'Meet at the finish', 'The first two cars both need two hours. They count as one fleet, while the last car needs five hours.'],
    stages: [
      ['fleet-stack', 'Merge from behind', 'Visit the farthest car first. Each new car ahead absorbs trailing fleets that would reach the target no later.'],
      ['arrival-envelope', 'Scan from the target', 'Reverse the visit order and keep just the largest arrival time so far. Sorting still dominates, but the scan needs no fleet stack.']
    ]
  },
  'largest-rectangle-in-histogram': {
    baseline: 'Choose every possible span and use its shortest bar as the height. Even if you update that height as you extend, there are quadratically many spans.',
    pattern: 'Nearest smaller boundaries',
    notice: 'Any bar can supply the height of a rectangle extending until a shorter bar blocks it.',
    keep: 'A height can extend across equal or taller bars. The first shorter bar marks its exclusive right boundary.',
    pitfall: 'Choosing the tallest bar alone overlooks wider rectangles under lower bars.',
    edge: [{ heights: [2, 2, 1, 2, 2] }, 'One low bridge', 'Each pair of tall bars gives area 4. The middle bar supports a rectangle of height 1 across all five positions.'],
    stages: [
      ['all-intervals', 'Stretch every interval', 'Extend each left boundary and update the shortest height as you go. The number of intervals is quadratic.'],
      ['smaller-boundaries', 'Find both blockers', 'Use a stack in each direction to locate shorter neighbors. Each bar then gets its widest possible span.'],
      ['monotonic-stack', 'Close heights on arrival', 'Save each rising height with its earliest start. A shorter bar closes taller rectangles and inherits their earliest start in one sweep.']
    ]
  },
  'binary-search': {
    baseline: 'Read the sorted numbers in order until you reach or pass the target. Looking for the largest number still takes a full scan.',
    pattern: 'Halving a sorted range',
    notice: 'A middle comparison gives information about every value on one side.',
    keep: 'If the target exists, a matching index must remain inside the candidate range.',
    pitfall: 'Keeping a midpoint already known to be too small can repeat the same two-element range forever.',
    edge: [{ nums: [2, 4], target: 3 }, 'Between two neighbors', 'The target falls in the gap. Watch the left edge pass 2 and the right edge move before 4, leaving no candidates.'],
    stages: [
      ['linear-scan', 'Walk until past', 'Scan from the left and stop at equality or the first larger value. A target near the end still takes many steps.'],
      ['halve-range', 'Discard half at once', 'Compare the midpoint and move beyond it after a miss. Each step roughly halves the remaining work.'],
      ['lower-bound', 'Locate the first candidate', 'Seek the first value at least as large as the target. A final equality check distinguishes a match from an insertion point.']
    ]
  },
  'search-a-2d-matrix': {
    baseline: 'Check the cells one row at a time. If the target is in the last corner, you visit every cell despite the ordering.',
    pattern: 'Search by flattened index',
    notice: 'Reading across a row and continuing at the next row preserves sorted order.',
    keep: 'Divide a flat index by the column count for its row. The remainder selects its column.',
    pitfall: 'Using the row count as the divisor appears to work on square grids but maps rectangular grids incorrectly.',
    edge: [{ matrix: [[1, 4, 7], [9, 12, 15]], target: 9 }, 'Cross a row boundary', 'The target is at flat index 3. Dividing by three columns gives row 1 and remainder 0.'],
    stages: [
      ['row-scan', 'Read in order', 'Walk across each row until reaching or passing the target. A late target can require almost every cell.'],
      ['row-then-column', 'Find the candidate row', 'Compare the target with row endpoints to narrow the rows. Binary-search the one row whose range fits.'],
      ['flat-binary', 'Use one search range', 'Translate each midpoint directly into coordinates. This combines the two logarithmic searches without rearranging the matrix.']
    ]
  },
  'koko-eating-bananas': {
    baseline: 'Start at one banana per hour and increase the speed until all piles finish in time. A single huge pile with a one-hour deadline forces a test of every speed.',
    pattern: 'First feasible speed',
    notice: 'A faster speed can only preserve or reduce the time needed for each pile.',
    keep: 'A failed speed rules out every slower speed. A successful speed stays eligible while smaller ones are tested.',
    pitfall: 'Rounding up the total bananas divided by speed lets unused time spill into a second pile, which the rules forbid.',
    edge: [{ piles: [1, 7], h: 2 }, 'No shared hour', 'Speed 4 seems enough for eight bananas in two hours, but the piles need one and two hours. Only speed 7 fits.'],
    stages: [
      ['linear-answer', 'Try speeds in order', 'Round each pile’s hours upward and add them. Starting from one finds the minimum but may test many speeds.'],
      ['binary-answer', 'Bisect the speeds', 'Try a middle speed and use the deadline to discard half the possibilities. Each remaining trial still checks every pile.']
    ]
  },
  'find-minimum-in-rotated-sorted-array': {
    baseline: 'Walk from the first value until you see a drop. An array with no rotation makes you check every neighbor.',
    pattern: 'Rotation pivot',
    notice: 'A drop from a larger value to a smaller one marks the start of the low segment.',
    keep: 'If the middle exceeds the right endpoint, the minimum lies strictly to its right. Otherwise the middle remains eligible.',
    pitfall: 'Discarding the midpoint whenever the right half is sorted can discard the minimum itself.',
    edge: [{ nums: [4, 5, 1, 2, 3] }, 'Pivot at the midpoint', 'The first midpoint is 1. Keep it when moving the right boundary inward, then rule out 4 and 5.'],
    stages: [
      ['linear-minimum', 'Compare every value', 'Carry the smallest value across the entire rotation. This ignores how the two sorted segments fit together.'],
      ['binary-pivot', 'Compare against the right', 'Use the last remaining value to identify which side can contain the pivot. The range shrinks until one value survives.']
    ]
  },
  'search-in-rotated-sorted-array': {
    baseline: 'Ignore the rotation and check each position for the target. To prove a number is absent you have to visit every position.',
    pattern: 'Identify a sorted half',
    notice: 'A single rotation can interrupt the ordering on only one side of a midpoint.',
    keep: 'Check the midpoint, identify the ordered half and use both of its endpoints to test whether the target fits.',
    pitfall: 'An ordinary binary search can discard smaller values that moved to the right of the rotation.',
    edge: [{ nums: [5, 6, 7, 1, 2], target: 1 }, 'Small target on the right', 'The midpoint is 7. The sorted left range starts at 5, so a smaller target can still belong on the right.'],
    stages: [
      ['linear-scan', 'Inspect each position', 'Compare values one by one without locating the rotation. Missing targets require a full pass.'],
      ['pivot-then-search', 'Split at the minimum', 'Locate the smallest value by binary search, then binary-search the appropriate sorted segment.'],
      ['sorted-half', 'Use the ordered half', 'Choose the viable side at each midpoint by testing the ordered half. One logarithmic search now handles both decisions.']
    ]
  },
  'time-based-key-value-store': {
    baseline: 'Keep the writes for each key and scan them for the latest timestamp at or before a query. A busy key makes repeated reads expensive.',
    pattern: 'Predecessor search',
    notice: 'A query between two writes still belongs to the earlier version.',
    keep: 'For each key, timestamps increase. Keep the latest time at or before the query and look farther right.',
    pitfall: 'Looking up only exact timestamps misses values that remain in effect between writes.',
    edge: [{ ops: [['set', 'sky', 'blue', 2], ['set', 'sky', 'gold', 5], ['get', 'sky', 1], ['get', 'sky', 4], ['get', 'sky', 5]] }, 'Before, between and on', 'Time 1 has no value. Time 4 still sees blue, and the write at 5 is visible immediately.'],
    stages: [
      ['linear-versions', 'Walk the history', 'Append each write to its key’s history. A late query can revisit every version of that key.'],
      ['binary-versions', 'Find the latest eligible', 'A qualifying midpoint may have a newer valid neighbor. Continue right to find the last eligible version in logarithmic time.']
    ]
  },
  'median-of-two-sorted-arrays': {
    baseline: 'Combine the arrays, sort them and read the middle value or pair. That spends time establishing an order each array already had.',
    pattern: 'Balanced partition',
    notice: 'Only the central value or pair matters, even if most values come from one array.',
    keep: 'Place half the values, rounded up, on the left. Each left boundary must be at most the opposite right boundary.',
    pitfall: 'Averaging the two individual medians gives both arrays equal weight even when their lengths differ.',
    edge: [{ nums1: [100], nums2: [1, 2, 3] }, 'One high outlier', 'Both central values come from the second array. The shorter array contributes nothing to the left side, and the median is 2.5.'],
    stages: [
      ['concatenate-sort', 'Sort the joined values', 'Concatenate and insertion-sort the values before reading the middle. Moving values across the join can take quadratic work.'],
      ['merge', 'Merge the sorted inputs', 'Choose the smaller front repeatedly. This builds the combined order in linear time but stores every value.'],
      ['binary-partition', 'Search for the cut', 'Binary-search a cut in the shorter array. The required left size fixes the other cut, so four boundary values suffice to check each trial.']
    ]
  },
  'reverse-linked-list': {
    baseline: 'Collect the nodes in a list and reconnect them in reverse order. Saving every reference takes extra space proportional to the list length.',
    pattern: 'Reverse one link',
    notice: 'Changing a next pointer removes the route to the rest of the original list.',
    keep: 'Save the next unprocessed node before redirecting the current link toward the reversed prefix.',
    pitfall: 'Pointing a node back at its predecessor without clearing the old forward edge can create a cycle.',
    edge: [{ values: [6, 9] }, 'One link to flip', 'The old head 6 must end at null. Check both arrows after 9 becomes the new head.'],
    stages: [
      ['recursive-links', 'Reverse the suffix first', 'Reach the tail, then point each successor back at its predecessor while returning. The calls remember where to reconnect.'],
      ['iterative-links', 'Move the front node', 'Save the successor, redirect one link and advance. Three references replace the growing call stack.']
    ]
  },
  'merge-two-sorted-lists': {
    baseline: 'Collect all the values and sort them together. That repeats comparisons already settled within each sorted list.',
    pattern: 'Merge sorted fronts',
    notice: 'The smallest remaining value is at the head of one of the two lists.',
    keep: 'Attach exactly one node at a time. The other front stays available for the next comparison.',
    pitfall: 'Advancing both lists after a tie while appending only one node loses a repeated value.',
    edge: [{ list1: [1, 1, 4], list2: [1, 2] }, 'Three equal heads', 'All three copies of 1 must reach the result. Then the remaining 4 can attach after the 2.'],
    stages: [
      ['recursive-merge', 'Choose the next head', 'Take a smaller head and let a recursive call merge what remains. Each unresolved link uses another stack frame.'],
      ['dummy-tail', 'Advance one tail', 'Start behind a temporary head and append the smaller front to a moving tail. Connect the remaining chain when one list empties.']
    ]
  },
  'reorder-list': {
    baseline: 'Move the last node behind the first, then repeat on the middle portion. A singly linked list needs a new walk to find each tail.',
    pattern: 'Split, reverse and weave',
    notice: 'The requested order alternates between walking forward from the head and backward from the tail.',
    keep: 'Separate the halves before weaving. The first half keeps the middle node when the length is odd.',
    pitfall: 'Leaving the old middle link in place can reconnect the two halves into a cycle.',
    edge: [{ values: [10, 20, 30, 40, 50] }, 'An unpaired middle', 'Take 10 and 50, then 20 and 40. The middle node 30 should appear once at the tail.'],
    stages: [
      ['reference-deque', 'Take alternating ends', 'Store node references in a deque and take one from each end in turn. This makes the order easy to see but stores every reference.'],
      ['split-reverse-weave', 'Weave two forward chains', 'Find the middle and reverse the back half. Alternating between two forward chains gives the same order using constant extra space.']
    ]
  },
  'remove-nth-node-from-end-of-list': {
    baseline: 'Save each node in an array so you can count backward from the tail. This stores every reference just to find one predecessor.',
    pattern: 'Fixed pointer gap',
    notice: 'Removing a node needs the link immediately before it, even when the target is the head.',
    keep: 'Start both pointers at a dummy node. Once the leader is n steps ahead, preserve that gap until it reaches the tail.',
    pitfall: 'Starting the trailing pointer at the real head can leave no predecessor when the whole list has length n.',
    edge: [{ values: [4, 8, 12], n: 3 }, 'Remove the head', 'The leader reaches 12 before the trailing pointer moves. Redirect the dummy link to 8.'],
    stages: [
      ['reference-array', 'Index the nodes', 'Collect every node reference and count backward by index. This buys direct access with an extra array.'],
      ['length-pass', 'Measure then walk', 'Count the nodes, then walk forward to the predecessor. Two passes replace the reference array.'],
      ['fixed-gap', 'Keep a fixed gap', 'Advance the leader by n and move both pointers together. When the leader reaches the tail, bypass the node after the trailer.']
    ]
  },
  'copy-list-with-random-pointer': {
    baseline: 'Build the copied chain, then walk both chains from the head to locate each random destination. Repeated walks can turn a linear copy into quadratic work.',
    pattern: 'Identity mapping',
    notice: 'A random link can point forward, backward or even to the node itself.',
    keep: 'Every original node gets one distinct copy. Each copied link points to the copy of its original target or to null.',
    pitfall: 'Mapping by value merges distinct nodes with equal data and sends random links to the wrong copy.',
    edge: [{ nodes: [[7, 1], [7, 0], [7, 2]] }, 'Three identical values', 'The first two sevens point to each other. The third points to itself, so all three identities must remain distinct.'],
    stages: [
      ['identity-map', 'Allocate copies first', 'Create a copy for each original identity before wiring any pointers. A map translates forward and backward links equally well.'],
      ['interleaved-copies', 'Place copies beside originals', 'Insert each copy after its original, so each target’s next link locates its copy. Separate the chains afterward to restore the input and avoid an extra map.']
    ]
  },
  'add-two-numbers': {
    baseline: 'Convert both lists to Python integers, add them and split the result into digits. Those integers grow with the lists even though each column only needs a one-digit carry.',
    pattern: 'Digit carry',
    notice: 'The lists already begin at the units column, where addition starts.',
    keep: 'Each column emits the last digit of its sum and passes the carry to the next column.',
    pitfall: 'Stopping as soon as both lists end can drop a final carry and lose the most significant digit.',
    edge: [{ list1: [9, 9], list2: [1] }, 'A carry outlives both lists', 'Adding 99 and 1 produces two zero digits. The remaining carry must create a final 1, yielding [0, 0, 1].'],
    stages: [
      ['recursive-carry', 'Pass the carry forward', 'Create one digit node, then ask the next call to add the remaining digits and carry. Missing digits count as zero.'],
      ['iterative-carry', 'Append each digit', 'Advance both available lists and keep a single carry variable. A moving tail builds the answer without a call per digit.']
    ]
  },
  'linked-list-cycle': {
    baseline: 'Keep a set of nodes you have visited and stop at the first repeat. A long list without a loop fills the set with every node.',
    pattern: 'Two speeds',
    notice: 'Once both pointers enter a cycle, a faster pointer gains one position on the slower pointer each turn.',
    keep: 'Compare node identities after moving. Reaching null ends the walk, while meeting at the same node proves a cycle.',
    pitfall: 'Equal values can belong to different nodes. Comparing only values can report a cycle in a straight list.',
    edge: [{ values: [5, 5, 5], pos: -1 }, 'Equal values, no cycle', 'The slow and fast pointers reach different nodes labeled 5. Follow the links until the fast pointer runs out of road.'],
    stages: [
      ['identity-set', 'Record visited nodes', 'Remember every visited node. Reaching an identity twice proves a loop but may require storing the whole list.'],
      ['floyd', 'Move at two speeds', 'Take one step with the slow pointer and two with the fast pointer. A meeting replaces the entire set of visited nodes.']
    ]
  },
  'find-the-duplicate-number': {
    baseline: 'Compare each pair of positions until two values match. This keeps the input intact and uses little space, but it can take quadratic time.',
    pattern: 'Implicit cycle entry',
    notice: 'Each value is a valid next index, and no value points back to index zero.',
    keep: 'Walking from zero enters a cycle. Its entry has incoming links from the approach path and the cycle, revealing the repeated value.',
    pitfall: 'Subtracting the expected sum assumes exactly one extra copy and no missing values. More repetitions break that assumption.',
    edge: [{ nums: [3, 1, 3, 3, 2] }, 'Three copies, one missing', 'The value 3 occurs three times and 4 is missing. A sum difference gives 2, while the cycle starts at 3.'],
    stages: [
      ['sorted-neighbors', 'Compare sorted neighbors', 'Sort a copy and find adjacent equals. Copying protects the original order but consumes extra space.'],
      ['seen-set', 'Track visited values', 'A set finds the first repeated value in one expected linear pass. It still stores up to n distinct values.'],
      ['value-count', 'Count below a boundary', 'If more than m entries are at most m, the repeat is in that lower range. Repeated scans trade time for constant workspace.'],
      ['floyd-implicit', 'Find the cycle entry', 'Follow values as links until slow and fast meet. Restart one pointer at zero and advance both one step to locate the entry.']
    ]
  },
  'lru-cache': {
    baseline: 'Arrange entries from oldest to newest and move each accessed key to the end. Finding a key and closing the gap can touch the entire cache.',
    pattern: 'Lookup plus recency',
    notice: 'A successful read changes which key should leave next, even though no stored value changes.',
    keep: 'Each key appears once in recency order. A hit or update moves it to the newest end, and eviction removes the oldest.',
    pitfall: 'Evicting by insertion order throws out an older key even when it was just accessed.',
    edge: [{ capacity: 2, ops: [['put', 1, 10], ['put', 2, 20], ['get', 1], ['put', 3, 30], ['get', 2], ['get', 1]] }, 'A read saves a key', 'Reading key 1 makes key 2 the oldest. Inserting key 3 evicts key 2, and key 1 still returns 10.'],
    stages: [
      ['array-recency', 'Keep a recency list', 'Scan for a key and move its entry to the newest end. Searching and shifting can touch the entire cache.'],
      ['ordered-map', 'Use an ordered map', 'Keep keys in recency order and move a hit to the end. The map provides fast lookup and access to the oldest key.'],
      ['map-doubly-linked', 'Wire the order explicitly', 'Map each key to a node and use its two links to detach and append it. This exposes the constant-time updates behind the ordered map.']
    ]
  },
  'merge-k-sorted-lists': {
    baseline: 'Gather every node into one array, sort it and rebuild the links. That spends memory on every node and repeats work within each sorted list.',
    pattern: 'Merge multiple streams',
    notice: 'Every list hides its larger values behind its current smallest node.',
    keep: 'Only the front of each nonempty list can be chosen next. Taking a front exposes at most one new candidate.',
    pitfall: 'Merging one list at a time into a growing result can revisit early nodes once for every later list.',
    edge: [{ lists: [[], [1, 5], [1, 2], [3]] }, 'Empty list and tied fronts', 'Ignore the empty list and preserve both ones. Each selected node exposes a new front only in its own list.'],
    stages: [
      ['sort-all-nodes', 'Sort all the nodes', 'Collect every node and sort by value. This discards the order each list already gives us.'],
      ['scan-fronts', 'Compare every front', 'Inspect all available heads to choose one node. Repeating that scan for every output is expensive with many lists.'],
      ['pairwise-rounds', 'Merge in balanced rounds', 'Merge neighboring pairs and repeat with the winners. Halving the list count limits how many rounds revisit each node.'],
      ['front-min-heap', 'Keep a heap of fronts', 'Pop the smallest front and add its successor. The heap holds at most one node per list and supplies output in order.']
    ]
  },
  'reverse-nodes-in-k-group': {
    baseline: 'Collect k nodes, reconnect them in reverse order and leave a short final group alone. This uses k extra references just to turn the links around.',
    pattern: 'Bounded link reversal',
    notice: 'Every complete group exchanges its head and tail, but a short final group must keep its links.',
    keep: 'Confirm all k nodes exist before reversing any link. The old head becomes the connection to the next group.',
    pitfall: 'Reversing as soon as a group starts can flip an incomplete tail that should stay untouched.',
    edge: [{ values: [1, 2, 3, 4, 5], k: 3 }, 'Two nodes left over', 'The first three nodes become 3, 2, 1. The old head 1 must point to 4, with 4 still pointing to 5.'],
    stages: [
      ['recursive-groups', 'Reverse then recurse', 'Count a full group before reversing it and recursively attaching the rest. Each complete group waits on a call.'],
      ['iterative-groups', 'Reconnect each group', 'Save the node after the group and reverse links toward it. Move the predecessor to the new tail, using constant extra space.']
    ]
  }
};
