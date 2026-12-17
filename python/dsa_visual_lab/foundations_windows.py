"""Two pointers, water boundaries, and sliding-window teaching solutions."""
from collections import Counter, deque
import heapq
from .foundations_common import numbers, text, integer, ordered, nonnegative


def ascii_alphanumeric(char):
    return "a" <= char <= "z" or "A" <= char <= "Z" or "0" <= char <= "9"


def palindrome_pointers(data):
    value = text(data["s"], limit=160)
    left, right = 0, len(value) - 1
    while left < right:
        while left < right and not ascii_alphanumeric(value[left]):
            left += 1
        while left < right and not ascii_alphanumeric(value[right]):
            right -= 1
        if value[left].lower() != value[right].lower():
            return False
        left += 1
        right -= 1
    return True


def palindrome_reverse(data):
    chars = [char.lower() for char in text(data["s"], limit=160) if ascii_alphanumeric(char)]
    return chars == chars[::-1]


def sorted_pair_input(data):
    return ordered(numbers(data["numbers"], "numbers")), integer(data["target"], "target", -2000000, 2000000)


def sorted_sum_pointers(data):
    values, target = sorted_pair_input(data)
    left, right = 0, len(values) - 1
    while left < right:
        total = values[left] + values[right]
        if total == target:
            return [left + 1, right + 1]
        if total < target:
            left += 1
        else:
            right -= 1
    return []


def sorted_sum_binary(data):
    values, target = sorted_pair_input(data)
    for i, value in enumerate(values):
        left, right = i + 1, len(values) - 1
        while left <= right:
            middle = (left + right) // 2
            if values[middle] == target - value:
                return [i + 1, middle + 1]
            if values[middle] < target - value:
                left = middle + 1
            else:
                right = middle - 1
    return []


def sorted_sum_brute(data):
    values, target = sorted_pair_input(data)
    for i in range(len(values)):
        for j in range(i + 1, len(values)):
            if values[i] + values[j] == target:
                return [i + 1, j + 1]
    return []


def sorted_sum_map(data):
    values, target = sorted_pair_input(data)
    seen = {}
    for i, value in enumerate(values):
        if target - value in seen:
            return [seen[target - value] + 1, i + 1]
        seen[value] = i
    return []


def three_sum_brute(data):
    values, found = numbers(data["nums"], limit=24), set()
    for i in range(len(values)):
        for j in range(i + 1, len(values)):
            for k in range(j + 1, len(values)):
                if values[i] + values[j] + values[k] == 0:
                    found.add(tuple(sorted((values[i], values[j], values[k]))))
    return [list(triple) for triple in sorted(found)]


def three_sum_pointers(data):
    values, result = sorted(numbers(data["nums"], limit=24)), []
    for i in range(len(values) - 2):
        if i and values[i] == values[i - 1]:
            continue
        left, right = i + 1, len(values) - 1
        while left < right:
            total = values[i] + values[left] + values[right]
            if total < 0:
                left += 1
            elif total > 0:
                right -= 1
            else:
                result.append([values[i], values[left], values[right]])
                left += 1
                right -= 1
                while left < right and values[left] == values[left - 1]:
                    left += 1
                while left < right and values[right] == values[right + 1]:
                    right -= 1
    return result


def three_sum_map(data):
    values, found = numbers(data["nums"], limit=24), set()
    for i, first in enumerate(values):
        seen = set()
        for second in values[i + 1:]:
            third = -first - second
            if third in seen:
                found.add(tuple(sorted((first, second, third))))
            seen.add(second)
    return [list(triple) for triple in sorted(found)]


def water_heights(data):
    return nonnegative(numbers(data["height"], "height"))


def container_brute(data):
    heights, best = water_heights(data), 0
    for left in range(len(heights)):
        for right in range(left + 1, len(heights)):
            best = max(best, (right - left) * min(heights[left], heights[right]))
    return best


def container_pointers(data):
    heights = water_heights(data)
    left, right, best = 0, len(heights) - 1, 0
    while left < right:
        best = max(best, (right - left) * min(heights[left], heights[right]))
        if heights[left] <= heights[right]:
            left += 1
        else:
            right -= 1
    return best


def rain_tables(data):
    heights = water_heights(data)
    left, right, peak = [], [0] * len(heights), 0
    for height in heights:
        peak = max(peak, height)
        left.append(peak)
    peak = 0
    for i in range(len(heights) - 1, -1, -1):
        peak = max(peak, heights[i])
        right[i] = peak
    return sum(min(a, b) - height for a, b, height in zip(left, right, heights))


def rain_pointers(data):
    heights = water_heights(data)
    left, right, left_max, right_max, total = 0, len(heights) - 1, 0, 0, 0
    while left <= right:
        left_max, right_max = max(left_max, heights[left]), max(right_max, heights[right])
        if left_max <= right_max:
            total += left_max - heights[left]
            left += 1
        else:
            total += right_max - heights[right]
            right -= 1
    return total


def rain_brute(data):
    heights, total = water_heights(data), 0
    for i, height in enumerate(heights):
        total += min(max(heights[:i + 1]), max(heights[i:])) - height
    return total


def rain_stack(data):
    heights, stack, total = water_heights(data), [], 0
    for right, height in enumerate(heights):
        while stack and height > heights[stack[-1]]:
            floor = stack.pop()
            if not stack:
                break
            left = stack[-1]
            total += (right - left - 1) * (min(heights[left], height) - heights[floor])
        stack.append(right)
    return total


def stock_brute(data):
    prices, best = nonnegative(numbers(data["prices"], "prices")), 0
    for buy in range(len(prices)):
        for sell in range(buy + 1, len(prices)):
            best = max(best, prices[sell] - prices[buy])
    return best


def stock_minimum(data):
    prices = nonnegative(numbers(data["prices"], "prices"))
    minimum, best = float("inf"), 0
    for price in prices:
        best = max(best, price - minimum)
        minimum = min(minimum, price)
    return best


def stock_dp(data):
    prices = nonnegative(numbers(data["prices"], "prices"))
    if not prices:
        return 0
    minimum, profit = [prices[0]], [0]
    for price in prices[1:]:
        profit.append(max(profit[-1], price - minimum[-1]))
        minimum.append(min(minimum[-1], price))
    return profit[-1]


def window_chars(data, name="s"):
    return list(text(data[name], name, 60))


def distinct_brute(data):
    chars, best = window_chars(data), 0
    for left in range(len(chars)):
        seen = set()
        for char in chars[left:]:
            if char in seen:
                break
            seen.add(char)
            best = max(best, len(seen))
    return best


def distinct_last_seen(data):
    chars, seen, left, best = window_chars(data), {}, 0, 0
    for right, char in enumerate(chars):
        left = max(left, seen.get(char, -1) + 1)
        seen[char] = right
        best = max(best, right - left + 1)
    return best


def distinct_set(data):
    chars, seen, left, best = window_chars(data), set(), 0, 0
    for right, char in enumerate(chars):
        while char in seen:
            seen.remove(chars[left])
            left += 1
        seen.add(char)
        best = max(best, right - left + 1)
    return best


def replacement_input(data):
    chars = window_chars(data)
    return chars, integer(data["k"], "k", 0, len(chars))


def replacement_brute(data):
    chars, k = replacement_input(data)
    best = 0
    for left in range(len(chars)):
        counts, peak = Counter(), 0
        for right in range(left, len(chars)):
            counts[chars[right]] += 1
            peak = max(peak, counts[chars[right]])
            if right - left + 1 - peak <= k:
                best = max(best, right - left + 1)
    return best


def replacement_exact_window(data):
    chars, k = replacement_input(data)
    counts, left, best = Counter(), 0, 0
    for right, char in enumerate(chars):
        counts[char] += 1
        while right - left + 1 - max(counts.values()) > k:
            counts[chars[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best


def replacement_historical(data):
    chars, k = replacement_input(data)
    counts, left, best, peak = Counter(), 0, 0, 0
    for right, char in enumerate(chars):
        counts[char] += 1
        peak = max(peak, counts[char])
        while right - left + 1 - peak > k:
            counts[chars[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best


def permutation_sorted(data):
    pattern, value = window_chars(data, "s1"), window_chars(data, "s2")
    target = sorted(pattern)
    return any(sorted(value[left:left + len(pattern)]) == target for left in range(len(value) - len(pattern) + 1))


def permutation_frequency(data):
    pattern, value = window_chars(data, "s1"), window_chars(data, "s2")
    need, current, size = Counter(pattern), Counter(), len(pattern)
    if not size:
        return True
    for right, char in enumerate(value):
        current[char] += 1
        if right >= size:
            leaving = value[right - size]
            current[leaving] -= 1
            if current[leaving] == 0:
                del current[leaving]
        if right + 1 >= size and current == need:
            return True
    return False


def permutation_independent(data):
    pattern, value = window_chars(data, "s1"), window_chars(data, "s2")
    need = Counter(pattern)
    return any(Counter(value[left:left + len(pattern)]) == need for left in range(len(value) - len(pattern) + 1))


def permutation_matches(data):
    pattern, value = window_chars(data, "s1"), window_chars(data, "s2")
    if not pattern:
        return True
    need, current, matches = Counter(pattern), Counter(), 0
    def change(char, delta):
        nonlocal matches
        if char in need and current.get(char) == need[char]:
            matches -= 1
        current[char] += delta
        if current[char] == 0:
            del current[char]
        if char in need and current.get(char) == need[char]:
            matches += 1
    for right, char in enumerate(value):
        change(char, 1)
        if right >= len(pattern):
            change(value[right - len(pattern)], -1)
        if right + 1 >= len(pattern) and matches == len(need):
            return True
    return False


def minimum_window_brute(data):
    chars, target = window_chars(data), window_chars(data, "t")
    if not target:
        return ""
    need, best = Counter(target), None
    for left in range(len(chars)):
        current = Counter()
        for right in range(left, len(chars)):
            current[chars[right]] += 1
            if all(current[char] >= count for char, count in need.items()):
                if best is None or right - left + 1 < len(best):
                    best = chars[left:right + 1]
                break
    return "".join(best or [])


def minimum_window_sliding(data):
    chars, target = window_chars(data), window_chars(data, "t")
    if not target:
        return ""
    need, current, missing, left, best = Counter(target), Counter(), len(target), 0, None
    for right, char in enumerate(chars):
        current[char] += 1
        if current[char] <= need[char]:
            missing -= 1
        while missing == 0:
            if best is None or right - left + 1 < len(best):
                best = chars[left:right + 1]
            drop = chars[left]
            current[drop] -= 1
            if current[drop] < need[drop]:
                missing += 1
            left += 1
    return "".join(best or [])


def maximum_input(data):
    values = numbers(data["nums"])
    return values, integer(data["k"], "k", 1, max(1, len(values)))


def maximum_scan(data):
    values, k = maximum_input(data)
    return [max(values[left:left + k]) for left in range(len(values) - k + 1)]


def maximum_deque(data):
    values, k = maximum_input(data)
    candidates, result = deque(), []
    for right, value in enumerate(values):
        while candidates and candidates[0] <= right - k:
            candidates.popleft()
        while candidates and values[candidates[-1]] <= value:
            candidates.pop()
        candidates.append(right)
        if right >= k - 1:
            result.append(values[candidates[0]])
    return result


def maximum_segment_tree(data):
    values, k = maximum_input(data)
    n, result = len(values), []
    tree = [float("-inf")] * n + values
    for i in range(n - 1, 0, -1):
        tree[i] = max(tree[2 * i], tree[2 * i + 1])
    for start in range(n - k + 1):
        left, right, best = start + n, start + k + n, float("-inf")
        while left < right:
            if left % 2:
                best = max(best, tree[left])
                left += 1
            if right % 2:
                right -= 1
                best = max(best, tree[right])
            left, right = left // 2, right // 2
        result.append(best)
    return result


def maximum_heap(data):
    values, k = maximum_input(data)
    heap, result = [], []
    for right, value in enumerate(values):
        heapq.heappush(heap, (-value, -right))
        while heap and -heap[0][1] <= right - k:
            heapq.heappop(heap)
        if right >= k - 1:
            result.append(-heap[0][0])
    return result


def maximum_blocks(data):
    values, k = maximum_input(data)
    left, right = [0] * len(values), [0] * len(values)
    for i, value in enumerate(values):
        left[i] = value if i % k == 0 else max(left[i - 1], value)
    for i in range(len(values) - 1, -1, -1):
        right[i] = values[i] if i == len(values) - 1 or (i + 1) % k == 0 else max(right[i + 1], values[i])
    return [max(right[start], left[start + k - 1]) for start in range(len(values) - k + 1)]


SOLUTIONS = {
    "valid-palindrome": {"two-pointers": palindrome_pointers, "reverse": palindrome_reverse},
    "two-sum-ii-input-array-is-sorted": {"two-pointers": sorted_sum_pointers, "binary-search": sorted_sum_binary, "brute-force": sorted_sum_brute, "hash-map": sorted_sum_map},
    "3sum": {"brute-force": three_sum_brute, "two-pointers": three_sum_pointers, "hash-map": three_sum_map},
    "container-with-most-water": {"brute-force": container_brute, "two-pointers": container_pointers},
    "trapping-rain-water": {"prefix-suffix": rain_tables, "two-pointers": rain_pointers, "brute-force": rain_brute, "monotonic-stack": rain_stack},
    "best-time-to-buy-and-sell-stock": {"brute-force": stock_brute, "minimum-so-far": stock_minimum, "dynamic-programming": stock_dp},
    "longest-substring-without-repeating-characters": {"brute-force": distinct_brute, "last-seen": distinct_last_seen, "set-window": distinct_set},
    "longest-repeating-character-replacement": {"brute-force": replacement_brute, "sliding-window": replacement_exact_window, "historical-max": replacement_historical},
    "permutation-in-string": {"sorted-windows": permutation_sorted, "frequency-window": permutation_frequency, "independent-counts": permutation_independent, "matched-counts": permutation_matches},
    "minimum-window-substring": {"brute-force": minimum_window_brute, "sliding-window": minimum_window_sliding},
    "sliding-window-maximum": {"scan-windows": maximum_scan, "monotonic-deque": maximum_deque, "segment-tree": maximum_segment_tree, "heap": maximum_heap, "block-dp": maximum_blocks},
}
