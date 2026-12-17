"""Original Python greedy, reachability, scheduling and interval solutions."""
from bisect import bisect_left, bisect_right
from collections import Counter
from functools import cache
from heapq import heapify, heappop, heappush
from .optimization_dp1 import _integer, _numbers, _text, _required, _expansion_budget


def max_subarray_kadane(data):
    values = _required(_numbers(data))
    ending = answer = values[0]
    for value in values[1:]:
        ending = max(value, ending + value)
        answer = max(answer, ending)
    return answer


def max_subarray_enumerate(data):
    values = _required(_numbers(data))
    answer = values[0]
    for left in range(len(values)):
        total = 0
        for right in range(left, len(values)):
            total += values[right]
            answer = max(answer, total)
    return answer


def _max_subarray_search(data, memoized):
    values = _required(_numbers(data))
    visit = _expansion_budget()
    def solve(i, started):
        if not memoized:
            visit()
        if i == len(values):
            return 0 if started else -1_000_000_000
        if started:
            return max(0, values[i] + solve(i + 1, True))
        return max(solve(i + 1, False), values[i] + solve(i + 1, True))
    if memoized:
        solve = cache(solve)
    return solve(0, False)


def max_subarray_recursion(data):
    return _max_subarray_search(data, False)


def max_subarray_memo(data):
    return _max_subarray_search(data, True)


def max_subarray_ending_table(data):
    values = _required(_numbers(data))
    ending = [values[0]]
    for value in values[1:]:
        ending.append(max(value, value + ending[-1]))
    return max(ending)


def max_subarray_suffix_table(data):
    values = _required(_numbers(data))
    table = [[0, 0] for _ in values]
    table[-1] = [values[-1], values[-1]]
    for i in range(len(values) - 2, -1, -1):
        table[i][1] = max(values[i], values[i] + table[i + 1][1])
        table[i][0] = max(table[i][1], table[i + 1][0])
    return table[0][0]


def max_subarray_divide(data):
    values = _required(_numbers(data))
    def solve(left, right):
        if left == right:
            return values[left]
        mid = (left + right) // 2
        half_best = max(solve(left, mid), solve(mid + 1, right))
        total, suffix = 0, float("-inf")
        for i in range(mid, left - 1, -1):
            total += values[i]
            suffix = max(suffix, total)
        total, prefix = 0, float("-inf")
        for i in range(mid + 1, right + 1):
            total += values[i]
            prefix = max(prefix, total)
        return max(half_best, suffix + prefix)
    return solve(0, len(values) - 1)


def _jumps(data, limit=60):
    return _required(_numbers(data, low=0, high=100, limit=limit))


def jump_farthest(data):
    values, farthest = _jumps(data), 0
    for i, distance in enumerate(values):
        if i > farthest:
            return False
        farthest = max(farthest, i + distance)
        if farthest >= len(values) - 1:
            return True
    return True


def jump_reachable_table(data):
    values = _jumps(data)
    reachable = [True] + [False] * (len(values) - 1)
    for i, distance in enumerate(values):
        if reachable[i]:
            for j in range(i + 1, min(len(values), i + distance + 1)):
                reachable[j] = True
    return reachable[-1]


def _jump_search(data, memoized, minimum):
    values = _jumps(data, 60 if memoized else 20)
    unreachable = len(values) + 1
    visit = _expansion_budget()
    def solve(i):
        if not memoized:
            visit()
        if i == len(values) - 1:
            return 0 if minimum else True
        destinations = range(i + 1, min(len(values), i + values[i] + 1))
        if minimum:
            return min([unreachable] + [1 + solve(j) for j in destinations])
        return any(solve(j) for j in destinations)
    if memoized:
        solve = cache(solve)
    result = solve(0)
    return -1 if minimum and result >= unreachable else result


def jump_recursion(data):
    return _jump_search(data, False, False)


def jump_memo(data):
    return _jump_search(data, True, False)


def min_jumps_layers(data):
    values = _jumps(data)
    end = farthest = count = 0
    for i in range(len(values) - 1):
        if i > farthest:
            return -1
        farthest = max(farthest, i + values[i])
        if i == end:
            if farthest == end:
                return -1
            count += 1
            end = farthest
            if end >= len(values) - 1:
                return count
    return 0 if len(values) == 1 else -1


def min_jumps_table(data):
    values = _jumps(data)
    unreachable = len(values) + 1
    distance = [0] + [unreachable] * (len(values) - 1)
    for i, reach in enumerate(values):
        if distance[i] < unreachable:
            for j in range(i + 1, min(len(values), i + reach + 1)):
                distance[j] = min(distance[j], distance[i] + 1)
    return -1 if distance[-1] >= unreachable else distance[-1]


def min_jumps_recursion(data):
    return _jump_search(data, False, True)


def min_jumps_memo(data):
    return _jump_search(data, True, True)


def _stations(data):
    gas, cost = _required(_numbers(data, "gas", 0)), _required(_numbers(data, "cost", 0))
    if len(gas) != len(cost):
        raise ValueError("gas and cost must have matching lengths")
    return gas, cost


def gas_reset(data):
    gas, cost = _stations(data)
    total = tank = start = 0
    for i in range(len(gas)):
        total += gas[i] - cost[i]
        tank += gas[i] - cost[i]
        if tank < 0:
            start, tank = i + 1, 0
    return -1 if total < 0 else start % len(gas)


def gas_enumerate(data):
    gas, cost = _stations(data)
    for start in range(len(gas)):
        fuel = 0
        for offset in range(len(gas)):
            station = (start + offset) % len(gas)
            fuel += gas[station] - cost[station]
            if fuel < 0:
                break
        else:
            return start
    return -1


def gas_two_pointers(data):
    gas, cost = _stations(data)
    start, end = len(gas) - 1, 0
    fuel = gas[start] - cost[start]
    while start > end:
        if fuel >= 0:
            fuel += gas[end] - cost[end]
            end += 1
        else:
            start -= 1
            fuel += gas[start] - cost[start]
    return start if fuel >= 0 else -1


def _hand(data):
    return _numbers(data, "hand"), _integer(data["groupSize"], 1, 60)


def hand_counts(data):
    hand, size = _hand(data)
    if len(hand) % size:
        return False
    counts = Counter(hand)
    for start in sorted(counts):
        while counts[start]:
            for value in range(start, start + size):
                if not counts[value]:
                    return False
                counts[value] -= 1
    return True


def hand_sorted_removal(data):
    hand, size = _hand(data)
    if len(hand) % size:
        return False
    remaining = sorted(hand)
    while remaining:
        start = remaining[0]
        for value in range(start, start + size):
            if value not in remaining:
                return False
            remaining.remove(value)
    return True


def hand_hash(data):
    hand, size = _hand(data)
    if len(hand) % size:
        return False
    counts = Counter(hand)
    for value in hand:
        start = value
        while counts[start - 1] > 0:
            start -= 1
        while start <= value:
            while counts[start] > 0:
                for card in range(start, start + size):
                    if counts[card] == 0:
                        return False
                    counts[card] -= 1
            start += 1
    return True


def hand_heap(data):
    hand, size = _hand(data)
    if len(hand) % size:
        return False
    counts = Counter(hand)
    heap = list(counts)
    heapify(heap)
    while heap:
        start = heap[0]
        for card in range(start, start + size):
            if counts[card] == 0:
                return False
            counts[card] -= 1
            if counts[card] == 0:
                if heap[0] != card:
                    return False
                heappop(heap)
    return True


def _triplets(data, limit=40):
    target = _numbers(data, "target", 1, 100, 3)
    triplets = data["triplets"]
    if len(target) != 3 or not isinstance(triplets, list) or len(triplets) > limit:
        raise ValueError("Use three-dimensional triplets and a target")
    rows = [_numbers({"row": row}, "row", 1, 100, 3) for row in triplets]
    if any(len(row) != 3 for row in rows):
        raise ValueError("Each triplet needs three coordinates")
    return rows, target


def triplets_coverage(data):
    triplets, target = _triplets(data)
    covered = [False, False, False]
    for row in triplets:
        if all(value <= goal for value, goal in zip(row, target)):
            for coordinate in range(3):
                covered[coordinate] |= row[coordinate] == target[coordinate]
    return all(covered)


def triplets_enumerate(data):
    triplets, target = _triplets(data, 12)
    for first in triplets:
        for second in triplets:
            for third in triplets:
                if [max(first[c], second[c], third[c]) for c in range(3)] == target:
                    return True
    return False


def triplets_witnesses(data):
    triplets, target = _triplets(data)
    compatible = [row for row in triplets if all(value <= goal for value, goal in zip(row, target))]
    return all(any(row[c] == target[c] for row in compatible) for c in range(3))


def partition_labels_last(data):
    s = _text(data)
    last = {char: i for i, char in enumerate(s)}
    start = end = 0
    sizes = []
    for i, char in enumerate(s):
        end = max(end, last[char])
        if i == end:
            sizes.append(end - start + 1)
            start = i + 1
    return sizes


def partition_labels_spans(data):
    s = _text(data)
    spans = {}
    for i, char in enumerate(s):
        if char not in spans:
            spans[char] = [i, i]
        else:
            spans[char][1] = i
    merged = []
    for left, right in sorted(spans.values()):
        if merged and left <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], right)
        else:
            merged.append([left, right])
    return [right - left + 1 for left, right in merged]


def _star_string(data, limit=70):
    s = _text(data, limit=limit)
    if any(char not in "()*" for char in s):
        raise ValueError("Use only parentheses and stars")
    return s


def star_bounds(data):
    low = high = 0
    for char in _star_string(data):
        low += 1 if char == "(" else -1
        high += -1 if char == ")" else 1
        if high < 0:
            return False
        low = max(low, 0)
    return low == 0


def star_balances(data):
    reachable = {0}
    for char in _star_string(data):
        following = set()
        for balance in reachable:
            if char != ")":
                following.add(balance + 1)
            if char != "(" and balance:
                following.add(balance - 1)
            if char == "*":
                following.add(balance)
        reachable = following
    return 0 in reachable


def _star_search(data, memoized):
    s = _star_string(data, 70 if memoized else 18)
    visit = _expansion_budget()
    def solve(i, balance):
        if not memoized:
            visit()
        if balance < 0 or balance > len(s) - i:
            return False
        if i == len(s):
            return balance == 0
        changes = [1] if s[i] == "(" else [-1] if s[i] == ")" else [0, 1, -1]
        return any(solve(i + 1, balance + change) for change in changes)
    if memoized:
        solve = cache(solve)
    return solve(0, 0)


def star_recursion(data):
    return _star_search(data, False)


def star_memo(data):
    return _star_search(data, True)


def star_table(data):
    s = _star_string(data, 35)
    table = [[False] * (len(s) + 1) for _ in range(len(s) + 1)]
    table[0][0] = True
    for i, char in enumerate(s):
        for balance in range(len(s) + 1):
            if table[i][balance]:
                if char != ")" and balance < len(s):
                    table[i + 1][balance + 1] = True
                if char != "(" and balance > 0:
                    table[i + 1][balance - 1] = True
                if char == "*":
                    table[i + 1][balance] = True
    return table[-1][0]


def star_stack(data):
    openings, stars = [], []
    for i, char in enumerate(_star_string(data)):
        if char == "(":
            openings.append(i)
        elif char == "*":
            stars.append(i)
        elif openings:
            openings.pop()
        elif stars:
            stars.pop()
        else:
            return False
    while openings and stars:
        if openings.pop() > stars.pop():
            return False
    return not openings


def _intervals(data, key="intervals", meetings=False):
    intervals = data[key]
    if not isinstance(intervals, list) or len(intervals) > 60:
        raise ValueError("Use at most60 intervals")
    result = []
    for row in intervals:
        if not isinstance(row, list) or len(row) != 2:
            raise ValueError("Each interval needs two endpoints")
        left, right = _integer(row[0], -1000000), _integer(row[1], -1000000)
        if left > right or meetings and left == right:
            raise ValueError("Invalid interval endpoints")
        result.append([left, right])
    return result


def _insertion(data):
    intervals = _intervals(data)
    pending = _intervals({"intervals": [data["newInterval"]]})[0]
    if any(previous[1] >= current[0] for previous, current in zip(intervals, intervals[1:])):
        raise ValueError("Original intervals must be sorted and nonoverlapping")
    return intervals, pending


def insert_scan(data):
    intervals, pending = _insertion(data)
    output, index = [], 0
    while index < len(intervals) and intervals[index][1] < pending[0]:
        output.append(intervals[index])
        index += 1
    while index < len(intervals) and intervals[index][0] <= pending[1]:
        pending = [min(pending[0], intervals[index][0]), max(pending[1], intervals[index][1])]
        index += 1
    return output + [pending] + intervals[index:]


def _merge_sorted(intervals):
    output = []
    for left, right in intervals:
        if output and left <= output[-1][1]:
            output[-1][1] = max(output[-1][1], right)
        else:
            output.append([left, right])
    return output


def insert_sort_merge(data):
    intervals, pending = _insertion(data)
    return _merge_sorted(sorted(intervals + [pending]))


def insert_binary(data):
    intervals, pending = _insertion(data)
    first = bisect_left([end for start, end in intervals], pending[0])
    after = bisect_right([start for start, end in intervals], pending[1])
    if first < after:
        pending = [min(pending[0], intervals[first][0]), max(pending[1], intervals[after - 1][1])]
    return intervals[:first] + [pending] + intervals[after:]


def insert_greedy(data):
    intervals, pending = _insertion(data)
    output = []
    for current in intervals:
        if current[1] < pending[0]:
            output.append(current)
        elif pending[1] < current[0]:
            output.append(pending)
            pending = current
        else:
            pending = [min(pending[0], current[0]), max(pending[1], current[1])]
    return output + [pending]


def merge_sort(data):
    return _merge_sorted(sorted(_intervals(data)))


def merge_incremental(data):
    output = []
    for left, right in _intervals(data):
        separate = []
        for previous_left, previous_right in output:
            if previous_right < left or previous_left > right:
                separate.append([previous_left, previous_right])
            else:
                left, right = min(left, previous_left), max(right, previous_right)
        output = sorted(separate + [[left, right]])
    return output


def merge_sweep(data):
    events = sorted((point, change) for left, right in _intervals(data) for point, change in [(left, -1), (right, 1)])
    output, active, start = [], 0, 0
    for point, change in events:
        if active == 0:
            start = point
        active -= change
        if active == 0:
            output.append([start, point])
    return output


def merge_buckets(data):
    intervals = _intervals(data)
    if not intervals:
        return []
    minimum, maximum = min(row[0] for row in intervals), max(row[0] for row in intervals)
    if maximum - minimum > 400:
        raise ValueError("Start-coordinate span is limited to400")
    ends = [None] * (maximum - minimum + 1)
    for left, right in intervals:
        index = left - minimum
        ends[index] = right if ends[index] is None else max(ends[index], right)
    output, left, right = [], None, None
    for index, end in enumerate(ends):
        if end is None:
            continue
        start = minimum + index
        if left is None:
            left, right = start, end
        elif start <= right:
            right = max(right, end)
        else:
            output.append([left, right])
            left, right = start, end
    return output + [[left, right]]


def nonoverlap_earliest_finish(data):
    intervals = sorted(_intervals(data), key=lambda row: (row[1], row[0]))
    end, kept = float("-inf"), 0
    for left, right in intervals:
        if left >= end:
            end, kept = right, kept + 1
    return len(intervals) - kept


def nonoverlap_compatible_dp(data):
    intervals = sorted(_intervals(data), key=lambda row: (row[1], row[0]))
    kept = [1] * len(intervals)
    for i in range(len(intervals)):
        for j in range(i):
            if intervals[j][1] <= intervals[i][0]:
                kept[i] = max(kept[i], 1 + kept[j])
    return len(intervals) - max(kept, default=0)


def _nonoverlap_search(data, memoized):
    intervals = sorted(_intervals(data), key=lambda row: (row[1], row[0]))
    visit = _expansion_budget()
    def solve(i, previous):
        if not memoized:
            visit()
        if i == len(intervals):
            return 0
        kept = solve(i + 1, previous)
        if previous < 0 or intervals[previous][1] <= intervals[i][0]:
            kept = max(kept, 1 + solve(i + 1, i))
        return kept
    if memoized:
        solve = cache(solve)
    return len(intervals) - solve(0, -1)


def nonoverlap_recursion(data):
    return _nonoverlap_search(data, False)


def nonoverlap_memo(data):
    return _nonoverlap_search(data, True)


def nonoverlap_binary_dp(data):
    intervals = sorted(_intervals(data), key=lambda row: (row[1], row[0]))
    ends = [end for start, end in intervals]
    best = [0] * (len(intervals) + 1)
    for i, (start, end) in enumerate(intervals):
        compatible = bisect_right(ends, start, 0, i)
        best[i + 1] = max(best[i], 1 + best[compatible])
    return len(intervals) - best[-1]


def nonoverlap_start_greedy(data):
    end, removed = float("-inf"), 0
    for left, right in sorted(_intervals(data)):
        if left >= end:
            end = right
        else:
            removed += 1
            end = min(end, right)
    return removed


def meeting_neighbors(data):
    intervals = sorted(_intervals(data, meetings=True))
    return all(previous[1] <= current[0] for previous, current in zip(intervals, intervals[1:]))


def meeting_pairs(data):
    intervals = _intervals(data, meetings=True)
    return all(max(a[0], b[0]) >= min(a[1], b[1]) for i, a in enumerate(intervals) for b in intervals[i + 1:])


def rooms_sweep(data):
    active = peak = 0
    events = sorted((point, change) for left, right in _intervals(data, meetings=True) for point, change in [(left, 1), (right, -1)])
    for point, change in events:
        active += change
        peak = max(peak, active)
    return peak


def rooms_allocation(data):
    ends = []
    for start, end in sorted(_intervals(data, meetings=True)):
        available = next((i for i, previous in enumerate(ends) if previous <= start), None)
        if available is None:
            ends.append(end)
        else:
            ends[available] = end
    return len(ends)


def rooms_heap(data):
    heap, peak = [], 0
    for start, end in sorted(_intervals(data, meetings=True)):
        while heap and heap[0] <= start:
            heappop(heap)
        heappush(heap, end)
        peak = max(peak, len(heap))
    return peak


def rooms_two_pointers(data):
    intervals = _intervals(data, meetings=True)
    starts, ends = sorted(row[0] for row in intervals), sorted(row[1] for row in intervals)
    j = active = peak = 0
    for start in starts:
        while j < len(ends) and ends[j] <= start:
            j += 1
            active -= 1
        active += 1
        peak = max(peak, active)
    return peak


def minimum_interval_heap(data):
    intervals, queries = sorted(_intervals(data)), _numbers(data, "queries")
    heap, answers, index = [], {}, 0
    for query in sorted(set(queries)):
        while index < len(intervals) and intervals[index][0] <= query:
            left, right = intervals[index]
            heappush(heap, (right - left + 1, right))
            index += 1
        while heap and heap[0][1] < query:
            heappop(heap)
        answers[query] = heap[0][0] if heap else -1
    return [answers[query] for query in queries]


def minimum_interval_scan(data):
    intervals = _intervals(data)
    return [min((right - left + 1 for left, right in intervals if left <= query <= right), default=-1) for query in _numbers(data, "queries")]


def minimum_interval_sweep(data):
    intervals, queries = _intervals(data), _numbers(data, "queries")
    events = [(left, 0, i) for i, (left, right) in enumerate(intervals)] + [(right, 2, i) for i, (left, right) in enumerate(intervals)] + [(query, 1, i) for i, query in enumerate(queries)]
    active, heap, answer = [False] * len(intervals), [], [-1] * len(queries)
    for point, kind, index in sorted(events):
        if kind == 0:
            active[index] = True
            left, right = intervals[index]
            heappush(heap, (right - left + 1, index))
        elif kind == 2:
            active[index] = False
        else:
            while heap and not active[heap[0][1]]:
                heappop(heap)
            answer[index] = heap[0][0] if heap else -1
    return answer


def minimum_interval_segment_tree(data):
    intervals, queries = _intervals(data), _numbers(data, "queries")
    coordinates = sorted(set(queries))
    if not coordinates:
        return []
    tree = [float("inf")] * (4 * len(coordinates) + 4)
    def update(node, left, right, begin, end, value):
        if begin <= left and right <= end:
            tree[node] = min(tree[node], value)
            return
        mid = (left + right) // 2
        if begin <= mid:
            update(2 * node, left, mid, begin, end, value)
        if end > mid:
            update(2 * node + 1, mid + 1, right, begin, end, value)
    def point(node, left, right, index, answer):
        answer = min(answer, tree[node])
        if left == right:
            return answer
        mid = (left + right) // 2
        if index <= mid:
            return point(2 * node, left, mid, index, answer)
        return point(2 * node + 1, mid + 1, right, index, answer)
    for left, right in intervals:
        begin, end = bisect_left(coordinates, left), bisect_right(coordinates, right) - 1
        if begin <= end:
            update(1, 0, len(coordinates) - 1, begin, end, right - left + 1)
    answers = []
    for query in queries:
        answer = point(1, 0, len(coordinates) - 1, bisect_left(coordinates, query), float("inf"))
        answers.append(-1 if answer == float("inf") else answer)
    return answers


SOLUTIONS = {
    "maximum-subarray": {"kadane": max_subarray_kadane, "enumerate": max_subarray_enumerate, "reference-recursion": max_subarray_recursion, "reference-dynamic-programming-top-down": max_subarray_memo, "reference-dynamic-programming-space-optimized": max_subarray_ending_table, "reference-dynamic-programming-bottom-up": max_subarray_suffix_table, "reference-divide-conquer": max_subarray_divide},
    "jump-game": {"farthest": jump_farthest, "table": jump_reachable_table, "reference-recursion": jump_recursion, "reference-dynamic-programming-top-down": jump_memo},
    "jump-game-ii": {"layers": min_jumps_layers, "table": min_jumps_table, "reference-recursion": min_jumps_recursion, "reference-dynamic-programming-top-down": min_jumps_memo},
    "gas-station": {"reset": gas_reset, "enumerate": gas_enumerate, "reference-two-pointers": gas_two_pointers},
    "hand-of-straights": {"counts": hand_counts, "sorted-removal": hand_sorted_removal, "reference-hash-map": hand_hash, "reference-heap": hand_heap},
    "merge-triplets-to-form-target-triplet": {"coordinate-coverage": triplets_coverage, "enumerate-three": triplets_enumerate, "reference-greedy": triplets_witnesses},
    "partition-labels": {"last-occurrence": partition_labels_last, "character-spans": partition_labels_spans},
    "valid-parenthesis-string": {"bounds": star_bounds, "balances": star_balances, "reference-recursion": star_recursion, "reference-dynamic-programming-top-down": star_memo, "reference-dynamic-programming-bottom-up": star_table, "reference-stack": star_stack},
    "insert-interval": {"scan": insert_scan, "sort-merge": insert_sort_merge, "reference-binary-search": insert_binary, "reference-greedy": insert_greedy},
    "merge-intervals": {"sort-scan": merge_sort, "incremental": merge_incremental, "reference-sweep-line-algorithm": merge_sweep, "reference-greedy": merge_buckets},
    "non-overlapping-intervals": {"earliest-finish": nonoverlap_earliest_finish, "compatible-dp": nonoverlap_compatible_dp, "reference-recursion": nonoverlap_recursion, "reference-dynamic-programming-top-down": nonoverlap_memo, "reference-dynamic-programming-binary-search": nonoverlap_binary_dp, "reference-greedy-sort-by-start": nonoverlap_start_greedy},
    "meeting-rooms": {"neighbors": meeting_neighbors, "pairs": meeting_pairs},
    "meeting-rooms-ii": {"sweep": rooms_sweep, "room-allocation": rooms_allocation, "reference-min-heap": rooms_heap, "reference-two-pointers": rooms_two_pointers},
    "minimum-interval-to-include-each-query": {"heap": minimum_interval_heap, "scan": minimum_interval_scan, "reference-sweep-line-algorithm": minimum_interval_sweep, "reference-min-segment-tree-lazy-propagation": minimum_interval_segment_tree},
}
