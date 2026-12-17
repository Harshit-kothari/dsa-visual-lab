"""Heap selection, partitioning, scheduling and stream data structures."""
import heapq
import bisect
from collections import Counter, deque
from .structures_common import number_array, integer, require


def stream_input(data):
    return number_array(data['nums'], 70), number_array(data['adds'], 50), integer(data['k'], 1, 100)


def stream_heap(data):
    values, adds, k = stream_input(data); heap = []; out = []
    for i, value in enumerate(values + adds):
        heapq.heappush(heap, value)
        if len(heap) > k: heapq.heappop(heap)
        if i >= len(values): out.append(heap[0] if len(heap) == k else None)
    return out


def stream_sorted(data):
    values, adds, k = stream_input(data); out = []
    for value in adds:
        values.append(value); values.sort(reverse=True); out.append(values[k - 1] if len(values) >= k else None)
    return out


def stone_input(data):
    values = number_array(data['stones'], 60); require(all(v >= 0 for v in values), 'Nonnegative stone weights required.')
    return values


def stones_heap(data):
    heap = [-v for v in stone_input(data)]; heapq.heapify(heap)
    while len(heap) > 1:
        y, x = -heapq.heappop(heap), -heapq.heappop(heap)
        if y > x: heapq.heappush(heap, x - y)
    return -heap[0] if heap else 0


def stones_sort(data):
    values = stone_input(data)
    while len(values) > 1:
        values.sort(reverse=True); y, x = values[:2]; values = values[2:]
        if y > x: values.append(y - x)
    return values[0] if values else 0


def stones_binary(data):
    values = sorted(stone_input(data))
    while len(values) > 1:
        y, x = values.pop(), values.pop()
        if y > x: bisect.insort_left(values, y - x)
    return values[0] if values else 0


def stones_buckets(data):
    values = stone_input(data); require(all(isinstance(v, int) and v <= 1000 for v in values), 'Bucket weights must be integers at most 1000.')
    maximum = max(values, default=0); counts = [0] * (maximum + 1)
    for value in values: counts[value] += 1
    remaining = len(values)
    def take():
        nonlocal remaining
        weight = maximum
        while weight and not counts[weight]: weight -= 1
        counts[weight] -= 1; remaining -= 1
        return weight
    while remaining > 1:
        y, x = take(), take()
        if y > x: counts[y - x] += 1; remaining += 1
    return take() if remaining else 0


def point_input(data):
    points = data['points']; require(isinstance(points, list) and len(points) <= 70, 'Use at most 70 points.')
    for point in points:
        require(isinstance(point, list) and len(point) == 2, 'Use numeric coordinate pairs.'); number_array(point)
    integer(data['k'], 0, len(points))
    return [p.copy() for p in points]


def point_key(point):
    return point[0] ** 2 + point[1] ** 2, point[0], point[1]


def closest_heap(data):
    heap = []
    for point in point_input(data):
        distance, x, y = point_key(point); heapq.heappush(heap, (-distance, -x, -y))
        if len(heap) > data['k']: heapq.heappop(heap)
    return sorted([[-x, -y] for _, x, y in heap], key=point_key)


def closest_sort(data):
    return sorted(point_input(data), key=point_key)[:data['k']]


def closest_minheap(data):
    heap = [point_key(point) for point in point_input(data)]; heapq.heapify(heap); out = []
    for _ in range(data['k']):
        _, x, y = heapq.heappop(heap); out.append([x, y])
    return out


def closest_select(data):
    points = point_input(data); lo, hi = 0, len(points) - 1
    while data['k'] and lo <= hi:
        pivot = point_key(points[hi]); boundary = lo
        for i in range(lo, hi):
            if point_key(points[i]) <= pivot: points[boundary], points[i] = points[i], points[boundary]; boundary += 1
        points[boundary], points[hi] = points[hi], points[boundary]
        if boundary == data['k'] - 1: break
        if boundary > data['k'] - 1: hi = boundary - 1
        else: lo = boundary + 1
    return sorted(points[:data['k']], key=point_key)


def rank_input(data):
    values = number_array(data['nums']); integer(data['k'], 1, len(values))
    return values


def rank_heap(data):
    heap = []
    for value in rank_input(data):
        heapq.heappush(heap, value)
        if len(heap) > data['k']: heapq.heappop(heap)
    return heap[0]


def rank_threeway(data):
    values = rank_input(data); target = len(values) - data['k']; lo, hi = 0, len(values) - 1
    while lo <= hi:
        pivot = values[(lo + hi) // 2]; lower, scan, upper = lo, lo, hi
        while scan <= upper:
            if values[scan] < pivot: values[lower], values[scan] = values[scan], values[lower]; lower += 1; scan += 1
            elif values[scan] > pivot: values[scan], values[upper] = values[upper], values[scan]; upper -= 1
            else: scan += 1
        if target < lower: hi = lower - 1
        elif target > upper: lo = upper + 1
        else: return values[target]


def rank_sort(data):
    return sorted(rank_input(data), reverse=True)[data['k'] - 1]


def rank_lomuto(data):
    values = rank_input(data); target = len(values) - data['k']; lo, hi = 0, len(values) - 1
    while lo <= hi:
        pivot = values[hi]; boundary = lo
        for i in range(lo, hi):
            if values[i] <= pivot: values[boundary], values[i] = values[i], values[boundary]; boundary += 1
        values[boundary], values[hi] = values[hi], values[boundary]
        if boundary == target: return values[boundary]
        if boundary > target: hi = boundary - 1
        else: lo = boundary + 1


def rank_median_three(data):
    values = rank_input(data); target = data['k'] - 1; lo, hi = 0, len(values) - 1
    while lo < hi:
        pivot = sorted((values[lo], values[(lo + hi) // 2], values[hi]))[1]; i, j = lo, hi
        while i <= j:
            while values[i] > pivot: i += 1
            while values[j] < pivot: j -= 1
            if i <= j: values[i], values[j] = values[j], values[i]; i += 1; j -= 1
        if target <= j: hi = j
        elif target >= i: lo = i
        else: return values[target]
    return values[target]


def task_counts(data):
    tasks = data['tasks']; require(isinstance(tasks, list) and len(tasks) <= 70 and all(isinstance(t, str) and 0 < len(t) <= 12 for t in tasks), 'Use at most 70 task labels.')
    integer(data['n'], 0, 20)
    return Counter(tasks)


def scheduler_formula(data):
    counts = task_counts(data)
    if not counts: return 0
    maximum = max(counts.values()); tied = sum(v == maximum for v in counts.values())
    return max(len(data['tasks']), (maximum - 1) * (data['n'] + 1) + tied)


def scheduler_heap(data):
    ready = [(-count, label) for label, count in task_counts(data).items()]; heapq.heapify(ready); waiting = deque(); time = 0
    while ready or waiting:
        while waiting and waiting[0][0] <= time:
            _, count, label = waiting.popleft(); heapq.heappush(ready, (count, label))
        if ready:
            count, label = heapq.heappop(ready); count += 1
            if count: waiting.append((time + data['n'] + 1, count, label))
        time += 1
    return time


def scheduler_scan(data):
    counts = task_counts(data); timeline = []; remaining = len(data['tasks'])
    while remaining:
        recent = timeline[max(0, len(timeline) - data['n']):]; choice = None
        for label, count in counts.items():
            if count and label not in recent and (choice is None or count > counts[choice]): choice = label
        timeline.append(choice)
        if choice is not None: counts[choice] -= 1; remaining -= 1
    return len(timeline)


def scheduler_fill(data):
    counts = sorted(task_counts(data).values(), reverse=True)
    if not counts: return 0
    gaps = counts[0] - 1; idle = gaps * data['n']
    for count in counts[1:]: idle -= min(gaps, count)
    return len(data['tasks']) + max(0, idle)


def twitter(data, mode):
    """Scan global posts, merge author streams, or bound histories and author heads."""
    ops = data['operations']; require(isinstance(ops, list) and len(ops) <= 100, 'Use at most 100 Twitter operations.')
    follows, posts, all_posts, out = {}, {}, [], []; clock = 0
    for op in ops:
        require(isinstance(op, list) and op[0] in ('postTweet', 'getNewsFeed', 'follow', 'unfollow') and len(op) == (2 if op[0] == 'getNewsFeed' else 3), 'Invalid Twitter operation.')
        for value in op[1:]: integer(value, 0, 1000000)
        kind, user = op[:2]; follows.setdefault(user, set())
        if kind == 'postTweet':
            post = (clock, op[2], user); clock += 1; posts.setdefault(user, []).append(post); all_posts.append(post)
            if mode == 'bounded' and len(posts[user]) > 10: posts[user].pop(0)
            out.append(None)
        elif kind == 'follow':
            if user != op[2]: follows[user].add(op[2])
            out.append(None)
        elif kind == 'unfollow': follows[user].discard(op[2]); out.append(None)
        else:
            allowed = follows[user] | {user}
            if mode == 'scan': out.append([p[1] for p in sorted((p for p in all_posts if p[2] in allowed), reverse=True)[:10]]); continue
            candidates = []
            for author in allowed:
                history = posts.get(author, [])
                if history:
                    head = (history[-1][0], author, len(history) - 1)
                    if mode == 'bounded':
                        heapq.heappush(candidates, head)
                        if len(candidates) > 10: heapq.heappop(candidates)
                    else: candidates.append(head)
            newest = [(-time, author, i) for time, author, i in candidates]; heapq.heapify(newest); feed = []
            while newest and len(feed) < 10:
                _, author, i = heapq.heappop(newest); history = posts[author]; feed.append(history[i][1])
                if i: heapq.heappush(newest, (-history[i - 1][0], author, i - 1))
            out.append(feed)
    return out


def twitter_merge(data):
    return twitter(data, 'merge')


def twitter_scan(data):
    return twitter(data, 'scan')


def twitter_bounded(data):
    return twitter(data, 'bounded')


def median_heaps(data):
    lower, upper, out = [], [], []
    for value in number_array(data['nums'], 100):
        if not lower or value <= -lower[0]: heapq.heappush(lower, -value)
        else: heapq.heappush(upper, value)
        if len(lower) > len(upper) + 1: heapq.heappush(upper, -heapq.heappop(lower))
        if len(upper) > len(lower): heapq.heappush(lower, -heapq.heappop(upper))
        out.append(-lower[0] if len(lower) > len(upper) else (-lower[0] + upper[0]) / 2)
    return out


def median_ordered(data):
    ordered = []; out = []
    for value in number_array(data['nums'], 100):
        bisect.insort_left(ordered, value); n = len(ordered); middle = n // 2
        out.append(ordered[middle] if n % 2 else (ordered[middle - 1] + ordered[middle]) / 2)
    return out


SOLUTIONS = {
    'kth-largest-element-in-a-stream': {'bounded-heap': stream_heap, 'sorted': stream_sorted},
    'last-stone-weight': {'heap': stones_heap, 'sort': stones_sort, 'binary-insert': stones_binary, 'weight-buckets': stones_buckets},
    'k-closest-points-to-origin': {'heap': closest_heap, 'sort': closest_sort, 'all-minheap': closest_minheap, 'point-select': closest_select},
    'kth-largest-element-in-an-array': {'heap': rank_heap, 'quickselect': rank_threeway, 'full-sort': rank_sort, 'lomuto': rank_lomuto, 'median-three': rank_median_three},
    'task-scheduler': {'formula': scheduler_formula, 'simulate': scheduler_heap, 'scan-ready': scheduler_scan, 'fill-idle': scheduler_fill},
    'design-twitter': {'merge': twitter_merge, 'scan': twitter_scan, 'bounded-authors': twitter_bounded},
    'find-median-from-data-stream': {'two-heaps': median_heaps, 'ordered': median_ordered},
}
