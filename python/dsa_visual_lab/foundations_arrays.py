"""Arrays and hashing: each exported function implements its named method."""
from collections import Counter
import heapq
from .foundations_common import (require, integer, numbers, text, strings, safe,
                                utf16_key, utf16_length, compact_json)


def duplicate_set(data):
    seen = set()
    for value in numbers(data["nums"]):
        if value in seen:
            return True
        seen.add(value)
    return False


def duplicate_sort(data):
    values = sorted(numbers(data["nums"]))
    return any(a == b for a, b in zip(values, values[1:]))


def duplicate_brute(data):
    values = numbers(data["nums"])
    for i in range(len(values)):
        for j in range(i + 1, len(values)):
            if values[i] == values[j]:
                return True
    return False


def duplicate_set_length(data):
    values = numbers(data["nums"])
    return len(set(values)) != len(values)


def anagram_frequency(data):
    balances = Counter(text(data["s"]))
    balances.subtract(text(data["t"], "t"))
    return all(count == 0 for count in balances.values())


def anagram_sort(data):
    return sorted(text(data["s"])) == sorted(text(data["t"], "t"))


def anagram_array(data):
    first, second = text(data["s"]), text(data["t"], "t")
    alphabet = sorted(set(first + second), key=utf16_key)
    indices = {char: i for i, char in enumerate(alphabet)}
    balances = [0] * len(alphabet)
    for char in first:
        balances[indices[char]] += 1
    for char in second:
        balances[indices[char]] -= 1
    return all(count == 0 for count in balances)


def pair_input(data):
    return numbers(data["nums"]), integer(data["target"], "target", -2000000, 2000000)


def two_sum_brute(data):
    values, target = pair_input(data)
    for i in range(len(values)):
        for j in range(i + 1, len(values)):
            if values[i] + values[j] == target:
                return [i, j]
    return []


def two_sum_two_pass(data):
    values, target = pair_input(data)
    indices = {value: i for i, value in enumerate(values)}
    for i, value in enumerate(values):
        j = indices.get(target - value)
        if j is not None and j != i:
            return sorted([i, j])
    return []


def two_sum_one_pass(data):
    values, target = pair_input(data)
    indices = {}
    for i, value in enumerate(values):
        if target - value in indices:
            return [indices[target - value], i]
        indices[value] = i
    return []


def two_sum_sorting(data):
    values, target = pair_input(data)
    items = sorted((value, i) for i, value in enumerate(values))
    left, right = 0, len(items) - 1
    while left < right:
        total = items[left][0] + items[right][0]
        if total == target:
            return sorted([items[left][1], items[right][1]])
        if total < target:
            left += 1
        else:
            right -= 1
    return []


def sorted_groups(groups):
    result = [sorted(group, key=utf16_key) for group in groups.values()]
    return sorted(result, key=lambda group: utf16_key(compact_json(group)))


def group_sorted_key(data):
    groups = {}
    for word in strings(data["strs"]):
        key = "".join(sorted(word, key=utf16_key))
        groups.setdefault(key, []).append(word)
    return sorted_groups(groups)


def group_frequency_key(data):
    groups = {}
    for word in strings(data["strs"]):
        key = tuple(sorted(Counter(word).items(), key=lambda item: utf16_key(item[0])))
        groups.setdefault(key, []).append(word)
    return sorted_groups(groups)


def frequency_input(data):
    values = numbers(data["nums"])
    counts = Counter(values)
    return values, counts, integer(data["k"], "k", 0, len(counts))


def frequent_sort(data):
    _, counts, k = frequency_input(data)
    return sorted(counts, key=lambda value: (-counts[value], value))[:k]


def frequent_buckets(data):
    values, counts, k = frequency_input(data)
    buckets = [[] for _ in range(len(values) + 1)]
    for value, count in counts.items():
        buckets[count].append(value)
    result = []
    for bucket in reversed(buckets):
        for value in sorted(bucket):
            if len(result) == k:
                return result
            result.append(value)
    return result


def frequent_heap(data):
    _, counts, k = frequency_input(data)
    heap = []
    for value, count in counts.items():
        # The weakest retained value has lowest frequency, then largest value.
        heapq.heappush(heap, (count, -value))
        if len(heap) > k:
            heapq.heappop(heap)
    return [-negative for count, negative in sorted(heap, key=lambda item: (-item[0], -item[1]))]


def product_brute(data):
    values = numbers(data["nums"], limit=14)
    result = []
    for i in range(len(values)):
        product = 1
        for j, value in enumerate(values):
            if j != i:
                product = safe(product * value)
        result.append(product)
    return result


def product_rolling(data):
    values = numbers(data["nums"], limit=14)
    result, product = [1] * len(values), 1
    for i, value in enumerate(values):
        result[i] = product
        product = safe(product * value)
    product = 1
    for i in range(len(values) - 1, -1, -1):
        result[i] = safe(result[i] * product)
        product *= values[i]
    return result


def product_tables(data):
    values = numbers(data["nums"], limit=14)
    left, right = [1] * len(values), [1] * len(values)
    for i in range(1, len(values)):
        left[i] = safe(left[i - 1] * values[i - 1])
    for i in range(len(values) - 2, -1, -1):
        right[i] = safe(right[i + 1] * values[i + 1])
    return [safe(a * b) for a, b in zip(left, right)]


def product_division(data):
    values = numbers(data["nums"], limit=14)
    product, zeros = 1, 0
    for value in values:
        if value == 0:
            zeros += 1
        else:
            product = safe(product * value)
    return [0 if zeros > 1 else (product if value == 0 else 0) if zeros else product // value for value in values]


def sudoku_input(data):
    board = data["board"]
    require(isinstance(board, list) and len(board) == 9 and all(isinstance(row, list) and len(row) == 9 and all(isinstance(cell, str) and cell in ".123456789" and len(cell) == 1 for cell in row) for row in board), "board must be a 9 by 9 grid of digit strings or dots.")
    return board


def sudoku_sets(data):
    board = sudoku_input(data)
    rows, columns, boxes = [set() for _ in range(9)], [set() for _ in range(9)], [set() for _ in range(9)]
    for r in range(9):
        for c in range(9):
            digit, box = board[r][c], r // 3 * 3 + c // 3
            if digit == ".":
                continue
            if digit in rows[r] or digit in columns[c] or digit in boxes[box]:
                return False
            rows[r].add(digit)
            columns[c].add(digit)
            boxes[box].add(digit)
    return True


def sudoku_units(data):
    board = sudoku_input(data)
    units = list(board) + [list(column) for column in zip(*board)]
    units += [[board[r + dr][c + dc] for dr in range(3) for dc in range(3)] for r in (0, 3, 6) for c in (0, 3, 6)]
    for unit in units:
        digits = [digit for digit in unit if digit != "."]
        if len(set(digits)) != len(digits):
            return False
    return True


def sudoku_bitmask(data):
    board = sudoku_input(data)
    rows, columns, boxes = [0] * 9, [0] * 9, [0] * 9
    for r in range(9):
        for c in range(9):
            if board[r][c] == ".":
                continue
            bit, box = 1 << (int(board[r][c]) - 1), r // 3 * 3 + c // 3
            if rows[r] & bit or columns[c] & bit or boxes[box] & bit:
                return False
            rows[r] |= bit
            columns[c] |= bit
            boxes[box] |= bit
    return True


def decode_utf16_records(encoded_bytes, lengths, cursor):
    decoded = []
    for length in lengths:
        decoded.append(encoded_bytes[cursor:cursor + 2 * length].decode("utf-16-be", errors="surrogatepass"))
        cursor += 2 * length
    return decoded


def codec_prefix(data):
    words = strings(data["strs"])
    encoded = "".join(f"{utf16_length(word)}#{word}" for word in words)
    raw, cursor, decoded = utf16_key(encoded), 0, []
    while cursor < len(raw):
        delimiter = raw.find(b"\x00#", cursor)
        length = int(raw[cursor:delimiter].decode("utf-16-be"))
        cursor = delimiter + 2
        decoded.extend(decode_utf16_records(raw, [length], cursor))
        cursor += 2 * length
    return {"encoded": encoded, "decoded": decoded}


def codec_header(data):
    words = strings(data["strs"])
    encoded = ",".join(str(utf16_length(word)) for word in words) + "#" + "".join(words)
    header, _ = encoded.split("#", 1)
    lengths = [int(value) for value in header.split(",")] if header else []
    decoded = decode_utf16_records(utf16_key(encoded), lengths, (len(header) + 1) * 2)
    return {"encoded": encoded, "decoded": decoded}


def consecutive_starts(data):
    values = set(numbers(data["nums"]))
    best = 0
    for value in values:
        if value - 1 not in values:
            end = value
            while end in values:
                end += 1
            best = max(best, end - value)
    return best


def consecutive_sort(data):
    values = sorted(set(numbers(data["nums"])))
    best = length = 0
    for i, value in enumerate(values):
        length = length + 1 if i and value == values[i - 1] + 1 else 1
        best = max(best, length)
    return best


def consecutive_brute(data):
    values = numbers(data["nums"])
    best = 0
    for start in values:
        length = 0
        while start + length in values:
            length += 1
        best = max(best, length)
    return best


def consecutive_boundary(data):
    lengths, best = {}, 0
    for value in numbers(data["nums"]):
        if value in lengths:
            continue
        left, right = lengths.get(value - 1, 0), lengths.get(value + 1, 0)
        total = left + right + 1
        lengths[value] = lengths[value - left] = lengths[value + right] = total
        best = max(best, total)
    return best


SOLUTIONS = {
    "contains-duplicate": {"set": duplicate_set, "sort": duplicate_sort, "brute-force": duplicate_brute, "set-length": duplicate_set_length},
    "valid-anagram": {"frequency": anagram_frequency, "sort": anagram_sort, "frequency-array": anagram_array},
    "two-sum": {"brute-force": two_sum_brute, "two-pass-map": two_sum_two_pass, "one-pass-map": two_sum_one_pass, "sorting": two_sum_sorting},
    "group-anagrams": {"sorted-key": group_sorted_key, "frequency-key": group_frequency_key},
    "top-k-frequent-elements": {"sort": frequent_sort, "buckets": frequent_buckets, "min-heap": frequent_heap},
    "product-of-array-except-self": {"brute-force": product_brute, "prefix-suffix": product_rolling, "prefix-suffix-arrays": product_tables, "division": product_division},
    "valid-sudoku": {"sets": sudoku_sets, "unit-scan": sudoku_units, "bitmask": sudoku_bitmask},
    "encode-and-decode-strings": {"length-prefix": codec_prefix, "length-header": codec_header},
    "longest-consecutive-sequence": {"set-starts": consecutive_starts, "sort": consecutive_sort, "brute-force": consecutive_brute, "boundary-map": consecutive_boundary},
}
