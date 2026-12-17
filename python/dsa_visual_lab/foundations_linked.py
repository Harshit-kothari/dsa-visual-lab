"""Real node-based linked-list and cache implementations; arrays are the JSON boundary."""
from collections import Counter, OrderedDict, deque
import heapq
from .foundations_common import require, integer, numbers, ordered, Node, make_nodes, read_nodes


def reverse_chain(head):
    previous = None
    while head:
        following = head.next
        head.next = previous
        previous, head = head, following
    return previous


def reverse_iterative(data):
    head, _ = make_nodes(data["values"])
    return read_nodes(reverse_chain(head))


def reverse_recursive(data):
    head, _ = make_nodes(data["values"])
    def reverse(node):
        if node is None or node.next is None:
            return node
        result = reverse(node.next)
        node.next.next, node.next = node, None
        return result
    return read_nodes(reverse(head))


def sorted_chain(values, name="values"):
    return make_nodes(ordered(numbers(values, name, 30, -10000, 10000)), name)


def merge_chains(first, second):
    dummy = tail = Node(0)
    while first and second:
        if first.value <= second.value:
            tail.next, first = first, first.next
        else:
            tail.next, second = second, second.next
        tail = tail.next
    tail.next = first if first else second
    return dummy.next


def merge_two_iterative(data):
    first, _ = sorted_chain(data["list1"], "list1")
    second, _ = sorted_chain(data["list2"], "list2")
    return read_nodes(merge_chains(first, second))


def merge_two_recursive(data):
    first, _ = sorted_chain(data["list1"], "list1")
    second, _ = sorted_chain(data["list2"], "list2")
    def merge(left, right):
        if left is None or right is None:
            return left if left else right
        if left.value <= right.value:
            left.next = merge(left.next, right)
            return left
        right.next = merge(left, right.next)
        return right
    return read_nodes(merge(first, second))


def reorder_split(data):
    head, _ = make_nodes(data["values"])
    if head is None:
        return []
    slow = fast = head
    while fast.next and fast.next.next:
        slow, fast = slow.next, fast.next.next
    second, slow.next = slow.next, None
    second, first = reverse_chain(second), head
    while second:
        next_first, next_second = first.next, second.next
        first.next, second.next = second, next_first
        first, second = next_first, next_second
    return read_nodes(head)


def reorder_deque(data):
    head, nodes = make_nodes(data["values"])
    references, dummy = deque(nodes), Node(0)
    tail, from_front = dummy, True
    while references:
        node = references.popleft() if from_front else references.pop()
        tail.next, tail = node, node
        tail.next = None
        from_front = not from_front
    return read_nodes(dummy.next)


def reorder_recursive(data):
    head, _ = make_nodes(data["values"])
    front, done = head, False
    def weave(back):
        nonlocal front, done
        if back is None:
            return
        weave(back.next)
        if done:
            return
        if front is back or front.next is back:
            back.next = None; done = True; return
        following = front.next
        front.next, back.next = back, following
        front = following
    weave(head)
    return read_nodes(head)


def removal_input(data):
    head, nodes = make_nodes(data["values"])
    n = integer(data["n"], "n", 1, len(nodes))
    return head, nodes, n


def remove_gap(data):
    head, _, n = removal_input(data)
    dummy = Node(0, head)
    slow = fast = dummy
    for _ in range(n):
        fast = fast.next
    while fast.next:
        slow, fast = slow.next, fast.next
    slow.next = slow.next.next
    return read_nodes(dummy.next)


def remove_length(data):
    head, _, n = removal_input(data)
    length, node = 0, head
    while node:
        length += 1; node = node.next
    dummy = before = Node(0, head)
    for _ in range(length - n):
        before = before.next
    before.next = before.next.next
    return read_nodes(dummy.next)


def remove_references(data):
    head, _, n = removal_input(data)
    references, node = [], head
    while node:
        references.append(node); node = node.next
    index = len(references) - n
    if index == 0:
        head = head.next
    else:
        references[index - 1].next = references[index].next
    return read_nodes(head)


def remove_recursive(data):
    head, _, n = removal_input(data)
    from_end = 0
    def remove(node):
        nonlocal from_end
        if node is None:
            return None
        node.next = remove(node.next)
        from_end += 1
        return node.next if from_end == n else node
    return read_nodes(remove(head))


def random_nodes(data):
    pairs = data["nodes"]
    require(isinstance(pairs, list) and len(pairs) <= 25, "Use at most 25 random-pointer nodes.")
    for pair in pairs:
        require(isinstance(pair, list) and len(pair) == 2, "Each node must be [value, randomIndex].")
        integer(pair[0], "node value", -10000, 10000)
        if pair[1] is not None:
            integer(pair[1], "randomIndex", 0, len(pairs) - 1)
    head, nodes = make_nodes([pair[0] for pair in pairs])
    for node, pair in zip(nodes, pairs):
        node.random = nodes[pair[1]] if pair[1] is not None else None
    return head, nodes


def serialize_copy(head, originals):
    nodes, seen = [], set()
    while head:
        require(head not in seen and head not in originals, "Copies require new node identities without next cycles.")
        seen.add(head); nodes.append(head); head = head.next
    indices = {node: i for i, node in enumerate(nodes)}
    require(all(node.random is None or node.random in indices for node in nodes), "Copied random links must stay inside the copy.")
    return [[node.value, indices[node.random] if node.random else None] for node in nodes]


def copy_identity_map(data):
    head, nodes = random_nodes(data)
    copies = {node: Node(node.value) for node in nodes}
    for node in nodes:
        copies[node].next = copies.get(node.next)
        copies[node].random = copies.get(node.random)
    return serialize_copy(copies.get(head), nodes)


def copy_interleaved(data):
    head, nodes = random_nodes(data)
    node = head
    while node:
        copy = Node(node.value, node.next)
        node.next, node = copy, copy.next
    node = head
    while node:
        node.next.random = node.random.next if node.random else None
        node = node.next.next
    result, node = head.next if head else None, head
    while node:
        copy, following = node.next, node.next.next
        node.next = following
        copy.next = following.next if following else None
        node = following
    return serialize_copy(result, nodes)


def copy_recursive(data):
    head, nodes = random_nodes(data)
    copies = {}
    def clone(node):
        if node is None:
            return None
        if node in copies:
            return copies[node]
        copy = copies[node] = Node(node.value)
        copy.next, copy.random = clone(node.next), clone(node.random)
        return copy
    return serialize_copy(clone(head), nodes)


def copy_lazy_map(data):
    head, nodes = random_nodes(data)
    copies = {}
    def get(node):
        if node is None:
            return None
        if node not in copies:
            copies[node] = Node(node.value)
        return copies[node]
    for node in nodes:
        copy = get(node)
        copy.next, copy.random = get(node.next), get(node.random)
    return serialize_copy(get(head), nodes)


def copy_scratch_random(data):
    head, nodes = random_nodes(data)
    node = head
    while node:
        copy = Node(node.value, node.next)
        copy.random = node.random
        node.next, node = copy, copy.next
    node = head
    while node:
        node.random = node.random.next if node.random else None
        node = node.next.next
    result, node = head.next if head else None, head
    while node:
        copy, following = node.next, node.next.next
        original_target = copy.random
        copy.random, node.random = node.random, original_target
        node.next = following
        copy.next = following.next if following else None
        node = following
    return serialize_copy(result, nodes)


def digit_chain(values, name):
    digits = numbers(values, name, 30, 0, 9)
    require(bool(digits) and (len(digits) == 1 or digits[-1] != 0), "Digit lists must be nonempty and have no leading zero in reversed representation.")
    return make_nodes(digits, name)[0]


def add_iterative(data):
    first, second = digit_chain(data["list1"], "list1"), digit_chain(data["list2"], "list2")
    dummy = tail = Node(0)
    carry = 0
    while first or second or carry:
        total = (first.value if first else 0) + (second.value if second else 0) + carry
        carry, digit = divmod(total, 10)
        tail.next = Node(digit); tail = tail.next
        first, second = first.next if first else None, second.next if second else None
    return read_nodes(dummy.next)


def add_recursive(data):
    first, second = digit_chain(data["list1"], "list1"), digit_chain(data["list2"], "list2")
    def add(left, right, carry):
        if left is None and right is None and not carry:
            return None
        total = (left.value if left else 0) + (right.value if right else 0) + carry
        node = Node(total % 10)
        node.next = add(left.next if left else None, right.next if right else None, total // 10)
        return node
    return read_nodes(add(first, second, 0))


def cycle_input(data):
    head, nodes = make_nodes(data["values"])
    position = integer(data["pos"], "pos", -1, len(nodes) - 1)
    if position >= 0:
        nodes[-1].next = nodes[position]
    return head


def cycle_floyd(data):
    slow = fast = cycle_input(data)
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False


def cycle_set(data):
    node, seen = cycle_input(data), set()
    while node:
        if node in seen:
            return True
        seen.add(node); node = node.next
    return False


def duplicate_input(data):
    values = numbers(data["nums"], limit=40, low=1, high=39)
    n = len(values) - 1
    require(n >= 1 and all(value <= n for value in values), "nums must contain n+1 values in [1,n].")
    require(sum(count > 1 for count in Counter(values).values()) == 1, "Exactly one distinct value must repeat.")
    return values


def duplicate_floyd(data):
    values, slow, fast = duplicate_input(data), 0, 0
    while True:
        slow, fast = values[slow], values[values[fast]]
        if slow == fast:
            break
    slow = 0
    while slow != fast:
        slow, fast = values[slow], values[fast]
    return slow


def duplicate_value_count(data):
    values = duplicate_input(data)
    left, right = 1, len(values) - 1
    while left < right:
        middle = (left + right) // 2
        if sum(value <= middle for value in values) > middle:
            right = middle
        else:
            left = middle + 1
    return left


def duplicate_neighbors(data):
    values = sorted(duplicate_input(data))
    for previous, current in zip(values, values[1:]):
        if previous == current:
            return current


def duplicate_seen(data):
    seen = set()
    for value in duplicate_input(data):
        if value in seen:
            return value
        seen.add(value)


def duplicate_counts(data):
    values = duplicate_input(data)
    counts = [0] * len(values)
    for value in values:
        counts[value] += 1
        if counts[value] == 2:
            return value


def duplicate_marking(data):
    values = duplicate_input(data)
    for i in range(len(values)):
        value = abs(values[i])
        if values[value] < 0:
            return value
        values[value] = -values[value]


def duplicate_bits(data):
    values = duplicate_input(data)
    n, bit, result = len(values) - 1, 1, 0
    while bit <= n:
        actual = sum(bool(value & bit) for value in values)
        expected = sum(bool(value & bit) for value in range(1, n + 1))
        if actual > expected:
            result |= bit
        bit <<= 1
    return result


def cache_input(data):
    capacity = integer(data["capacity"], "capacity", 0, 10)
    ops = data["ops"]
    require(isinstance(ops, list) and len(ops) <= 60, "Use at most 60 cache operations.")
    for op in ops:
        require(isinstance(op, list) and op and op[0] in ("put", "get") and len(op) == (3 if op[0] == "put" else 2), "Use [put,key,value] or [get,key].")
        integer(op[1], "key", -10000, 10000)
        if op[0] == "put":
            integer(op[2], "value", -10000, 10000)
    return capacity, ops


def lru_linked(data):
    capacity, ops = cache_input(data)
    left, right, cache, result = Node(0), Node(0), {}, []
    left.next, right.previous = right, left
    def unlink(node):
        node.previous.next, node.next.previous = node.next, node.previous
    def append(node):
        previous = right.previous
        previous.next, node.previous, node.next, right.previous = node, previous, right, node
    for op in ops:
        key = op[1]
        if op[0] == "get":
            node = cache.get(key)
            result.append(node.value if node else -1)
            if node:
                unlink(node); append(node)
        else:
            if key in cache:
                node = cache[key]; unlink(node); node.value = op[2]
            else:
                node = Node(op[2]); node.key = key; cache[key] = node
            append(node)
            if len(cache) > capacity:
                victim = left.next; unlink(victim); del cache[victim.key]
            result.append(None)
    return result


def lru_ordered(data):
    capacity, ops = cache_input(data)
    cache, result = OrderedDict(), []
    for op in ops:
        key = op[1]
        if op[0] == "get":
            result.append(cache.get(key, -1))
            if key in cache:
                cache.move_to_end(key)
        else:
            cache[key] = op[2]; cache.move_to_end(key)
            if len(cache) > capacity:
                cache.popitem(last=False)
            result.append(None)
    return result


def lru_array(data):
    capacity, ops = cache_input(data)
    entries, result = [], []
    for op in ops:
        index = next((i for i, item in enumerate(entries) if item[0] == op[1]), -1)
        if op[0] == "get":
            result.append(entries[index][1] if index >= 0 else -1)
            if index >= 0:
                entries.append(entries.pop(index))
        else:
            if index >= 0:
                entries.pop(index)
            entries.append((op[1], op[2])); result.append(None)
        if len(entries) > capacity:
            entries.pop(0)
    return result


def k_heads(data):
    groups = data["lists"]
    require(isinstance(groups, list) and len(groups) <= 8, "Use at most 8 sorted lists.")
    chains = [sorted_chain(group) for group in groups]
    require(sum(len(nodes) for _, nodes in chains) <= 60, "Use at most 60 total nodes.")
    return [head for head, _ in chains]


def merge_k_heap(data):
    heads, heap, dummy, serial = k_heads(data), [], Node(0), 0
    tail = dummy
    for node in heads:
        if node:
            heapq.heappush(heap, (node.value, serial, node)); serial += 1
    while heap:
        _, _, node = heapq.heappop(heap)
        following = node.next
        tail.next, tail = node, node
        if following:
            heapq.heappush(heap, (following.value, serial, following)); serial += 1
    tail.next = None
    return read_nodes(dummy.next)


def merge_k_rounds(data):
    heads = k_heads(data)
    while len(heads) > 1:
        heads = [merge_chains(heads[i], heads[i + 1] if i + 1 < len(heads) else None) for i in range(0, len(heads), 2)]
    return read_nodes(heads[0] if heads else None)


def merge_k_sort(data):
    nodes = []
    for head in k_heads(data):
        while head:
            nodes.append(head); head = head.next
    nodes.sort(key=lambda node: node.value)
    for i, node in enumerate(nodes):
        node.next = nodes[i + 1] if i + 1 < len(nodes) else None
    return read_nodes(nodes[0] if nodes else None)


def merge_k_scan(data):
    heads, dummy = k_heads(data), Node(0)
    tail = dummy
    while True:
        best = -1
        for i, node in enumerate(heads):
            if node and (best < 0 or node.value < heads[best].value):
                best = i
        if best < 0:
            break
        chosen = heads[best]; heads[best] = chosen.next
        chosen.next = None; tail.next = chosen; tail = chosen
    return read_nodes(dummy.next)


def merge_k_sequential(data):
    result = None
    for head in k_heads(data):
        result = merge_chains(result, head)
    return read_nodes(result)


def merge_k_recursive(data):
    heads = k_heads(data)
    def merge(left, right):
        if left > right:
            return None
        if left == right:
            return heads[left]
        middle = (left + right) // 2
        return merge_chains(merge(left, middle), merge(middle + 1, right))
    return read_nodes(merge(0, len(heads) - 1))


def reverse_groups_iterative(data):
    head, _ = make_nodes(data["values"])
    k, dummy = integer(data["k"], "k", 1, 30), Node(0, head)
    before = dummy
    while True:
        kth = before
        for _ in range(k):
            kth = kth.next if kth else None
        if kth is None:
            break
        following, old_head = kth.next, before.next
        current, previous = old_head, following
        while current is not following:
            next_node = current.next
            current.next = previous
            previous, current = current, next_node
        before.next, before = kth, old_head
    return read_nodes(dummy.next)


def reverse_groups_recursive(data):
    head, _ = make_nodes(data["values"])
    k = integer(data["k"], "k", 1, 30)
    def reverse(start):
        scan, count = start, 0
        while scan and count < k:
            scan, count = scan.next, count + 1
        if count < k:
            return start
        current, previous = start, None
        for _ in range(k):
            following = current.next
            current.next = previous
            previous, current = current, following
        start.next = reverse(current)
        return previous
    return read_nodes(reverse(head))


SOLUTIONS = {
    "reverse-linked-list": {"iterative-links": reverse_iterative, "recursive-links": reverse_recursive},
    "merge-two-sorted-lists": {"dummy-tail": merge_two_iterative, "recursive-merge": merge_two_recursive},
    "reorder-list": {"split-reverse-weave": reorder_split, "reference-deque": reorder_deque, "recursive-tail-weave": reorder_recursive},
    "remove-nth-node-from-end-of-list": {"fixed-gap": remove_gap, "length-pass": remove_length, "reference-array": remove_references, "recursive-unwind": remove_recursive},
    "copy-list-with-random-pointer": {"identity-map": copy_identity_map, "interleaved-copies": copy_interleaved, "memoized-copy": copy_recursive, "lazy-map-copy": copy_lazy_map, "interleaved-scratch-random": copy_scratch_random},
    "add-two-numbers": {"iterative-carry": add_iterative, "recursive-carry": add_recursive},
    "linked-list-cycle": {"floyd": cycle_floyd, "identity-set": cycle_set},
    "find-the-duplicate-number": {"floyd-implicit": duplicate_floyd, "value-count": duplicate_value_count, "sorted-neighbors": duplicate_neighbors, "seen-set": duplicate_seen, "count-array": duplicate_counts, "negative-marking": duplicate_marking, "bit-counts": duplicate_bits},
    "lru-cache": {"map-doubly-linked": lru_linked, "ordered-map": lru_ordered, "array-recency": lru_array},
    "merge-k-sorted-lists": {"front-min-heap": merge_k_heap, "pairwise-rounds": merge_k_rounds, "sort-all-nodes": merge_k_sort, "scan-fronts": merge_k_scan, "sequential-merges": merge_k_sequential, "recursive-halves": merge_k_recursive},
    "reverse-nodes-in-k-group": {"iterative-groups": reverse_groups_iterative, "recursive-groups": reverse_groups_recursive},
}
