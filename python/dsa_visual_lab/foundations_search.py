"""Binary search variants, timestamp AVL maps, and sorted-array medians."""
import bisect
from .foundations_common import require, integer, numbers, ordered, text


def search_input(data):
    return ordered(numbers(data["nums"])), integer(data["target"], "target")


def binary_iterative(data):
    values, target = search_input(data)
    left, right = 0, len(values) - 1
    while left <= right:
        middle = (left + right) // 2
        if values[middle] == target:
            return middle
        if values[middle] < target:
            left = middle + 1
        else:
            right = middle - 1
    return -1


def binary_linear(data):
    values, target = search_input(data)
    for i, value in enumerate(values):
        if value == target:
            return i
        if value > target:
            break
    return -1


def binary_recursive(data):
    values, target = search_input(data)
    def visit(left, right):
        if left > right:
            return -1
        middle = (left + right) // 2
        if values[middle] == target:
            return middle
        return visit(middle + 1, right) if values[middle] < target else visit(left, middle - 1)
    return visit(0, len(values) - 1)


def binary_lower(data):
    values, target = search_input(data)
    left, right = 0, len(values)
    while left < right:
        middle = (left + right) // 2
        if values[middle] < target:
            left = middle + 1
        else:
            right = middle
    return left if left < len(values) and values[left] == target else -1


def binary_upper(data):
    values, target = search_input(data)
    left, right = 0, len(values)
    while left < right:
        middle = (left + right) // 2
        if values[middle] <= target:
            left = middle + 1
        else:
            right = middle
    index = left - 1
    return index if index >= 0 and values[index] == target else -1


def binary_native(data):
    values, target = search_input(data)
    try:
        return values.index(target)
    except ValueError:
        return -1


def binary_library(data):
    values, target = search_input(data)
    index = bisect.bisect_left(values, target)
    return index if index < len(values) and values[index] == target else -1


def matrix_input(data):
    matrix = data["matrix"]
    require(isinstance(matrix, list) and len(matrix) <= 12 and all(isinstance(row, list) and len(row) <= 12 for row in matrix), "Use at most 12 matrix rows and columns.")
    columns = len(matrix[0]) if matrix else 0
    require(all(len(row) == columns for row in matrix), "matrix must be rectangular.")
    flat = [integer(value, "matrix value") for row in matrix for value in row]
    ordered(flat)
    return matrix, flat, columns, integer(data["target"], "target")


def matrix_flat(data):
    matrix, flat, columns, target = matrix_input(data)
    left, right = 0, len(flat) - 1
    while left <= right:
        middle = (left + right) // 2
        value = matrix[middle // columns][middle % columns]
        if value == target:
            return True
        if value < target:
            left = middle + 1
        else:
            right = middle - 1
    return False


def matrix_scan(data):
    matrix, flat, columns, target = matrix_input(data)
    for row in matrix:
        for value in row:
            if value == target:
                return True
            if value > target:
                return False
    return False


def matrix_staircase(data):
    matrix, flat, columns, target = matrix_input(data)
    row, column = 0, columns - 1
    while row < len(matrix) and column >= 0:
        value = matrix[row][column]
        if value == target:
            return True
        if value > target:
            column -= 1
        else:
            row += 1
    return False


def matrix_row_column(data):
    matrix, flat, columns, target = matrix_input(data)
    if not flat:
        return False
    top, bottom = 0, len(matrix) - 1
    while top <= bottom:
        row = (top + bottom) // 2
        if target < matrix[row][0]:
            bottom = row - 1
        elif target > matrix[row][-1]:
            top = row + 1
        else:
            left, right = 0, columns - 1
            while left <= right:
                middle = (left + right) // 2
                if matrix[row][middle] == target:
                    return True
                if matrix[row][middle] < target:
                    left = middle + 1
                else:
                    right = middle - 1
            return False
    return False


def koko_input(data):
    piles = numbers(data["piles"], "piles", 25, 1, 100)
    require(bool(piles), "piles must not be empty.")
    return piles, integer(data["h"], "h", len(piles), 100000)


def koko_binary(data):
    piles, allowed = koko_input(data)
    left, right = 1, max(piles)
    while left < right:
        speed = (left + right) // 2
        hours = sum((pile + speed - 1) // speed for pile in piles)
        if hours <= allowed:
            right = speed
        else:
            left = speed + 1
    return left


def koko_linear(data):
    piles, allowed = koko_input(data)
    for speed in range(1, max(piles) + 1):
        if sum((pile + speed - 1) // speed for pile in piles) <= allowed:
            return speed


def rotated_values(data, nonempty=False):
    values = numbers(data["nums"])
    require(not nonempty or bool(values), "nums must not be empty.")
    require(len(set(values)) == len(values), "Rotated values must be distinct.")
    drops = sum(value > values[(i + 1) % len(values)] for i, value in enumerate(values))
    require(drops <= 1, "nums must be a rotation of a strictly increasing array.")
    return values


def minimum_pivot(data):
    values = rotated_values(data, True)
    left, right = 0, len(values) - 1
    while left < right:
        middle = (left + right) // 2
        if values[middle] > values[right]:
            left = middle + 1
        else:
            right = middle
    return values[left]


def minimum_scan(data):
    values = rotated_values(data, True)
    best = values[0]
    for value in values:
        best = min(best, value)
    return best


def minimum_candidate(data):
    values = rotated_values(data, True)
    left, right, best = 0, len(values) - 1, float("inf")
    while left <= right:
        middle = (left + right) // 2
        if values[left] <= values[right]:
            return min(best, values[left])
        if values[left] <= values[middle]:
            best = min(best, values[left]); left = middle + 1
        else:
            best = min(best, values[middle]); right = middle - 1
    return best


def rotated_half(data):
    values, target = rotated_values(data), integer(data["target"], "target")
    left, right = 0, len(values) - 1
    while left <= right:
        middle = (left + right) // 2
        if values[middle] == target:
            return middle
        if values[left] <= values[middle]:
            if values[left] <= target < values[middle]:
                right = middle - 1
            else:
                left = middle + 1
        elif values[middle] < target <= values[right]:
            left = middle + 1
        else:
            right = middle - 1
    return -1


def rotated_scan(data):
    values, target = rotated_values(data), integer(data["target"], "target")
    for i, value in enumerate(values):
        if value == target:
            return i
    return -1


def rotated_pivot_search(data):
    values, target = rotated_values(data), integer(data["target"], "target")
    if not values:
        return -1
    left, right = 0, len(values) - 1
    while left < right:
        middle = (left + right) // 2
        if values[middle] > values[right]:
            left = middle + 1
        else:
            right = middle
    pivot = left
    left, right = (pivot, len(values) - 1) if values[pivot] <= target <= values[-1] else (0, pivot - 1)
    while left <= right:
        middle = (left + right) // 2
        if values[middle] == target:
            return middle
        if values[middle] < target:
            left = middle + 1
        else:
            right = middle - 1
    return -1


def rotated_virtual(data):
    values, target = rotated_values(data), integer(data["target"], "target")
    if not values:
        return -1
    target_high, left, right = target >= values[0], 0, len(values) - 1
    while left <= right:
        middle = (left + right) // 2
        value_high = values[middle] >= values[0]
        mapped = values[middle] if target_high == value_high else float("inf") if target_high else float("-inf")
        if mapped == target:
            return middle
        if mapped < target:
            left = middle + 1
        else:
            right = middle - 1
    return -1


def time_operations(data):
    ops, latest = data["ops"], {}
    require(isinstance(ops, list) and len(ops) <= 50, "Use at most 50 time-map operations.")
    for op in ops:
        require(isinstance(op, list) and op and op[0] in ("set", "get"), "Invalid time-map operation.")
        require(len(op) == (4 if op[0] == "set" else 3), "Incorrect time-map operation arity.")
        key = text(op[1], "key", 30)
        require(bool(key), "Keys must not be empty.")
        if op[0] == "set":
            text(op[2], "value", 40)
            timestamp = integer(op[3], "timestamp", 0, 100000)
            require(timestamp > latest.get(key, -1), "set timestamps for each key must strictly increase.")
            latest[key] = timestamp
        else:
            integer(op[2], "timestamp", 0, 100000)
    return ops


def time_history(data, binary):
    histories, result = {}, []
    for op in time_operations(data):
        if op[0] == "set":
            histories.setdefault(op[1], []).append((op[3], op[2])); result.append(None)
        else:
            versions, index = histories.get(op[1], []), -1
            if binary:
                left, right = 0, len(versions) - 1
                while left <= right:
                    middle = (left + right) // 2
                    if versions[middle][0] <= op[2]:
                        index = middle; left = middle + 1
                    else:
                        right = middle - 1
            else:
                for i, (timestamp, _) in enumerate(versions):
                    if timestamp > op[2]:
                        break
                    index = i
            result.append(versions[index][1] if index >= 0 else "")
    return result


def time_binary(data):
    return time_history(data, binary=True)


def time_linear(data):
    return time_history(data, binary=False)


class VersionNode:
    def __init__(self, timestamp, value):
        self.time, self.value = timestamp, value
        self.left = self.right = None
        self.height = 1


def avl_height(node):
    return node.height if node else 0


def avl_update(node):
    node.height = 1 + max(avl_height(node.left), avl_height(node.right))
    return node


def avl_rotate_left(node):
    root = node.right
    node.right, root.left = root.left, node
    avl_update(node)
    return avl_update(root)


def avl_rotate_right(node):
    root = node.left
    node.left, root.right = root.right, node
    avl_update(node)
    return avl_update(root)


def avl_insert(root, node):
    if root is None:
        return node
    if node.time < root.time:
        root.left = avl_insert(root.left, node)
    else:
        root.right = avl_insert(root.right, node)
    avl_update(root)
    balance = avl_height(root.left) - avl_height(root.right)
    if balance > 1:
        if node.time > root.left.time:
            root.left = avl_rotate_left(root.left)
        return avl_rotate_right(root)
    if balance < -1:
        if node.time < root.right.time:
            root.right = avl_rotate_right(root.right)
        return avl_rotate_left(root)
    return root


def time_avl(data):
    roots, result = {}, []
    for op in time_operations(data):
        if op[0] == "set":
            roots[op[1]] = avl_insert(roots.get(op[1]), VersionNode(op[3], op[2])); result.append(None)
        else:
            node, best = roots.get(op[1]), None
            while node:
                if node.time <= op[2]:
                    best, node = node, node.right
                else:
                    node = node.left
            result.append(best.value if best else "")
    return result


def median_input(data):
    first, second = ordered(numbers(data["nums1"], "nums1")), ordered(numbers(data["nums2"], "nums2"))
    require(bool(first or second), "At least one array must be nonempty.")
    return first, second


def median_partition(data):
    first, second = median_input(data)
    if len(first) > len(second):
        first, second = second, first
    left, right, half = 0, len(first), (len(first) + len(second) + 1) // 2
    while left <= right:
        i, j = (left + right) // 2, half - (left + right) // 2
        al = first[i - 1] if i else float("-inf")
        ar = first[i] if i < len(first) else float("inf")
        bl = second[j - 1] if j else float("-inf")
        br = second[j] if j < len(second) else float("inf")
        if al <= br and bl <= ar:
            return max(al, bl) if (len(first) + len(second)) % 2 else (max(al, bl) + min(ar, br)) / 2
        if al > br:
            right = i - 1
        else:
            left = i + 1
    raise ValueError("No valid median partition.")


def median_middle(values):
    middle = len(values) // 2
    return values[middle] if len(values) % 2 else (values[middle - 1] + values[middle]) / 2


def median_merge(data):
    first, second = median_input(data)
    i, j, merged = 0, 0, []
    while i < len(first) or j < len(second):
        if j == len(second) or (i < len(first) and first[i] <= second[j]):
            merged.append(first[i]); i += 1
        else:
            merged.append(second[j]); j += 1
    return median_middle(merged)


def median_insertion(data):
    first, second = median_input(data)
    combined = first + second
    for i in range(1, len(combined)):
        value, j = combined[i], i - 1
        while j >= 0 and combined[j] > value:
            combined[j + 1] = combined[j]; j -= 1
        combined[j + 1] = value
    return median_middle(combined)


def median_kth(data):
    first, second = median_input(data)
    def kth(order):
        i, j = 0, 0
        while True:
            if i == len(first):
                return second[j + order - 1]
            if j == len(second):
                return first[i + order - 1]
            if order == 1:
                return min(first[i], second[j])
            pi, pj = min(i + order // 2, len(first)) - 1, min(j + order // 2, len(second)) - 1
            if first[pi] <= second[pj]:
                order -= pi - i + 1; i = pi + 1
            else:
                order -= pj - j + 1; j = pj + 1
    total = len(first) + len(second)
    return kth(total // 2 + 1) if total % 2 else (kth(total // 2) + kth(total // 2 + 1)) / 2


SOLUTIONS = {
    "binary-search": {"halve-range": binary_iterative, "linear-scan": binary_linear, "recursive-binary": binary_recursive, "lower-bound": binary_lower, "upper-bound": binary_upper, "native-index-of": binary_native, "bundled-library-bisect": binary_library},
    "search-a-2d-matrix": {"flat-binary": matrix_flat, "row-scan": matrix_scan, "staircase": matrix_staircase, "row-then-column": matrix_row_column},
    "koko-eating-bananas": {"binary-answer": koko_binary, "linear-answer": koko_linear},
    "find-minimum-in-rotated-sorted-array": {"binary-pivot": minimum_pivot, "linear-minimum": minimum_scan, "candidate-minimum": minimum_candidate},
    "search-in-rotated-sorted-array": {"sorted-half": rotated_half, "linear-scan": rotated_scan, "pivot-then-search": rotated_pivot_search, "virtual-order": rotated_virtual},
    "time-based-key-value-store": {"binary-versions": time_binary, "linear-versions": time_linear, "avl-sorted-map": time_avl},
    "median-of-two-sorted-arrays": {"binary-partition": median_partition, "merge": median_merge, "concatenate-sort": median_insertion, "kth-elimination": median_kth},
}
