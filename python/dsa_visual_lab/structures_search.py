"""Backtracking, tries and board searches with explicit algorithm variants."""
from collections import Counter
from .structures_common import number_array, integer, matrix, neighbors, canonical, require


def distinct(data, maximum=10):
    values = number_array(data['nums'], maximum)
    require(len(set(values)) == len(values), 'Distinct values required.')
    return values


def subsets_dfs(data):
    values = distinct(data); path = []; out = []
    def visit(i):
        if i == len(values): out.append(path.copy()); return
        visit(i + 1); path.append(values[i]); visit(i + 1); path.pop()
    visit(0)
    return canonical(out)


def subsets_mask(data):
    values = distinct(data)
    return canonical([[v for i, v in enumerate(values) if mask & (1 << i)] for mask in range(1 << len(values))])


def subsets_doubling(data):
    out = [[]]
    for value in distinct(data): out += [part + [value] for part in out]
    return canonical(out)


def subset_duplicates_skip(data):
    values = sorted(number_array(data['nums'], 10)); out = []; path = []
    def visit(start):
        out.append(path.copy())
        for i in range(start, len(values)):
            if i > start and values[i] == values[i - 1]: continue
            path.append(values[i]); visit(i + 1); path.pop()
    visit(0)
    return canonical(out)


def subset_duplicates_counts(data):
    groups = sorted(Counter(number_array(data['nums'], 10)).items()); out = []
    def visit(i, path):
        if i == len(groups): out.append(path); return
        value, count = groups[i]
        for copies in range(count + 1): visit(i + 1, path + [value] * copies)
    visit(0, [])
    return canonical(out)


def subset_duplicates_masks(data):
    values = sorted(number_array(data['nums'], 10)); found = set()
    for mask in range(1 << len(values)): found.add(tuple(v for i, v in enumerate(values) if mask & (1 << i)))
    return canonical([list(part) for part in found])


def subset_duplicates_exclude(data):
    values = sorted(number_array(data['nums'], 10)); out = []; path = []
    def visit(i):
        if i == len(values): out.append(path.copy()); return
        path.append(values[i]); visit(i + 1); path.pop()
        j = i + 1
        while j < len(values) and values[j] == values[i]: j += 1
        visit(j)
    visit(0)
    return canonical(out)


def subset_duplicates_iteration(data):
    values = sorted(number_array(data['nums'], 10)); out = [[]]; previous_start = 0
    for i, value in enumerate(values):
        start = previous_start if i and value == values[i - 1] else 0
        end = len(out); previous_start = end
        out += [out[j] + [value] for j in range(start, end)]
    return canonical(out)


def candidate_input(data, repeat):
    values = sorted(number_array(data['candidates'], 9))
    require(all(isinstance(v, int) and v > 0 for v in values), 'Positive integer candidates required.')
    require(not repeat or len(set(values)) == len(values), 'Reusable candidates must be distinct.')
    integer(data['target'], 0, 35)
    return values


def combination_reuse(data):
    values = candidate_input(data, True); out = []; path = []
    def visit(start, remaining):
        if not remaining: out.append(path.copy()); return
        for i in range(start, len(values)):
            if values[i] > remaining: break
            path.append(values[i]); visit(i, remaining - values[i]); path.pop()
    visit(0, data['target'])
    return canonical(out)


def combination_dp(data):
    values = candidate_input(data, True); target = data['target']; dp = [[] for _ in range(target + 1)]; dp[0] = [[]]
    for value in values:
        for total in range(value, target + 1):
            dp[total].extend(path + [value] for path in dp[total - value])
            require(len(dp[total]) <= 10000, 'Use a smaller target.')
    return canonical(dp[target])


def combination_include_skip(data):
    values = candidate_input(data, True); out = []
    def visit(i, remaining, path):
        if not remaining: out.append(path); return
        if i == len(values) or remaining < 0: return
        visit(i, remaining - values[i], path + [values[i]]); visit(i + 1, remaining, path)
    visit(0, data['target'], [])
    return canonical(out)


def combination_once_skip(data):
    values = candidate_input(data, False); out = []
    def visit(start, remaining, path):
        if not remaining: out.append(path); return
        for i in range(start, len(values)):
            if values[i] > remaining: break
            if i > start and values[i] == values[i - 1]: continue
            visit(i + 1, remaining - values[i], path + [values[i]])
    visit(0, data['target'], [])
    return canonical(out)


def combination_once_groups(data):
    groups = sorted(Counter(candidate_input(data, False)).items()); out = []
    def visit(i, remaining, path):
        if not remaining: out.append(path); return
        if i == len(groups): return
        value, count = groups[i]
        for copies in range(min(count, remaining // value) + 1): visit(i + 1, remaining - copies * value, path + [value] * copies)
    visit(0, data['target'], [])
    return canonical(out)


def combination_once_masks(data):
    values = candidate_input(data, False); out = set()
    for mask in range(1 << len(values)):
        path = tuple(v for i, v in enumerate(values) if mask & (1 << i))
        if sum(path) == data['target']: out.add(path)
    return canonical([list(p) for p in out])


def combination_once_exclude(data):
    values = candidate_input(data, False); out = []
    def visit(i, remaining, path):
        if not remaining: out.append(path); return
        if i == len(values) or remaining < 0: return
        visit(i + 1, remaining - values[i], path + [values[i]])
        j = i + 1
        while j < len(values) and values[j] == values[i]: j += 1
        visit(j, remaining, path)
    visit(0, data['target'], [])
    return canonical(out)


def combination_once_frequency(data):
    counts = Counter(candidate_input(data, False)); values = sorted(counts); out = []; path = []
    def visit(i, remaining):
        if not remaining: out.append(path.copy()); return
        if i == len(values) or remaining < 0: return
        value = values[i]
        if counts[value]:
            counts[value] -= 1; path.append(value); visit(i, remaining - value); path.pop(); counts[value] += 1
        visit(i + 1, remaining)
    visit(0, data['target'])
    return canonical(out)


def permutations_used(data):
    values = distinct(data, 7); used = [False] * len(values); out = []; path = []
    def visit():
        if len(path) == len(values): out.append(path.copy()); return
        for i, value in enumerate(values):
            if not used[i]:
                used[i] = True; path.append(value); visit(); path.pop(); used[i] = False
    visit()
    return canonical(out)


def permutations_insert(data):
    out = [[]]
    for value in distinct(data, 7): out = [p[:i] + [value] + p[i:] for p in out for i in range(len(p) + 1)]
    return canonical(out)


def permutations_recursive_insert(data):
    values = distinct(data, 7)
    def solve(i):
        if i == len(values): return [[]]
        return [p[:at] + [values[i]] + p[at:] for p in solve(i + 1) for at in range(len(p) + 1)]
    return canonical(solve(0))


def permutations_bits(data):
    values = distinct(data, 7); full = (1 << len(values)) - 1; out = []
    def visit(mask, path):
        if mask == full: out.append(path); return
        for i, value in enumerate(values):
            if not mask & (1 << i): visit(mask | (1 << i), path + [value])
    visit(0, [])
    return canonical(out)


def permutations_swaps(data):
    values = distinct(data, 7); out = []
    def visit(at):
        if at == len(values): out.append(values.copy()); return
        for i in range(at, len(values)):
            values[at], values[i] = values[i], values[at]; visit(at + 1); values[at], values[i] = values[i], values[at]
    visit(0)
    return canonical(out)


def board_input(board):
    board = matrix(board, lambda v: isinstance(v, str) and len(v) == 1)
    require(sum(map(len, board)) <= 25, 'Use at most 25 board cells.')
    return board


def search_word(board, word, mode='dfs'):
    """DFS reserves a shared path; stack copies path state; matrix and in-place variants prune counts."""
    require(isinstance(word, str) and len(word) <= 25, 'Use a word of at most 25 characters.')
    if not word: return True
    if mode in ('matrix', 'inplace'):
        available = Counter(c for row in board for c in row)
        if any(available[c] < count for c, count in Counter(word).items()): return False
        if mode == 'inplace' and available[word[0]] > available[word[-1]]: word = word[::-1]
    if mode == 'stack':
        for r, row in enumerate(board):
            for c in range(len(row)):
                stack = [(r, c, 0, set())]
                while stack:
                    x, y, i, seen = stack.pop()
                    if (x, y) in seen or board[x][y] != word[i]: continue
                    if i == len(word) - 1: return True
                    used = seen | {(x, y)}
                    stack.extend((a, b, i + 1, used) for a, b in neighbors(board, x, y))
        return False
    visited = [[False] * len(row) for row in board]; used = set()
    def visit(r, c, i):
        if board[r][c] != word[i] or ((r, c) in used if mode == 'dfs' else visited[r][c]): return False
        letter = board[r][c]; used.add((r, c)); visited[r][c] = True
        if mode == 'inplace': board[r][c] = None
        success = i == len(word) - 1 or any(visit(x, y, i + 1) for x, y in neighbors(board, r, c))
        used.remove((r, c)); visited[r][c] = False
        if mode == 'inplace': board[r][c] = letter
        return success
    return any(visit(r, c, 0) for r, row in enumerate(board) for c in range(len(row)))


def word_dfs(data):
    return search_word(board_input(data['board']), data['word'], 'dfs')


def word_stack(data):
    return search_word(board_input(data['board']), data['word'], 'stack')


def word_matrix(data):
    return search_word(board_input(data['board']), data['word'], 'matrix')


def word_inplace(data):
    return search_word(board_input(data['board']), data['word'], 'inplace')


def palindrome_input(data):
    s = data['s']; require(isinstance(s, str) and len(s) <= 12, 'Use at most twelve characters.')
    return s


def palindrome(s, i, j):
    while i < j:
        if s[i] != s[j]: return False
        i += 1; j -= 1
    return True


def palindrome_table(s):
    table = [[False] * len(s) for _ in s]
    for i in range(len(s) - 1, -1, -1):
        for j in range(i, len(s)): table[i][j] = s[i] == s[j] and (j - i < 2 or table[i + 1][j - 1])
    return table


def partitions_check(data):
    s = palindrome_input(data); out = []
    def visit(i, path):
        if i == len(s): out.append(path); return
        for j in range(i, len(s)):
            if palindrome(s, i, j): visit(j + 1, path + [s[i:j + 1]])
    visit(0, [])
    return canonical(out)


def partitions_table(data):
    s = palindrome_input(data); table = palindrome_table(s); out = []; stack = [(0, [])]
    while stack:
        i, path = stack.pop()
        if i == len(s): out.append(path); continue
        stack.extend((j + 1, path + [s[i:j + 1]]) for j in range(i, len(s)) if table[i][j])
    return canonical(out)


def partitions_cut(data):
    s = palindrome_input(data); out = []
    def visit(start, end, path):
        if end == len(s):
            if start == end: out.append(path)
            return
        if palindrome(s, start, end): visit(end + 1, end + 1, path + [s[start:end + 1]])
        visit(start, end + 1, path)
    visit(0, 0, [])
    return canonical(out)


def partitions_suffix(data):
    s = palindrome_input(data); table = palindrome_table(s)
    def solve(i):
        if i == len(s): return [[]]
        return [[s[i:j + 1]] + suffix for j in range(i, len(s)) if table[i][j] for suffix in solve(j + 1)]
    return canonical(solve(0))


PHONE = dict(zip('23456789', ('abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz')))


def phone_input(data):
    s = data['digits']; require(isinstance(s, str) and len(s) <= 6 and all(c in PHONE for c in s), 'Use at most six digits from 2 to 9.')
    return s


def phone_dfs(data):
    digits = phone_input(data); out = []
    if not digits: return []
    def visit(i, path):
        if i == len(digits): out.append(path); return
        for c in PHONE[digits[i]]: visit(i + 1, path + c)
    visit(0, '')
    return sorted(out)


def phone_product(data):
    digits = phone_input(data)
    if not digits: return []
    out = ['']
    for digit in digits: out = [p + c for p in out for c in PHONE[digit]]
    return sorted(out)


def queen_board(path, n):
    return ['.' * c + 'Q' + '.' * (n - c - 1) for c in path]


def queens_sets(data):
    n = integer(data['n'], 1, 7); columns, diagonal1, diagonal2 = set(), set(), set(); out = []; path = []
    def visit(r):
        if r == n: out.append(queen_board(path, n)); return
        for c in range(n):
            if c in columns or r - c in diagonal1 or r + c in diagonal2: continue
            columns.add(c); diagonal1.add(r - c); diagonal2.add(r + c); path.append(c); visit(r + 1)
            path.pop(); columns.remove(c); diagonal1.remove(r - c); diagonal2.remove(r + c)
    visit(0)
    return canonical(out)


def queens_bits(data):
    n = integer(data['n'], 1, 7); full = (1 << n) - 1; out = []
    def visit(columns, left, right, path):
        if columns == full: out.append(queen_board(path, n)); return
        free = full & ~(columns | left | right)
        while free:
            bit = free & -free; free -= bit
            visit(columns | bit, ((left | bit) << 1) & full, (right | bit) >> 1, path + [bit.bit_length() - 1])
    visit(0, 0, 0, [])
    return canonical(out)


def queens_scan(data):
    n = integer(data['n'], 1, 7); out = []; path = []
    def visit(r):
        if r == n: out.append(queen_board(path, n)); return
        for c in range(n):
            if any(pc == c or abs(pc - c) == r - pr for pr, pc in enumerate(path)): continue
            path.append(c); visit(r + 1); path.pop()
    visit(0)
    return canonical(out)


def queens_arrays(data):
    n = integer(data['n'], 1, 7); columns = [False] * n; d1 = [False] * (2 * n); d2 = [False] * (2 * n); out = []; path = []
    def visit(r):
        if r == n: out.append(queen_board(path, n)); return
        for c in range(n):
            if columns[c] or d1[r - c + n] or d2[r + c]: continue
            columns[c] = d1[r - c + n] = d2[r + c] = True; path.append(c); visit(r + 1); path.pop()
            columns[c] = d1[r - c + n] = d2[r + c] = False
    visit(0)
    return canonical(out)


def operation_input(data):
    ops = data['operations']; require(isinstance(ops, list) and len(ops) <= 70 and all(isinstance(o, list) and len(o) >= 2 and isinstance(o[0], str) and isinstance(o[1], str) and len(o[1]) <= 30 for o in ops), 'Use at most seventy [operation, word] pairs.')
    return ops


class TrieNode:
    def __init__(self): self.children, self.end = {}, False


def trie_operations(data):
    root = TrieNode(); out = []
    for op, word in operation_input(data):
        require(op in ('insert', 'search', 'startsWith'), 'Unknown trie operation.'); node = root
        for char in word:
            if op == 'insert': node.children.setdefault(char, TrieNode())
            node = node.children.get(char)
            if node is None: break
        if op == 'insert': node.end = True; out.append(None)
        else: out.append(node is not None and (op == 'startsWith' or node.end))
    return out


def trie_set(data):
    words = set(); out = []
    for op, word in operation_input(data):
        require(op in ('insert', 'search', 'startsWith'), 'Unknown trie operation.')
        if op == 'insert': words.add(word); out.append(None)
        elif op == 'search': out.append(word in words)
        else: out.append(word == '' or any(w.startswith(word) for w in words))
    return out


class ArrayTrieNode:
    def __init__(self): self.children, self.end = [None] * 26, False


def trie_array(data):
    root = ArrayTrieNode(); out = []
    for op, word in operation_input(data):
        require(op in ('insert', 'search', 'startsWith') and all('a' <= c <= 'z' for c in word), 'Array trie needs lowercase letters.'); node = root
        for char in word:
            slot = ord(char) - ord('a')
            if op == 'insert' and node.children[slot] is None: node.children[slot] = ArrayTrieNode()
            node = node.children[slot]
            if node is None: break
        if op == 'insert': node.end = True; out.append(None)
        else: out.append(node is not None and (op == 'startsWith' or node.end))
    return out


def dictionary_trie(data):
    root = TrieNode(); out = []
    for op, word in operation_input(data):
        require(op in ('addWord', 'search'), 'Unknown dictionary operation.')
        if op == 'addWord':
            node = root
            for char in word: node = node.children.setdefault(char, TrieNode())
            node.end = True; out.append(None)
        else:
            def visit(node, i):
                if i == len(word): return node.end
                if word[i] == '.': return any(visit(child, i + 1) for child in node.children.values())
                child = node.children.get(word[i]); return child is not None and visit(child, i + 1)
            out.append(visit(root, 0))
    return out


def dictionary_buckets(data):
    buckets = {}; out = []
    for op, word in operation_input(data):
        require(op in ('addWord', 'search'), 'Unknown dictionary operation.')
        if op == 'addWord': buckets.setdefault(len(word), set()).add(word); out.append(None)
        else: out.append(any(all(a == '.' or a == b for a, b in zip(word, candidate)) for candidate in buckets.get(len(word), ())))
    return out


def dictionary_board(data, prune=False):
    board = board_input(data['board']); words = data['words']
    require(isinstance(words, list) and len(words) <= 20 and all(isinstance(w, str) and len(w) <= 15 for w in words), 'Use at most twenty short dictionary words.')
    root = {}; terminal = object(); found = set()
    for word in words:
        node = root
        for char in word: node = node.setdefault(char, {})
        node[terminal] = word
    if root.get(terminal) == '': found.add('')
    used = set()
    def visit(r, c, parent):
        if (r, c) in used: return
        char = board[r][c]; node = parent.get(char)
        if node is None: return
        used.add((r, c))
        if terminal in node:
            found.add(node[terminal])
            if prune: del node[terminal]
        if prune: board[r][c] = None
        for x, y in neighbors(board, r, c): visit(x, y, node)
        if prune: board[r][c] = char
        used.remove((r, c))
        if prune and not node: del parent[char]
    for r, row in enumerate(board):
        for c in range(len(row)): visit(r, c, root)
    return sorted(found)


def words_trie(data):
    return dictionary_board(data, False)


def words_pruned(data):
    return dictionary_board(data, True)


def words_independent(data):
    board = board_input(data['board']); words = data['words']
    require(isinstance(words, list) and len(words) <= 20 and all(isinstance(w, str) and len(w) <= 15 for w in words), 'Use short dictionary words.')
    return sorted(word for word in set(words) if search_word(board, word))


SOLUTIONS = {
    'subsets': {'dfs': subsets_dfs, 'mask': subsets_mask, 'doubling': subsets_doubling},
    'subsets-ii': {'skip': subset_duplicates_skip, 'counts': subset_duplicates_counts, 'dedup-masks': subset_duplicates_masks, 'exclude-run': subset_duplicates_exclude, 'iteration-duplicates': subset_duplicates_iteration},
    'combination-sum': {'reuse': combination_reuse, 'dp': combination_dp, 'include-skip': combination_include_skip},
    'combination-sum-ii': {'skip': combination_once_skip, 'groups': combination_once_groups, 'all-occurrences': combination_once_masks, 'include-exclude-run': combination_once_exclude, 'frequency-map': combination_once_frequency},
    'permutations': {'used': permutations_used, 'insert': permutations_insert, 'recursive-insertion': permutations_recursive_insert, 'bitmask-used': permutations_bits, 'swap-prefix': permutations_swaps},
    'word-search': {'dfs': word_dfs, 'stack': word_stack, 'visited-matrix': word_matrix, 'inplace': word_inplace},
    'palindrome-partitioning': {'check': partitions_check, 'table': partitions_table, 'cut-or-extend': partitions_cut, 'suffix-return': partitions_suffix},
    'letter-combinations-of-a-phone-number': {'dfs': phone_dfs, 'product': phone_product},
    'n-queens': {'sets': queens_sets, 'bits': queens_bits, 'scan-board': queens_scan, 'attack-arrays': queens_arrays},
    'implement-trie-prefix-tree': {'trie': trie_operations, 'set': trie_set, 'array-trie': trie_array},
    'design-add-and-search-words-data-structure': {'trie': dictionary_trie, 'length-buckets': dictionary_buckets},
    'word-search-ii': {'trie-dfs': words_trie, 'each-word': words_independent, 'pruned-trie': words_pruned},
}
