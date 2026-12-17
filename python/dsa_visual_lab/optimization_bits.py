"""Matrix, decimal arithmetic and fixed-width bit algorithms, in Python."""
from collections import Counter
import math


def checked_int(value, name="n", low=-2147483648, high=2147483647):
    if type(value) is not int or not low <= value <= high:
        raise ValueError(f"{name} must be an integer from {low} through {high}")
    return value


def matrix_input(data, square=False):
    rows = data["matrix"]
    if not isinstance(rows, list) or len(rows) > 12 or any(not isinstance(row, list) or len(row) > 12 for row in rows):
        raise ValueError("Use a matrix with at most twelve rows and columns")
    width = len(rows[0]) if rows else 0
    if any(len(row) != width for row in rows) or (square and len(rows) != width):
        raise ValueError("Use equal row lengths and a square for rotation")
    return [[checked_int(value, "cell", -1_000_000, 1_000_000) for value in row] for row in rows]


def rotate_transpose(data):
    matrix = matrix_input(data, square=True)
    for row in range(len(matrix)):
        for column in range(row + 1, len(matrix)):
            matrix[row][column], matrix[column][row] = matrix[column][row], matrix[row][column]
    for row in matrix:
        row.reverse()
    return matrix


def rotate_four_way(data):
    matrix = matrix_input(data, square=True)
    size = len(matrix)
    for layer in range(size // 2):
        last = size - 1 - layer
        for column in range(layer, last):
            offset = column - layer
            top = matrix[layer][column]
            matrix[layer][column] = matrix[last - offset][layer]
            matrix[last - offset][layer] = matrix[last][last - offset]
            matrix[last][last - offset] = matrix[column][last]
            matrix[column][last] = top
    return matrix


def rotate_copy(data):
    matrix = matrix_input(data, square=True)
    size = len(matrix)
    result = [[0] * size for _ in range(size)]
    for row in range(size):
        for column in range(size):
            result[column][size - 1 - row] = matrix[row][column]
    return result


def rotate_reverse_transpose(data):
    matrix = matrix_input(data, square=True)
    matrix.reverse()
    for row in range(len(matrix)):
        for column in range(row + 1, len(matrix)):
            matrix[row][column], matrix[column][row] = matrix[column][row], matrix[row][column]
    return matrix


def spiral_boundaries(data):
    matrix = matrix_input(data)
    if not matrix or not matrix[0]:
        return []
    top, bottom, left, right = 0, len(matrix) - 1, 0, len(matrix[0]) - 1
    result = []
    while top <= bottom and left <= right:
        for column in range(left, right + 1):
            result.append(matrix[top][column])
        top += 1
        for row in range(top, bottom + 1):
            result.append(matrix[row][right])
        right -= 1
        if top <= bottom:
            for column in range(right, left - 1, -1):
                result.append(matrix[bottom][column])
            bottom -= 1
        if left <= right:
            for row in range(bottom, top - 1, -1):
                result.append(matrix[row][left])
            left += 1
    return result


def spiral_walk(data):
    matrix = matrix_input(data)
    if not matrix or not matrix[0]:
        return []
    rows, columns = len(matrix), len(matrix[0])
    directions, seen, result = [(0, 1), (1, 0), (0, -1), (-1, 0)], set(), []
    row = column = direction = 0
    for _ in range(rows * columns):
        result.append(matrix[row][column])
        seen.add((row, column))
        dr, dc = directions[direction]
        nr, nc = row + dr, column + dc
        if not (0 <= nr < rows and 0 <= nc < columns) or (nr, nc) in seen:
            direction = (direction + 1) % 4
            dr, dc = directions[direction]
        row += dr
        column += dc
    return result


def spiral_recursive(data):
    matrix = matrix_input(data)
    result = []

    def ring(top, bottom, left, right):
        if top > bottom or left > right:
            return
        result.extend(matrix[top][left:right + 1])
        result.extend(matrix[row][right] for row in range(top + 1, bottom + 1))
        if top < bottom:
            result.extend(matrix[bottom][column] for column in range(right - 1, left - 1, -1))
        if left < right:
            result.extend(matrix[row][left] for row in range(bottom - 1, top, -1))
        ring(top + 1, bottom - 1, left + 1, right - 1)

    ring(0, len(matrix) - 1, 0, len(matrix[0]) - 1 if matrix else -1)
    return result


def zeroes_sets(data):
    matrix = matrix_input(data)
    rows, columns = set(), set()
    for r, row in enumerate(matrix):
        for c, value in enumerate(row):
            if value == 0:
                rows.add(r)
                columns.add(c)
    for r, row in enumerate(matrix):
        for c in range(len(row)):
            if r in rows or c in columns:
                row[c] = 0
    return matrix


def zeroes_markers(data):
    matrix = matrix_input(data)
    if not matrix or not matrix[0]:
        return matrix
    first_row = 0 in matrix[0]
    first_column = any(row[0] == 0 for row in matrix)
    for r in range(1, len(matrix)):
        for c in range(1, len(matrix[0])):
            if matrix[r][c] == 0:
                matrix[r][0] = matrix[0][c] = 0
    for r in range(1, len(matrix)):
        for c in range(1, len(matrix[0])):
            if matrix[r][0] == 0 or matrix[0][c] == 0:
                matrix[r][c] = 0
    if first_row:
        matrix[0] = [0] * len(matrix[0])
    if first_column:
        for row in matrix:
            row[0] = 0
    return matrix


def zeroes_brute(data):
    matrix = matrix_input(data)
    original = [row[:] for row in matrix]
    for r, row in enumerate(original):
        for c, value in enumerate(row):
            if value == 0:
                for i in range(len(matrix)):
                    matrix[i][c] = 0
                for j in range(len(row)):
                    matrix[r][j] = 0
    return matrix


def digit_square(value):
    total = 0
    while value:
        value, digit = divmod(value, 10)
        total += digit * digit
    return total


def happy_seen(data):
    value, seen = checked_int(data["n"], low=1), set()
    while value != 1 and value not in seen:
        seen.add(value)
        value = digit_square(value)
    return value == 1


def happy_floyd(data):
    slow = fast = checked_int(data["n"], low=1)
    while True:
        slow = digit_square(slow)
        fast = digit_square(digit_square(fast))
        if slow == fast:
            return slow == 1


def happy_brent(data):
    checkpoint = checked_int(data["n"], low=1)
    moving, block, distance = digit_square(checkpoint), 1, 1
    while checkpoint != moving:
        if distance == block:
            checkpoint, block, distance = moving, block * 2, 0
        moving = digit_square(moving)
        distance += 1
    return moving == 1


def decimal_digits(data):
    digits = data["digits"]
    if not isinstance(digits, list) or not 1 <= len(digits) <= 60:
        raise ValueError("Use one through sixty decimal digits")
    result = [checked_int(digit, "digit", 0, 9) for digit in digits]
    if len(result) > 1 and result[0] == 0:
        raise ValueError("A multi-digit value cannot have a leading zero")
    return result


def plus_carry(data):
    digits = decimal_digits(data)
    for index in range(len(digits) - 1, -1, -1):
        if digits[index] < 9:
            digits[index] += 1
            return digits
        digits[index] = 0
    return [1] + digits


def plus_recursive(data):
    digits = decimal_digits(data)

    def add(index):
        if index < 0:
            digits.insert(0, 1)
            return
        digits[index] = (digits[index] + 1) % 10
        if digits[index] == 0:
            add(index - 1)

    add(len(digits) - 1)
    return digits


def plus_iteration_two(data):
    digits = decimal_digits(data)
    carry = 1
    for index in range(len(digits) - 1, -1, -1):
        carry, digits[index] = divmod(digits[index] + carry, 10)
    if carry:
        digits.insert(0, carry)
    return digits


def power_input(data, brute=False):
    base, exponent = data["x"], checked_int(data["n"], low=-200 if brute else -2147483648, high=200 if brute else 2147483647)
    if type(base) not in (int, float) or not math.isfinite(base) or not -1000 <= base <= 1000:
        raise ValueError("x must be finite and between -1000 and 1000")
    if base == 0 and exponent < 0:
        raise ValueError("Zero cannot have a negative exponent")
    base = float(base)
    return (1 / base if exponent < 0 else base), abs(exponent)


def finite_power(value):
    if not math.isfinite(value):
        raise ValueError("The power overflows the teaching numeric range")
    return value


def power_iterative(data):
    base, exponent = power_input(data)
    result = 1
    while exponent:
        if exponent % 2:
            result *= base
        exponent //= 2
        if exponent:
            base *= base
    return finite_power(result)


def power_recursive(data):
    base, exponent = power_input(data)

    def power(remaining):
        if remaining == 0:
            return 1
        half = power(remaining // 2)
        return half * half * (base if remaining % 2 else 1)

    return finite_power(power(exponent))


def power_brute(data):
    base, exponent = power_input(data, brute=True)
    result = 1
    for _ in range(exponent):
        result = finite_power(result * base)
    return result


def decimal_string(value):
    if not isinstance(value, str) or not 1 <= len(value) <= 24 or any(char not in "0123456789" for char in value):
        raise ValueError("Use one through twenty-four decimal characters")
    return value.lstrip("0") or "0"


def multiply_slots(data):
    left, right = decimal_string(data["num1"]), decimal_string(data["num2"])
    slots = [0] * (len(left) + len(right))
    for i in range(len(left) - 1, -1, -1):
        for j in range(len(right) - 1, -1, -1):
            value = int(left[i]) * int(right[j]) + slots[i + j + 1]
            slots[i + j + 1] = value % 10
            slots[i + j] += value // 10
    return "".join(map(str, slots)).lstrip("0") or "0"


def decimal_add(left, right):
    i, j, carry, result = len(left) - 1, len(right) - 1, 0, []
    while i >= 0 or j >= 0 or carry:
        total = (int(left[i]) if i >= 0 else 0) + (int(right[j]) if j >= 0 else 0) + carry
        result.append(str(total % 10))
        carry, i, j = total // 10, i - 1, j - 1
    return "".join(reversed(result)) or "0"


def multiply_partial_rows(data):
    left, right = decimal_string(data["num1"]), decimal_string(data["num2"])
    total = "0"
    for position, digit in enumerate(reversed(right)):
        row, carry = [], 0
        for character in reversed(left):
            value = int(character) * int(digit) + carry
            row.append(str(value % 10))
            carry = value // 10
        if carry:
            row.append(str(carry))
        total = decimal_add(total, "".join(reversed(row)) + "0" * position)
    return total.lstrip("0") or "0"


def square_operations(data):
    operations = data["operations"]
    if not isinstance(operations, list) or len(operations) > 30:
        raise ValueError("Use at most thirty point operations")
    result = []
    for item in operations:
        if not isinstance(item, list) or len(item) != 2 or item[0] not in ("add", "count") or not isinstance(item[1], list) or len(item[1]) != 2:
            raise ValueError("Use [add/count, [x,y]] operations")
        result.append((item[0], [checked_int(value, "coordinate", -100, 100) for value in item[1]]))
    return result


def squares_diagonals(data):
    counts, result = Counter(), []
    for operation, (x, y) in square_operations(data):
        if operation == "add":
            counts[x, y] += 1
            result.append(None)
        else:
            total = 0
            for (a, b), copies in counts.items():
                if a != x and b != y and abs(a - x) == abs(b - y):
                    total += copies * counts[a, y] * counts[x, b]
            result.append(total)
    return result


def squares_vertical(data):
    counts, result = Counter(), []
    for operation, (x, y) in square_operations(data):
        if operation == "add":
            counts[x, y] += 1
            result.append(None)
        else:
            total = 0
            for (a, b), copies in counts.items():
                if a == x and b != y:
                    side = b - y
                    total += copies * (counts[x + side, y] * counts[x + side, b] + counts[x - side, y] * counts[x - side, b])
            result.append(total)
    return result


def single_input(data):
    values = data["nums"]
    if not isinstance(values, list) or not 1 <= len(values) <= 60:
        raise ValueError("Use one through sixty signed integers")
    values = [checked_int(value, "value") for value in values]
    frequencies = Counter(values)
    if sum(count == 1 for count in frequencies.values()) != 1 or any(count not in (1, 2) for count in frequencies.values()):
        raise ValueError("Exactly one value occurs once; every other value occurs twice")
    return values


def single_xor(data):
    result = 0
    for value in single_input(data):
        result ^= value
    return result


def single_counts(data):
    counts = Counter(single_input(data))
    return next(value for value, count in counts.items() if count == 1)


def single_brute(data):
    values = single_input(data)
    for candidate in values:
        count = 0
        for value in values:
            count += value == candidate
        if count == 1:
            return candidate


def single_set(data):
    present = set()
    for value in single_input(data):
        if value in present:
            present.remove(value)
        else:
            present.add(value)
    return next(iter(present))


def single_sorting(data):
    values = sorted(single_input(data))
    for index in range(0, len(values), 2):
        if index + 1 == len(values) or values[index] != values[index + 1]:
            return values[index]


def unsigned_input(data):
    return checked_int(data["n"], low=0, high=0xFFFFFFFF)


def bits_clear(data):
    value, count = unsigned_input(data), 0
    while value:
        value &= value - 1
        count += 1
    return count


def bits_scan(data):
    value, count = unsigned_input(data), 0
    for position in range(32):
        count += (value >> position) & 1
    return count


def bits_discard(data):
    value, count = unsigned_input(data), 0
    while value:
        count += value & 1
        value >>= 1
    return count


def bits_builtin(data):
    return bin(unsigned_input(data)).count("1")


def counts_input(data):
    return checked_int(data["n"], low=0, high=200)


def counting_half(data):
    counts = [0] * (counts_input(data) + 1)
    for value in range(1, len(counts)):
        counts[value] = counts[value >> 1] + (value & 1)
    return counts


def counting_independent(data):
    result = []
    for value in range(counts_input(data) + 1):
        count = 0
        while value:
            value &= value - 1
            count += 1
        result.append(count)
    return result


def counting_scan(data):
    return [sum((value >> position) & 1 for position in range(32)) for value in range(counts_input(data) + 1)]


def counting_builtin(data):
    return [len(bin(value)[2:].replace("0", "")) for value in range(counts_input(data) + 1)]


def counting_offset(data):
    counts, offset = [0] * (counts_input(data) + 1), 1
    for value in range(1, len(counts)):
        if value == offset * 2:
            offset = value
        counts[value] = 1 + counts[value - offset]
    return counts


def reverse_bits_shift(data):
    remaining, result = unsigned_input(data), 0
    for _ in range(32):
        result = (result << 1) | (remaining & 1)
        remaining >>= 1
    return result


def reverse_bits_string(data):
    return int(f"{unsigned_input(data):032b}"[::-1], 2)


def reverse_bits_blocks(data):
    value = unsigned_input(data)
    for shift, mask in ((1, 0x55555555), (2, 0x33333333), (4, 0x0F0F0F0F), (8, 0x00FF00FF)):
        value = (((value >> shift) & mask) | ((value & mask) << shift)) & 0xFFFFFFFF
    return ((value >> 16) | (value << 16)) & 0xFFFFFFFF


def missing_input(data):
    values = data["nums"]
    if not isinstance(values, list) or len(values) > 100:
        raise ValueError("Use at most one hundred values")
    values = [checked_int(value, "value", 0, len(values)) for value in values]
    if len(set(values)) != len(values):
        raise ValueError("The values must be distinct")
    return values


def missing_xor(data):
    values = missing_input(data)
    result = len(values)
    for index, value in enumerate(values):
        result ^= index ^ value
    return result


def missing_sum(data):
    values = missing_input(data)
    return len(values) * (len(values) + 1) // 2 - sum(values)


def missing_sorting(data):
    values = sorted(missing_input(data))
    for index, value in enumerate(values):
        if index != value:
            return index
    return len(values)


def missing_set(data):
    values = missing_input(data)
    present = set(values)
    return next(value for value in range(len(values) + 1) if value not in present)


def signed32(value):
    value &= 0xFFFFFFFF
    return value if value < 0x80000000 else value - 0x100000000


def sum_xor_carry(data):
    left, right = checked_int(data["a"], "a"), checked_int(data["b"], "b")
    left &= 0xFFFFFFFF
    right &= 0xFFFFFFFF
    while right:
        left, right = (left ^ right) & 0xFFFFFFFF, ((left & right) << 1) & 0xFFFFFFFF
    return signed32(left)


def sum_full_adder(data):
    left, right = checked_int(data["a"], "a"), checked_int(data["b"], "b")
    result = carry = 0
    for position in range(32):
        x, y = (left >> position) & 1, (right >> position) & 1
        bit = x ^ y ^ carry
        carry = (x & y) | ((x ^ y) & carry)
        result |= bit << position
    return signed32(result)


def sum_unit_ripple(data):
    result = checked_int(data["a"], "a") & 0xFFFFFFFF
    right = checked_int(data["b"], "b", -1000, 1000)
    for _ in range(abs(right)):
        mask = 1
        if right >= 0:
            while mask <= 0x80000000 and result & mask:
                result ^= mask
                mask <<= 1
        else:
            while mask <= 0x80000000 and not result & mask:
                result ^= mask
                mask <<= 1
        result = (result ^ mask) & 0xFFFFFFFF
    return signed32(result)


def checked_reverse(value):
    return value if -2147483648 <= value <= 2147483647 else 0


def reverse_integer_digits(data):
    value = checked_int(data["x"], "x")
    remaining, result = abs(value), 0
    while remaining:
        remaining, digit = divmod(remaining, 10)
        result = result * 10 + digit
    return checked_reverse(-result if value < 0 else result)


def reverse_integer_string(data):
    value = checked_int(data["x"], "x")
    result = int(str(abs(value))[::-1])
    return checked_reverse(-result if value < 0 else result)


def reverse_integer_recursive(data):
    value = checked_int(data["x"], "x")

    def reverse(remaining, result):
        if remaining == 0:
            return result
        return reverse(remaining // 10, result * 10 + remaining % 10)

    result = reverse(abs(value), 0)
    return checked_reverse(-result if value < 0 else result)


SOLUTIONS = {
    "rotate-image": {"transpose-reverse": rotate_transpose, "four-way": rotate_four_way, "reference-brute-force": rotate_copy, "reference-reverse-and-transpose": rotate_reverse_transpose},
    "spiral-matrix": {"boundaries": spiral_boundaries, "walk": spiral_walk, "reference-recursion": spiral_recursive},
    "set-matrix-zeroes": {"sets": zeroes_sets, "markers": zeroes_markers, "reference-brute-force": zeroes_brute},
    "happy-number": {"seen": happy_seen, "floyd": happy_floyd, "reference-fast-and-slow-pointers-ii": happy_brent},
    "plus-one": {"carry": plus_carry, "recursive": plus_recursive, "reference-iteration-ii": plus_iteration_two},
    "powx-n": {"iterative": power_iterative, "recursive": power_recursive, "reference-brute-force": power_brute},
    "multiply-strings": {"slots": multiply_slots, "partial-rows": multiply_partial_rows},
    "detect-squares": {"diagonals": squares_diagonals, "vertical-side": squares_vertical},
    "single-number": {"xor": single_xor, "counts": single_counts, "reference-brute-force": single_brute, "reference-hash-set": single_set, "reference-sorting": single_sorting},
    "number-of-1-bits": {"clear-lowest": bits_clear, "scan-32": bits_scan, "reference-bit-mask-ii": bits_discard, "reference-built-in-function": bits_builtin},
    "counting-bits": {"half-dp": counting_half, "independent": counting_independent, "reference-bit-manipulation-i": counting_scan, "reference-in-built-function": counting_builtin, "reference-bit-manipulation-optimal": counting_offset},
    "reverse-bits": {"shift": reverse_bits_shift, "string": reverse_bits_string, "reference-bit-manipulation-optimal": reverse_bits_blocks},
    "missing-number": {"xor": missing_xor, "sum": missing_sum, "reference-sorting": missing_sorting, "reference-hash-set": missing_set},
    "sum-of-two-integers": {"xor-carry": sum_xor_carry, "full-adder": sum_full_adder, "reference-brute-force": sum_unit_ripple},
    "reverse-integer": {"digits": reverse_integer_digits, "string": reverse_integer_string, "reference-recursion": reverse_integer_recursive},
}
