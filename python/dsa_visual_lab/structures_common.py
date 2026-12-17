"""Inspectable standard-library helpers for the structure lessons."""
import json
import math
from collections import deque


def require(condition, message):
    if not condition:
        raise ValueError(message)


def number_array(values, maximum=64):
    require(isinstance(values, list) and len(values) <= maximum and all(isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) for v in values), 'Use a bounded array of finite numbers.')
    return list(values)


def integer(value, low=0, high=100):
    require(isinstance(value, int) and not isinstance(value, bool) and low <= value <= high, 'Integer outside teaching range.')
    return value


def matrix(values, allowed=None):
    require(isinstance(values, list) and len(values) <= 10 and all(isinstance(r, list) and len(r) <= 10 and len(r) == (len(values[0]) if values else 0) for r in values), 'Use a rectangular grid at most 10 by 10.')
    allowed = allowed or (lambda v: isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v))
    require(all(allowed(v) for r in values for v in r), 'Invalid grid cell.')
    return [list(r) for r in values]


DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def neighbors(board, r, c):
    for dr, dc in DIRS:
        x, y = r + dr, c + dc
        if 0 <= x < len(board) and 0 <= y < len(board[0]):
            yield x, y


def canonical(values):
    # ICU's default punctuation order puts closing brackets before digits,
    # and commas before closing brackets. This key keeps JSON list ordering
    # consistent with the lab for its number/string-only teaching answers.
    def key(value):
        s = json.dumps(value, ensure_ascii=False, separators=(',', ':'))
        order = {'[': 0, ',': 1, ']': 2, '"': 3, '.': 4, '-': 5}
        return tuple((0, order[ch]) if ch in order else (1, ch.lower(), ch.isupper()) for ch in s)
    return sorted(values, key=key)


class Node:
    def __init__(self, value, left=None, right=None):
        self.v, self.l, self.r = value, left, right


def tree(values):
    require(isinstance(values, list) and len(values) <= 127 and all(v is None or isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) for v in values), 'Use at most 127 finite tree values/nulls.')
    if not values or values[0] is None:
        require(all(v is None for v in values), 'A null root cannot have descendants.')
        return None
    root = Node(values[0]); queue = [root]; at = 1
    for parent in queue:
        for side in ('l', 'r'):
            if at < len(values):
                value = values[at]; at += 1
                if value is not None:
                    child = Node(value); setattr(parent, side, child); queue.append(child)
    require(all(v is None for v in values[at:]), 'Unreachable tree values.')
    return root


def level(root):
    if root is None:
        return []
    result, queue = [], [root]
    for node in queue:
        result.append(node.v if node else None)
        if node:
            queue.extend((node.l, node.r))
    while result and result[-1] is None:
        result.pop()
    return result


def nodes(root):
    result = []
    def visit(node):
        if node:
            result.append(node); visit(node.l); visit(node.r)
    visit(root)
    return result


def inorder(root):
    result = []
    def visit(node):
        if node:
            visit(node.l); result.append(node.v); visit(node.r)
    visit(root)
    return result


def height(root):
    return 1 + max(height(root.l), height(root.r)) if root else 0


def strict_bst(data, rank=False):
    root = tree(data['tree']); values = inorder(root)
    require(all(a < b for a, b in zip(values, values[1:])), 'A strict BST is required.')
    if rank:
        integer(data['k'], 1, len(values))
    return root


class DSU:
    def __init__(self, n):
        self.parent, self.size, self.count = list(range(n)), [1] * n, n

    def find(self, x):
        while x != self.parent[x]:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def join(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a; self.size[a] += self.size[b]; self.count -= 1
        return True


def graph(data, directed=False):
    n = integer(data['n'], 0, 30); edges = data['edges']
    require(isinstance(edges, list) and len(edges) <= 120, 'Use at most 120 edges.')
    adj = [[] for _ in range(n)]
    for edge in edges:
        require(isinstance(edge, list) and len(edge) == 2, 'Use endpoint pairs.')
        u, v = edge; integer(u, 0, n - 1); integer(v, 0, n - 1)
        adj[u].append(v)
        if not directed:
            adj[v].append(u)
    return n, edges, adj
