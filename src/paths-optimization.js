// Hand-picked comparisons for the optimization curriculum. Other variants
// remain available in the approach selector.
export const paths = {
  'climbing-stairs': {
    baseline: 'List every climb using strides of one or two. After 1 + 2 and 2 + 1, you end up listing the same finishes from stair 3 twice.',
    pattern: 'Rolling counts',
    notice: 'Different first strides can leave exactly the same number of stairs.',
    keep: 'Only the previous two counts feed the next stair.',
    pitfall: 'Counting only how many double steps you use loses their order. A double step can come before or after a single.',
    edge: [{ n: 3 }, 'Order matters', 'Look for 1 + 2 and 2 + 1 beside the all-single climb. The total is three.'],
    stages: [
      ['reference-recursion', 'Branch on each stride', 'Try a single or double step. Watch the same remaining distance appear on different branches.'],
      ['memo', 'Cache each distance', 'Save the first count for each distance so later branches can reuse it.'],
      ['reference-dynamic-programming-space-optimized', 'Keep two totals', 'Build upward by adding the last two counts. Drop older counts to use constant space.']
    ]
  },
  'min-cost-climbing-stairs': {
    baseline: 'Try both starting steps and price every route to the top. Routes that meet on one step repeat the search for the cheapest finish.',
    pattern: 'Cheapest arrival',
    notice: 'You can start on either of the first two steps and pay when you leave a step.',
    keep: 'Compare both ways of arriving, including the fee on the step you just left.',
    pitfall: 'Taking the cheaper next step can force an extra payment before the top.',
    edge: [{ cost: [1, 2, 100] }, 'Skip the cheap start', 'Starting on step 1 costs 2 and reaches the top directly. Starting on step 0 adds at least one more fee.'],
    stages: [
      ['reference-recursion', 'Price both routes', 'Try each continuation after paying the current fee. Different routes repeatedly price the same remaining climb.'],
      ['table', 'Record arrival costs', 'Start both entry costs at zero. Fill each later arrival once by comparing its two predecessors.'],
      ['rolling', 'Slide the cost pair', 'Carry only the two latest arrival costs. No earlier value can enter the next comparison.']
    ]
  },
  'house-robber': {
    baseline: 'List every set of houses, reject neighboring picks and total the rest. Just 20 houses give over a million sets to check.',
    pattern: 'Take or skip',
    notice: 'Choosing a house rules out its immediate neighbor.',
    keep: 'Compare skipping this house with adding its value to the best total two positions back.',
    pitfall: 'Grabbing the largest house first can block two neighbors worth more together.',
    edge: [{ nums: [4, 5, 4] }, 'Two beat one', 'Watch the best total rise from 5 to 8 when the last house can join the first.'],
    stages: [
      ['reference-recursion', 'Branch at every house', 'Skipping advances one house. Taking advances two, so different choices reach the same street section.'],
      ['memo', 'Remember each suffix', 'Cache the best haul starting at each index. Each remaining row is solved once.'],
      ['rolling', 'Carry two best totals', 'Scan forward with the best totals through the previous two houses. This removes the cache and call stack.']
    ]
  },
  'house-robber-ii': {
    baseline: 'Try every selection around the block and discard any with adjacent houses, including the pair across the ends. Each extra house doubles the selections to test.',
    pattern: 'Break the circle',
    notice: 'The first and last houses are neighbors, even though they sit at opposite ends of the array.',
    keep: 'For two or more houses, every valid plan leaves at least one endpoint out.',
    pitfall: 'A single straight scan can select both endpoints and violate the circular rule.',
    edge: [{ nums: [9, 1, 1, 9] }, 'Neighbors across the seam', 'Each straight range may include only one 9. Watch both finish at 10 instead of combining the endpoints.'],
    stages: [
      ['reference-recursion', 'Open the circle twice', 'Exclude the last house, then the first. Explore take and skip decisions inside each shorter row.'],
      ['memo', 'Cache each bounded row', 'Reuse suffix results within one fixed endpoint. Keep the two ranges separate because their last allowed houses differ.'],
      ['split', 'Roll through both ranges', 'Use two running totals for each row and keep the larger answer. Two linear passes need constant working space.']
    ]
  },
  'longest-palindromic-substring': {
    baseline: 'Check every slice against its reverse and keep the longest match. Reversing a longer slice copies the same middle letters again.',
    pattern: 'Mirror expansion',
    notice: 'A palindrome can be centered on a character or in the gap between two characters.',
    keep: 'Each matching outer pair grows a known palindrome by two.',
    pitfall: 'Checking only character centers misses every even-length winner.',
    edge: [{ s: 'cbbd' }, 'Center in a gap', 'The two middle letters form bb. Watch the expansion stop when c and d disagree.'],
    stages: [
      ['reference-brute-force', 'Inspect every substring', 'Compare both ends of every candidate and work inward. Overlapping candidates repeatedly check the same interior.'],
      ['centers', 'Grow from each center', 'Start with each character and gap. Expand while the outer pair agrees to avoid rescanning the interior.'],
      ['reference-manacher-s-algorithm', 'Borrow a mirrored radius', 'Inside the rightmost palindrome, reuse the reflected radius up to its boundary. Testing only beyond known coverage gives linear time with a radius array.']
    ]
  },
  'palindromic-substrings': {
    baseline: 'Test every start and end, comparing inward until a mismatch. In a run of equal letters every test has to reach the middle.',
    pattern: 'Count by center',
    notice: 'Identical text at different positions contributes separate occurrences.',
    keep: 'Each matching expansion at one center counts exactly one more interval.',
    pitfall: 'Saving only distinct strings merges repeated occurrences and undercounts the answer.',
    edge: [{ s: 'aaaa' }, 'Ten overlapping intervals', 'Four singles, three pairs, two triples and one full run all count. Watch the gap centers add even lengths.'],
    stages: [
      ['reference-brute-force', 'Check each interval', 'Pick two endpoints and test symmetry from scratch. Long equal runs make almost every comparison necessary.'],
      ['centers', 'Count successful expansions', 'Grow each odd and even center once. Every newly matched pair adds an occurrence without checking its interior again.'],
      ['reference-manacher-s-algorithm', 'Count from radii', 'Reuse mirrored radii and convert each radius to the number of lengths it covers. Linear storage avoids repeated expansion work.']
    ]
  },
  'decode-ways': {
    baseline: 'List every valid split into letters. In 1111, reading the first two digits as A then A or as K leaves the same last two digits to decode.',
    pattern: 'Valid token endings',
    notice: 'The last letter consumes either one nonzero digit or a pair from 10 through 26.',
    keep: 'Add a previous count only when the digits after it form a valid letter.',
    pitfall: 'A zero cannot stand alone. Treating every digit as a letter invents extra decodings.',
    edge: [{ s: '110' }, 'Rescue a trailing zero', 'The split 11 | 0 fails. Watch only 1 | 10 contribute at the final position.'],
    stages: [
      ['reference-recursion', 'Split into letters', 'Branch on valid one-digit and two-digit choices. Many splits leave the same suffix.'],
      ['table', 'Count prefix endings', 'Give the empty prefix one decoding. Each valid final letter contributes the count before that letter.'],
      ['reference-dynamic-programming-space-optimized', 'Roll two counts', 'A token spans at most two digits, so older prefix counts can be discarded.']
    ]
  },
  'coin-change': {
    baseline: 'Try every sequence of coins that pays the bill and pick the shortest. Paying 1 then 5 leaves the same balance as paying 5 then 1.',
    pattern: 'Fewest steps to a sum',
    notice: 'Removing the final coin leaves a smaller amount that may already have a known minimum.',
    keep: 'Only a reachable remainder can supply a valid candidate with one more coin.',
    pitfall: 'The largest coin that fits can leave a remainder requiring several small coins.',
    edge: [{ coins: [1, 3, 4], amount: 6 }, 'Skip the largest coin', 'Two 3s beat 4 + 1 + 1. Compare the candidates for the final amount.'],
    stages: [
      ['reference-recursion', 'Try each final coin', 'Subtract each affordable coin and solve the remainder. Different coin orders revisit the same amounts.'],
      ['table', 'Build minimum counts', 'Start with zero coins for amount zero. Fill each larger amount once from reachable smaller entries.'],
      ['bfs', 'Search by coin count', 'Each layer adds one coin. Stop at the first target reached, trading a full amount sweep for a queue of reachable sums.']
    ]
  },
  'maximum-product-subarray': {
    baseline: 'Start a product at every index and extend it one value at a time. Each new value has to join every product that ends just before it.',
    pattern: 'Paired extremes',
    notice: 'Multiplying by a negative reverses the order of products.',
    keep: 'Track both the smallest and largest products ending here, including a fresh start.',
    pitfall: 'Keeping only the largest product discards a negative that can become the next winner.',
    edge: [{ nums: [-2, 3, -4] }, 'The low becomes high', 'Watch the minimum reach −6, then turn into 24 when multiplied by −4.'],
    stages: [
      ['enumerate', 'Extend each start', 'Multiply one more value into each candidate. The same endpoint is visited once for every earlier start.'],
      ['extremes', 'Carry both extremes', 'Compare the current number against both previous extremes multiplied by it. Three candidates replace a scan of all starts.']
    ]
  },
  'word-break': {
    baseline: 'Try a cut after each dictionary word that fits, then split the rest. With words “a” and “aa”, many cuts reach the same dead end at a final “b”.',
    pattern: 'Reachable word boundaries',
    notice: 'Once a prefix is split into words, only its end position matters for the next choice.',
    keep: 'A word can extend a split only from an already reachable boundary.',
    pitfall: 'Always taking the longest matching word can leave an impossible suffix.',
    edge: [{ s: 'cars', wordDict: ['car', 'ca', 'rs'] }, 'A long match stalls', 'Taking car leaves s stranded. Look for ca followed by rs reaching the end.'],
    stages: [
      ['reference-recursion', 'Branch on matching words', 'Try every word that fits the current start. Failed endings may be explored many times.'],
      ['memo', 'Cache suffix decisions', 'Remember whether each starting index can reach the end. Different word sequences can reuse that decision.'],
      ['reference-dynamic-programming-trie', 'Share dictionary prefixes', 'Follow a trie from each reachable boundary and stop on a missing edge. Extra nodes let words share prefix checks.']
    ]
  },
  'longest-increasing-subsequence': {
    baseline: 'Keep or drop each number and check which surviving sequences strictly increase. Every extra number doubles the possible selections.',
    pattern: 'Smallest tails',
    notice: 'Between two chains of equal length, the smaller last value leaves more options.',
    keep: 'Store the smallest possible tail for each length. Equal values replace a tail.',
    pitfall: 'Appending an equal value counts a flat step in a strictly increasing chain.',
    edge: [{ nums: [3, 1, 2, 2, 4] }, 'A duplicate tail', 'The second 2 fits the same length as the first. Only 4 extends the best chain to three.'],
    stages: [
      ['reference-recursion', 'Take or skip values', 'Try each choice while remembering the last selected index. The number of candidate chains can double at every step.'],
      ['quadratic', 'Group by final index', 'For each value, inspect earlier smaller values and extend their best lengths. One count per endpoint replaces full chains.'],
      ['tails', 'Search the tails', 'Binary search for the first tail at least as large as this value. Replace it or append, cutting each search to logarithmic time.']
    ]
  },
  'partition-equal-subset-sum': {
    baseline: 'Place each number in either of two piles, then compare their totals. Swapping the entire piles repeats the same test.',
    pattern: 'Reachable sums',
    notice: 'A subset totaling half the full sum leaves the other half automatically.',
    keep: 'Each number can extend only the sums reachable before that number arrived.',
    pitfall: 'Updating a single row upward can reuse the same number multiple times.',
    edge: [{ nums: [2, 3, 7] }, 'One 3 cannot make 6', 'The target is 6. Watch why neither the 2 nor the 3 can be used again to reach it.'],
    stages: [
      ['reference-recursion', 'Include or leave out', 'Branch on using each number once. Many paths ask for the same remaining sum.'],
      ['reachable-set', 'Merge reachable totals', 'Extend a snapshot of earlier totals and merge equal sums. This can stay small when reachable sums are sparse.'],
      ['subset-table', 'Update sums backward', 'Scan from the target down so the source entry still describes earlier numbers. One row replaces separate prefix sets.'],
      ['reference-dynamic-programming-bitset', 'Shift the reachable bits', 'Shift the old bitset by the new value and combine it with the original. Each machine word represents many sums.']
    ]
  },
  'unique-paths': {
    baseline: 'Draw every route of right and down moves and count those that reach the goal. Even a 10 by 10 grid has 48,620 complete routes.',
    pattern: 'Grid path counts',
    notice: 'Every route arrives from directly above or directly left.',
    keep: 'The first row and column each have a single way to reach every cell.',
    pitfall: 'Adding one for every incoming direction misses the many routes already reaching each neighbor.',
    edge: [{ m: 2, n: 4 }, 'One downward move', 'The single down step can happen in any of four columns. Watch the lower row grow through 1, 2, 3 and 4.'],
    stages: [
      ['reference-recursion', 'Branch along the grid', 'Try right and down wherever possible. Paths that meet repeat the same remaining walk.'],
      ['table', 'Combine incoming counts', 'Add the top and left counts once per cell. The full grid shows where paths join.'],
      ['rolling', 'Reuse one row', 'Before an update the current slot holds the count above. The slot to its left already belongs to the new row.'],
      ['reference-math', 'Choose the down moves', 'All routes have the same length. Counting placements of the down moves avoids visiting every cell.']
    ]
  },
  'longest-common-subsequence': {
    baseline: 'List the subsequences of the shorter string and look for each in the longer one. With 20 letters there are over a million ways to choose positions.',
    pattern: 'Paired suffixes',
    notice: 'Letters may be skipped, but the remaining order must agree in both strings.',
    keep: 'A matching pair extends the diagonal. A mismatch takes the better of two skips.',
    pitfall: 'Resetting the length at a mismatch loses matches that can survive a gap.',
    edge: [{ text1: 'abc', text2: 'ac' }, 'A gap still counts', 'Skipping b keeps a and c in order. Watch both matches contribute to length two.'],
    stages: [
      ['reference-recursion', 'Explore both skips', 'At a mismatch, advance one string or the other. Both paths may later reach the same suffix pair.'],
      ['table', 'Fill suffix pairs', 'Work backward through the grid so both skips and the diagonal already have answers. Each pair is solved once.'],
      ['reference-dynamic-programming-optimal', 'Protect the diagonal', 'Save the old diagonal before overwriting a row entry. One row and one saved value replace the full grid.']
    ]
  },
  'best-time-to-buy-and-sell-stock-with-cooldown': {
    baseline: 'Try every legal sequence of buys, sales and rest days. Many histories reach the same morning with no stock and permission to buy, then explore identical trades.',
    pattern: 'Trading states',
    notice: 'Two traders without a share can have different options tomorrow if one sold today.',
    keep: 'Buying draws only from the previous resting balance. A fresh sale must cool down.',
    pitfall: 'Collecting every price rise can require buying immediately after a sale.',
    edge: [{ prices: [1, 4, 1, 5] }, 'The forbidden rebuy', 'Selling at 4 blocks the next 1. Watch the best legal profit finish at 4 instead of 7.'],
    stages: [
      ['reference-recursion', 'Try trading and waiting', 'Branch by day and share ownership. Selling rules out a buy on the next day.'],
      ['memo', 'Cache trading choices', 'Reuse each day and ownership pair. A sale jumps past the cooldown day.'],
      ['states', 'Separate sale from rest', 'Update holding, sold and resting balances from yesterday. Three numbers replace the day-by-day cache.']
    ]
  },
  'coin-change-ii': {
    baseline: 'List every way to pay and sort each payment to filter out duplicate orders. Just three different coins can generate six orders of one payment.',
    pattern: 'Combination counting',
    notice: 'Reordering the same coins leaves the combination unchanged.',
    keep: 'Process one denomination at a time and let it extend smaller amounts repeatedly.',
    pitfall: 'Trying every final coin for every amount counts different orders of the same coins.',
    edge: [{ amount: 3, coins: [1, 2] }, 'One mixed combination', 'The mixed choice 1 + 2 counts once. With three 1s that makes two combinations.'],
    stages: [
      ['reference-recursion', 'Reuse or skip', 'Take another current coin or leave its denomination behind. This fixes a single construction order.'],
      ['memo', 'Cache amount and denomination', 'Reuse a count only when both the remaining amount and available coin choices match.'],
      ['table', 'Fold denominations together', 'For each coin, visit amounts upward so its earlier contributions remain usable. Only one row of counts is needed.']
    ]
  },
  'target-sum': {
    baseline: 'Write every plus or minus assignment and count the totals that hit the target. Twenty numbers already give over a million expressions.',
    pattern: 'Counts by signed sum',
    notice: 'Different sign choices can land on the same running sum.',
    keep: 'Every old count contributes to both a plus sum and a minus sum, even when they coincide.',
    pitfall: 'A set of reachable totals erases how many assignments reached each one.',
    edge: [{ nums: [0, 0, 1], target: 1 }, 'Two signs for zero', 'Each zero doubles the count at sum zero. Watch four ways reach the final target.'],
    stages: [
      ['reference-recursion', 'Choose both signs', 'Send each number down a plus and a minus branch. Every sign sequence gets its own path.'],
      ['memo', 'Remember repeated sums', 'Cache the number of completions for an index and running sum. Shared states reuse all remaining work.'],
      ['counts', 'Pass counts forward', 'Combine assignments reaching the same total in a fresh map. Only the previous layer is needed.']
    ]
  },
  'interleaving-string': {
    baseline: 'Build every weave by taking the next letter from either source. Matching letters can send two branches to the same pair of positions.',
    pattern: 'Two advancing prefixes',
    notice: 'The two source positions add up to the next target position.',
    keep: 'A target character can advance either matching source while preserving the order within each.',
    pitfall: 'Always choosing the first source when both match can block the next letter.',
    edge: [{ s1: 'a', s2: 'ab', s3: 'aba' }, 'Two possible first letters', 'Using the lone a first leaves b blocked. Take ab from the second source before the final a.'],
    stages: [
      ['reference-recursion', 'Branch on shared letters', 'Try each source whose next letter matches. Repeated letters create many branches.'],
      ['table', 'Mark reachable prefix pairs', 'Each cell joins valid arrivals from above or left. Different histories now share one yes-or-no answer.'],
      ['reference-dynamic-programming-optimal', 'Sweep one row', 'Use the old slot for the first source and the updated left slot for the second. A single row retains both choices.']
    ]
  },
  'longest-increasing-path-in-a-matrix': {
    baseline: 'Start at each cell and follow every uphill route. When two routes meet, both searches climb the same slopes from there.',
    pattern: 'Uphill dependencies',
    notice: 'A strictly uphill path can never return to its starting cell.',
    keep: 'The best path from a cell is one plus the longest path from any larger neighbor.',
    pitfall: 'Jumping to the largest neighbor can strand the path at a summit too early.',
    edge: [{ matrix: [[1, 4], [2, 3]] }, 'Take the gentler climb', 'The direct jump from 1 to 4 stops. Follow the longer route through 2 and 3 to visit all four cells.'],
    stages: [
      ['reference-recursion', 'Climb from every cell', 'Try every higher neighbor from every start. Shared climbs are repeated.'],
      ['memo', 'Save each uphill length', 'Cache the longest continuation from each cell. Strict increases keep dependencies acyclic.'],
      ['layers', 'Peel off summits', 'Remove all maxima together, then release cells with no higher neighbors left. The layer count gives the same length without deep recursion.']
    ]
  },
  'distinct-subsequences': {
    baseline: 'Try deleting every possible selection of source letters and count the results equal to the target. Each extra source letter doubles the deletion choices.',
    pattern: 'Count matching prefixes',
    notice: 'Taking identical letters at different source positions creates different choices.',
    keep: 'Keep the ways that skip this source letter and add the ways that use it when it matches.',
    pitfall: 'An upward update can use one source character twice in the same target.',
    edge: [{ s: 'aaa', t: 'aa' }, 'Choose two of three', 'Only three pairs of positions work. The first source letter alone must leave the full target count at zero.'],
    stages: [
      ['reference-recursion', 'Skip or match', 'Skip the letter freely, or consume it with the next matching target letter. Repeated symbols multiply the branches.'],
      ['table', 'Add matching diagonals', 'Keep the count above and add the old diagonal on a match. Each prefix pair is evaluated once.'],
      ['rolling', 'Count target positions backward', 'Visit longer targets first so shorter counts still describe the previous source prefix. One row now suffices.']
    ]
  },
  'edit-distance': {
    baseline: 'At a mismatch, try inserting, deleting and replacing, then keep the cheapest finish. Deleting then inserting can leave the same two suffixes as replacing.',
    pattern: 'Minimum edit cost',
    notice: 'An insertion, deletion or replacement consumes a different combination of source and target letters.',
    keep: 'Matching letters copy the diagonal cost. A mismatch adds one to the cheapest neighboring cost.',
    pitfall: 'Replacing every mismatched pair can miss a cheaper insertion that realigns the remaining letters.',
    edge: [{ word1: 'abc', word2: 'zabc' }, 'One edit realigns everything', 'Insert z at the front. Follow the matching diagonals that preserve a cost of one.'],
    stages: [
      ['reference-recursion', 'Try all three edits', 'Explore insert, delete and replace when letters differ. Several edit orders leave the same suffixes.'],
      ['table', 'Price every prefix pair', 'Start with empty-string costs. Use already solved neighbors to choose the cheapest last edit once per pair.'],
      ['reference-dynamic-programming-optimal', 'Save one diagonal', 'Remember the overwritten diagonal as the row advances. This keeps all three edit choices with linear storage.']
    ]
  },
  'burst-balloons': {
    baseline: 'Score every possible bursting order and take the best. Ten balloons already allow more than three million orders.',
    pattern: 'Last move in an interval',
    notice: 'Removing a balloon changes its neighbors, but the final balloon in a region sees fixed outside neighbors.',
    keep: 'Choosing the last balloon separates the remaining work into independent left and right intervals.',
    pitfall: 'Taking the biggest immediate reward can destroy a valuable neighbor needed for a later burst.',
    edge: [{ nums: [3, 1, 2] }, 'Preserve both large neighbors', 'After bursting 1, either remaining burst earns 6. Bursting 2 next saves the larger final reward of 3.'],
    stages: [
      ['reference-brute-force-recursion', 'Try every burst order', 'Remove each possible next balloon and reconnect its neighbors. Every order creates another chain of choices.'],
      ['memo', 'Pick the last burst', 'Fix both outside neighbors and try each final balloon. Cache by boundary pair so the same interval is solved once.'],
      ['interval-table', 'Build wider intervals', 'Resolve short intervals first, then join two solved parts around each final balloon. The same work now needs no recursion.']
    ]
  },
  'regular-expression-matching': {
    baseline: 'Try every repetition count for each star. In “a*a*b”, many splits of a long run of “a” revisit the same final check for “b”.',
    pattern: 'Pattern suffixes',
    notice: 'A star modifies the preceding token and can use it zero or more times.',
    keep: 'Skip a starred pair or consume one matching character while keeping the pair available.',
    pitfall: 'Consuming every possible repeat can leave no character for a required token later.',
    edge: [{ s: 'aa', p: 'a*a' }, 'Leave one for the end', 'The star must consume exactly one a. Watch the matcher skip the pair before the final required a.'],
    stages: [
      ['reference-recursion', 'Try skip and repeat', 'At a star, explore zero uses and a matching single use. Multiple stars can revisit the same suffix pair.'],
      ['memo', 'Cache both positions', 'Remember whether the remaining text matches the remaining pattern. Each pair of indices needs one decision.'],
      ['reference-dynamic-programming-optimal', 'Reuse a pattern row', 'Work backward so skipping a token pair reads a finished entry. Save overwritten values for consuming text without storing the whole grid.']
    ]
  },
  'maximum-subarray': {
    baseline: 'Start a running sum at every index and keep the largest total seen. For 1,000 numbers that means checking 500,500 nonempty slices.',
    pattern: 'Best ending sum',
    notice: 'A negative running total only hurts a segment that starts with the next value.',
    keep: 'Track the best nonempty sum ending here and the best sum seen anywhere.',
    pitfall: 'Starting the answer at zero silently accepts an empty segment when all values are negative.',
    edge: [{ nums: [-4, -1, -3] }, 'All losses', 'Watch the middle value replace the previous best. The best nonempty segment is just −1.'],
    stages: [
      ['enumerate', 'Extend every start', 'Keep a running total for every chosen start in turn. Each additional start repeats a scan.'],
      ['kadane', 'Restart or extend', 'Compare this value alone with extending the previous best ending. Only two totals survive the single pass.']
    ]
  },
  'jump-game': {
    baseline: 'From each landing, try every jump until the end is reachable. An obstacle near the finish can force many routes to rediscover the same dead end.',
    pattern: 'Reachable frontier',
    notice: 'A jump length is a maximum, so every shorter landing in its range is also possible.',
    keep: 'Only a reachable index may extend the farthest reachable position.',
    pitfall: 'A zero blocks departures from that index but another jump may pass right over it.',
    edge: [{ nums: [2, 0, 1, 0] }, 'Jump over a zero', 'The first jump reaches index 2. From there one step reaches the final zero, where no departure is needed.'],
    stages: [
      ['reference-recursion', 'Try every landing', 'Branch on all legal destinations. Different routes may explore the same stretch repeatedly.'],
      ['table', 'Mark reachable positions', 'Propagate each reachable index to its possible destinations. Overlapping ranges still mark many cells twice.'],
      ['farthest', 'Carry one frontier', 'Because the reachable prefix has no holes, save just its farthest end. Each reachable index is scanned once.']
    ]
  },
  'jump-game-ii': {
    baseline: 'Draw every route to the last index and pick the one with the fewest jumps. Even after finding a route, this search still explores longer ones.',
    pattern: 'Breadth-first ranges',
    notice: 'All newly reached positions in one wave need the same number of jumps.',
    keep: 'Scan every landing in the current wave before committing the next jump.',
    pitfall: 'Always landing as far away as possible can miss a shorter jump to a much stronger position.',
    edge: [{ nums: [2, 3, 0, 1, 4] }, 'The farther landing stalls', 'Index 2 has no onward jump. Watch index 1 extend the next wave to the finish in two jumps.'],
    stages: [
      ['reference-recursion', 'Compare complete routes', 'Try each destination and keep the fewest jumps remaining. Many routes share the same endings.'],
      ['table', 'Improve each landing cost', 'Record the cheapest way to each reachable index. Each outgoing jump can improve a later cost.'],
      ['layers', 'Advance in waves', 'Track the current boundary and farthest next boundary. Count one jump at each wave boundary instead of visiting every possible jump.']
    ]
  },
  'gas-station': {
    baseline: 'Start an empty tank at each station and drive until the fuel runs out or the lap ends. A failure near the end can cost almost a full lap per attempt.',
    pattern: 'Eliminate failed starts',
    notice: 'A failed leg rules out every candidate since the latest restart.',
    keep: 'The running tank tests one start. The total fuel balance tests the whole circuit.',
    pitfall: 'A nonnegative total guarantees a feasible route but says nothing about whether station zero can start it.',
    edge: [{ gas: [1, 2, 3], cost: [2, 3, 1] }, 'Exactly enough fuel', 'The total balance is zero. Watch both early starts fail before station 2 supplies the buffer for the whole circuit.'],
    stages: [
      ['enumerate', 'Drive from each station', 'Start with an empty tank each time and simulate a lap. Failed attempts may retrace many legs.'],
      ['reset', 'Skip the failed stretch', 'When the tank drops below zero, later starts inside that stretch have no extra fuel to help. Restart after the failing leg and check the total once.']
    ]
  },
  'hand-of-straights': {
    baseline: 'Sort the cards, then search for and remove each card needed to complete a run. Removing a card near the front shifts most of the deck.',
    pattern: 'Smallest forced start',
    notice: 'The smallest remaining card cannot sit after a smaller card in its group.',
    keep: 'Each copy of the smallest card needs its own copy of every required successor.',
    pitfall: 'Checking only the presence of consecutive values misses shortages when groups must overlap.',
    edge: [{ hand: [1, 1, 2, 3, 3, 4], groupSize: 3 }, 'Two starts need two 2s', 'One group takes the only 2. The remaining 1 cannot begin a second complete group.'],
    stages: [
      ['sorted-removal', 'Remove one group', 'Start at the smallest card and remove each successor. Searching and shifting the remaining list can be costly.'],
      ['counts', 'Spend card frequencies', 'Sort the distinct starts and subtract each required card count. Missing copies are visible without shifting a list.'],
      ['reference-heap', 'Expose the next minimum', 'Keep available values in a min-heap with counts. An exhausted value must leave in minimum order, exposing impossible gaps.']
    ]
  },
  'merge-triplets-to-form-target-triplet': {
    baseline: 'Try each subset of triplets and take the largest value in each column. Every new triplet doubles the subsets, even if it adds nothing useful.',
    pattern: 'Coordinate coverage',
    notice: 'A merge takes coordinatewise maxima, so an overshoot can never be undone.',
    keep: 'Every target coordinate needs a matching value in a triplet that fits all three limits.',
    pitfall: 'Looking at each coordinate separately can pick a match from a triplet that spoils another coordinate.',
    edge: [{ triplets: [[3, 4, 1], [1, 3, 2], [1, 2, 3]], target: [3, 3, 3] }, 'An unusable match', 'Only the first triplet supplies 3 in the first slot. Its 4 is too large, leaving that slot uncovered.'],
    stages: [
      ['enumerate-three', 'Try three witnesses', 'Test groups of three candidates. One witness per coordinate is enough, but the number of groups grows cubically.'],
      ['coordinate-coverage', 'Mark safe matches', 'Discard each oversized triplet and mark exact coordinates among the rest. Three flags replace the search through triples.']
    ]
  },
  'partition-labels': {
    baseline: 'Test each gap by looking for letters that appear on both sides. Nearby gaps require scanning almost the same text again.',
    pattern: 'Last occurrence',
    notice: 'All occurrences of each letter must stay inside a single part.',
    keep: 'The earliest legal cut is the farthest last occurrence required by letters already in this part.',
    pitfall: 'Cutting at the last copy of the opening letter can split a different letter encountered on the way.',
    edge: [{ s: 'abacbd' }, 'A moving boundary', 'The last a suggests index 2, but b extends the cut to index 4. The final d stands alone.'],
    stages: [
      ['character-spans', 'Merge letter spans', 'Draw each letter from first to last appearance. Sorting and merging overlapping spans reveals forced groups.'],
      ['last-occurrence', 'Move one closing boundary', 'Look up the final position of each letter while scanning. Extend the boundary as needed and cut on arrival without sorting spans.']
    ]
  },
  'valid-parenthesis-string': {
    baseline: 'Replace each star with an opening bracket, a closing bracket or nothing, then check the balance. Ten stars give 59,049 possible assignments.',
    pattern: 'Range of balances',
    notice: 'A star can open, close or disappear, so a prefix can leave several possible numbers of open pairs.',
    keep: 'Reject a prefix if even its maximum balance is negative. At the end, zero must remain possible.',
    pitfall: 'A later star cannot fix an earlier closing parenthesis that had nothing to match.',
    edge: [{ s: ')*' }, 'An impossible first symbol', 'The first close immediately pushes every possible balance below zero. The later star arrives too late.'],
    stages: [
      ['reference-recursion', 'Try three star roles', 'Explore each legal meaning of a star. Repeated stars create many overlapping branches.'],
      ['balances', 'Merge equal balances', 'Track all nonnegative opening counts after each prefix. Different choices leading to one balance can continue together.'],
      ['bounds', 'Keep only the extremes', 'The possible counts form a continuous interval because a star can disappear. Updating two bounds replaces the set.']
    ]
  },
  'insert-interval': {
    baseline: 'Append the new interval, sort the list and merge overlaps. Only one interval needs a position, so sorting the whole list can do extra work.',
    pattern: 'One expanding interval',
    notice: 'Existing intervals are already sorted and disjoint. Only the inserted interval can join them.',
    keep: 'Copy earlier intervals, grow the new interval through overlaps, then append everything later.',
    pitfall: 'Stopping after the first overlap misses a new interval that bridges several old ones.',
    edge: [{ intervals: [[1, 2], [4, 5], [7, 8]], newInterval: [2, 7] }, 'Bridge three intervals', 'The new interval touches both ends and covers the middle. Watch it expand to [1, 8].'],
    stages: [
      ['sort-merge', 'Insert and sort again', 'Add the interval and run a general merge. Sorting repeats work already captured by the input order.'],
      ['scan', 'Grow through overlaps', 'Use the sorted order to pass through earlier, overlapping and later intervals once. No extra sort is needed.']
    ]
  },
  'merge-intervals': {
    baseline: 'Find two overlapping intervals, replace them with their union and repeat. Each merge can restart the search through all remaining pairs.',
    pattern: 'Sorted sweep',
    notice: 'Once starts are ordered, only the latest merged interval can overlap the next one.',
    keep: 'The active right endpoint is the farthest end seen in this overlapping group.',
    pitfall: 'Replacing the right endpoint with the latest end can shrink a large interval when it contains a shorter one.',
    edge: [{ intervals: [[1, 8], [2, 3], [7, 9]] }, 'A nested interval', 'The inner interval must leave the end at 8. That allows [7, 9] to extend the merged span to 9.'],
    stages: [
      ['incremental', 'Insert spans individually', 'Compare each new arrival with previously merged spans. Maintaining order repeatedly can revisit the whole result.'],
      ['sort-scan', 'Sort once and sweep', 'Order by start, then extend only the most recent span or begin a new one. The merge after sorting is linear.']
    ]
  },
  'non-overlapping-intervals': {
    baseline: 'Try every subset and keep the largest one with no overlaps. Even a calendar of 20 intervals offers over a million subsets.',
    pattern: 'Earliest finish',
    notice: 'Removing the fewest intervals means keeping the largest compatible set.',
    keep: 'Among available intervals, the earliest finish leaves at least as much room for every later choice.',
    pitfall: 'Keeping the first interval by start time can crowd out several short intervals.',
    edge: [{ intervals: [[1, 6], [2, 3], [3, 4], [4, 5]] }, 'One long meeting', 'Discarding [1, 6] allows all three short intervals. Touching endpoints can coexist.'],
    stages: [
      ['reference-recursion', 'Keep or remove', 'Try each compatible keep and each skip. Comparing every subset repeats many decisions.'],
      ['compatible-dp', 'Extend compatible chains', 'Store the longest schedule ending at each interval. Scan earlier finishes to find a compatible predecessor.'],
      ['earliest-finish', 'Choose the earliest finish', 'Sort by finish and keep every compatible interval. The earliest finish never blocks a choice that a later finish would allow.']
    ]
  },
  'meeting-rooms': {
    baseline: 'Check each meeting against every later entry for a conflict. A clear calendar of 100 meetings takes 4,950 comparisons to confirm.',
    pattern: 'Neighbor overlap',
    notice: 'A meeting ending exactly when the next begins frees the room in time.',
    keep: 'After sorting by start, each end must be at most the next start.',
    pitfall: 'Treating a shared endpoint as a conflict rejects a valid back-to-back schedule.',
    edge: [{ intervals: [[5, 8], [1, 3], [3, 5]] }, 'An instant handoff', 'After sorting, both handoffs land on equal times. All meetings fit one room.'],
    stages: [
      ['pairs', 'Compare every pair', 'Look for a strict overlap between any two meetings. A valid calendar requires checking every pair.'],
      ['neighbors', 'Compare sorted neighbors', 'Sort by start so any conflict appears between neighbors. Only one adjacent scan remains.']
    ]
  },
  'meeting-rooms-ii': {
    baseline: 'Process meetings by start time and look through the rooms for one that is free. If all meetings overlap, each arrival checks every existing room.',
    pattern: 'Peak occupancy',
    notice: 'The busiest instant determines how many rooms the schedule requires.',
    keep: 'Release rooms before admitting meetings that start at the same time.',
    pitfall: 'Counting each overlap with a long meeting can overstate how many rooms are occupied at once.',
    edge: [{ intervals: [[0, 8], [1, 4], [4, 7]] }, 'Reuse the second room', 'The long meeting stays put while the other two hand off at 4. Occupancy peaks at two.'],
    stages: [
      ['room-allocation', 'Search room calendars', 'Try to reuse a room by inspecting its latest finish. A busy schedule can force a long search for each start.'],
      ['reference-min-heap', 'Track the earliest release', 'A min-heap puts the first available room at the top. Updating a room takes logarithmic time.'],
      ['sweep', 'Count arrivals and departures', 'Sort boundary events and track the peak active count. This avoids assigning room identities while keeping the same sorting cost.']
    ]
  },
  'minimum-interval-to-include-each-query': {
    baseline: 'For each query, measure every interval that contains it and keep the shortest. A thousand queries against a thousand intervals require a million containment checks.',
    pattern: 'Shortest active interval',
    notice: 'With queries in increasing order, an expired interval can never cover a later query.',
    keep: 'Before reading the minimum, remove expired heap tops. Interval length includes both endpoints.',
    pitfall: 'A short interval may stay at the top even after its right endpoint has passed.',
    edge: [{ intervals: [[1, 5], [2, 2]], queries: [3, 2, 6] }, 'A one-point winner expires', 'Point 2 wins length 1, then point 3 needs length 5. Watch the answers return to input order with −1 for 6.'],
    stages: [
      ['scan', 'Check every query independently', 'Test all intervals for each query. Nearby queries repeat almost the same containment checks.'],
      ['heap', 'Sweep with a heap', 'Sort queries with their original positions. Add started intervals once, pop expired winners and read the shortest remaining length.']
    ]
  },
  'rotate-image': {
    baseline: 'Copy each pixel into its rotated position in a second grid. This keeps every source pixel intact but doubles the space for the image.',
    pattern: 'In-place rotation',
    notice: 'A clockwise quarter turn sends a row to a column in the opposite horizontal position.',
    keep: 'The cell at row r and column c belongs at row c and column n − 1 − r.',
    pitfall: 'Writing directly to a destination can erase a value that still needs to move.',
    edge: [{ matrix: [[1, 2], [3, 4]] }, 'A single four-cell cycle', 'Follow 1 to the top right and 2 to the bottom right. Each corner must keep its original value until moved.'],
    stages: [
      ['reference-brute-force', 'Write a fresh image', 'Map every source cell to its destination in a separate grid. Keeping the original safe costs a full extra image.'],
      ['transpose-reverse', 'Reflect then reverse', 'Swap across the diagonal, then reverse each row. Both passes use only a temporary value.'],
      ['four-way', 'Cycle four corners', 'Move four corresponding positions around each ring with one saved value. This keeps constant extra space with more index arithmetic.']
    ]
  },
  'spiral-matrix': {
    baseline: 'Walk forward, turning at an edge or a cell already visited. Marking the trail in a separate grid needs one extra flag per cell.',
    pattern: 'Shrinking boundaries',
    notice: 'Each complete lap removes the exposed border and leaves a smaller rectangle.',
    keep: 'Before crossing the bottom or left edge, check that the corresponding row or column still exists.',
    pitfall: 'Walking all four sides unconditionally can visit the last thin strip twice.',
    edge: [{ matrix: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]] }, 'One inner row', 'After the outer lap, only 6 and 7 remain. The walk must stop after reading them once.'],
    stages: [
      ['walk', 'Mark every visited cell', 'Turn at a wall or a visited cell. A separate grid remembers where the walker has been.'],
      ['boundaries', 'Shrink four edges', 'Move each boundary inward after crossing it. Four indices replace the visited grid while every value is emitted once.']
    ]
  },
  'set-matrix-zeroes': {
    baseline: 'Keep a copy of the matrix and clear a row and column for each zero in the copy. Two zeros in one row make you clear that row twice.',
    pattern: 'Deferred marking',
    notice: 'Only zeros present in the input should trigger row and column changes.',
    keep: 'Collect all original markers before applying them. Preserve the first row and column flags separately.',
    pitfall: 'Erasing rows during discovery makes new zeros trigger extra erasures.',
    edge: [{ matrix: [[1, 0, 3], [4, 5, 6], [7, 8, 9]] }, 'A zero on the border', 'The first row and middle column disappear. The 4 and 7 must survive in the first column.'],
    stages: [
      ['reference-brute-force', 'Keep an untouched copy', 'Use an original grid to identify each trigger. Erasing its whole row and column can repeat work.'],
      ['sets', 'Collect rows and columns', 'Save just the affected row and column numbers. A second pass can update each cell once.'],
      ['markers', 'Borrow the matrix border', 'Store flags in the first row and column after remembering their original status. Apply the border last to avoid extra sets.']
    ]
  },
  'happy-number': {
    baseline: 'Record each sum of squared digits and stop at 1 or a repeated value. Detecting a loop this way means storing the trail.',
    pattern: 'Cycle detection',
    notice: 'Each number has exactly one next value, the sum of its squared digits.',
    keep: 'A repeated value locks the sequence into a cycle. Only the cycle at 1 is happy.',
    pitfall: 'Waiting for 1 without a cycle check loops forever on unhappy inputs.',
    edge: [{ n: 4 }, 'A loop without one', 'Follow 4 to 16 and onward. The cycle returns to 4, so the process can never reach 1.'],
    stages: [
      ['seen', 'Save the trail', 'Record every transformed value. Encountering a saved number proves the sequence repeats.'],
      ['floyd', 'Move at two speeds', 'Advance one walker once and the other twice. Their meeting identifies a cycle using two values instead of a saved trail.']
    ]
  },
  'plus-one': {
    baseline: 'Add one at the last digit and call the same operation on the previous digit whenever a nine wraps to zero. A row of nines needs a call per digit.',
    pattern: 'Carry propagation',
    notice: 'Only a trailing run of nines can pass a carry to earlier digits.',
    keep: 'Stop as soon as a digit absorbs the carry. A carry past the first digit creates a new leading 1.',
    pitfall: 'Incrementing only the final digit produces an invalid digit when that digit is 9.',
    edge: [{ digits: [1, 2, 9, 9] }, 'Carry stops partway', 'Both nines wrap to zero. Watch the 2 become 3 while the leading 1 stays untouched.'],
    stages: [
      ['recursive', 'Pass the carry left', 'A wrapped digit asks its predecessor to absorb the carry. A long chain of nines builds a deep call stack.'],
      ['carry', 'Walk backward until absorbed', 'Turn trailing nines into zeros and increment the first smaller digit. A loop avoids a call per digit.']
    ]
  },
  'powx-n': {
    baseline: 'Multiply one factor at a time, using the reciprocal for a negative power. An exponent of a million takes a million factors.',
    pattern: 'Repeated squaring',
    notice: 'Squaring a half-power handles an even exponent, with one extra factor for an odd exponent.',
    keep: 'A negative exponent uses the reciprocal base. Each halving removes one binary digit of the exponent.',
    pitfall: 'Computing both identical half-powers independently duplicates the work that makes halving useful.',
    edge: [{ x: 2, n: -5 }, 'A negative odd power', 'Start with the reciprocal. The selected factors are one half and one sixteenth, giving one thirty-second.'],
    stages: [
      ['reference-brute-force', 'Multiply one factor repeatedly', 'Each extra unit of exponent costs another multiplication. Large exponents make this expensive.'],
      ['recursive', 'Reuse a half-power', 'Compute one half-power, square it and handle the odd factor. The recursion depth falls to the number of exponent bits.'],
      ['iterative', 'Read the exponent bits', 'Square the base and halve the exponent each round. Multiply into the answer on odd rounds without a call stack.']
    ]
  },
  'multiply-strings': {
    baseline: 'Write one shifted row per multiplier digit, then add the rows as in long multiplication. Each new row can make you revisit the whole running total.',
    pattern: 'Decimal place values',
    notice: 'Digit pairs with the same index sum contribute to the same decimal place.',
    keep: 'Place the units of a digit product in slot i + j + 1 and carry into slot i + j.',
    pitfall: 'Adding partial products without their positional zeroes treats tens as ones.',
    edge: [{ num1: '99', num2: '99' }, 'Carries meet in the middle', 'Several 9 × 9 products contribute to neighboring places. Watch carries combine into 9801.'],
    stages: [
      ['partial-rows', 'Stack shifted rows', 'Multiply by one digit at a time, shift each partial row and add it. Repeated string addition revisits earlier digits.'],
      ['slots', 'Accumulate into digit slots', 'Use a single result array and route each digit pair straight to its place. This avoids building and adding separate shifted strings.']
    ]
  },
  'detect-squares': {
    baseline: 'Try every group of three stored points with the query and test for a square. Even 100 stored points give 161,700 triples per query.',
    pattern: 'Count corner choices',
    notice: 'A square with sides parallel to the axes is determined by the query and a valid opposite corner.',
    keep: 'Multiply the stored copy counts at the three other corners. The query needs no stored copy.',
    pitfall: 'A set of unique points loses extra ways to choose a repeated corner.',
    edge: [{ operations: [['add', [0, 1]], ['add', [1, 0]], ['add', [1, 1]], ['count', [0, 0]], ['add', [1, 1]], ['count', [0, 0]]] }, 'Double one corner', 'The first query finds one square. Adding a second copy of the opposite corner doubles the next count.'],
    stages: [
      ['diagonals', 'Test opposite corners', 'Seek equal nonzero horizontal and vertical gaps. Look up the other corners and multiply their counts.'],
      ['vertical-side', 'Anchor a vertical side', 'Start with a point in the query column and try both horizontal directions. This changes the candidates examined while retaining a linear worst-case scan.']
    ]
  },
  'single-number': {
    baseline: 'Pick a value and search the rest of the array for its partner. If the unpaired value comes last, many searches revisit the same entries.',
    pattern: 'Pair cancellation',
    notice: 'All values except one appear exactly twice.',
    keep: 'XOR cancels equal pairs in any order, leaving the unpaired value.',
    pitfall: 'Comparing adjacent entries in the original order misses pairs that are separated.',
    edge: [{ nums: [5, 0, -3, 5, -3] }, 'Zero survives', 'The repeated positive and negative values cancel. The remaining zero is a real answer.'],
    stages: [
      ['reference-brute-force', 'Count one candidate repeatedly', 'Scan the whole array for each candidate until a singleton appears. Repeated scans can take quadratic time.'],
      ['counts', 'Collect all frequencies', 'Count every value in a single pass and look for frequency one. The map grows with the number of distinct values.'],
      ['xor', 'Cancel the pairs', 'Fold each value into one XOR accumulator. Every pair disappears without a frequency map.']
    ]
  },
  'number-of-1-bits': {
    baseline: 'Check all 32 positions and tally the ones. Even a number with a single set bit needs 31 checks that add nothing.',
    pattern: 'Clear the lowest bit',
    notice: 'Subtracting one flips the lowest set bit and all zeros beneath it.',
    keep: 'AND with the previous integer removes exactly one set bit.',
    pitfall: 'Counting every shift counts zero positions as well as set bits.',
    edge: [{ n: 129 }, 'Two distant lights', 'The binary value 10000001 has two set bits. Watch 129 become 128 and then zero.'],
    stages: [
      ['scan-32', 'Inspect each position', 'Shift each of the 32 bit positions into view and count its low bit. Sparse words still require every check.'],
      ['clear-lowest', 'Remove one light', 'Replace n with n AND (n − 1) until it becomes zero. Each round corresponds to one set bit.']
    ]
  },
  'counting-bits': {
    baseline: 'Count the ones separately for every number up to the limit. For example, binary 1100 and 1101 make you count the prefix 110 twice.',
    pattern: 'Reuse a smaller count',
    notice: 'Consecutive even and odd integers in a pair share all bits except the last.',
    keep: 'The count for i equals the count for floor(i / 2) plus the lowest bit of i.',
    pitfall: 'Adding one to the previous count fails when a carry clears several trailing ones.',
    edge: [{ n: 8 }, 'Cross a power of two', 'Seven has three set bits, but eight has only one. Watch the entry for 8 reuse the count for 4.'],
    stages: [
      ['independent', 'Clear each number separately', 'Start a fresh bit count for every value. Binary prefixes shared by many numbers are counted repeatedly.'],
      ['half-dp', 'Look up the half', 'Shift away one bit and use the already computed count for the smaller number. Each output now needs one lookup and one addition.']
    ]
  },
  'reverse-bits': {
    baseline: 'Write all 32 bits as text, reverse the characters and convert back. This needs a temporary string even though the answer fits in one word.',
    pattern: 'Fixed-width reversal',
    notice: 'All 32 positions matter, including zeros before the first set bit.',
    keep: 'A bit at position i moves to position 31 − i.',
    pitfall: 'Reversing just the visible digits of a short binary representation drops the required padding.',
    edge: [{ n: 1 }, 'Move the lone bit', 'The low bit becomes the high bit. The unsigned result is 2147483648 after all 32 positions are reversed.'],
    stages: [
      ['string', 'Pad and reverse', 'Write all 32 symbols before reversing the order. This exposes the padding but requires a text buffer.'],
      ['shift', 'Transfer one bit', 'Move the lowest remaining bit into the growing result exactly 32 times. No character buffer is needed.'],
      ['reference-bit-manipulation-optimal', 'Swap neighboring blocks', 'Use masks to exchange blocks of 1, 2, 4, 8 and 16 bits. Five fixed stages trade simpler shifts for carefully chosen masks.']
    ]
  },
  'missing-number': {
    baseline: 'Test each number from zero through n by searching the list for it. If n is missing, every earlier search also has to run.',
    pattern: 'Cancel a complete range',
    notice: 'An array of n entries contains all but one of the n + 1 values from zero through n.',
    keep: 'Include n among the expected values even though the last array index is n − 1.',
    pitfall: 'Looking only for a mismatched sorted index misses the case where every index matches and the final value is absent.',
    edge: [{ nums: [2, 0, 1] }, 'The upper endpoint is missing', 'After sorting, all three entries match their indices. Watch 3 remain as the unmatched expected value.'],
    stages: [
      ['reference-sorting', 'Compare sorted positions', 'Sort the values and find the first index mismatch. If every index matches, the missing number is n.'],
      ['sum', 'Subtract the observed total', 'Start with the arithmetic sum through n and subtract each entry. A single pass replaces sorting.'],
      ['xor', 'Pair values with indices', 'XOR n, the indices and the entries. Matched values cancel in one pass without forming a potentially large sum.']
    ]
  },
  'sum-of-two-integers': {
    baseline: 'Move the first number toward the sum one unit at a time with bitwise increments or decrements. Adding 1,000 takes 1,000 such moves.',
    pattern: 'Carry propagation in binary',
    notice: 'Two set bits in one column create a carry into the next column.',
    keep: 'XOR gives the partial sum. Shift the common set bits left to form the next carry.',
    pitfall: 'XOR alone drops every carry, so even 1 plus 1 would return zero.',
    edge: [{ a: 7, b: 1 }, 'A ripple of carries', 'The low three bits of 7 are set. Follow the carry through all three columns until the result becomes 8.'],
    stages: [
      ['reference-brute-force', 'Move one unit repeatedly', 'Apply bit-level increments or decrements one at a time. The work grows with the magnitude of the second operand.'],
      ['full-adder', 'Add one column', 'Combine both input bits with the incoming carry. Each of the 32 columns now needs only one visit.'],
      ['xor-carry', 'Separate sum and carry', 'Compute all carry-free bits together, then repeat with the shifted carries. Stop early when no carry remains.']
    ]
  },
  'reverse-integer': {
    baseline: 'Reverse the digits of the magnitude as text and restore the sign. The reversed value can exceed the signed 32-bit range even when the input fits.',
    pattern: 'Decimal digit transfer',
    notice: 'The final digit of the magnitude becomes the next digit appended to the reversed number.',
    keep: 'Preserve the sign and accept the reversed value only within the signed 32-bit range.',
    pitfall: 'A valid input can reverse into an integer too large to return.',
    edge: [{ x: 1534236469 }, 'Overflow on reversal', 'The reversed magnitude 9646324351 exceeds the positive limit. Watch the final answer become zero.'],
    stages: [
      ['string', 'Reverse decimal text', 'Reverse the magnitude as characters, restore the sign and check the range. This creates a character buffer.'],
      ['digits', 'Pop and append digits', 'Extract the last digit with a remainder and append it to a numeric accumulator. The digit count still sets the work, but storage stays constant.']
    ]
  }
};
