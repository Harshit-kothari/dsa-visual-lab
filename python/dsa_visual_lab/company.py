"""Original Python solutions for the twenty company-priority lessons.

Each entry accepts the same JSON object as its corresponding animation.
Working copies preserve the supplied input. Only the Python standard library
is required; these functions do not call the browser or JavaScript runners.
"""
from collections import Counter, OrderedDict, defaultdict
from itertools import permutations
import re


def integer(value, name="value", low=-1_000_000, high=1_000_000):
    if type(value) is not int or not low <= value <= high:
        raise ValueError(f"{name} must be an integer from {low} through {high}")
    return value


def integers(values, name="nums", limit=60):
    if not isinstance(values, list) or len(values) > limit:
        raise ValueError(f"{name} must be a list with at most {limit} integers")
    return [integer(value, name) for value in values]


def string(value, name="s", limit=120):
    if not isinstance(value, str) or len(value) > limit:
        raise ValueError(f"{name} must be a string of at most {limit} characters")
    return value


def strings(values, name="strs", limit=20, width=80):
    if not isinstance(values, list) or len(values) > limit:
        raise ValueError(f"{name} must contain at most {limit} strings")
    return [string(value, name, width) for value in values]


def sorted_numbers(data):
    values = integers(data["nums"], limit=100)
    if any(a > b for a, b in zip(values, values[1:])):
        raise ValueError("nums must be sorted in ascending order")
    return values


def prefix_horizontal(data):
    """Trim a candidate until it is a prefix of each next word."""
    words = strings(data["strs"])
    prefix = words[0] if words else ""
    for word in words[1:]:
        while not word.startswith(prefix):
            prefix = prefix[:-1]
    return prefix


def prefix_vertical(data):
    """Accept one character column only after every word agrees."""
    words = strings(data["strs"])
    if not words:
        return ""
    for column, character in enumerate(words[0]):
        if any(column >= len(word) or word[column] != character for word in words):
            return words[0][:column]
    return words[0]


def encoded_string(data):
    value = string(data["s"])
    if re.fullmatch(r"[a-zA-Z0-9\[\]]*", value) is None:
        raise ValueError("Use letters and counted bracket groups")
    return value


def decoded_limit(value):
    if len(value) > 512:
        raise ValueError("Expanded teaching output may contain at most 512 characters")
    return value


def decode_stack(data):
    """Save the outer prefix and repetition count at each opening bracket."""
    text = encoded_string(data)
    stack, current, digits = [], "", ""
    for character in text:
        if character.isdigit():
            digits += character
        elif character == "[":
            if not digits or not 1 <= int(digits) <= 30 or len(stack) >= 12:
                raise ValueError("Use counts 1..30 and at most twelve nested groups")
            stack.append((current, int(digits)))
            current, digits = "", ""
        elif character == "]":
            if digits or not stack:
                raise ValueError("Balance brackets and place counts before groups")
            prefix, count = stack.pop()
            current = decoded_limit(prefix + current * count)
        else:
            if digits:
                raise ValueError("A repetition count must precede an opening bracket")
            current = decoded_limit(current + character)
    if stack or digits:
        raise ValueError("Finish every repetition group")
    return current


def decode_recursive(data):
    """Each recursive call decodes exactly one bracket level."""
    text, index = encoded_string(data), 0

    def segment(depth):
        nonlocal index
        if depth > 12:
            raise ValueError("Use at most twelve nested groups")
        result = ""
        while index < len(text) and text[index] != "]":
            if text[index].isalpha():
                result = decoded_limit(result + text[index])
                index += 1
            else:
                start = index
                while index < len(text) and text[index].isdigit():
                    index += 1
                if start == index or index == len(text) or text[index] != "[":
                    raise ValueError("A count must precede an opening bracket")
                count = int(text[start:index])
                if not 1 <= count <= 30:
                    raise ValueError("Use repetition counts from one through thirty")
                index += 1
                inner = segment(depth + 1)
                if index == len(text) or text[index] != "]":
                    raise ValueError("A closing bracket is missing")
                index += 1
                result = decoded_limit(result + inner * count)
        return result

    answer = segment(0)
    if index != len(text):
        raise ValueError("An unmatched closing bracket remains")
    return answer


def subarray_prefix_counts(data):
    values, target = integers(data["nums"]), integer(data["k"], "k")
    counts, prefix, total = {0: 1}, 0, 0
    for value in values:
        prefix += value
        total += counts.get(prefix - target, 0)
        counts[prefix] = counts.get(prefix, 0) + 1
    return total


def subarray_enumerate(data):
    values, target = integers(data["nums"]), integer(data["k"], "k")
    count = 0
    for start in range(len(values)):
        total = 0
        for end in range(start, len(values)):
            total += values[end]
            count += total == target
    return count


def input_characters(data):
    values = strings(data["chars"], "chars", 70, 1)
    if any(len(value) != 1 for value in values):
        raise ValueError("Each item must be one Unicode code point")
    return values


def compression_read_write(data):
    values = input_characters(data)
    read = write = 0
    while read < len(values):
        end = read + 1
        while end < len(values) and values[end] == values[read]:
            end += 1
        character, count = values[read], end - read
        values[write] = character
        write += 1
        if count > 1:
            for digit in str(count):
                values[write] = digit
                write += 1
        read = end
    return {"length": write, "chars": values[:write]}


def compression_groups(data):
    values = input_characters(data)
    result, current, count = [], None, 0
    for character in values + [None]:
        if character == current:
            count += 1
        else:
            if count:
                result.append(current)
                if count > 1:
                    result.extend(str(count))
            current, count = character, 1
    return {"length": len(result), "chars": result}


def move_zeroes_write(data):
    values, write = integers(data["nums"]), 0
    for read in range(len(values)):
        if values[read] != 0:
            values[write] = values[read]
            write += 1
    while write < len(values):
        values[write] = 0
        write += 1
    return values


def move_zeroes_buffer(data):
    values = integers(data["nums"])
    result = [value for value in values if value != 0]
    result.extend([0] * (len(values) - len(result)))
    return result


def color_values(data):
    values = integers(data["nums"])
    if any(value not in (0, 1, 2) for value in values):
        raise ValueError("Colors are encoded as zero, one or two")
    return values


def sort_colors_dutch(data):
    values = color_values(data)
    low = current = 0
    high = len(values) - 1
    while current <= high:
        if values[current] == 0:
            values[low], values[current] = values[current], values[low]
            low += 1
            current += 1
        elif values[current] == 2:
            values[high], values[current] = values[current], values[high]
            high -= 1
        else:
            current += 1
    return values


def sort_colors_counting(data):
    counts = [0, 0, 0]
    for value in color_values(data):
        counts[value] += 1
    return [color for color in range(3) for _ in range(counts[color])]


def asteroid_values(data):
    values = integers(data["asteroids"], "asteroids")
    if 0 in values:
        raise ValueError("Asteroids must have nonzero signed sizes")
    return values


def asteroid_stack(data):
    survivors = []
    for asteroid in asteroid_values(data):
        alive = True
        while alive and asteroid < 0 and survivors and survivors[-1] > 0:
            if survivors[-1] < -asteroid:
                survivors.pop()
            else:
                if survivors[-1] == -asteroid:
                    survivors.pop()
                alive = False
        if alive:
            survivors.append(asteroid)
    return survivors


def asteroid_repeat_pairs(data):
    values = asteroid_values(data)
    changed = True
    while changed:
        changed = False
        for index in range(len(values) - 1):
            left, right = values[index:index + 2]
            if left > 0 > right:
                values[index:index + 2] = [left] if left > -right else [right] if left < -right else []
                changed = True
                break
    return values


def merge_input(data):
    left = integers(data["nums1"], "nums1", 100)
    right = integers(data["nums2"], "nums2", 100)
    m, n = integer(data["m"], "m", 0, 100), integer(data["n"], "n", 0, 100)
    if len(left) != m + n or len(right) != n:
        raise ValueError("nums1 needs m meaningful values and n spare slots; nums2 needs n values")
    if any(a > b for a, b in zip(left[:m], left[1:m])) or any(a > b for a, b in zip(right, right[1:])):
        raise ValueError("Both meaningful prefixes must be sorted")
    return left, right, m, n


def merge_backward(data):
    left, right, m, n = merge_input(data)
    i, j, write = m - 1, n - 1, m + n - 1
    while j >= 0:
        if i >= 0 and left[i] > right[j]:
            left[write] = left[i]
            i -= 1
        else:
            left[write] = right[j]
            j -= 1
        write -= 1
    return left


def merge_buffer(data):
    left, right, m, n = merge_input(data)
    result, i, j = [], 0, 0
    while i < m or j < n:
        if j == n or (i < m and left[i] <= right[j]):
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1
    return result


ROMAN_VALUES = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}
ROMAN_TOKENS = [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"), (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]


def roman_input(data):
    text = string(data["s"], limit=15)
    if not text or re.fullmatch(r"M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})", text) is None:
        raise ValueError("Use a canonical Roman numeral from I through MMMCMXCIX")
    return text


def roman_look_ahead(data):
    text, total = roman_input(data), 0
    for index, character in enumerate(text):
        value = ROMAN_VALUES[character]
        total += -value if index + 1 < len(text) and value < ROMAN_VALUES[text[index + 1]] else value
    return total


def roman_right_to_left(data):
    greatest = total = 0
    for character in reversed(roman_input(data)):
        value = ROMAN_VALUES[character]
        total += -value if value < greatest else value
        greatest = max(greatest, value)
    return total


def justify_greedy(data):
    words = strings(data["words"], "words", 30, 50)
    width = integer(data["maxWidth"], "maxWidth", 1, 50)
    if any(not word or len(word) > width or any(not "!" <= char <= "~" for char in word) for word in words):
        raise ValueError("Use nonempty ASCII words, each fitting the line width")
    lines, start = [], 0
    while start < len(words):
        end, letters = start, 0
        while end < len(words) and letters + len(words[end]) + end - start <= width:
            letters += len(words[end])
            end += 1
        gaps = end - start - 1
        if end == len(words) or gaps == 0:
            line = " ".join(words[start:end]).ljust(width)
        else:
            each, extra = divmod(width - letters, gaps)
            line = "".join(words[index] + (" " * (each + (index - start < extra)) if index + 1 < end else "") for index in range(start, end))
        lines.append(line)
        start = end
    return lines


def missing_positive_cyclic(data):
    values = integers(data["nums"])
    for index in range(len(values)):
        while 1 <= values[index] <= len(values) and values[values[index] - 1] != values[index]:
            home = values[index] - 1
            values[index], values[home] = values[home], values[index]
    for index, value in enumerate(values):
        if value != index + 1:
            return index + 1
    return len(values) + 1


def missing_positive_set(data):
    values = integers(data["nums"])
    present = {value for value in values if value > 0}
    return next(candidate for candidate in range(1, len(values) + 2) if candidate not in present)


def range_bounds(data):
    values, target = sorted_numbers(data), integer(data["target"], "target")

    def bound(strict):
        left, right = 0, len(values)
        while left < right:
            middle = (left + right) // 2
            if values[middle] < target or (strict and values[middle] == target):
                left = middle + 1
            else:
                right = middle
        return left

    first = bound(False)
    return [-1, -1] if first == len(values) or values[first] != target else [first, bound(True) - 1]


def range_scan(data):
    values, target = sorted_numbers(data), integer(data["target"], "target")
    first = last = -1
    for index, value in enumerate(values):
        if value == target:
            if first < 0:
                first = index
            last = index
    return [first, last]


def permutation_pivot(data):
    values = integers(data["nums"])
    pivot = len(values) - 2
    while pivot >= 0 and values[pivot] >= values[pivot + 1]:
        pivot -= 1
    if pivot >= 0:
        successor = len(values) - 1
        while values[successor] <= values[pivot]:
            successor -= 1
        values[pivot], values[successor] = values[successor], values[pivot]
    left, right = pivot + 1, len(values) - 1
    while left < right:
        values[left], values[right] = values[right], values[left]
        left += 1
        right -= 1
    return values


def permutation_enumerate(data):
    values = integers(data["nums"], limit=6)
    orderings = sorted(set(permutations(values)))
    current = orderings.index(tuple(values))
    return list(orderings[(current + 1) % len(orderings)])


def palindrome_half(data):
    value = integer(data["x"], "x", -2147483648, 2147483647)
    if value < 0 or (value != 0 and value % 10 == 0):
        return False
    reversed_half = 0
    while value > reversed_half:
        reversed_half = reversed_half * 10 + value % 10
        value //= 10
    return value == reversed_half or value == reversed_half // 10


def palindrome_string(data):
    digits = str(integer(data["x"], "x", -2147483648, 2147483647))
    left, right = 0, len(digits) - 1
    while left < right:
        if digits[left] != digits[right]:
            return False
        left += 1
        right -= 1
    return True


def peak_input(data):
    values = integers(data["nums"], limit=100)
    if any(a == b for a, b in zip(values, values[1:])):
        raise ValueError("Adjacent values must differ")
    return values


def peak_binary(data):
    values = peak_input(data)
    if not values:
        return -1
    left, right = 0, len(values) - 1
    while left < right:
        middle = (left + right) // 2
        if values[middle] < values[middle + 1]:
            left = middle + 1
        else:
            right = middle
    return left


def peak_scan(data):
    values = peak_input(data)
    for index, value in enumerate(values):
        if (index == 0 or value > values[index - 1]) and (index + 1 == len(values) or value > values[index + 1]):
            return index
    return -1


def roman_greedy(data):
    remaining = integer(data["num"], "num", 1, 3999)
    result = []
    for value, token in ROMAN_TOKENS:
        while remaining >= value:
            result.append(token)
            remaining -= value
    return "".join(result)


def roman_place_tables(data):
    value = integer(data["num"], "num", 1, 3999)
    tables = [("", "M", "MM", "MMM"), ("", "C", "CC", "CCC", "CD", "D", "DC", "DCC", "DCCC", "CM"), ("", "X", "XX", "XXX", "XL", "L", "LX", "LXX", "LXXX", "XC"), ("", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX")]
    return "".join(table[value // divisor % 10] for table, divisor in zip(tables, [1000, 100, 10, 1]))


def calculator_tokens(data):
    text = string(data["s"])
    if re.fullmatch(r"\s*\d+(?:\s*[+\-*/]\s*\d+)*\s*", text, flags=re.ASCII) is None:
        raise ValueError("Use nonnegative operands and + - * /, without unary signs or parentheses")
    tokens = re.findall(r"\d+|[+\-*/]", text)
    for operand in tokens[::2]:
        integer(int(operand), "operand", 0, 1_000_000)
    return tokens


def safe_total(value):
    if abs(value) > 9007199254740991:
        raise ValueError("The intermediate result exceeds the shared safe integer domain")
    return value


def multiplicative(left, right, operator):
    if operator == "*":
        return safe_total(left * right)
    if right == 0:
        raise ValueError("Division by zero")
    quotient = abs(left) // abs(right)
    return -quotient if (left < 0) != (right < 0) else quotient


def calculator_stack(data):
    tokens, terms, operator = calculator_tokens(data), [], "+"
    for index in range(0, len(tokens), 2):
        value = int(tokens[index])
        if operator == "+":
            terms.append(value)
        elif operator == "-":
            terms.append(-value)
        else:
            terms.append(multiplicative(terms.pop(), value, operator))
        operator = tokens[index + 1] if index + 1 < len(tokens) else None
    total = 0
    for term in terms:
        total = safe_total(total + term)
    return total


def calculator_last_term(data):
    tokens, total, last, operator = calculator_tokens(data), 0, 0, "+"
    for index in range(0, len(tokens), 2):
        value = int(tokens[index])
        if operator in ("+", "-"):
            total = safe_total(total + last)
            last = value if operator == "+" else -value
        else:
            last = multiplicative(last, value, operator)
        operator = tokens[index + 1] if index + 1 < len(tokens) else None
    return safe_total(total + last)


def stock_prices(data):
    values = integers(data["prices"], "prices")
    if any(value < 0 for value in values):
        raise ValueError("Stock prices must be nonnegative")
    return values


def stock_positive_differences(data):
    prices, profit = stock_prices(data), 0
    for previous, current in zip(prices, prices[1:]):
        profit += max(0, current - previous)
    return profit


def stock_holding_dp(data):
    cash, holding = 0, float("-inf")
    for price in stock_prices(data):
        cash, holding = max(cash, holding + price), max(holding, cash - price)
    return cash


def operations(data, names):
    result = data["ops"]
    if not isinstance(result, list) or len(result) > 100:
        raise ValueError("Use at most one hundred operations")
    for operation in result:
        if not isinstance(operation, list) or not operation or operation[0] not in names or len(operation) != names[operation[0]] + 1:
            raise ValueError("Invalid operation name or argument count")
        for value in operation[1:]:
            integer(value, "operation argument")
    return result


def random_array_map(data):
    """A dense array and value-to-index map support average O(1) operations."""
    ops = operations(data, {"insert": 1, "remove": 1, "getRandom": 0})
    state = integer(data["seed"], "seed", 0, 4294967295)
    values, positions, output = [], {}, []
    for operation in ops:
        name = operation[0]
        value = operation[1] if len(operation) > 1 else None
        if name == "insert":
            fresh = value not in positions
            if fresh:
                positions[value] = len(values)
                values.append(value)
            output.append(fresh)
        elif name == "remove":
            found = value in positions
            if found:
                index, last = positions[value], values[-1]
                values[index], positions[last] = last, index
                values.pop()
                del positions[value]
            output.append(found)
        else:
            if not values:
                raise ValueError("getRandom needs a nonempty set")
            state = (state * 1664525 + 1013904223) & 0xFFFFFFFF
            output.append(values[(state * len(values)) // 4294967296])
    return output


def random_set_scan(data):
    """Use dictionary keys as an insertion-ordered set; copy before indexing."""
    ops = operations(data, {"insert": 1, "remove": 1, "getRandom": 0})
    state = integer(data["seed"], "seed", 0, 4294967295)
    values, output = {}, []
    for operation in ops:
        name = operation[0]
        value = operation[1] if len(operation) > 1 else None
        if name == "insert":
            output.append(value not in values)
            values[value] = None
        elif name == "remove":
            output.append(value in values)
            values.pop(value, None)
        else:
            if not values:
                raise ValueError("getRandom needs a nonempty set")
            state = (state * 1664525 + 1013904223) & 0xFFFFFFFF
            members = list(values)
            output.append(members[(state * len(members)) // 4294967296])
    return output


def lfu_buckets(data):
    ops = operations(data, {"get": 1, "put": 2})
    capacity = integer(data["capacity"], "capacity", 0, 20)
    values, buckets, minimum, output = {}, defaultdict(OrderedDict), 0, []

    def touch(key):
        nonlocal minimum
        value, frequency = values[key]
        del buckets[frequency][key]
        if not buckets[frequency]:
            del buckets[frequency]
            if minimum == frequency:
                minimum += 1
        values[key] = (value, frequency + 1)
        buckets[frequency + 1][key] = None

    for operation in ops:
        name, key = operation[:2]
        if name == "get":
            output.append(values[key][0] if key in values else -1)
            if key in values:
                touch(key)
        else:
            output.append(None)
            if capacity == 0:
                continue
            if key in values:
                values[key] = (operation[2], values[key][1])
                touch(key)
            else:
                if len(values) == capacity:
                    victim, _ = buckets[minimum].popitem(last=False)
                    del values[victim]
                    if not buckets[minimum]:
                        del buckets[minimum]
                values[key] = (operation[2], 1)
                buckets[1][key] = None
                minimum = 1
    return output


def lfu_scan(data):
    ops = operations(data, {"get": 1, "put": 2})
    capacity = integer(data["capacity"], "capacity", 0, 20)
    values, output = {}, []
    for time, operation in enumerate(ops):
        name, key = operation[:2]
        if name == "get":
            output.append(values[key][0] if key in values else -1)
            if key in values:
                value, frequency, _ = values[key]
                values[key] = (value, frequency + 1, time)
        else:
            output.append(None)
            if capacity == 0:
                continue
            if key in values:
                values[key] = (operation[2], values[key][1] + 1, time)
            else:
                if len(values) == capacity:
                    victim = min(values, key=lambda resident: values[resident][1:])
                    del values[victim]
                values[key] = (operation[2], 1, time)
    return output


SOLUTIONS = {
    "longest-common-prefix": {"horizontal": prefix_horizontal, "vertical": prefix_vertical},
    "decode-string": {"stack": decode_stack, "recursive": decode_recursive},
    "subarray-sum-equals-k": {"prefix-counts": subarray_prefix_counts, "enumerate": subarray_enumerate},
    "string-compression": {"read-write": compression_read_write, "groups": compression_groups},
    "move-zeroes": {"write-pointer": move_zeroes_write, "buffer": move_zeroes_buffer},
    "sort-colors": {"dutch-flag": sort_colors_dutch, "counting": sort_colors_counting},
    "asteroid-collision": {"stack": asteroid_stack, "repeat-pairs": asteroid_repeat_pairs},
    "merge-sorted-array": {"backward": merge_backward, "buffer": merge_buffer},
    "roman-to-integer": {"look-ahead": roman_look_ahead, "right-to-left": roman_right_to_left},
    "text-justification": {"greedy-spacing": justify_greedy},
    "first-missing-positive": {"cyclic-placement": missing_positive_cyclic, "set": missing_positive_set},
    "find-first-and-last-position-of-element-in-sorted-array": {"bounds": range_bounds, "scan": range_scan},
    "next-permutation": {"pivot-reverse": permutation_pivot, "enumerate-small": permutation_enumerate},
    "palindrome-number": {"reverse-half": palindrome_half, "string-ends": palindrome_string},
    "find-peak-element": {"slope-binary": peak_binary, "scan": peak_scan},
    "integer-to-roman": {"greedy-symbols": roman_greedy, "place-tables": roman_place_tables},
    "basic-calculator-ii": {"term-stack": calculator_stack, "last-term": calculator_last_term},
    "best-time-to-buy-and-sell-stock-ii": {"positive-differences": stock_positive_differences, "holding-dp": stock_holding_dp},
    "insert-delete-getrandom-o1": {"array-map": random_array_map, "set-scan": random_set_scan},
    "lfu-cache": {"frequency-buckets": lfu_buckets, "scan-victim": lfu_scan},
}
