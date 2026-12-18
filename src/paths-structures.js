// Each path orders existing approaches for a first reading. Its edge example
// is ordinary problem input and can be replayed with any approach.
export const paths = {
  'invert-binary-tree': {
    baseline: 'Swap the left and right children of each node. Even the deepest branch can have a lone child that must move to the opposite side.',
    pattern: 'Mirror a tree',
    notice: 'A mirror image reverses every fork, even far below the root.',
    keep: 'Swap both child references once at every node.',
    pitfall: 'Swapping only the root moves whole branches across but leaves their interiors facing the old way.',
    edge: [{ tree: [1, 2, null, 3] }, 'One-sided chain', 'Watch both left links become right links. Empty child positions move too.'],
    stages: [
      ['recursive', 'Mirror each branch', 'Exchange the two children, then repeat on each subtree. The call stack follows the tree height.'],
      ['queue', 'Swap by level', 'Queue both children after each swap. This avoids deep recursion but holds the current frontier.']
    ]
  },
  'maximum-depth-of-binary-tree': {
    baseline: 'Write down every path from the root to a leaf and count the nodes on the longest one. Paths to nearby leaves copy the same ancestors.',
    pattern: 'Measure tree height',
    notice: 'The deepest leaf determines the depth, even when every level is narrow.',
    keep: 'An empty branch contributes zero. Each node adds one to the greater child height.',
    pitfall: 'Counting edges loses the root level, so a single node would have depth zero.',
    edge: [{ tree: [1, null, 2, 3, null, null, 4] }, 'Zigzag chain', 'The path turns twice and still spans four levels. Watch each node add exactly one.'],
    stages: [
      ['bfs', 'Count complete levels', 'Process one queue layer at a time. Its width affects memory but contributes just one level.'],
      ['dfs', 'Return the taller height', 'Compare the two child answers on return. Only the current ancestor chain needs stack space.']
    ]
  },
  'diameter-of-binary-tree': {
    baseline: 'Try each node as the highest point of a path and measure its left and right arms. On a chain, each new measurement repeats most of the last one.',
    pattern: 'Postorder aggregation',
    notice: 'Several possible turning points need heights from the same branches.',
    keep: 'A path can join two arms locally but can extend only one arm to its parent.',
    pitfall: 'Checking only the root misses a longer path entirely inside one child subtree.',
    edge: [{ tree: [1, 2, null, 3, 4, 5, null, null, 6] }, 'Turn below the root', 'The four edges from 5 to 6 meet at 2. The longest path through 1 has only three edges.'],
    stages: [
      ['recompute', 'Measure both arms', 'Treat every node as a center. Measuring child heights again at each ancestor repeats work on tall trees.'],
      ['postorder', 'Reuse child heights', 'Add child heights to test the local diameter, then pass up the taller height plus one. Each node reports once.']
    ]
  },
  'balanced-binary-tree': {
    baseline: 'At every node, count the levels below each child and compare the counts. The same branch can get measured once for every ancestor above it.',
    pattern: 'Postorder failure propagation',
    notice: 'Balance must hold at every node along both branches.',
    keep: 'A subtree can report its height or signal that it already failed.',
    pitfall: 'Similar heights at the root can hide an unbalanced branch below it.',
    edge: [{ tree: [1, 2, 3, 4, null, 5, null, 6] }, 'Hidden imbalance', 'The root heights differ by one. At node 2 the difference is two, so the whole tree fails.'],
    stages: [
      ['heights', 'Check heights independently', 'Measure both sides at each node. Descendants can be visited repeatedly to answer these checks.'],
      ['sentinel', 'Pass failure upward', 'Return −1 for an unbalanced branch. A parent can propagate failure without measuring that branch again.']
    ]
  },
  'same-tree': {
    baseline: 'Write both trees in traversal order, including a mark for every missing child. Building both lists takes a full pass even if the roots differ.',
    pattern: 'Paired tree traversal',
    notice: 'Each value has a precise position determined by its path from the root.',
    keep: 'Compare left with left and right with right. Two missing nodes match.',
    pitfall: 'A list of values alone loses the side of a missing child.',
    edge: [{ p: [8, 3, 9, null, 4], q: [8, 3, 9, 4] }, 'Same values, different sides', 'The two 4s have the same parent value. Compare their positions under 3 to find the mismatch.'],
    stages: [
      ['recursive', 'Compare paired branches', 'Check one pair for shape and value, then descend into corresponding children. A mismatch ends the comparison.'],
      ['queue', 'Queue matching positions', 'Inspect pairs level by level. The queue handles tall trees without recursive calls and grows with width.']
    ]
  },
  'subtree-of-another-tree': {
    baseline: 'Place the smaller tree over each possible starting node and compare branch by branch. Repeated values can hide a mismatch until the last leaf.',
    pattern: 'Structural matching',
    notice: 'Repeated values can make many nodes look like the start of the same subtree.',
    keep: 'A subtree match includes every descendant and every missing child.',
    pitfall: 'Matching a root and a few children accepts a branch with extra descendants.',
    edge: [{ root: [4, 4, 4, 1, 2, 1, 2, 9], subRoot: [4, 1, 2] }, 'Two possible roots', 'The left 4 has an extra 9 below it. Keep looking until the right 4 matches exactly.'],
    stages: [
      ['compare', 'Try each root', 'Start an equality check at each candidate. Similar branches can force many long comparisons.'],
      ['signatures', 'Give shapes shared IDs', 'Assign one ID to each distinct combination of value and child IDs. Equal subtrees then share an ID without another full comparison.'],
      ['kmp', 'Match traversal tokens', 'Include empty children in preorder and use the KMP prefix table to reuse partial matches across the token stream.']
    ]
  },
  'lowest-common-ancestor-of-a-binary-search-tree': {
    baseline: 'Trace both routes from the root and circle the last node they share. You walk the shared stretch twice and store both routes.',
    pattern: 'BST search paths',
    notice: 'Both targets follow the same search path until they split or one reaches its destination.',
    keep: 'Descend only while both targets lie strictly on the same side.',
    pitfall: 'Requiring the targets to occupy opposite branches skips an ancestor that is itself a target.',
    edge: [{ tree: [8, 3, 10, 1, 6, null, 14, null, null, 4, 7], p: 3, q: 7 }, 'One target is above', 'Both searches turn left at 8. Stop at 3 because its own subtree contains 7.'],
    stages: [
      ['paths', 'Compare the paths', 'Record the two root-to-target paths. Their last shared node is the lowest common ancestor.'],
      ['split', 'Stop at the split', 'Use the BST comparisons to walk their shared path once. Keeping only the current node replaces both path lists.']
    ]
  },
  'binary-tree-level-order-traversal': {
    baseline: 'Collect all nodes at depth zero, then depth one, and so on. On a chain of 100 nodes, starting from the root each time takes 5,050 visits.',
    pattern: 'Group nodes by depth',
    notice: 'A node and the children queued while processing it belong to different rows.',
    keep: 'Finish a level before starting the next, preserving left-to-right order.',
    pitfall: 'Draining a growing queue into a single row mixes children with their parents.',
    edge: [{ tree: [1, 2, 3, null, 4, 5] }, 'Gaps inside a level', 'Nodes 4 and 5 have different parents but the same depth. They belong together in the third row.'],
    stages: [
      ['dfs', 'File values by depth', 'Visit left branches first and append each value to its depth bucket. The traversal can return to an earlier row.'],
      ['bfs', 'Freeze each layer', 'Read the queue size once per row. The children added during that many removals form the next row.']
    ]
  },
  'binary-tree-right-side-view': {
    baseline: 'Draw each row from left to right and keep its last value. A wide row needs room for many nodes even though only one is visible.',
    pattern: 'Rightmost node per depth',
    notice: 'A deeper branch on the left can appear below a short branch on the right.',
    keep: 'Choose exactly one node per depth, giving the rightmost node priority.',
    pitfall: 'Following only right links misses all levels below the end of that chain.',
    edge: [{ tree: [1, 2, 3, null, 5, null, null, 6] }, 'The left branch reappears', 'Node 3 hides 2 but leaves 5 and 6 visible. The view is [1, 3, 5, 6].'],
    stages: [
      ['bfs', 'Take each last value', 'Process a layer from left to right. Its last value faces the viewer.'],
      ['right-first', 'Visit the right first', 'Explore right children before left ones. The first visit to a new depth supplies the answer with height-based stack space.']
    ]
  },
  'count-good-nodes-in-binary-tree': {
    baseline: 'For each node, look back at every ancestor for a larger value. On a rising chain, each new node checks the whole chain above it.',
    pattern: 'Path maximum',
    notice: 'A large value in one branch has no influence on its sibling.',
    keep: 'Compare each node with the largest value on its own path. Equality qualifies.',
    pitfall: 'A global maximum lets a large node disqualify nodes on unrelated paths.',
    edge: [{ tree: [3, 9, 3, null, null, 2, 4] }, 'Ties across branches', 'The right 3 ties the root and 4 beats it. Neither inherits the 9 from the left. Four nodes qualify.'],
    stages: [
      ['bfs', 'Queue path maxima', 'Pair each waiting node with its inherited maximum. Sibling branches carry independent records across a wide level.'],
      ['dfs', 'Pass the maximum down', 'Pass one updated maximum into each call. Returning restores the parent context automatically.']
    ]
  },
  'validate-binary-search-tree': {
    baseline: 'Compare a node with every value on its left and every value on its right. Repeating this at each node makes a long chain especially expensive.',
    pattern: 'Inherited search bounds',
    notice: 'A node must respect every earlier turn on its path.',
    keep: 'A left turn sets a strict upper bound. A right turn sets a strict lower bound.',
    pitfall: 'Checking only a parent and its two children overlooks violations of a grandparent constraint.',
    edge: [{ tree: [10, 5, 15, null, null, 6, 20] }, 'A grandparent violation', 'The 6 belongs left of 15 but violates the lower bound of 10 inherited from the root.'],
    stages: [
      ['all-descendants', 'Inspect every descendant', 'Compare each root with its entire left and right branches. Long chains repeat comparisons at many ancestors.'],
      ['bounds', 'Carry a valid interval', 'Narrow two bounds on each descent. Each node checks its full ancestry with just two comparisons.'],
      ['inorder', 'Check increasing order', 'Visit left, node, then right. A value no greater than its predecessor breaks the strict BST order.']
    ]
  },
  'kth-smallest-element-in-a-bst': {
    baseline: 'Put every value into a list, sort it and count to k. Even finding the smallest value this way requires sorting the entire list.',
    pattern: 'Ordered traversal and rank',
    notice: 'The tree already encodes a sorted order.',
    keep: 'Count a node after its left subtree and before its right subtree.',
    pitfall: 'Selecting the kth node seen in preorder puts a parent ahead of smaller descendants.',
    edge: [{ tree: [5, 2, 8, 1, 4, 7, 9, null, null, 3], k: 3 }, 'Rank inside a branch', 'The first three inorder visits are 1, 2 and 3. Selection can end before visiting the root.'],
    stages: [
      ['sort-values', 'Sort all values', 'Collect every value and sort to expose the desired rank. This ignores the ordering already in the tree.'],
      ['collect', 'Read inorder once', 'Inorder produces sorted values directly. The full list still takes space for every node.'],
      ['stack', 'Stop at rank k', 'Store unfinished ancestors and count nodes as they leave the stack. Stop as soon as the kth value appears.']
    ]
  },
  'construct-binary-tree-from-preorder-and-inorder-traversal': {
    baseline: 'Take the first preorder value as the root and cut the inorder list around it. On a one-sided tree, each cut copies almost the entire list.',
    pattern: 'Paired traversal boundaries',
    notice: 'Preorder identifies the next root. Its inorder position separates the two branches.',
    keep: 'Consume the left subtree before the right, respecting each inorder boundary.',
    pitfall: 'Splitting the traversals into equal halves assumes the two subtrees have equal size.',
    edge: [{ preorder: [4, 2, 3, 6], inorder: [2, 3, 4, 6] }, 'Unequal sides', 'Two values belong left of 4. The inorder boundary at 2 places 3 on its right.'],
    stages: [
      ['slice-build', 'Split traversal lists', 'Find the root in inorder and copy the corresponding slices. Repeated scans and copies grow expensive on a chain.'],
      ['ranges', 'Index the boundaries', 'Look up each inorder position in a map and pass index ranges. This removes repeated searching and slicing.'],
      ['stop-value', 'Advance two cursors', 'Let an ancestor value signal the end of a subtree in inorder. Both cursors move forward without a position map.']
    ]
  },
  'binary-tree-maximum-path-sum': {
    baseline: 'Pick each possible start and add up the values along every path from it. Doubling the length of a chain roughly quadruples the number of paths to try.',
    pattern: 'Postorder path gains',
    notice: 'A complete path can bend at one node. An upward extension has room for only one child branch.',
    keep: 'Drop negative child gains but always include the current node in a candidate path.',
    pitfall: 'Starting the answer at zero silently accepts an empty path when every value is negative.',
    edge: [{ tree: [-8, -2, -5, -3] }, 'All negative', 'Every extension makes the path worse. The best path consists of the single node −2.'],
    stages: [
      ['all-starts', 'Try every starting node', 'Walk outward from each endpoint and record the path sums. Many paths repeat the same segments.'],
      ['gains', 'Return one useful gain', 'Test both positive arms together at their shared node. Return the stronger arm plus that node so each branch is measured once.']
    ]
  },
  'serialize-and-deserialize-binary-tree': {
    baseline: 'Record each level in order and leave a marker for every missing child of a real node. Without those gaps, a lone left child and a lone right child look identical.',
    pattern: 'Reversible tree encoding',
    notice: 'The decoder must recover where each branch ends as well as the values.',
    keep: 'An explicit empty-child marker preserves a missing position between real nodes.',
    pitfall: 'Dropping internal nulls can turn a right child into a left child during decoding.',
    edge: [{ tree: [5, null, 5, 5] }, 'Repeated values and gaps', 'The root has only a right child, which has only a left child. Watch the null markers preserve both turns.'],
    stages: [
      ['bfs-json', 'Encode by level', 'Write child positions in queue order. The decoder assigns them to waiting parents in that same order.'],
      ['preorder', 'Encode complete branches', 'Write a root and its two subtrees recursively. A null token ends one branch so decoding can resume at its sibling.']
    ]
  },
  'subsets': {
    baseline: 'Give each number an on or off switch and try every setting. Each extra number doubles the number of answers you must produce.',
    pattern: 'Independent binary choices',
    notice: 'Each item can join a subset or stay out, regardless of earlier choices.',
    keep: 'After deciding on every item, the current selection is one complete subset.',
    pitfall: 'Saving only nonempty paths loses the valid subset formed by skipping every item.',
    edge: [{ nums: [0] }, 'Zero or nothing', 'The empty selection and [0] are different subsets even though their sums agree.'],
    stages: [
      ['mask', 'Read each bit mask', 'Give each number one bit. Scan the bits of every mask to recover the selected values.'],
      ['dfs', 'Include or skip', 'Branch on one value at a time and undo each inclusion. The working path stores only the current selection.'],
      ['doubling', 'Double the collection', 'Extend a copy of every existing subset with the next value. This builds the full output directly without recursion.']
    ]
  },
  'subsets-ii': {
    baseline: 'Try every choice of positions and remove repeated subsets afterward. Ten identical numbers yield 1,024 choices but only 11 distinct subsets.',
    pattern: 'Duplicate-aware backtracking',
    notice: 'Choosing different copies of an equal value can produce identical subsets.',
    keep: 'Skip repeated choices at the same depth while allowing another copy deeper in the path.',
    pitfall: 'Removing duplicate inputs up front makes valid repeated selections impossible.',
    edge: [{ nums: [2, 2, 2] }, 'Three equal copies', 'Eight index selections collapse to four answers, one for each possible count of 2.'],
    stages: [
      ['dedup-masks', 'Filter repeated results', 'Generate all index masks and store distinct value sequences. Duplicate branches still cost time.'],
      ['skip', 'Skip equal siblings', 'Sort the values and try only the first equal choice at a given depth. This avoids building duplicate branches.'],
      ['counts', 'Choose a multiplicity', 'Group equal values and choose how many copies to take. One decision replaces several equivalent index choices.']
    ]
  },
  'combination-sum': {
    baseline: 'List how many copies of each number could fit the target on its own, then try every mix of those counts. Most mixes can exceed the target before you reach the last number.',
    pattern: 'Unbounded combination search',
    notice: 'A chosen value remains available, and changing the order adds no new answer.',
    keep: 'Reuse the current index or advance. Never go back to an earlier candidate.',
    pitfall: 'Advancing after every choice rules out answers that need the same value more than once.',
    edge: [{ candidates: [2, 5], target: 6 }, 'One candidate three times', 'Choosing 5 leaves an impossible remainder. Keep 2 available until [2, 2, 2] reaches the target.'],
    stages: [
      ['include-skip', 'Take or move on', 'Take a candidate and reduce the remainder, or skip it for good. The two branches separate reuse from exclusion.'],
      ['reuse', 'Loop over feasible choices', 'Try sorted candidates from the current index. Once a value exceeds the remainder, the rest of that loop can stop.'],
      ['dp', 'Extend smaller totals', 'Process one candidate at a time and build sums upward. This reuses earlier combinations but stores lists for intermediate totals.']
    ]
  },
  'combination-sum-ii': {
    baseline: 'Choose or skip each occurrence, then keep unique combinations that hit the target. Two equal numbers in different positions can produce the same answer.',
    pattern: 'Bounded combination search',
    notice: 'Equal values may appear several times, but each input position can be used only once.',
    keep: 'Advance beyond a chosen index and skip equal alternatives only within that decision.',
    pitfall: 'Reusing the chosen index can invent more copies than the input supplies.',
    edge: [{ candidates: [1, 1, 2, 3], target: 4 }, 'Exactly two ones', 'Keep [1, 1, 2] and one copy of [1, 3]. There is only one 2, so [2, 2] is impossible.'],
    stages: [
      ['all-occurrences', 'Enumerate occurrence subsets', 'Test every set of positions and deduplicate matching sequences. Equal values create redundant work.'],
      ['skip', 'Advance past each choice', 'Sort and skip duplicate siblings before descending. Moving to the next index prevents reuse.'],
      ['groups', 'Bound each quantity', 'For each distinct value, try counts up to its available supply and the remaining target. Repeated values share one decision.']
    ]
  },
  'permutations': {
    baseline: 'Slip each new number into every gap of every arrangement so far. Six distinct numbers already give 720 arrangements to write out.',
    pattern: 'Build an ordered prefix',
    notice: 'Exchanging two positions creates a new ordering of the same items.',
    keep: 'Fill each position with one unused item and restore the choice before trying the next.',
    pitfall: 'Only moving forward through input indices generates combinations and misses reversed orders.',
    edge: [{ nums: [0, -1, 2] }, 'Every value can lead', 'Each value starts two of the six orderings. Watch the first slot reset after its two endings.'],
    stages: [
      ['insert', 'Insert at every position', 'Place each new value into all positions of the previous permutations. This keeps an entire intermediate collection.'],
      ['used', 'Reserve unused indices', 'Build one path and mark chosen indices. Undo each mark when returning so a sibling can use that item.'],
      ['swap-prefix', 'Swap into the prefix', 'Swap a remaining item into the next slot, recurse and swap back. The suffix itself tracks what remains available.']
    ]
  },
  'word-search': {
    baseline: 'Start at every matching letter and copy the trail at each fork so a cell cannot be reused. Long trails make each copy more expensive.',
    pattern: 'Path-local backtracking',
    notice: 'A cell used on one attempt can be essential to a later attempt.',
    keep: 'Reserve each matching cell for its current path and release it when the search returns.',
    pitfall: 'Ignoring visited cells lets a word bounce between two letters and reuse a tile.',
    edge: [{ board: [['A', 'B', 'X', 'A']], word: 'ABA' }, 'Enough letters, no route', 'Both As exist but only one touches B. Returning to the starting A would reuse a cell.'],
    stages: [
      ['stack', 'Copy each path', 'Give every pending branch a separate visited set. Branches stay independent at the cost of copying path history.'],
      ['dfs', 'Mark and undo', 'Share one active path across recursive calls. Removing a cell on return keeps other attempts available.'],
      ['inplace', 'Prune before exploring', 'Reject impossible letter counts first. Temporarily mark matched board cells and restore them on return.']
    ]
  },
  'palindrome-partitioning': {
    baseline: 'Try every way of placing cuts and check whether each piece reads the same backward. Different cuts farther right can make you check the same first piece many times.',
    pattern: 'Backtrack over valid cuts',
    notice: 'Several different prefixes can be palindromes at the same starting position.',
    keep: 'Every completed piece must read identically in both directions.',
    pitfall: 'Taking only the longest palindromic prefix skips valid partitions that start with shorter pieces.',
    edge: [{ s: 'abba' }, 'Nested palindromes', 'Keep the whole word, split out bb, or use four single letters. All three partitions are valid.'],
    stages: [
      ['check', 'Test each prefix', 'Compare the ends of every candidate piece before cutting. Different paths can recheck the same substring.'],
      ['table', 'Reuse palindrome checks', 'Precompute whether each interval is a palindrome using its inner interval. Each cut then takes one lookup, at the cost of a table.']
    ]
  },
  'letter-combinations-of-a-phone-number': {
    baseline: 'Write all letters for the first digit, then expand every partial string for the next digit. Each 7 or 9 multiplies the list by four.',
    pattern: 'Cartesian product',
    notice: 'Every digit contributes exactly one letter to each completed string.',
    keep: 'At position i choose only letters printed on digit i.',
    pitfall: 'Assuming three letters per key loses the fourth choice on both 7 and 9.',
    edge: [{ digits: '79' }, 'Two four-letter keys', 'Each of p, q, r and s pairs with four endings. Watch the count grow from four to sixteen.'],
    stages: [
      ['product', 'Expand every prefix', 'Extend each current string by every letter of the next key. Keep the entire new layer for the following digit.'],
      ['dfs', 'Follow one spelling', 'Finish a string before trying its siblings. Only one partial spelling and the call stack are needed alongside the output.']
    ]
  },
  'n-queens': {
    baseline: 'Place one queen in each row and test the completed board for attacks. If the first two queens share a diagonal, every choice for the later rows is wasted.',
    pattern: 'Backtracking with constraints',
    notice: 'Placing one queen per row leaves columns and two diagonal directions to check.',
    keep: 'A queen blocks its column, its row minus column and its row plus column.',
    pitfall: 'Distinct columns alone allow queens to attack along a diagonal.',
    edge: [{ n: 3 }, 'No valid third row', 'Follow the branches that reach two queens. Every remaining third-row square is attacked, so no board survives.'],
    stages: [
      ['scan-board', 'Inspect earlier queens', 'Compare each candidate square with the queens already placed. A deeper row has more earlier positions to inspect.'],
      ['sets', 'Track three conflict sets', 'Record occupied columns and diagonal IDs. Check membership before placing, then remove all three entries on return.'],
      ['bits', 'Shift the attack masks', 'Encode attacks as bits and shift the diagonal masks for the next row. Bit operations expose the free columns together.']
    ]
  },
  'implement-trie-prefix-tree': {
    baseline: 'Store whole words and scan them for a requested prefix. A prefix that matches nothing makes you check the entire dictionary.',
    pattern: 'Shared prefix paths',
    notice: 'A prefix can exist before anyone inserts it as a complete word.',
    keep: 'Reaching a node proves a prefix. A terminal flag proves a whole word.',
    pitfall: 'Treating every reachable prefix as a word makes exact searches accept unfinished words.',
    edge: [{ operations: [['insert', 'cart'], ['startsWith', 'car'], ['search', 'car'], ['insert', 'car'], ['search', 'car'], ['search', 'cart']] }, 'A prefix becomes a word', 'The path to car already exists. Inserting car changes its terminal flag while preserving cart.'],
    stages: [
      ['set', 'Scan complete words', 'Store words in a set for exact matches. A prefix query may inspect every stored word.'],
      ['trie', 'Share a character path', 'Follow one edge per letter and mark word endings. Prefix queries now depend on the prefix length.'],
      ['array-trie', 'Index the alphabet', 'Use a fixed child slot per lowercase letter. Direct indexing reserves space even for missing edges.']
    ]
  },
  'design-add-and-search-words-data-structure': {
    baseline: 'Compare each stored word against the pattern, letting each dot match one letter. A mismatch at the last letter can force a full scan of many words.',
    pattern: 'Wildcard trie search',
    notice: 'A dot consumes exactly one character, and several choices may fit the same position.',
    keep: 'Branch only at a dot and require a complete word when the pattern ends.',
    pitfall: 'Accepting the first matching prefix ignores extra letters at the end of a stored word.',
    edge: [{ operations: [['addWord', 'cat'], ['addWord', 'car'], ['search', 'c.'], ['search', 'c.r'], ['search', 'c..t']] }, 'One dot, one letter', 'Only c.r matches. The shorter pattern ends too soon and the longer one needs a fourth letter.'],
    stages: [
      ['length-buckets', 'Filter by word length', 'Compare the pattern with words of the same length. Many candidates may still repeat the same prefix checks.'],
      ['trie', 'Branch at dots', 'Follow a single edge for each literal and try available children at a wildcard. Shared prefixes reduce repeated work, but many dots still branch widely.']
    ]
  },
  'word-search-ii': {
    baseline: 'Search the board separately for each word. Looking for CAT and CAR this way retraces every promising C to A step.',
    pattern: 'Trie-guided board search',
    notice: 'A single board path can advance several words with the same beginning.',
    keep: 'Report a word at its terminal node and continue while longer words remain below it.',
    pitfall: 'Stopping at the first complete word discards longer words with that prefix.',
    edge: [{ board: [['c', 'a'], ['r', 't']], words: ['ca', 'cat', 'cat', 'car'] }, 'One word inside another', 'Continue from ca to cat and report it once. The diagonal step from a to r cannot complete car.'],
    stages: [
      ['each-word', 'Search word by word', 'Restart the board search for each word. Shared beginnings cause the same paths to be walked repeatedly.'],
      ['trie-dfs', 'Share prefix searches', 'Advance a trie pointer with each board step. A missing edge rules out every word below that prefix.'],
      ['pruned-trie', 'Remove exhausted branches', 'Clear discovered endings and unlink a branch only after its last word is found. Later starts avoid already exhausted paths.']
    ]
  },
  'kth-largest-element-in-a-stream': {
    baseline: 'Save every arrival and sort the entire history to find rank k. Even a tiny new value makes you revisit a ranking that barely changed.',
    pattern: 'Bounded min-heap',
    notice: 'A new value can only maintain or raise an existing kth-largest cutoff.',
    keep: 'Keep the largest k occurrences seen so far. Their smallest value is the cutoff.',
    pitfall: 'Reporting the heap minimum before k items arrive assigns a rank that does not exist yet.',
    edge: [{ k: 3, nums: [5], adds: [5, 1, 5, 2] }, 'Wait for rank three', 'Watch the answers change from null to 1 to 5. The last 2 leaves all three 5s in place.'],
    stages: [
      ['sorted', 'Reorder the stream', 'Sort every accumulated value after each arrival and read position k. Even low values remain in storage.'],
      ['bounded-heap', 'Guard the cutoff', 'Push each arrival and remove the minimum whenever the heap exceeds k. Updates now depend on k instead of the entire history.']
    ]
  },
  'last-stone-weight': {
    baseline: 'Line up the stones by weight, smash the heaviest two and sort again. Only one new stone can appear, yet you reorder the whole pile.',
    pattern: 'Repeated maximum extraction',
    notice: 'After each smash, the leftover stone can immediately become one of the two heaviest.',
    keep: 'Always draw the two current maxima. Return only a positive difference to the collection.',
    pitfall: 'Pairing stones once in descending order ignores where newly created stones belong.',
    edge: [{ stones: [10, 4, 3, 2] }, 'A heavy leftover', 'Smashing 10 and 4 creates 6. It must meet 3 before the final encounter with 2 leaves weight 1.'],
    stages: [
      ['sort', 'Sort after each smash', 'Sort the remaining weights to expose both maxima. Every smash rebuilds the full order.'],
      ['binary-insert', 'Reinsert the difference', 'Keep weights sorted and binary-search the insertion slot. Shifting items can still take linear time.'],
      ['heap', 'Extract two maxima', 'A max-heap exposes the heaviest stone after each removal and accepts the new difference in logarithmic time.']
    ]
  },
  'k-closest-points-to-origin': {
    baseline: 'Measure each distance to the origin and sort the points from near to far. Ordering the farthest points adds work even when you only need the closest few.',
    pattern: 'Top k by distance',
    notice: 'Squaring distances preserves their order and avoids square roots.',
    keep: 'Compare squared distance first, then x and y to resolve ties consistently.',
    pitfall: 'Using only distance makes the last selected point ambiguous when several points tie at the cutoff.',
    edge: [{ points: [[1, 0], [0, 1], [-1, 0], [0, -1]], k: 2 }, 'Four equal distances', 'All distances equal one. Compare x, then y, to select [−1, 0] and [0, −1].'],
    stages: [
      ['sort', 'Rank every point', 'Order all points by distance and coordinates. Only the first k ranks will be returned.'],
      ['heap', 'Evict the farthest', 'A max-heap retains k candidates. Compare against its farthest member and sort only the final selection.'],
      ['point-select', 'Partition around the cutoff', 'Partition a copy until the closest k occupy one side. This usually reduces selection work, though poor pivots can cause quadratic time.']
    ]
  },
  'kth-largest-element-in-an-array': {
    baseline: 'Sort from largest to smallest and read position k, counting ties separately. This settles the order of every other position too.',
    pattern: 'Order statistics',
    notice: 'Only one rank matters. Equal values occupy consecutive ranks.',
    keep: 'The kth largest value has ascending index n − k, counting every occurrence.',
    pitfall: 'Removing duplicates changes the requested rank whenever a repeated value comes before it.',
    edge: [{ nums: [9, 7, 7, 7, 2], k: 3 }, 'Inside a tie', 'The 7s occupy ranks two through four. A three-way partition can settle rank three anywhere inside that group.'],
    stages: [
      ['full-sort', 'Resolve all ranks', 'Sort the entire array and read the requested position. This also determines every unused rank.'],
      ['heap', 'Retain the largest k', 'Remove the smallest item when the heap grows beyond k. The remaining minimum gives the answer using k slots.'],
      ['quickselect', 'Discard irrelevant ranks', 'Partition into smaller, equal and larger values. Follow only the region containing the target for average linear selection.']
    ]
  },
  'task-scheduler': {
    baseline: 'Move the clock one tick at a time and check which tasks have cooled down. A long cooldown can leave you repeating the same checks through many idle ticks.',
    pattern: 'Cooldown scheduling',
    notice: 'The most frequent labels force gaps that other tasks may fill.',
    keep: 'Count both the required gaps and every label tied for the highest frequency.',
    pitfall: 'Counting only one final task underestimates the schedule when several labels tie for the maximum.',
    edge: [{ tasks: ['A', 'A', 'B', 'B'], n: 2 }, 'Two labels tie', 'A, B, idle, A, B takes five slots. The final A and B each need a place after the first gap.'],
    stages: [
      ['scan-ready', 'Check every slot', 'Inspect remaining counts and recent slots to identify a legal task. Idle time still costs repeated scans.'],
      ['simulate', 'Separate cooling tasks', 'Keep available work in a heap and delayed tasks in release order. Each choice considers only eligible labels.'],
      ['formula', 'Count forced gaps', 'Use one block of n + 1 slots for each gap between maximum-frequency copies, then add the tied labels. Take at least the total task count.']
    ]
  },
  'design-twitter': {
    baseline: 'Read all posts, keep those from the user and people they follow, then take the ten newest. Each refresh scans old posts buried far below the top ten.',
    pattern: 'Merge recent timelines',
    notice: 'The feed needs only ten visible posts, and each author already posts in time order.',
    keep: 'Visibility depends on current follows. Recency depends on posting time.',
    pitfall: 'Sorting tweet IDs as timestamps puts an older high ID ahead of a newer low ID.',
    edge: [{ operations: [['postTweet', 2, 90], ['postTweet', 1, 4], ['follow', 1, 2], ['getNewsFeed', 1], ['unfollow', 1, 2], ['getNewsFeed', 1]] }, 'Follow after posting', 'The first feed shows [4, 90] because 4 is newer. Removing the follow leaves only [4].'],
    stages: [
      ['scan', 'Filter all posts', 'Collect posts from visible authors and sort by time for every request. The scan grows with total history.'],
      ['merge', 'Merge author timelines', 'Start with each visible author’s latest tweet. After taking one, expose only that author’s previous tweet until ten are collected.'],
      ['bounded-authors', 'Limit feed candidates', 'Keep ten recent posts per timeline and consider the ten newest author heads. An older head already has ten posts ahead of it.']
    ]
  },
  'find-median-from-data-stream': {
    baseline: 'Keep the numbers in order and read the middle after each insertion. A new minimum shifts every value one place to the right.',
    pattern: 'Two balanced heaps',
    notice: 'A median depends on the boundary between two ordered halves.',
    keep: 'Every lower value must be at most every upper value, and the sizes can differ by at most one.',
    pitfall: 'Balancing only the sizes allows a large value to sit on the wrong side of the median.',
    edge: [{ nums: [10, 1, 2, 3] }, 'Large value arrives first', 'Watch 10 move away from the middle. The median changes from 5.5 after two items to 2 and then 2.5.'],
    stages: [
      ['ordered', 'Insert in sorted order', 'Binary search finds the position quickly, but inserting near the front shifts many later values.'],
      ['two-heaps', 'Balance the middle', 'A max-heap exposes the lower middle and a min-heap the upper middle. Rebalancing costs logarithmic time per arrival.']
    ]
  },
  'number-of-islands': {
    baseline: 'Find a patch of land, mark everything connected to it and count one island. Even after a huge island, you must check the remaining cells for isolated land.',
    pattern: 'Connected components on a grid',
    notice: 'One land region can occupy many rows and columns.',
    keep: 'Count a region once, then visit all its land neighbors through shared sides.',
    pitfall: 'Including diagonal moves merges islands that touch only at corners.',
    edge: [{ grid: [[1, 0, 1], [0, 1, 0], [1, 0, 1]] }, 'Corners only', 'The center touches four corners diagonally. Watch five separate islands begin.'],
    stages: [
      ['dfs', 'Flood one island', 'Start a stack at each unseen land cell. Marking neighbors prevents a later scan from counting the same region.'],
      ['land-dsu', 'Join land neighbors', 'Give every land cell a component and merge adjacent ones. The remaining roots count islands without a separate flood per region.']
    ]
  },
  'max-area-of-island': {
    baseline: 'Start at each land cell and count all the land reachable from it. On a solid grid, every start measures the very same island.',
    pattern: 'Component size aggregation',
    notice: 'A winding island can have more land than a compact one.',
    keep: 'Add one for each newly visited land cell and compare complete region sizes.',
    pitfall: 'The area of a bounding rectangle includes holes and water.',
    edge: [{ grid: [[1, 1, 1], [1, 0, 1], [1, 1, 1]] }, 'A hole in the island', 'The ring surrounds water. Eight distinct land cells count even though a walk can reach some from two directions.'],
    stages: [
      ['bfs', 'Count a flood', 'Grow one island by queue layers and count every cell removed. Reset the area before starting a new island.'],
      ['land-dsu', 'Merge component sizes', 'Join land cells and count membership by representative. Comparing component sizes avoids following the outline of the island.']
    ]
  },
  'pacific-atlantic-water-flow': {
    baseline: 'Release water at each cell and follow all level or downhill routes to the coasts. On a flat plateau, almost every search can cover the same ground.',
    pattern: 'Reverse reachability',
    notice: 'Many downhill paths reuse the same route to an ocean.',
    keep: 'Search inland from each ocean using equal or higher neighbors, then intersect the two reached sets.',
    pitfall: 'Requiring a strictly higher neighbor in reverse blocks valid paths across a flat plateau.',
    edge: [{ heights: [[2, 2, 2], [2, 2, 2], [2, 2, 2]] }, 'A flat plateau', 'Both searches spread across equal heights. Even the center reaches both oceans, giving all nine cells.'],
    stages: [
      ['each-cell', 'Follow water downhill', 'Start a fresh search at every cell to find reachable edges. Adjacent starts can repeat nearly the entire search.'],
      ['reverse', 'Search from both coasts', 'Reverse each legal step and start at all cells touching one ocean. Two traversals replace a separate search from every cell.']
    ]
  },
  'surrounded-regions': {
    baseline: 'Gather each connected patch of O cells and check whether any member touches the border. One thin escape route can save the whole patch, so hold off on flipping it.',
    pattern: 'Boundary flood fill',
    notice: 'An interior O can escape through a chain of other O cells.',
    keep: 'Protect every O connected to the boundary by shared sides. Flip only the rest.',
    pitfall: 'Flipping all interior cells destroys safe regions whose border connection is several steps away.',
    edge: [{ board: [['X', 'O', 'X', 'X'], ['X', 'O', 'X', 'X'], ['X', 'X', 'O', 'X'], ['X', 'X', 'X', 'X']] }, 'A blocked diagonal', 'The upper interior O connects directly to the border. Its diagonal neighbor has no legal escape and flips.'],
    stages: [
      ['regions', 'Classify each region', 'Gather one connected group and remember whether it touches a boundary. Decide only after seeing the whole group.'],
      ['border', 'Protect escape routes', 'Start at boundary cells and spread safety inward. One final scan captures every unprotected O.']
    ]
  },
  'rotting-oranges': {
    baseline: 'Draw a fresh grid after each minute so a newly rotten orange waits until the next round to spread. A long row makes you redraw many unchanged cells.',
    pattern: 'Simultaneous breadth-first spread',
    notice: 'All initially rotten oranges start spreading at the same time.',
    keep: 'Each queue layer represents one minute of movement from all active sources.',
    pitfall: 'Reading new infections during the same grid scan lets rot travel several steps in one minute.',
    edge: [{ grid: [[2, 1, 1, 1, 2]] }, 'Two fronts meet', 'The outer fresh oranges rot together after one minute. The center turns only after the second minute.'],
    stages: [
      ['rounds', 'Copy each minute', 'Read one grid and write the next. Copies preserve simultaneous updates but revisit unchanged cells every round.'],
      ['bfs', 'Queue newly rotten cells', 'Start with all rotten cells and process one frontier at a time. Each fresh cell enters the queue at most once.']
    ]
  },
  'walls-and-gates': {
    baseline: 'From each empty room, try every route to a gate without walking in circles. An open hall offers a huge number of detours even to a nearby gate.',
    pattern: 'Nearest-source distances',
    notice: 'Each empty room wants the nearest reachable gate, regardless of which gate is listed first.',
    keep: 'A breadth-first wave from all gates reaches each room at its shortest distance.',
    pitfall: 'Straight-line distance ignores walls and can assign a distance to an unreachable room.',
    edge: [{ rooms: [[0, 2147483647, -1, 2147483647], [2147483647, 0, -1, 2147483647]] }, 'Sealed rooms', 'The two reachable rooms get distance 1. Rooms across the wall keep their original empty-room value.'],
    stages: [
      ['room-backtracking', 'Explore simple routes', 'Try paths from a room without revisiting a cell on the current route. The number of possible detours can grow exponentially.'],
      ['per-room', 'Find each nearest gate', 'Search outward by distance from each room and stop at its first gate. Neighboring rooms still repeat searches.'],
      ['multi-bfs', 'Start at every gate', 'Queue all gates at distance zero. A room needs only its first arrival, so the searches share one traversal.']
    ]
  },
  'clone-graph': {
    baseline: 'Copy a node, then follow its links to copy its neighbors. A link back to the first node can make you copy it forever unless you remember the earlier copy.',
    pattern: 'Identity-preserving graph copy',
    notice: 'Several edges can point back to the same original node.',
    keep: 'Register each new clone before following edges, then reuse it for every later reference.',
    pitfall: 'Creating a fresh copy for each incoming edge duplicates shared neighbors and recurses forever around cycles.',
    edge: [{ adj: [[1, 2], [0, 2], [0, 1], []] }, 'Triangle and isolated vertex', 'Both routes to node 2 must use the same clone. The isolated node also needs a copy.'],
    stages: [
      ['dfs', 'Register before descending', 'Create a clone as soon as an original appears. A return edge can immediately reuse that object.'],
      ['bfs', 'Wire queued originals', 'Queue each newly discovered original once and append mapped neighbors in order. This avoids deep recursion while retaining the identity map.']
    ]
  },
  'course-schedule': {
    baseline: 'Keep scanning unfinished courses for one whose prerequisites are complete. If only one course becomes available each round, you repeatedly scan the entire list.',
    pattern: 'Directed cycle detection',
    notice: 'Having an available first course does not guarantee that every course can finish.',
    keep: 'A dependency cycle leaves some courses permanently waiting for one another.',
    pitfall: 'Inspecting only the component of the first course misses a cycle in a disconnected group.',
    edge: [{ numCourses: 4, prerequisites: [[1, 0], [2, 3], [3, 2]] }, 'A separate cycle', 'Courses 0 and 1 can finish. Courses 2 and 3 block each other, so the final answer is false.'],
    stages: [
      ['kahn', 'Release ready courses', 'Complete courses with zero remaining prerequisites and reduce each dependent count. Compare the number finished with the total.'],
      ['dfs', 'Track active dependencies', 'Mark nodes as unseen, active or finished. An edge back to an active ancestor exposes a cycle directly.']
    ]
  },
  'course-schedule-ii': {
    baseline: 'Write down every possible course order and cross out any that break a prerequisite. Just ten courses give more than three million orders to check.',
    pattern: 'Topological ordering',
    notice: 'A course can appear only after every required course has appeared.',
    keep: 'Release a course when its last prerequisite finishes. A cycle invalidates the entire order.',
    pitfall: 'Appending a dependent after its first prerequisite can place it ahead of another required course.',
    edge: [{ numCourses: 4, prerequisites: [[3, 0], [3, 1], [1, 2]] }, 'Two prerequisites converge', 'Course 3 waits for both 0 and 1, and 2 must precede 1. More than one valid order exists.'],
    stages: [
      ['kahn', 'Build from ready courses', 'Append each ready course and decrement its dependents. A partial order with no ready courses signals a cycle.'],
      ['prerequisite-dfs', 'Finish requirements first', 'Follow each course back to its prerequisites and append it on return. Completed requirements can be reused across branches.']
    ]
  },
  'redundant-connection': {
    baseline: 'Before drawing each edge, trace whether its endpoints are already connected. As the network grows, each new edge can send you back through most of it.',
    pattern: 'Incremental connectivity',
    notice: 'An edge is redundant when its endpoints already share a path.',
    keep: 'A successful merge joins separate groups. A failed merge identifies a cycle-closing edge.',
    pitfall: 'Two previously seen endpoints may still belong to separate components, so their edge can be necessary.',
    edge: [{ edges: [[1, 2], [3, 4], [2, 3], [1, 4]] }, 'Two groups meet', 'The edge [2, 3] connects separate groups. Only [1, 4] closes the cycle.'],
    stages: [
      ['path-search', 'Search before adding', 'Look for a path between the endpoints before inserting each edge. The search repeats as the graph grows.'],
      ['dsu', 'Compare component roots', 'Find each endpoint’s representative and join different roots. This maintains connectivity without repeating graph searches.']
    ]
  },
  'number-of-connected-components-in-an-undirected-graph': {
    baseline: 'Pick an unseen vertex and mark every vertex reachable from it as one group. Check every vertex for a fresh start, since even an isolated one counts.',
    pattern: 'Component counting',
    notice: 'Vertices can form a component even when no edge mentions them.',
    keep: 'Count every isolated vertex and merge groups only when an edge connects different components.',
    pitfall: 'Subtracting one for every edge counts a cycle-closing edge as a new connection.',
    edge: [{ n: 5, edges: [[0, 1], [1, 2], [2, 0]] }, 'Cycle plus two isolates', 'The triangle counts once. Vertices 3 and 4 stand alone, giving three components.'],
    stages: [
      ['dfs', 'Count traversal starts', 'Begin a search at every unseen vertex. One traversal marks its whole component before the next start.'],
      ['dsu', 'Count successful merges', 'Start with n groups and decrement only when two roots join. This can process edges without storing an adjacency list.']
    ]
  },
  'graph-valid-tree': {
    baseline: 'Try removing each edge and see whether its endpoints still connect. These repeated searches can expose a cycle, but you still need to check that the whole graph connects.',
    pattern: 'Tree connectivity and cycles',
    notice: 'A tree needs both a single connected component and freedom from cycles.',
    keep: 'For a nonempty undirected graph, connectivity together with n − 1 edges proves the tree property.',
    pitfall: 'Checking edge count alone accepts a cycle in one component and an isolated vertex in another.',
    edge: [{ n: 4, edges: [[0, 1], [1, 2], [2, 0]] }, 'Right count, wrong shape', 'There are exactly three edges for four nodes. The triangle still leaves vertex 3 unreachable.'],
    stages: [
      ['dfs-parent', 'Watch for return edges', 'Skip the edge used to enter each node. Another edge to a visited node reveals a cycle, and the final visited count checks connectivity.'],
      ['edges-connectivity', 'Check size and reachability', 'Reject an incorrect edge count first. With exactly n − 1 edges, reaching every node rules out a cycle.'],
      ['dsu', 'Reject repeated connections', 'An edge inside one component creates a cycle. Merge the other edges and verify a single component remains.']
    ]
  },
  'word-ladder': {
    baseline: 'Compare each pair of words and link those differing in exactly one letter. Doubling the dictionary roughly quadruples the number of pairs to check.',
    pattern: 'Shortest path through words',
    notice: 'Each permitted one-letter edit has the same cost.',
    keep: 'A breadth-first layer adds one word to the sequence. Include the starting word in the length.',
    pitfall: 'Insisting every change move closer to the target can eliminate the only available route.',
    edge: [{ beginWord: 'aaa', endWord: 'abb', wordList: ['caa', 'cab', 'cbb', 'abb'] }, 'Move away first', 'The only first edit changes a correct letter. Follow aaa → caa → cab → cbb → abb and count five words.'],
    stages: [
      ['explicit-word-graph', 'Connect every word pair', 'Compare all pairs for a single differing letter, then search the resulting graph by layers. The graph can require many comparisons.'],
      ['mutate-letters', 'Generate possible neighbors', 'Change one position at a time and test dictionary membership. This avoids constructing all pairwise edges.'],
      ['wildcard-buckets', 'Index missing positions', 'Group words with the same one-letter hole. A search can retrieve matching neighbors directly in exchange for a larger index.']
    ]
  },
  'reconstruct-itinerary': {
    baseline: 'Try the alphabetically earliest unused ticket and back up if it strands you. A busy airport can force many different ticket orders before one uses every flight.',
    pattern: 'Lexical Eulerian trail',
    notice: 'A small destination may be a dead end that belongs at the very end of the itinerary.',
    keep: 'Use each ticket once and place an airport in reverse route order only after exhausting its departures.',
    pitfall: 'Committing to the smallest next airport immediately can leave unused tickets behind.',
    edge: [{ start: 'JFK', tickets: [['JFK', 'ATL'], ['JFK', 'SFO'], ['SFO', 'JFK']] }, 'The first choice is last', 'ATL has no outgoing ticket. The complete route needs the SFO round trip before the final flight to ATL.'],
    stages: [
      ['backtrack', 'Try routes in order', 'Choose the smallest unused destination and undo dead ends. Many possible ticket orders may need testing.'],
      ['hierholzer', 'Build the route backward', 'Consume outgoing tickets in lexical order and append an airport when it runs out. Reverse the finished list to combine detours without retrying ticket orders.']
    ]
  },
  'min-cost-to-connect-all-points': {
    baseline: 'Price every pair of points and sort the possible links by cost. A thousand points already produce nearly half a million prices to store.',
    pattern: 'Minimum spanning tree',
    notice: 'A cheap edge helps only when it connects previously separate groups.',
    keep: 'Add a cheapest safe connection without forming a cycle, until every point belongs to one tree.',
    pitfall: 'Connecting each point only to its nearest neighbor can leave separate clusters.',
    edge: [{ points: [[0, 0], [1, 0], [8, 0], [9, 0]] }, 'Two tight pairs', 'Two unit edges connect the pairs internally. A bridge of cost 7 is still needed, giving a total of 9.'],
    stages: [
      ['kruskal', 'Sort all connections', 'Compute every Manhattan distance, then add the cheapest edges joining different groups. Storing all pairs costs quadratic space.'],
      ['prim', 'Grow one connected tree', 'Keep the cheapest known way to attach each outside point. Updating from each new point uses only one cost per point.']
    ]
  },
  'network-delay-time': {
    baseline: 'Sweep through every link to improve arrival times, repeating until nothing changes. A chain listed backward can require a full sweep for each new arrival.',
    pattern: 'Single-source shortest paths',
    notice: 'A direct signal can arrive after one that travels several shorter edges.',
    keep: 'Find each earliest arrival and take the latest of those times. Any unreachable node makes delivery impossible.',
    pitfall: 'Visiting by number of hops alone ignores different edge delays.',
    edge: [{ n: 3, k: 1, times: [[1, 2, 9], [1, 3, 2], [3, 2, 3]] }, 'A faster detour', 'Node 2 first has a direct cost of 9. The route through 3 lowers it to 5, when the last node receives the signal.'],
    stages: [
      ['bellman-ford', 'Recheck all edges', 'Use known arrival times to improve neighbors across repeated passes. Even edges with unchanged sources can be revisited.'],
      ['spfa', 'Queue improved nodes', 'Reconsider outgoing edges only after their source improves. This can save scans but still has a costly worst case.'],
      ['dijkstra', 'Finalize earliest arrivals', 'With nonnegative delays, the smallest pending arrival is safe to finalize. A min-heap exposes it without scanning all nodes.']
    ]
  },
  'swim-in-rising-water': {
    baseline: 'Trace every route without loops and note the highest square on each. Even restricting the moves to right and down leaves over 48,000 routes across a 10 by 10 grid.',
    pattern: 'Minimum bottleneck path',
    notice: 'A path opens when its highest cell is submerged.',
    keep: 'Extend a route by taking the maximum of its current water requirement and the next elevation.',
    pitfall: 'Adding elevations can favor a route with a higher obstacle that opens later.',
    edge: [{ grid: [[0, 7, 1], [4, 8, 2], [6, 5, 3]] }, 'Smaller sum, higher barrier', 'The upper route sums to 13 but needs level 7. The lower route sums to 18 and opens earlier at level 6.'],
    stages: [
      ['all-simple-paths', 'Measure each route', 'Explore paths without revisiting cells and compare their highest elevations. The number of possible paths grows rapidly.'],
      ['linear-thresholds', 'Raise the water', 'Check connectivity at each distinct height. One flood tests all routes available at that level.'],
      ['threshold', 'Halve the possible levels', 'Reachability persists as water rises. Binary search finds the first working height with fewer flood tests.'],
      ['minimax', 'Expand the lowest barrier', 'Prioritize the smallest required water level and update neighbors using a maximum. One heap search tracks the best known route to each cell.']
    ]
  },
  'alien-dictionary': {
    baseline: 'Try each possible alphabet and see whether it puts the given words in order. Even ten distinct letters produce over three million candidate alphabets.',
    pattern: 'Infer precedence constraints',
    notice: 'The first differing letters decide the relative order of adjacent words.',
    keep: 'Record one constraint per differing pair. A longer word before its exact prefix is impossible.',
    pitfall: 'Comparing later positions after the first mismatch can invent contradictory rules.',
    edge: [{ words: ['ab', 'ba'] }, 'Only the first mismatch', 'The first letters require a before b. Comparing the second letters would falsely introduce the reverse rule.'],
    stages: [
      ['kahn', 'Release unconstrained letters', 'Start with letters that have no incoming constraints. Removing each one frees successors, while a stalled partial order exposes a cycle.'],
      ['dfs', 'Finish successors first', 'Explore ordering edges and reverse the completion list. A return to an active letter exposes a contradiction.']
    ]
  },
  'cheapest-flights-within-k-stops': {
    baseline: 'List every route with at most k stops and compare the total fares. Each extra stop can multiply the number of routes by the number of onward flights.',
    pattern: 'Shortest paths with a budget',
    notice: 'A cheaper arrival at an intermediate city can use too many flights to finish.',
    keep: 'A budget of k stops permits k + 1 flights. Track price together with the number of flights used.',
    pitfall: 'Keeping only the cheapest arrival per city can discard a costlier arrival that still has a flight left.',
    edge: [{ n: 4, src: 0, dst: 3, k: 1, flights: [[0, 1, 1], [1, 2, 1], [0, 2, 5], [2, 3, 1]] }, 'A cheap route runs out', 'Reaching 2 for cost 2 uses both flights. Taking the direct flight to 2 leaves room for the last leg, for a total of 6.'],
    stages: [
      ['flight-queue', 'Queue city and count', 'Keep separate costs for each city and number of flights. Only improved states with budget remaining can extend the route.'],
      ['state-dijkstra', 'Expand the cheapest state', 'Prioritize by cost while keeping flight counts separate. The first valid destination removed from the heap gives the cheapest fare.'],
      ['bounded-bellman', 'Copy each flight layer', 'Read the previous distances and write improvements to a copy. Each round permits one more flight and only two layers need storage.']
    ]
  }
};
