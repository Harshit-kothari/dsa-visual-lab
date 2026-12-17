"""Original Python grid, string, trading, and interval dynamic programs."""
from collections import Counter, deque
from functools import cache
from math import comb
from .optimization_dp1 import _integer, _numbers, _text, _coins, _expansion_budget


def _dimensions(data):
    return _integer(data["m"], 1, 12), _integer(data["n"], 1, 12)


def paths_table(data):
    rows, columns = _dimensions(data)
    table = [[1] * columns for _ in range(rows)]
    for r in range(1, rows):
        for c in range(1, columns):
            table[r][c] = table[r - 1][c] + table[r][c - 1]
    return table[-1][-1]


def paths_rolling(data):
    rows, columns = _dimensions(data)
    row = [1] * columns
    for _ in range(1, rows):
        for c in range(1, columns):
            row[c] += row[c - 1]
    return row[-1]


def _paths_search(data, memoized):
    rows, columns = _dimensions(data)
    visit = _expansion_budget()
    def solve(r, c):
        if not memoized:
            visit()
        if r == rows - 1 and c == columns - 1:
            return 1
        if r == rows or c == columns:
            return 0
        return solve(r + 1, c) + solve(r, c + 1)
    if memoized:
        solve = cache(solve)
    return solve(0, 0)


def paths_recursion(data):
    return _paths_search(data, False)


def paths_memo(data):
    return _paths_search(data, True)


def paths_math(data):
    rows, columns = _dimensions(data)
    return comb(rows + columns - 2, min(rows, columns) - 1)


def paths_two_rows(data):
    rows, columns = _dimensions(data)
    previous = [1] * columns
    for _ in range(1, rows):
        current = [1] * columns
        for c in range(1, columns):
            current[c] = previous[c] + current[c - 1]
        previous = current
    return previous[-1]


def _string_pair(data, first, second, limit=32):
    return _text(data, first, limit), _text(data, second, limit)


def lcs_table(data):
    first, second = _string_pair(data, "text1", "text2")
    table = [[0] * (len(second) + 1) for _ in range(len(first) + 1)]
    for i in range(len(first) - 1, -1, -1):
        for j in range(len(second) - 1, -1, -1):
            table[i][j] = 1 + table[i + 1][j + 1] if first[i] == second[j] else max(table[i + 1][j], table[i][j + 1])
    return table[0][0]


def _lcs_search(data, memoized):
    first, second = _string_pair(data, "text1", "text2", 32 if memoized else 20)
    visit = _expansion_budget()
    def solve(i, j):
        if not memoized:
            visit()
        if i == len(first) or j == len(second):
            return 0
        return 1 + solve(i + 1, j + 1) if first[i] == second[j] else max(solve(i + 1, j), solve(i, j + 1))
    if memoized:
        solve = cache(solve)
    return solve(0, 0)


def lcs_memo(data):
    return _lcs_search(data, True)


def lcs_recursion(data):
    return _lcs_search(data, False)


def lcs_two_rows(data):
    first, second = _string_pair(data, "text1", "text2")
    below = [0] * (len(second) + 1)
    for i in range(len(first) - 1, -1, -1):
        current = [0] * (len(second) + 1)
        for j in range(len(second) - 1, -1, -1):
            current[j] = 1 + below[j + 1] if first[i] == second[j] else max(below[j], current[j + 1])
        below = current
    return below[0]


def lcs_one_row(data):
    first, second = _string_pair(data, "text1", "text2")
    row = [0] * (len(second) + 1)
    for i in range(len(first) - 1, -1, -1):
        diagonal = 0
        for j in range(len(second) - 1, -1, -1):
            old = row[j]
            row[j] = 1 + diagonal if first[i] == second[j] else max(row[j], row[j + 1])
            diagonal = old
    return row[0]


def cooldown_states(data):
    hold = sold = float("-inf")
    rest = 0
    for price in _numbers(data, "prices", 0):
        hold, sold, rest = max(hold, rest - price), hold + price, max(rest, sold)
    return max(0, sold, rest)


def _cooldown_search(data, memoized):
    prices = _numbers(data, "prices", 0, limit=60 if memoized else 20)
    visit = _expansion_budget()
    def solve(day, holding):
        if not memoized:
            visit()
        if day >= len(prices):
            return -1_000_000_000 if holding else 0
        action = prices[day] + solve(day + 2, False) if holding else -prices[day] + solve(day + 1, True)
        return max(solve(day + 1, holding), action)
    if memoized:
        solve = cache(solve)
    return solve(0, False)


def cooldown_memo(data):
    return _cooldown_search(data, True)


def cooldown_recursion(data):
    return _cooldown_search(data, False)


def cooldown_table(data):
    prices = _numbers(data, "prices", 0)
    free, holding = [0] * (len(prices) + 2), [0] * (len(prices) + 2)
    for day in range(len(prices) - 1, -1, -1):
        free[day] = max(free[day + 1], -prices[day] + holding[day + 1])
        holding[day] = max(holding[day + 1], prices[day] + free[day + 2])
    return free[0]


def coin_combinations_table(data):
    coins, amount = _coins(data), _integer(data["amount"], 0, 100)
    ways = [1] + [0] * amount
    for coin in coins:
        for value in range(coin, amount + 1):
            ways[value] += ways[value - coin]
    return ways[amount]


def _coin_combinations_search(data, memoized):
    coins, amount = _coins(data), _integer(data["amount"], 0, 100 if memoized else 25)
    visit = _expansion_budget()
    def solve(i, remaining):
        if not memoized:
            visit()
        if remaining == 0:
            return 1
        if i == len(coins) or remaining < 0:
            return 0
        return solve(i, remaining - coins[i]) + solve(i + 1, remaining)
    if memoized:
        solve = cache(solve)
    return solve(0, amount)


def coin_combinations_memo(data):
    return _coin_combinations_search(data, True)


def coin_combinations_recursion(data):
    return _coin_combinations_search(data, False)


def coin_combinations_full(data):
    coins, amount = _coins(data), _integer(data["amount"], 0, 100)
    table = [[0] * (amount + 1) for _ in range(len(coins) + 1)]
    for row in table:
        row[0] = 1
    for i in range(len(coins) - 1, -1, -1):
        for value in range(1, amount + 1):
            table[i][value] = table[i + 1][value] + (table[i][value - coins[i]] if value >= coins[i] else 0)
    return table[0][amount]


def coin_combinations_two_rows(data):
    coins, amount = _coins(data), _integer(data["amount"], 0, 100)
    following = [1] + [0] * amount
    for coin in reversed(coins):
        current = [1] + [0] * amount
        for value in range(1, amount + 1):
            current[value] = following[value] + (current[value - coin] if value >= coin else 0)
        following = current
    return following[amount]


def _target_input(data):
    return _numbers(data, low=0, high=20, limit=14), _integer(data["target"], -300, 300)


def target_counts(data):
    values, target = _target_input(data)
    counts = Counter({0: 1})
    for value in values:
        following = Counter()
        for total, count in counts.items():
            following[total + value] += count
            following[total - value] += count
        counts = following
    return counts[target]


def _target_search(data, memoized):
    values, target = _target_input(data)
    visit = _expansion_budget()
    def solve(i, total):
        if not memoized:
            visit()
        if i == len(values):
            return int(total == target)
        return solve(i + 1, total + values[i]) + solve(i + 1, total - values[i])
    if memoized:
        solve = cache(solve)
    return solve(0, 0)


def target_memo(data):
    return _target_search(data, True)


def target_recursion(data):
    return _target_search(data, False)


def target_table(data):
    values, target = _target_input(data)
    total = sum(values)
    if abs(target) > total:
        return 0
    table = [[0] * (2 * total + 1) for _ in range(len(values) + 1)]
    table[0][total] = 1
    for i, value in enumerate(values):
        for current in range(-total, total + 1):
            count = table[i][current + total]
            if count:
                table[i + 1][current + value + total] += count
                table[i + 1][current - value + total] += count
    return table[-1][target + total]


def _interleave_input(data):
    return _text(data, "s1", 20), _text(data, "s2", 20), _text(data, "s3", 40)


def interleave_table(data):
    first, second, target = _interleave_input(data)
    if len(first) + len(second) != len(target):
        return False
    table = [[False] * (len(second) + 1) for _ in range(len(first) + 1)]
    table[0][0] = True
    for i in range(len(first) + 1):
        for j in range(len(second) + 1):
            if i:
                table[i][j] |= table[i - 1][j] and first[i - 1] == target[i + j - 1]
            if j:
                table[i][j] |= table[i][j - 1] and second[j - 1] == target[i + j - 1]
    return table[-1][-1]


def _interleave_search(data, memoized):
    first, second, target = _interleave_input(data)
    if len(first) + len(second) != len(target):
        return False
    visit = _expansion_budget()
    def solve(i, j):
        if not memoized:
            visit()
        if i + j == len(target):
            return True
        return bool(i < len(first) and first[i] == target[i + j] and solve(i + 1, j) or j < len(second) and second[j] == target[i + j] and solve(i, j + 1))
    if memoized:
        solve = cache(solve)
    return solve(0, 0)


def interleave_memo(data):
    return _interleave_search(data, True)


def interleave_recursion(data):
    return _interleave_search(data, False)


def interleave_two_rows(data):
    first, second, target = _interleave_input(data)
    if len(first) + len(second) != len(target):
        return False
    previous = [True] + [False] * len(second)
    for j in range(1, len(second) + 1):
        previous[j] = previous[j - 1] and second[j - 1] == target[j - 1]
    for i in range(1, len(first) + 1):
        current = [previous[0] and first[i - 1] == target[i - 1]] + [False] * len(second)
        for j in range(1, len(second) + 1):
            current[j] = previous[j] and first[i - 1] == target[i + j - 1] or current[j - 1] and second[j - 1] == target[i + j - 1]
        previous = current
    return previous[-1]


def interleave_one_row(data):
    first, second, target = _interleave_input(data)
    if len(first) + len(second) != len(target):
        return False
    row = [True] + [False] * len(second)
    for j in range(1, len(second) + 1):
        row[j] = row[j - 1] and second[j - 1] == target[j - 1]
    for i in range(1, len(first) + 1):
        row[0] = row[0] and first[i - 1] == target[i - 1]
        for j in range(1, len(second) + 1):
            row[j] = row[j] and first[i - 1] == target[i + j - 1] or row[j - 1] and second[j - 1] == target[i + j - 1]
    return row[-1]


def _matrix(data, limit=8):
    matrix = data["matrix"]
    if not isinstance(matrix, list) or len(matrix) > limit or any(not isinstance(row, list) for row in matrix):
        raise ValueError("Use a small rectangular matrix")
    columns = len(matrix[0]) if matrix else 0
    if columns > limit or any(len(row) != columns for row in matrix):
        raise ValueError("Use a small rectangular matrix")
    return [[_integer(value, -10000, 10000) for value in row] for row in matrix]


def _increasing_search(data, memoized):
    matrix = _matrix(data, 8 if memoized else 5)
    rows, columns = len(matrix), len(matrix[0]) if matrix else 0
    visit = _expansion_budget()
    def solve(r, c):
        if not memoized:
            visit()
        best = 1
        for dr, dc in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < columns and matrix[nr][nc] > matrix[r][c]:
                best = max(best, 1 + solve(nr, nc))
        return best
    if memoized:
        solve = cache(solve)
    return max((solve(r, c) for r in range(rows) for c in range(columns)), default=0)


def increasing_path_memo(data):
    return _increasing_search(data, True)


def increasing_path_recursion(data):
    return _increasing_search(data, False)


def increasing_path_layers(data):
    matrix = _matrix(data)
    rows, columns = len(matrix), len(matrix[0]) if matrix else 0
    degree = [[0] * columns for _ in range(rows)]
    queue = deque()
    directions = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    for r in range(rows):
        for c in range(columns):
            degree[r][c] = sum(0 <= r + dr < rows and 0 <= c + dc < columns and matrix[r + dr][c + dc] > matrix[r][c] for dr, dc in directions)
            if degree[r][c] == 0:
                queue.append((r, c))
    layers = 0
    while queue:
        layers += 1
        for _ in range(len(queue)):
            r, c = queue.popleft()
            for dr, dc in directions:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < columns and matrix[nr][nc] < matrix[r][c]:
                    degree[nr][nc] -= 1
                    if degree[nr][nc] == 0:
                        queue.append((nr, nc))
    return layers


def subsequences_table(data):
    source, target = _string_pair(data, "s", "t", 30)
    table = [[0] * (len(target) + 1) for _ in range(len(source) + 1)]
    for row in table:
        row[0] = 1
    for i in range(1, len(source) + 1):
        for j in range(1, len(target) + 1):
            table[i][j] = table[i - 1][j] + (table[i - 1][j - 1] if source[i - 1] == target[j - 1] else 0)
    return table[-1][-1]


def subsequences_rolling(data):
    source, target = _string_pair(data, "s", "t", 30)
    ways = [1] + [0] * len(target)
    for char in source:
        for j in range(len(target), 0, -1):
            if char == target[j - 1]:
                ways[j] += ways[j - 1]
    return ways[-1]


def _subsequences_search(data, memoized):
    source, target = _string_pair(data, "s", "t", 30)
    visit = _expansion_budget()
    def solve(i, j):
        if not memoized:
            visit()
        if j == len(target):
            return 1
        if i == len(source):
            return 0
        return solve(i + 1, j) + (solve(i + 1, j + 1) if source[i] == target[j] else 0)
    if memoized:
        solve = cache(solve)
    return solve(0, 0)


def subsequences_recursion(data):
    return _subsequences_search(data, False)


def subsequences_memo(data):
    return _subsequences_search(data, True)


def subsequences_two_rows(data):
    source, target = _string_pair(data, "s", "t", 30)
    previous = [1] + [0] * len(target)
    for char in source:
        current = [1] + [0] * len(target)
        for j in range(1, len(target) + 1):
            current[j] = previous[j] + (previous[j - 1] if char == target[j - 1] else 0)
        previous = current
    return previous[-1]


def edit_table(data):
    first, second = _string_pair(data, "word1", "word2", 30)
    table = [[0] * (len(second) + 1) for _ in range(len(first) + 1)]
    for i in range(len(first) + 1):
        table[i][0] = i
    table[0] = list(range(len(second) + 1))
    for i in range(1, len(first) + 1):
        for j in range(1, len(second) + 1):
            table[i][j] = table[i - 1][j - 1] if first[i - 1] == second[j - 1] else 1 + min(table[i - 1][j], table[i][j - 1], table[i - 1][j - 1])
    return table[-1][-1]


def _edit_search(data, memoized):
    first, second = _string_pair(data, "word1", "word2", 30 if memoized else 15)
    visit = _expansion_budget()
    def solve(i, j):
        if not memoized:
            visit()
        if i == len(first):
            return len(second) - j
        if j == len(second):
            return len(first) - i
        return solve(i + 1, j + 1) if first[i] == second[j] else 1 + min(solve(i + 1, j), solve(i, j + 1), solve(i + 1, j + 1))
    if memoized:
        solve = cache(solve)
    return solve(0, 0)


def edit_memo(data):
    return _edit_search(data, True)


def edit_recursion(data):
    return _edit_search(data, False)


def edit_two_rows(data):
    first, second = _string_pair(data, "word1", "word2", 30)
    previous = list(range(len(second) + 1))
    for i in range(1, len(first) + 1):
        current = [i] + [0] * len(second)
        for j in range(1, len(second) + 1):
            current[j] = previous[j - 1] if first[i - 1] == second[j - 1] else 1 + min(previous[j], current[j - 1], previous[j - 1])
        previous = current
    return previous[-1]


def edit_one_row(data):
    first, second = _string_pair(data, "word1", "word2", 30)
    row = list(range(len(second) + 1))
    for i in range(1, len(first) + 1):
        diagonal, row[0] = row[0], i
        for j in range(1, len(second) + 1):
            above = row[j]
            row[j] = diagonal if first[i - 1] == second[j - 1] else 1 + min(above, row[j - 1], diagonal)
            diagonal = above
    return row[-1]


def burst_table(data):
    values = [1] + _numbers(data, low=0, high=30, limit=10) + [1]
    n = len(values)
    table = [[0] * n for _ in range(n)]
    for gap in range(2, n):
        for left in range(n - gap):
            right = left + gap
            table[left][right] = max(table[left][last] + values[left] * values[last] * values[right] + table[last][right] for last in range(left + 1, right))
    return table[0][-1]


def burst_memo(data):
    values = [1] + _numbers(data, low=0, high=30, limit=10) + [1]
    @cache
    def solve(left, right):
        return max((solve(left, last) + values[left] * values[last] * values[right] + solve(last, right) for last in range(left + 1, right)), default=0)
    return solve(0, len(values) - 1)


def burst_recursion(data):
    values = _numbers(data, low=0, high=30, limit=7)
    visit = _expansion_budget()
    def solve(current):
        visit()
        return max(((current[i - 1] if i else 1) * value * (current[i + 1] if i + 1 < len(current) else 1) + solve(current[:i] + current[i + 1:]) for i, value in enumerate(current)), default=0)
    return solve(values)


def _regex_input(data):
    string, pattern = _string_pair(data, "s", "p", 24)
    if pattern.startswith("*") or "**" in pattern:
        raise ValueError("Each star must follow a character or dot")
    return string, pattern


def _regex_search(data, memoized):
    string, pattern = _regex_input(data)
    visit = _expansion_budget()
    def solve(i, j):
        if not memoized:
            visit()
        if j == len(pattern):
            return i == len(string)
        matches = i < len(string) and pattern[j] in [".", string[i]]
        if j + 1 < len(pattern) and pattern[j + 1] == "*":
            return solve(i, j + 2) or matches and solve(i + 1, j)
        return matches and solve(i + 1, j + 1)
    if memoized:
        solve = cache(solve)
    return bool(solve(0, 0))


def regex_memo(data):
    return _regex_search(data, True)


def regex_recursion(data):
    return _regex_search(data, False)


def regex_table(data):
    string, pattern = _regex_input(data)
    table = [[False] * (len(pattern) + 1) for _ in range(len(string) + 1)]
    table[-1][-1] = True
    for i in range(len(string), -1, -1):
        for j in range(len(pattern) - 1, -1, -1):
            if pattern[j] == "*":
                continue
            matches = i < len(string) and pattern[j] in [".", string[i]]
            if j + 1 < len(pattern) and pattern[j + 1] == "*":
                table[i][j] = table[i][j + 2] or matches and table[i + 1][j]
            else:
                table[i][j] = matches and table[i + 1][j + 1]
    return bool(table[0][0])


def regex_two_rows(data):
    string, pattern = _regex_input(data)
    following = [False] * (len(pattern) + 1)
    for i in range(len(string), -1, -1):
        current = [False] * len(pattern) + [i == len(string)]
        for j in range(len(pattern) - 1, -1, -1):
            if pattern[j] == "*":
                continue
            matches = i < len(string) and pattern[j] in [".", string[i]]
            current[j] = current[j + 2] or matches and following[j] if j + 1 < len(pattern) and pattern[j + 1] == "*" else matches and following[j + 1]
        following = current
    return bool(following[0])


def regex_one_row(data):
    string, pattern = _regex_input(data)
    row = [False] * (len(pattern) + 1)
    for i in range(len(string), -1, -1):
        diagonal, row[-1] = row[-1], i == len(string)
        for j in range(len(pattern) - 1, -1, -1):
            below = row[j]
            matches = i < len(string) and pattern[j] in [".", string[i]]
            if pattern[j] == "*":
                row[j] = False
            elif j + 1 < len(pattern) and pattern[j + 1] == "*":
                row[j] = row[j + 2] or matches and below
            else:
                row[j] = matches and diagonal
            diagonal = below
    return bool(row[0])


SOLUTIONS = {
    "unique-paths": {"table": paths_table, "rolling": paths_rolling, "reference-recursion": paths_recursion, "reference-dynamic-programming-top-down": paths_memo, "reference-math": paths_math, "reference-dynamic-programming-space-optimized": paths_two_rows},
    "longest-common-subsequence": {"table": lcs_table, "memo": lcs_memo, "reference-recursion": lcs_recursion, "reference-dynamic-programming-space-optimized": lcs_two_rows, "reference-dynamic-programming-optimal": lcs_one_row},
    "best-time-to-buy-and-sell-stock-with-cooldown": {"states": cooldown_states, "memo": cooldown_memo, "reference-recursion": cooldown_recursion, "reference-dynamic-programming-bottom-up": cooldown_table},
    "coin-change-ii": {"table": coin_combinations_table, "memo": coin_combinations_memo, "reference-recursion": coin_combinations_recursion, "reference-dynamic-programming-bottom-up": coin_combinations_full, "reference-dynamic-programming-space-optimized": coin_combinations_two_rows},
    "target-sum": {"counts": target_counts, "memo": target_memo, "reference-recursion": target_recursion, "reference-dynamic-programming-bottom-up": target_table},
    "interleaving-string": {"table": interleave_table, "memo": interleave_memo, "reference-recursion": interleave_recursion, "reference-dynamic-programming-space-optimized": interleave_two_rows, "reference-dynamic-programming-optimal": interleave_one_row},
    "longest-increasing-path-in-a-matrix": {"memo": increasing_path_memo, "layers": increasing_path_layers, "reference-recursion": increasing_path_recursion},
    "distinct-subsequences": {"table": subsequences_table, "rolling": subsequences_rolling, "reference-recursion": subsequences_recursion, "reference-dynamic-programming-top-down": subsequences_memo, "reference-dynamic-programming-space-optimized": subsequences_two_rows},
    "edit-distance": {"table": edit_table, "memo": edit_memo, "reference-recursion": edit_recursion, "reference-dynamic-programming-space-optimized": edit_two_rows, "reference-dynamic-programming-optimal": edit_one_row},
    "burst-balloons": {"interval-table": burst_table, "memo": burst_memo, "reference-brute-force-recursion": burst_recursion},
    "regular-expression-matching": {"memo": regex_memo, "table": regex_table, "reference-recursion": regex_recursion, "reference-dynamic-programming-space-optimized": regex_two_rows, "reference-dynamic-programming-optimal": regex_one_row},
}
