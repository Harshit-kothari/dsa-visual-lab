"""Original Python implementations of the one-dimensional dynamic programs."""
from bisect import bisect_left
from collections import deque
from functools import cache
from math import sqrt


def _expansion_budget(limit=2000):
    """Bound a teaching search deterministically instead of changing its algorithm."""
    calls = 0
    def visit():
        nonlocal calls
        calls += 1
        if calls > limit:
            raise ValueError(f"The plain recursion exceeds {limit} calls. Reduce the input or choose a memoized approach.")
    return visit


def _integer(value, low=0, high=1_000_000):
    if type(value) is not int or not low <= value <= high:
        raise ValueError(f"Expected an integer between {low} and {high}")
    return value


def _numbers(data, key="nums", low=-1_000_000, high=1_000_000, limit=60):
    values = data[key]
    if not isinstance(values, list) or len(values) > limit:
        raise ValueError(f"{key} must be an array with at most {limit} values")
    return [_integer(value, low, high) for value in values]


def _text(data, key="s", limit=100):
    value = data[key]
    if not isinstance(value, str) or len(value) > limit:
        raise ValueError(f"{key} must be a string of at most {limit} characters")
    return value


def _coins(data):
    coins = _numbers(data, "coins", 1, 10000)
    if len(set(coins)) != len(coins):
        raise ValueError("Coin denominations must be distinct")
    return coins


def _required(values):
    if not values:
        raise ValueError("Use a nonempty input")
    return values


def stairs_table(data):
    n = _integer(data["n"], 0, 50)
    ways = [1] * (n + 1)
    for step in range(2, n + 1):
        ways[step] = ways[step - 1] + ways[step - 2]
    return ways[n]


def stairs_memo(data):
    n = _integer(data["n"], 0, 50)
    @cache
    def ways(step):
        return 1 if step < 2 else ways(step - 1) + ways(step - 2)
    return ways(n)


def stairs_recursion(data):
    n = _integer(data["n"], 0, 20)
    visit = _expansion_budget()
    def ways(step):
        visit()
        return 1 if step < 2 else ways(step - 1) + ways(step - 2)
    return ways(n)


def stairs_rolling(data):
    n = _integer(data["n"], 0, 50)
    previous, current = 1, 1
    for _ in range(2, n + 1):
        previous, current = current, previous + current
    return current


def _matrix_product(a, b):
    return [[sum(a[r][k] * b[k][c] for k in range(2)) for c in range(2)] for r in range(2)]


def stairs_matrix(data):
    exponent = _integer(data["n"], 0, 50)
    result, base = [[1, 0], [0, 1]], [[1, 1], [1, 0]]
    while exponent:
        if exponent & 1:
            result = _matrix_product(result, base)
        base = _matrix_product(base, base)
        exponent //= 2
    return result[0][0]


def stairs_math(data):
    n = _integer(data["n"], 0, 50)
    root = sqrt(5)
    return round((((1 + root) / 2) ** (n + 1) - ((1 - root) / 2) ** (n + 1)) / root)


def min_cost_table(data):
    cost = _numbers(data, "cost", 0)
    best = [0] * (len(cost) + 1)
    for i in range(2, len(cost) + 1):
        best[i] = min(best[i - 1] + cost[i - 1], best[i - 2] + cost[i - 2])
    return best[-1]


def min_cost_rolling(data):
    cost = _numbers(data, "cost", 0)
    two_back = one_back = 0
    for i in range(2, len(cost) + 1):
        two_back, one_back = one_back, min(one_back + cost[i - 1], two_back + cost[i - 2])
    return one_back


def _min_cost_search(data, memoized):
    cost = _numbers(data, "cost", 0, limit=60 if memoized else 20)
    visit = _expansion_budget()
    def solve(i):
        visit()
        return 0 if i >= len(cost) else cost[i] + min(solve(i + 1), solve(i + 2))
    if memoized:
        solve = cache(solve)
    return min(solve(0), solve(1))


def min_cost_recursion(data):
    return _min_cost_search(data, False)


def min_cost_memo(data):
    return _min_cost_search(data, True)


def _rob_rolling(values):
    two_back = one_back = 0
    for value in values:
        two_back, one_back = one_back, max(one_back, two_back + value)
    return one_back


def rob_rolling(data):
    return _rob_rolling(_numbers(data, low=0))


def _rob_search(values, memoized):
    visit = _expansion_budget()
    def best(i):
        if not memoized:
            visit()
        return 0 if i >= len(values) else max(best(i + 1), values[i] + best(i + 2))
    if memoized:
        best = cache(best)
    return best(0)


def rob_memo(data):
    return _rob_search(_numbers(data, low=0), True)


def rob_recursion(data):
    return _rob_search(_numbers(data, low=0, limit=20), False)


def rob_table(data):
    values = _numbers(data, low=0)
    best = [0] * (len(values) + 1)
    for i, value in enumerate(values):
        best[i + 1] = max(best[i], value + (best[i - 1] if i else 0))
    return best[-1]


def rob_circle_rolling(data):
    values = _numbers(data, low=0)
    if len(values) < 2:
        return values[0] if values else 0
    return max(_rob_rolling(values[:-1]), _rob_rolling(values[1:]))


def rob_circle_memo(data):
    values = _numbers(data, low=0)
    if len(values) < 2:
        return values[0] if values else 0
    return max(_rob_search(values[:-1], True), _rob_search(values[1:], True))


def rob_circle_recursion(data):
    values = _numbers(data, low=0, limit=20)
    if len(values) < 2:
        return values[0] if values else 0
    return max(_rob_search(values[:-1], False), _rob_search(values[1:], False))


def rob_circle_table(data):
    values = _numbers(data, low=0)
    if len(values) < 2:
        return values[0] if values else 0
    answers = []
    for section in [values[:-1], values[1:]]:
        best = [0] * (len(section) + 2)
        for i in range(len(section) - 1, -1, -1):
            best[i] = max(best[i + 1], section[i] + best[i + 2])
        answers.append(best[0])
    return max(answers)


def _pal_centers(s):
    best_start = best_length = count = 0
    for center in range(2 * len(s) - 1):
        left, right = center // 2, (center + 1) // 2
        while left >= 0 and right < len(s) and s[left] == s[right]:
            count += 1
            length = right - left + 1
            if length > best_length or length == best_length and left < best_start:
                best_start, best_length = left, length
            left -= 1
            right += 1
    return s[best_start:best_start + best_length], count


def longest_pal_centers(data):
    return _pal_centers(_text(data, limit=60))[0]


def count_pal_centers(data):
    return _pal_centers(_text(data, limit=60))[1]


def _pal_table(s):
    table = [[False] * len(s) for _ in s]
    best_start = best_length = count = 0
    for length in range(1, len(s) + 1):
        for left in range(len(s) - length + 1):
            right = left + length - 1
            table[left][right] = s[left] == s[right] and (length < 3 or table[left + 1][right - 1])
            if table[left][right]:
                count += 1
                if length > best_length:
                    best_start, best_length = left, length
    return s[best_start:best_start + best_length], count


def longest_pal_table(data):
    return _pal_table(_text(data, limit=60))[0]


def count_pal_table(data):
    return _pal_table(_text(data, limit=60))[1]


def _pal_brute(s):
    best, count = "", 0
    for left in range(len(s)):
        for right in range(left, len(s)):
            a, b = left, right
            while a < b and s[a] == s[b]:
                a, b = a + 1, b - 1
            if a >= b:
                count += 1
                if right - left + 1 > len(best):
                    best = s[left:right + 1]
    return best, count


def longest_pal_brute(data):
    return _pal_brute(_text(data, limit=35))[0]


def count_pal_brute(data):
    return _pal_brute(_text(data, limit=35))[1]


def _manacher(s):
    transformed = [s[i // 2] if i % 2 else None for i in range(2 * len(s) + 1)]
    radii = [0] * len(transformed)
    center = right = best_start = best_length = total = 0
    for i in range(len(transformed)):
        if i < right:
            radii[i] = min(right - i, radii[2 * center - i])
        while i - radii[i] - 1 >= 0 and i + radii[i] + 1 < len(transformed) and transformed[i - radii[i] - 1] == transformed[i + radii[i] + 1]:
            radii[i] += 1
        if i + radii[i] > right:
            center, right = i, i + radii[i]
        start = (i - radii[i]) // 2
        if radii[i] > best_length or radii[i] == best_length and start < best_start:
            best_start, best_length = start, radii[i]
        total += (radii[i] + 1) // 2
    return s[best_start:best_start + best_length], total


def longest_pal_manacher(data):
    return _manacher(_text(data, limit=60))[0]


def count_pal_manacher(data):
    return _manacher(_text(data, limit=60))[1]


def count_pal_runs(data):
    s = _text(data, limit=60)
    total = start = 0
    while start < len(s):
        end = start
        while end + 1 < len(s) and s[end + 1] == s[start]:
            end += 1
        length = end - start + 1
        total += length * (length + 1) // 2
        left, right = start - 1, end + 1
        while left >= 0 and right < len(s) and s[left] == s[right]:
            total += 1
            left, right = left - 1, right + 1
        start = end + 1
    return total


def _digits(data, limit=45):
    s = _text(data, limit=limit)
    if any(c not in "0123456789" for c in s):
        raise ValueError("s must contain decimal digits")
    return s


def decode_table(data):
    s = _digits(data)
    if not s:
        return 0
    ways = [1] + [0] * len(s)
    for i in range(1, len(s) + 1):
        if s[i - 1] != "0":
            ways[i] += ways[i - 1]
        if i > 1 and 10 <= int(s[i - 2:i]) <= 26:
            ways[i] += ways[i - 2]
    return ways[-1]


def _decode_search(s, memoized):
    if not s:
        return 0
    visit = _expansion_budget()
    def solve(i):
        if not memoized:
            visit()
        if i == len(s):
            return 1
        if s[i] == "0":
            return 0
        return solve(i + 1) + (solve(i + 2) if i + 1 < len(s) and int(s[i:i + 2]) <= 26 else 0)
    if memoized:
        solve = cache(solve)
    return solve(0)


def decode_memo(data):
    return _decode_search(_digits(data), True)


def decode_recursion(data):
    return _decode_search(_digits(data, 20), False)


def decode_rolling(data):
    s = _digits(data)
    if not s:
        return 0
    previous, current = 1, int(s[0] != "0")
    for i in range(1, len(s)):
        previous, current = current, (current if s[i] != "0" else 0) + (previous if 10 <= int(s[i - 1:i + 1]) <= 26 else 0)
    return current


def coin_min_table(data):
    coins, amount = _coins(data), _integer(data["amount"], 0, 300)
    best = [0] + [amount + 1] * amount
    for value in range(1, amount + 1):
        for coin in coins:
            if coin <= value:
                best[value] = min(best[value], 1 + best[value - coin])
    return -1 if best[amount] > amount else best[amount]


def coin_min_bfs(data):
    coins, amount = _coins(data), _integer(data["amount"], 0, 300)
    queue, seen = deque([(0, 0)]), {0}
    while queue:
        value, depth = queue.popleft()
        if value == amount:
            return depth
        for coin in coins:
            following = value + coin
            if following <= amount and following not in seen:
                seen.add(following)
                queue.append((following, depth + 1))
    return -1


def _coin_min_search(data, memoized):
    coins, amount = _coins(data), _integer(data["amount"], 0, 300 if memoized else 25)
    visit = _expansion_budget()
    def solve(left):
        if not memoized:
            visit()
        if left == 0:
            return 0
        if left < 0:
            return amount + 1
        return min([amount + 1] + [1 + solve(left - coin) for coin in coins])
    if memoized:
        solve = cache(solve)
    answer = solve(amount)
    return -1 if answer > amount else answer


def coin_min_recursion(data):
    return _coin_min_search(data, False)


def coin_min_memo(data):
    return _coin_min_search(data, True)


def product_extremes(data):
    values = _required(_numbers(data))
    lowest = highest = answer = values[0]
    for value in values[1:]:
        lowest, highest = min(value, value * lowest, value * highest), max(value, value * lowest, value * highest)
        answer = max(answer, highest)
    return answer


def product_enumerate(data):
    values = _required(_numbers(data))
    answer = values[0]
    for left in range(len(values)):
        product = 1
        for right in range(left, len(values)):
            product *= values[right]
            answer = max(answer, product)
    return answer


def product_prefix_suffix(data):
    values = _required(_numbers(data, low=-10, high=10, limit=30))
    left = right = 1
    answer = values[0]
    for i in range(len(values)):
        left = (left or 1) * values[i]
        right = (right or 1) * values[-1 - i]
        answer = max(answer, left, right)
    return answer


def product_window(data):
    values = _required(_numbers(data, low=-10, high=10, limit=30))
    answer, start = max(values), 0
    while start < len(values):
        if values[start] == 0:
            start += 1
            continue
        end, product = start, 1
        while end < len(values) and values[end] != 0:
            product *= values[end]
            end += 1
        if product > 0:
            answer = max(answer, product)
        else:
            left_product = right_product = product
            for left in range(start, end - 1):
                left_product //= values[left]
                if left_product > 0:
                    answer = max(answer, left_product)
                    break
            for right in range(end - 1, start, -1):
                right_product //= values[right]
                if right_product > 0:
                    answer = max(answer, right_product)
                    break
        start = end
    return answer


def _dictionary(data):
    s, words = _text(data, limit=60), data["wordDict"]
    if not isinstance(words, list) or any(not isinstance(w, str) or not w for w in words):
        raise ValueError("Use nonempty dictionary words")
    return s, list(dict.fromkeys(words))


def word_break_table(data):
    s, words = _dictionary(data)
    words = set(words)
    reachable = [True] + [False] * len(s)
    for end in range(1, len(s) + 1):
        reachable[end] = any(reachable[start] and s[start:end] in words for start in range(end))
    return reachable[-1]


def _word_break_search(data, memoized, hash_words=False):
    s, words = _dictionary(data)
    word_set = set(words)
    visit = _expansion_budget()
    def solve(start):
        if not memoized:
            visit()
        if start == len(s):
            return True
        if hash_words:
            return any(s[start:end] in word_set and solve(end) for end in range(start + 1, len(s) + 1))
        return any(s.startswith(word, start) and solve(start + len(word)) for word in words)
    if memoized:
        solve = cache(solve)
    return solve(0)


def word_break_memo(data):
    return _word_break_search(data, True)


def word_break_recursion(data):
    return _word_break_search(data, False)


def word_break_hash_recursion(data):
    return _word_break_search(data, False, True)


def word_break_forward(data):
    s, words = _dictionary(data)
    reachable = [True] + [False] * len(s)
    for start in range(len(s)):
        if reachable[start]:
            for word in words:
                if s.startswith(word, start):
                    reachable[start + len(word)] = True
    return reachable[-1]


def word_break_trie(data):
    s, words = _dictionary(data)
    root = {}
    for word in words:
        node = root
        for char in word:
            node = node.setdefault(char, {})
        node[None] = True
    reachable = [True] + [False] * len(s)
    for start in range(len(s)):
        if not reachable[start]:
            continue
        node = root
        for end in range(start, len(s)):
            if s[end] not in node:
                break
            node = node[s[end]]
            if None in node:
                reachable[end + 1] = True
    return reachable[-1]


def lis_quadratic(data):
    values = _numbers(data)
    lengths = [1] * len(values)
    for i in range(len(values)):
        for j in range(i):
            if values[j] < values[i]:
                lengths[i] = max(lengths[i], 1 + lengths[j])
    return max(lengths, default=0)


def lis_tails(data):
    tails = []
    for value in _numbers(data):
        index = bisect_left(tails, value)
        if index == len(tails):
            tails.append(value)
        else:
            tails[index] = value
    return len(tails)


def _lis_choices(data, memoized):
    values = _numbers(data, limit=60 if memoized else 20)
    visit = _expansion_budget()
    def solve(i, previous):
        if not memoized:
            visit()
        if i == len(values):
            return 0
        skipped = solve(i + 1, previous)
        taken = 1 + solve(i + 1, i) if previous < 0 or values[i] > values[previous] else 0
        return max(skipped, taken)
    if memoized:
        solve = cache(solve)
    return solve(0, -1)


def lis_recursion(data):
    return _lis_choices(data, False)


def lis_memo_choices(data):
    return _lis_choices(data, True)


def lis_memo_suffix(data):
    values = _numbers(data)
    @cache
    def solve(i):
        return 1 + max((solve(j) for j in range(i + 1, len(values)) if values[j] > values[i]), default=0)
    return max((solve(i) for i in range(len(values))), default=0)


def lis_choice_table(data):
    values = _numbers(data, limit=35)
    n = len(values)
    table = [[0] * (n + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for previous in range(i - 1, -2, -1):
            table[i][previous + 1] = max(table[i + 1][previous + 1], 1 + table[i + 1][i + 1] if previous < 0 or values[i] > values[previous] else 0)
    return table[0][0]


def lis_segment_tree(data):
    values = _numbers(data)
    ranks = {value: rank for rank, value in enumerate(sorted(set(values)))}
    size = 1
    while size < len(ranks):
        size *= 2
    tree = [0] * (2 * size)
    def query(left, right):
        left, right, answer = left + size, right + size, 0
        while left < right:
            if left & 1:
                answer = max(answer, tree[left])
                left += 1
            if right & 1:
                right -= 1
                answer = max(answer, tree[right])
            left //= 2
            right //= 2
        return answer
    for value in values:
        rank = ranks[value]
        length = query(0, rank) + 1
        position = size + rank
        tree[position] = max(tree[position], length)
        while position > 1:
            position //= 2
            tree[position] = max(tree[2 * position], tree[2 * position + 1])
    return tree[1]


def _partition_input(data):
    values = _numbers(data, low=0, high=100)
    total = sum(values)
    if total > 2000:
        raise ValueError("Use a teaching sum no larger than 2000")
    return values, total


def partition_table(data):
    values, total = _partition_input(data)
    if total % 2:
        return False
    target = total // 2
    reachable = [True] + [False] * target
    for value in values:
        for amount in range(target, value - 1, -1):
            reachable[amount] |= reachable[amount - value]
    return reachable[target]


def partition_set(data):
    values, total = _partition_input(data)
    if total % 2:
        return False
    target, reachable = total // 2, {0}
    for value in values:
        reachable |= {amount + value for amount in reachable if amount + value <= target}
    return target in reachable


def _partition_search(data, memoized):
    values, total = _partition_input(data)
    if total % 2:
        return False
    visit = _expansion_budget()
    def solve(i, remaining):
        if not memoized:
            visit()
        if remaining == 0:
            return True
        if i == len(values) or remaining < 0:
            return False
        return solve(i + 1, remaining - values[i]) or solve(i + 1, remaining)
    if memoized:
        solve = cache(solve)
    return solve(0, total // 2)


def partition_recursion(data):
    return _partition_search(data, False)


def partition_memo(data):
    return _partition_search(data, True)


def partition_full_table(data):
    values, total = _partition_input(data)
    if total % 2:
        return False
    target = total // 2
    table = [[False] * (target + 1) for _ in range(len(values) + 1)]
    table[0][0] = True
    for i, value in enumerate(values, 1):
        for amount in range(target + 1):
            table[i][amount] = table[i - 1][amount] or amount >= value and table[i - 1][amount - value]
    return table[-1][-1]


def partition_limited(data):
    values, total = _partition_input(data)
    if total % 2:
        return False
    target, high = total // 2, 0
    reachable = [True] + [False] * target
    for value in values:
        high = min(target, high + value)
        for amount in range(high, value - 1, -1):
            reachable[amount] |= reachable[amount - value]
        if reachable[target]:
            return True
    return reachable[target]


def partition_bitset(data):
    values, total = _partition_input(data)
    if total % 2:
        return False
    bits = 1
    for value in values:
        bits |= bits << value
    return bool(bits >> (total // 2) & 1)


SOLUTIONS = {
    "climbing-stairs": {"table": stairs_table, "memo": stairs_memo, "reference-recursion": stairs_recursion, "reference-dynamic-programming-space-optimized": stairs_rolling, "reference-matrix-exponentiation": stairs_matrix, "reference-math": stairs_math},
    "min-cost-climbing-stairs": {"table": min_cost_table, "rolling": min_cost_rolling, "reference-recursion": min_cost_recursion, "reference-dynamic-programming-top-down": min_cost_memo},
    "house-robber": {"rolling": rob_rolling, "memo": rob_memo, "reference-recursion": rob_recursion, "reference-dynamic-programming-bottom-up": rob_table},
    "house-robber-ii": {"split": rob_circle_rolling, "memo": rob_circle_memo, "reference-recursion": rob_circle_recursion, "reference-dynamic-programming-bottom-up": rob_circle_table},
    "longest-palindromic-substring": {"centers": longest_pal_centers, "table": longest_pal_table, "reference-brute-force": longest_pal_brute, "reference-manacher-s-algorithm": longest_pal_manacher},
    "palindromic-substrings": {"centers": count_pal_centers, "table": count_pal_table, "reference-brute-force": count_pal_brute, "reference-manacher-s-algorithm": count_pal_manacher, "reference-two-pointers-optimal": count_pal_runs},
    "decode-ways": {"table": decode_table, "memo": decode_memo, "reference-recursion": decode_recursion, "reference-dynamic-programming-space-optimized": decode_rolling},
    "coin-change": {"table": coin_min_table, "bfs": coin_min_bfs, "reference-recursion": coin_min_recursion, "reference-dynamic-programming-top-down": coin_min_memo},
    "maximum-product-subarray": {"extremes": product_extremes, "enumerate": product_enumerate, "reference-prefix-suffix": product_prefix_suffix, "reference-sliding-window": product_window},
    "word-break": {"table": word_break_table, "memo": word_break_memo, "reference-recursion": word_break_recursion, "reference-recursion-hash-set": word_break_hash_recursion, "reference-dynamic-programming-bottom-up": word_break_forward, "reference-dynamic-programming-trie": word_break_trie},
    "longest-increasing-subsequence": {"quadratic": lis_quadratic, "tails": lis_tails, "reference-recursion": lis_recursion, "reference-dynamic-programming-top-down-i": lis_memo_choices, "reference-dynamic-programming-top-down-ii": lis_memo_suffix, "reference-dynamic-programming-bottom-up-i": lis_choice_table, "reference-segment-tree": lis_segment_tree},
    "partition-equal-subset-sum": {"subset-table": partition_table, "reachable-set": partition_set, "reference-recursion": partition_recursion, "reference-dynamic-programming-top-down": partition_memo, "reference-dynamic-programming-bottom-up": partition_full_table, "reference-dynamic-programming-optimal": partition_limited, "reference-dynamic-programming-bitset": partition_bitset},
}
