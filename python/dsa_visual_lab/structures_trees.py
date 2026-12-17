"""Binary tree lessons: recursive, iterative, threaded and exhaustive variants."""
import json
from collections import deque
from .structures_common import Node, tree, level, nodes, inorder, height, strict_bst, integer, require


def invert_recursive(data):
    """Swap children recursively."""
    root = tree(data['tree'])
    def visit(node):
        if node:
            node.l, node.r = node.r, node.l
            visit(node.l); visit(node.r)
    visit(root)
    return level(root)


def invert_queue(data):
    root = tree(data['tree']); queue = deque([root] if root else [])
    while queue:
        node = queue.popleft(); node.l, node.r = node.r, node.l
        queue.extend(child for child in (node.l, node.r) if child)
    return level(root)


def invert_stack(data):
    root = tree(data['tree']); stack = [root] if root else []
    while stack:
        node = stack.pop(); node.l, node.r = node.r, node.l
        stack.extend(child for child in (node.r, node.l) if child)
    return level(root)


def depth_dfs(data):
    return height(tree(data['tree']))


def depth_bfs(data):
    root = tree(data['tree']); layer = [root] if root else []; depth = 0
    while layer:
        layer = [child for node in layer for child in (node.l, node.r) if child]; depth += 1
    return depth


def depth_stack(data):
    root = tree(data['tree']); stack = [(root, 1)] if root else []; best = 0
    while stack:
        node, depth = stack.pop(); best = max(best, depth)
        stack.extend((child, depth + 1) for child in (node.r, node.l) if child)
    return best


def diameter_postorder(data):
    best = 0
    def visit(node):
        nonlocal best
        if not node: return 0
        left, right = visit(node.l), visit(node.r)
        best = max(best, left + right)
        return 1 + max(left, right)
    visit(tree(data['tree']))
    return best


def diameter_recompute(data):
    return max((height(n.l) + height(n.r) for n in nodes(tree(data['tree']))), default=0)


def iterative_heights(root):
    """Compute child heights before their parent using expanded stack entries."""
    stack = [(root, False)] if root else []; heights = {}
    while stack:
        node, done = stack.pop()
        if done:
            heights[node] = 1 + max(heights.get(node.l, 0), heights.get(node.r, 0))
        else:
            stack.append((node, True))
            stack.extend((child, False) for child in (node.r, node.l) if child)
    return heights


def diameter_iterative(data):
    heights = iterative_heights(tree(data['tree']))
    return max((heights.get(n.l, 0) + heights.get(n.r, 0) for n in heights), default=0)


def balanced_sentinel(data):
    def visit(node):
        if not node: return 0
        left, right = visit(node.l), visit(node.r)
        return -1 if left < 0 or right < 0 or abs(left - right) > 1 else 1 + max(left, right)
    return visit(tree(data['tree'])) >= 0


def balanced_recompute(data):
    return all(abs(height(n.l) - height(n.r)) <= 1 for n in nodes(tree(data['tree'])))


def balanced_iterative(data):
    heights = iterative_heights(tree(data['tree']))
    return all(abs(heights.get(n.l, 0) - heights.get(n.r, 0)) <= 1 for n in heights)


def same_nodes(a, b):
    return a is b if not a or not b else a.v == b.v and same_nodes(a.l, b.l) and same_nodes(a.r, b.r)


def same_recursive(data):
    return same_nodes(tree(data['p']), tree(data['q']))


def same_queue(data):
    queue = deque([(tree(data['p']), tree(data['q']))])
    while queue:
        a, b = queue.popleft()
        if not a or not b:
            if a is not b: return False
        elif a.v != b.v: return False
        else: queue.extend(((a.l, b.l), (a.r, b.r)))
    return True


def same_stack(data):
    stack = [(tree(data['p']), tree(data['q']))]
    while stack:
        a, b = stack.pop()
        if not a or not b:
            if a is not b: return False
        elif a.v != b.v: return False
        else: stack.extend(((a.r, b.r), (a.l, b.l)))
    return True


def subtree_compare(data):
    root, target = tree(data['root']), tree(data['subRoot'])
    return not target or any(same_nodes(node, target) for node in nodes(root))


def subtree_signatures(data):
    identities, seen = {}, set()
    def sign(node, record):
        if not node: return 0
        key = (node.v, sign(node.l, record), sign(node.r, record))
        identity = identities.setdefault(key, len(identities) + 1)
        if record: seen.add(identity)
        return identity
    target = sign(tree(data['subRoot']), False)
    sign(tree(data['root']), True)
    return target == 0 or target in seen


def subtree_kmp(data):
    """Null-marked tokens prevent partial-shape matches; KMP scans them linearly."""
    def encode(root):
        result = []
        def write(node):
            if node:
                result.append(('v', node.v)); write(node.l); write(node.r)
            else: result.append(None)
        write(root)
        return result
    target = tree(data['subRoot'])
    if not target: return True
    haystack, needle = encode(tree(data['root'])), encode(target); prefix = [0] * len(needle)
    j = 0
    for i in range(1, len(needle)):
        while j and needle[i] != needle[j]: j = prefix[j - 1]
        if needle[i] == needle[j]: j += 1
        prefix[i] = j
    j = 0
    for token in haystack:
        while j and token != needle[j]: j = prefix[j - 1]
        if token == needle[j]: j += 1
        if j == len(needle): return True
    return False


def lca_root(data):
    root = strict_bst(data); values = inorder(root)
    require(data['p'] in values and data['q'] in values, 'Both targets must exist.')
    return root


def lca_split(data):
    node = lca_root(data)
    while node:
        if max(data['p'], data['q']) < node.v: node = node.l
        elif min(data['p'], data['q']) > node.v: node = node.r
        else: return node.v


def lca_paths(data):
    root = lca_root(data)
    def path(value):
        out = []; node = root
        while node:
            out.append(node.v)
            if node.v == value: break
            node = node.l if value < node.v else node.r
        return out
    answer = None
    for a, b in zip(path(data['p']), path(data['q'])):
        if a != b: break
        answer = a
    return answer


def lca_recursive(data):
    def visit(node):
        if max(data['p'], data['q']) < node.v: return visit(node.l)
        if min(data['p'], data['q']) > node.v: return visit(node.r)
        return node.v
    return visit(lca_root(data))


def level_bfs(data):
    root = tree(data['tree']); layer = [root] if root else []; out = []
    while layer:
        out.append([n.v for n in layer]); layer = [child for n in layer for child in (n.l, n.r) if child]
    return out


def level_dfs(data):
    out = []
    def visit(node, depth):
        if not node: return
        if depth == len(out): out.append([])
        out[depth].append(node.v); visit(node.l, depth + 1); visit(node.r, depth + 1)
    visit(tree(data['tree']), 0)
    return out


def right_bfs(data):
    return [layer[-1] for layer in level_bfs(data)]


def right_dfs(data):
    out = []
    def visit(node, depth):
        if not node: return
        if depth == len(out): out.append(node.v)
        visit(node.r, depth + 1); visit(node.l, depth + 1)
    visit(tree(data['tree']), 0)
    return out


def good_dfs(data):
    def visit(node, maximum):
        if not node: return 0
        return int(node.v >= maximum) + visit(node.l, max(maximum, node.v)) + visit(node.r, max(maximum, node.v))
    return visit(tree(data['tree']), -float('inf'))


def good_bfs(data):
    root = tree(data['tree']); queue = deque([(root, -float('inf'))] if root else []); count = 0
    while queue:
        node, maximum = queue.popleft(); count += node.v >= maximum
        queue.extend((child, max(maximum, node.v)) for child in (node.l, node.r) if child)
    return count


def validate_bounds(data):
    def visit(node, low, high):
        return not node or low < node.v < high and visit(node.l, low, node.v) and visit(node.r, node.v, high)
    return visit(tree(data['tree']), -float('inf'), float('inf'))


def validate_inorder(data):
    stack = []; node = tree(data['tree']); previous = -float('inf')
    while stack or node:
        while node: stack.append(node); node = node.l
        node = stack.pop()
        if node.v <= previous: return False
        previous = node.v; node = node.r
    return True


def validate_descendants(data):
    return all(all(c.v < n.v for c in nodes(n.l)) and all(c.v > n.v for c in nodes(n.r)) for n in nodes(tree(data['tree'])))


def validate_queue(data):
    root = tree(data['tree']); queue = deque([(root, -float('inf'), float('inf'))] if root else [])
    while queue:
        node, low, high = queue.popleft()
        if not low < node.v < high: return False
        if node.l: queue.append((node.l, low, node.v))
        if node.r: queue.append((node.r, node.v, high))
    return True


def kth_stack(data):
    node = strict_bst(data, True); stack = []; remaining = data['k']
    while stack or node:
        while node: stack.append(node); node = node.l
        node = stack.pop(); remaining -= 1
        if not remaining: return node.v
        node = node.r


def kth_collect(data):
    return inorder(strict_bst(data, True))[data['k'] - 1]


def kth_sort(data):
    return sorted(n.v for n in nodes(strict_bst(data, True)))[data['k'] - 1]


def kth_recursive(data):
    root = strict_bst(data, True); remaining = data['k']; answer = None
    def visit(node):
        nonlocal remaining, answer
        if not node or answer is not None: return
        visit(node.l)
        if answer is not None: return
        remaining -= 1
        if not remaining: answer = node.v; return
        visit(node.r)
    visit(root)
    return answer


def kth_morris(data):
    """Thread predecessors temporarily; finish traversal to restore all links."""
    root = tree(data['tree']); node = root; integer(data['k'], 1, 127)
    count, previous, valid, answer = 0, -float('inf'), True, None
    while node:
        if node.l:
            pred = node.l
            while pred.r and pred.r is not node: pred = pred.r
            if not pred.r:
                pred.r = node; node = node.l; continue
            pred.r = None
        count += 1; valid = valid and node.v > previous; previous = node.v
        if count == data['k']: answer = node.v
        node = node.r
    require(valid and answer is not None, 'Use a strict BST and valid rank.')
    return answer


def traversal_input(data):
    p, o = data['preorder'], data['inorder']
    require(isinstance(p, list) and isinstance(o, list) and len(p) <= 63 and len(p) == len(o), 'Matching traversal arrays required.')
    require(all(isinstance(v, (int, float)) for v in p + o) and len(set(p)) == len(p) and set(p) == set(o), 'Use matching distinct values.')
    return p, o


def build_ranges(data):
    preorder, order = traversal_input(data); positions = {v: i for i, v in enumerate(order)}; cursor = 0
    def build(low, high):
        nonlocal cursor
        if low > high: return None
        require(cursor < len(preorder), 'Inconsistent traversals.')
        value = preorder[cursor]; cursor += 1; middle = positions[value]
        require(low <= middle <= high, 'Inconsistent traversals.')
        return Node(value, build(low, middle - 1), build(middle + 1, high))
    return level(build(0, len(order) - 1))


def build_stack(data):
    p, o = traversal_input(data)
    if not p: return []
    root = Node(p[0]); stack = [root]; j = 0
    for value in p[1:]:
        node = Node(value); parent = stack[-1]
        if parent.v != o[j]: parent.l = node
        else:
            while stack and j < len(o) and stack[-1].v == o[j]: parent = stack.pop(); j += 1
            parent.r = node
        stack.append(node)
    require(inorder(root) == o, 'Inconsistent traversals.')
    return level(root)


def build_slices(data):
    p, o = traversal_input(data)
    def build(pre, order):
        if not pre: return None
        require(pre[0] in order, 'Inconsistent traversals.')
        split = order.index(pre[0])
        return Node(pre[0], build(pre[1:split + 1], order[:split]), build(pre[split + 1:], order[split + 1:]))
    root = build(p, o); require(inorder(root) == o, 'Inconsistent traversals.')
    return level(root)


def build_stop(data):
    p, o = traversal_input(data); pre = at = 0; sentinel = object()
    def build(stop):
        nonlocal pre, at
        if pre == len(p): return None
        if at < len(o) and o[at] == stop: at += 1; return None
        value = p[pre]; pre += 1
        return Node(value, build(value), build(stop))
    root = build(sentinel); require(inorder(root) == o, 'Inconsistent traversals.')
    return level(root)


def build_threaded(data):
    """Build without an ancestor stack by storing temporary parent return links."""
    p, o = traversal_input(data); head = Node(None); current = head; i = j = 0
    while i < len(p) and j < len(o):
        current.r = Node(p[i], right=current.r); i += 1; current = current.r
        while i < len(p) and current.v != o[j]:
            current.l = Node(p[i], right=current); i += 1; current = current.l
        j += 1
        while current.r and j < len(o) and current.r.v == o[j]:
            parent = current.r; current.r = None; current = parent; j += 1
    seen = set()
    def check(node):
        if not node: return
        require(node not in seen, 'Invalid remaining thread.'); seen.add(node); check(node.l); check(node.r)
    check(head.r)
    require(len(seen) == len(p) and inorder(head.r) == o, 'Inconsistent traversals.')
    return level(head.r)


def max_path_gains(data):
    root = tree(data['tree']); require(root, 'Nonempty tree required.'); best = -float('inf')
    def visit(node):
        nonlocal best
        if not node: return 0
        left, right = max(0, visit(node.l)), max(0, visit(node.r)); best = max(best, node.v + left + right)
        return node.v + max(left, right)
    visit(root)
    return best


def max_path_all_starts(data):
    root = tree(data['tree']); require(root, 'Nonempty tree required.'); all_nodes = nodes(root); adj = {n: [] for n in all_nodes}; best = -float('inf')
    for node in all_nodes:
        for child in (node.l, node.r):
            if child: adj[node].append(child); adj[child].append(node)
    def visit(node, parent, total):
        nonlocal best
        total += node.v; best = max(best, total)
        for child in adj[node]:
            if child is not parent: visit(child, node, total)
    for node in all_nodes: visit(node, None, 0)
    return best


def codec_bfs(data):
    values = level(tree(data['tree'])); serialized = json.dumps(values, separators=(',', ':'))
    return {'format': 'level-order-json', 'serialized': serialized, 'roundTrip': level(tree(json.loads(serialized)))}


def codec_preorder(data):
    tokens = []
    def write(node):
        if not node: tokens.append('#'); return
        tokens.append(str(node.v)); write(node.l); write(node.r)
    write(tree(data['tree'])); reader = iter(tokens)
    def read():
        token = next(reader)
        if token == '#': return None
        value = float(token); value = int(value) if value.is_integer() else value
        return Node(value, read(), read())
    return {'format': 'preorder-null', 'serialized': ','.join(tokens), 'roundTrip': level(read())}


SOLUTIONS = {
    'invert-binary-tree': {'recursive': invert_recursive, 'queue': invert_queue, 'stack': invert_stack},
    'maximum-depth-of-binary-tree': {'dfs': depth_dfs, 'bfs': depth_bfs, 'stack-depth': depth_stack},
    'diameter-of-binary-tree': {'postorder': diameter_postorder, 'recompute': diameter_recompute, 'iterative-postorder': diameter_iterative},
    'balanced-binary-tree': {'sentinel': balanced_sentinel, 'heights': balanced_recompute, 'iterative-postorder': balanced_iterative},
    'same-tree': {'recursive': same_recursive, 'queue': same_queue, 'pair-stack': same_stack},
    'subtree-of-another-tree': {'compare': subtree_compare, 'signatures': subtree_signatures, 'kmp': subtree_kmp},
    'lowest-common-ancestor-of-a-binary-search-tree': {'split': lca_split, 'paths': lca_paths, 'recursive-split': lca_recursive},
    'binary-tree-level-order-traversal': {'bfs': level_bfs, 'dfs': level_dfs},
    'binary-tree-right-side-view': {'bfs': right_bfs, 'right-first': right_dfs},
    'count-good-nodes-in-binary-tree': {'dfs': good_dfs, 'bfs': good_bfs},
    'validate-binary-search-tree': {'bounds': validate_bounds, 'inorder': validate_inorder, 'all-descendants': validate_descendants, 'queue-bounds': validate_queue},
    'kth-smallest-element-in-a-bst': {'stack': kth_stack, 'collect': kth_collect, 'sort-values': kth_sort, 'recursive-stop': kth_recursive, 'morris': kth_morris},
    'construct-binary-tree-from-preorder-and-inorder-traversal': {'ranges': build_ranges, 'stack': build_stack, 'slice-build': build_slices, 'stop-value': build_stop, 'threaded-build': build_threaded},
    'binary-tree-maximum-path-sum': {'gains': max_path_gains, 'all-starts': max_path_all_starts},
    'serialize-and-deserialize-binary-tree': {'bfs-json': codec_bfs, 'preorder': codec_preorder},
}
