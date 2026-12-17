"""Grid flood fills, graph cloning, connectivity and word-graph variants."""
from collections import deque, defaultdict
import heapq
from .structures_common import matrix, neighbors, integer, require, DSU, graph


def binary_grid(data):
    return [[int(v) for v in row] for row in matrix(data['grid'], lambda v: v in (0, 1, '0', '1'))]


def island_sizes(data, bfs=False):
    board = binary_grid(data); seen = set(); sizes = []
    for r, row in enumerate(board):
        for c, value in enumerate(row):
            if not value or (r, c) in seen: continue
            todo = deque([(r, c)]); seen.add((r, c)); size = 0
            while todo:
                x, y = todo.popleft() if bfs else todo.pop(); size += 1
                for a, b in neighbors(board, x, y):
                    if board[a][b] and (a, b) not in seen: seen.add((a, b)); todo.append((a, b))
            sizes.append(size)
    return sizes


def island_dsu_sizes(data):
    board = binary_grid(data); width = len(board[0]) if board else 0; sets = DSU(len(board) * width); land = []
    for r, row in enumerate(board):
        for c, value in enumerate(row):
            if value:
                land.append(r * width + c)
                for a, b in ((r + 1, c), (r, c + 1)):
                    if a < len(board) and b < width and board[a][b]: sets.join(r * width + c, a * width + b)
    return [sets.size[root] for root in {sets.find(cell) for cell in land}]


def islands_dfs(data):
    return len(island_sizes(data, False))


def islands_bfs(data):
    return len(island_sizes(data, True))


def islands_dsu(data):
    return len(island_dsu_sizes(data))


def area_dfs(data):
    return max(island_sizes(data, False), default=0)


def area_bfs(data):
    return max(island_sizes(data, True), default=0)


def area_dsu(data):
    return max(island_dsu_sizes(data), default=0)


def ocean_reverse(data):
    board = matrix(data['heights']); h = len(board); w = len(board[0]) if h else 0
    if not h or not w: return []
    def reach(pacific):
        sources = [(r, 0 if pacific else w - 1) for r in range(h)] + [(0 if pacific else h - 1, c) for c in range(w)]
        seen = set(sources); queue = deque(dict.fromkeys(sources))
        while queue:
            r, c = queue.popleft()
            for x, y in neighbors(board, r, c):
                if (x, y) not in seen and board[x][y] >= board[r][c]: seen.add((x, y)); queue.append((x, y))
        return seen
    common = reach(True) & reach(False)
    return [[r, c] for r in range(h) for c in range(w) if (r, c) in common]


def ocean_each(data):
    board = matrix(data['heights']); h = len(board); w = len(board[0]) if h else 0; out = []
    for sr in range(h):
        for sc in range(w):
            stack = [(sr, sc)]; seen = {(sr, sc)}; pacific = atlantic = False
            while stack:
                r, c = stack.pop(); pacific |= r == 0 or c == 0; atlantic |= r == h - 1 or c == w - 1
                if pacific and atlantic: break
                for x, y in neighbors(board, r, c):
                    if (x, y) not in seen and board[x][y] <= board[r][c]: seen.add((x, y)); stack.append((x, y))
            if pacific and atlantic: out.append([sr, sc])
    return out


def ocean_dfs(data):
    board = matrix(data['heights']); h = len(board); w = len(board[0]) if h else 0; p, a = set(), set()
    def visit(r, c, seen):
        if (r, c) in seen: return
        seen.add((r, c))
        for x, y in neighbors(board, r, c):
            if board[x][y] >= board[r][c] and (x, y) not in seen: visit(x, y, seen)
    if h and w:
        for r in range(h): visit(r, 0, p); visit(r, w - 1, a)
        for c in range(w): visit(0, c, p); visit(h - 1, c, a)
    return [[r, c] for r in range(h) for c in range(w) if (r, c) in p and (r, c) in a]


def region_board(data):
    return matrix(data['board'], lambda v: v in ('X', 'O'))


def boundary_sources(board):
    return [(r, c) for r, row in enumerate(board) for c in range(len(row)) if r in (0, len(board) - 1) or c in (0, len(row) - 1)]


def surrounded_border(data):
    board = region_board(data); queue = deque((r, c) for r, c in boundary_sources(board) if board[r][c] == 'O'); safe = set(queue)
    while queue:
        r, c = queue.popleft()
        for x, y in neighbors(board, r, c):
            if board[x][y] == 'O' and (x, y) not in safe: safe.add((x, y)); queue.append((x, y))
    return [['O' if value == 'O' and (r, c) in safe else 'X' for c, value in enumerate(row)] for r, row in enumerate(board)]


def surrounded_regions(data):
    board = region_board(data); seen = set()
    for r, row in enumerate(board):
        for c, value in enumerate(row):
            if value != 'O' or (r, c) in seen: continue
            stack = [(r, c)]; seen.add((r, c)); cells = []; boundary = False
            while stack:
                x, y = stack.pop(); cells.append((x, y)); boundary |= x in (0, len(board) - 1) or y in (0, len(row) - 1)
                for a, b in neighbors(board, x, y):
                    if board[a][b] == 'O' and (a, b) not in seen: seen.add((a, b)); stack.append((a, b))
            if not boundary:
                for x, y in cells: board[x][y] = 'X'
    return board


def surrounded_dfs(data):
    board = region_board(data)
    def visit(r, c):
        if board[r][c] != 'O': return
        board[r][c] = 'safe'
        for x, y in neighbors(board, r, c): visit(x, y)
    for r, c in boundary_sources(board): visit(r, c)
    return [['O' if v == 'safe' else 'X' for v in row] for row in board]


def surrounded_dsu(data):
    board = region_board(data); width = len(board[0]) if board else 0; outside = len(board) * width; sets = DSU(outside + 1)
    for r, row in enumerate(board):
        for c, value in enumerate(row):
            if value != 'O': continue
            cell = r * width + c
            if r in (0, len(board) - 1) or c in (0, width - 1): sets.join(cell, outside)
            for x, y in ((r + 1, c), (r, c + 1)):
                if x < len(board) and y < width and board[x][y] == 'O': sets.join(cell, x * width + y)
    return [['O' if v == 'O' and sets.find(r * width + c) == sets.find(outside) else 'X' for c, v in enumerate(row)] for r, row in enumerate(board)]


def oranges_bfs(data):
    board = matrix(data['grid'], lambda v: v in (0, 1, 2)); queue = deque((r, c, 0) for r, row in enumerate(board) for c, v in enumerate(row) if v == 2)
    fresh = sum(v == 1 for row in board for v in row); minutes = 0
    while queue:
        r, c, time = queue.popleft()
        for x, y in neighbors(board, r, c):
            if board[x][y] == 1:
                board[x][y] = 2; fresh -= 1; minutes = time + 1; queue.append((x, y, time + 1))
    return -1 if fresh else minutes


def oranges_rounds(data):
    board = matrix(data['grid'], lambda v: v in (0, 1, 2)); minutes = 0
    while True:
        new = [row.copy() for row in board]; changed = False
        for r, row in enumerate(board):
            for c, v in enumerate(row):
                if v == 1 and any(board[x][y] == 2 for x, y in neighbors(board, r, c)): new[r][c] = 2; changed = True
        if not changed: break
        board = new; minutes += 1
    return -1 if any(1 in row for row in board) else minutes


ROOM_INF = 2147483647


def room_board(data):
    return matrix(data['rooms'], lambda v: v in (-1, 0, ROOM_INF))


def gates_multi(data):
    board = room_board(data); queue = deque((r, c) for r, row in enumerate(board) for c, v in enumerate(row) if v == 0)
    while queue:
        r, c = queue.popleft()
        for x, y in neighbors(board, r, c):
            if board[x][y] == ROOM_INF: board[x][y] = board[r][c] + 1; queue.append((x, y))
    return board


def gates_room(data):
    board = room_board(data); out = [row.copy() for row in board]
    for sr, row in enumerate(board):
        for sc, value in enumerate(row):
            if value != ROOM_INF: continue
            queue = deque([(sr, sc, 0)]); seen = {(sr, sc)}
            while queue:
                r, c, distance = queue.popleft()
                if board[r][c] == 0: out[sr][sc] = distance; break
                for x, y in neighbors(board, r, c):
                    if board[x][y] != -1 and (x, y) not in seen: seen.add((x, y)); queue.append((x, y, distance + 1))
    return out


def gates_backtracking(data):
    board = room_board(data); require(sum(map(len, board)) <= 16, 'Backtracking permits at most 16 cells.'); out = [row.copy() for row in board]
    if not any(0 in row for row in board): return out
    for sr, row in enumerate(board):
        for sc, value in enumerate(row):
            if value != ROOM_INF: continue
            best = ROOM_INF; used = set()
            def visit(r, c, distance):
                nonlocal best
                if board[r][c] == -1 or (r, c) in used or distance >= best: return
                if board[r][c] == 0: best = distance; return
                used.add((r, c))
                for x, y in neighbors(board, r, c): visit(x, y, distance + 1)
                used.remove((r, c))
            visit(sr, sc, 0); out[sr][sc] = best
    return out


class GraphNode:
    def __init__(self, identity): self.id, self.neighbors = identity, []


def clone_nodes(data, bfs=False):
    adj = data['adj']; require(isinstance(adj, list) and len(adj) <= 30 and all(isinstance(row, list) and len(row) <= 30 for row in adj), 'Use at most 30 adjacency rows.')
    for row in adj:
        for v in row: integer(v, 0, len(adj) - 1)
    original = [GraphNode(i) for i in range(len(adj))]
    for node, row in zip(original, adj): node.neighbors = [original[j] for j in row]
    copies = {}
    if bfs:
        for start in original:
            if start in copies: continue
            copies[start] = GraphNode(start.id); queue = deque([start])
            while queue:
                node = queue.popleft()
                for child in node.neighbors:
                    if child not in copies: copies[child] = GraphNode(child.id); queue.append(child)
                    copies[node].neighbors.append(copies[child])
    else:
        def visit(node):
            if node in copies: return copies[node]
            copy = GraphNode(node.id); copies[node] = copy; copy.neighbors = [visit(child) for child in node.neighbors]
            return copy
        for node in original: visit(node)
    require(all(copies[n] is not n and all(c not in original for c in copies[n].neighbors) for n in original), 'Clone references original graph.')
    return [[child.id for child in copies[node].neighbors] for node in original]


def clone_dfs(data):
    return clone_nodes(data, False)


def clone_bfs(data):
    return clone_nodes(data, True)


def course_graph(data, reverse=False):
    n = integer(data['numCourses'], 0, 30); edges = data['prerequisites']
    return graph({'n': n, 'edges': edges if reverse else [[p, c] for c, p in edges]}, True)


def course_topo(data, dfs=False):
    n, edges, adj = course_graph(data); order = []
    if dfs:
        state = [0] * n; cycle = False
        def visit(u):
            nonlocal cycle
            if state[u] == 1: cycle = True; return
            if state[u] == 2: return
            state[u] = 1
            for v in sorted(adj[u], reverse=True): visit(v)
            state[u] = 2; order.append(u)
        for u in range(n - 1, -1, -1): visit(u)
        return None if cycle else order[::-1]
    degree = [0] * n
    for _, v in edges: degree[v] += 1
    ready = [u for u in range(n) if not degree[u]]; heapq.heapify(ready)
    while ready:
        u = heapq.heappop(ready); order.append(u)
        for v in adj[u]:
            degree[v] -= 1
            if not degree[v]: heapq.heappush(ready, v)
    return order if len(order) == n else None


def courses_kahn(data):
    return course_topo(data, False) is not None


def courses_dfs(data):
    return course_topo(data, True) is not None


def course_order_kahn(data):
    return course_topo(data, False) or []


def course_order_dfs(data):
    return course_topo(data, True) or []


def course_order_prerequisites(data):
    n, _, adj = course_graph(data, True); active, done = set(), set(); order = []
    def resolve(u):
        if u in active: return False
        if u in done: return True
        active.add(u)
        if not all(resolve(v) for v in adj[u]): return False
        active.remove(u); done.add(u); order.append(u)
        return True
    return order if all(resolve(u) for u in range(n)) else []


def redundant_input(data):
    edges = data['edges']; require(isinstance(edges, list) and len(edges) <= 60, 'Use at most 60 edges.')
    require(all(isinstance(e, list) and len(e) == 2 for e in edges), 'Use endpoint pairs.')
    maximum = max((v for e in edges for v in e), default=-1)
    return graph({'n': maximum + 1, 'edges': edges})


def redundant_dsu(data):
    n, edges, _ = redundant_input(data); sets = DSU(n); answer = []
    for u, v in edges:
        if not sets.join(u, v): answer = [u, v]
    return answer


def redundant_path(data):
    n, edges, _ = redundant_input(data); adj = [[] for _ in range(n)]; answer = []
    for u, v in edges:
        stack = [u]; seen = {u}
        while stack:
            node = stack.pop()
            for child in adj[node]:
                if child not in seen: seen.add(child); stack.append(child)
        if v in seen: answer = [u, v]
        else: adj[u].append(v); adj[v].append(u)
    return answer


def indexed_adjacency(n, edges):
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges): adj[u].append((v, i)); adj[v].append((u, i))
    return adj


def redundant_lowlink(data):
    """Bridge detection uses edge IDs, preserving parallel-edge and self-loop behavior."""
    n, edges, _ = redundant_input(data); adj = indexed_adjacency(n, edges); discovery = [-1] * n; low = [-1] * n; bridges = set(); clock = 0
    def visit(u, parent_edge):
        nonlocal clock
        discovery[u] = low[u] = clock; clock += 1
        for v, edge in adj[u]:
            if edge == parent_edge: continue
            if discovery[v] < 0:
                visit(v, edge); low[u] = min(low[u], low[v])
                if low[v] > discovery[u]: bridges.add(edge)
            else: low[u] = min(low[u], discovery[v])
    for u in range(n):
        if discovery[u] < 0: visit(u, -1)
    return next((list(edges[i]) for i in range(len(edges) - 1, -1, -1) if i not in bridges), [])


def redundant_peel(data):
    n, edges, _ = redundant_input(data); adj = indexed_adjacency(n, edges); degree = [len(row) for row in adj]; removed = [False] * n; queue = deque(u for u in range(n) if degree[u] <= 1)
    while queue:
        u = queue.popleft()
        if removed[u]: continue
        removed[u] = True
        for v, _ in adj[u]:
            if not removed[v]:
                degree[v] -= 1
                if degree[v] == 1: queue.append(v)
    for edge in range(len(edges) - 1, -1, -1):
        u, v = edges[edge]
        if removed[u] or removed[v]: continue
        seen = {u}; stack = [u]
        while stack:
            node = stack.pop()
            for child, edge_id in adj[node]:
                if edge_id != edge and child not in seen: seen.add(child); stack.append(child)
        if v in seen: return [u, v]
    return []


def component_count(data, bfs=False):
    n, _, adj = graph(data); seen = set(); count = 0
    for start in range(n):
        if start in seen: continue
        count += 1; todo = deque([start]); seen.add(start)
        while todo:
            u = todo.popleft() if bfs else todo.pop()
            for v in adj[u]:
                if v not in seen: seen.add(v); todo.append(v)
    return count


def components_dfs(data):
    return component_count(data, False)


def components_bfs(data):
    return component_count(data, True)


def components_dsu(data):
    n, edges, _ = graph(data); sets = DSU(n)
    for u, v in edges: sets.join(u, v)
    return sets.count


def valid_tree_edges(data):
    n, edges, _ = graph(data)
    return n > 0 and len(edges) == n - 1 and components_dfs(data) == 1


def valid_tree_dsu(data):
    n, edges, _ = graph(data)
    if not n: return False
    sets = DSU(n)
    return all(sets.join(u, v) for u, v in edges) and sets.count == 1


def valid_tree_parent(data, bfs=False):
    n, edges, _ = graph(data)
    if not n: return False
    adj = indexed_adjacency(n, edges); seen = {0}
    if bfs:
        queue = deque([(0, -1)])
        while queue:
            u, parent = queue.popleft()
            for v, edge in adj[u]:
                if edge == parent: continue
                if v in seen: return False
                seen.add(v); queue.append((v, edge))
    else:
        def visit(u, parent):
            for v, edge in adj[u]:
                if edge == parent: continue
                if v in seen: return False
                seen.add(v)
                if not visit(v, edge): return False
            return True
        if not visit(0, -1): return False
    return len(seen) == n


def valid_tree_dfs(data):
    return valid_tree_parent(data, False)


def valid_tree_bfs(data):
    return valid_tree_parent(data, True)


def ladder_input(data):
    a, b, words = data['beginWord'], data['endWord'], data['wordList']
    require(isinstance(a, str) and isinstance(b, str) and 0 < len(a) <= 8 and len(a) == len(b), 'Use equal-length endpoints from one to eight characters.')
    require(isinstance(words, list) and len(words) <= 60 and all(isinstance(w, str) and len(w) == len(a) for w in words), 'Use at most 60 equal-length words.')
    return a, b, set(words)


def one_letter(a, b):
    return sum(x != y for x, y in zip(a, b)) == 1


def ladder_bfs(data):
    a, b, words = ladder_input(data)
    if a == b: return 1
    if b not in words: return 0
    queue = deque([(a, 1)]); seen = {a}
    while queue:
        word, distance = queue.popleft()
        for nxt in words:
            if nxt in seen or not one_letter(word, nxt): continue
            if nxt == b: return distance + 1
            seen.add(nxt); queue.append((nxt, distance + 1))
    return 0


def ladder_bidirectional(data):
    a, b, words = ladder_input(data)
    if a == b: return 1
    if b not in words: return 0
    front, back, distance = {a}, {b}, 1; words.discard(a); words.discard(b)
    while front and back:
        if len(front) > len(back): front, back = back, front
        new = set()
        for word in front:
            if any(one_letter(word, other) for other in back): return distance + 1
            new.update(w for w in words if one_letter(word, w))
        words -= new; front = new; distance += 1
    return 0


def ladder_mutate(data):
    a, b, words = ladder_input(data); require(all(all('a' <= c <= 'z' for c in w) for w in words | {a, b}), 'Use lowercase letters for substitution BFS.')
    if a == b: return 1
    if b not in words: return 0
    queue = deque([(a, 1)]); words.discard(a)
    while queue:
        word, distance = queue.popleft()
        for i in range(len(word)):
            for char in 'abcdefghijklmnopqrstuvwxyz':
                if char == word[i]: continue
                nxt = word[:i] + char + word[i + 1:]
                if nxt in words:
                    if nxt == b: return distance + 1
                    words.remove(nxt); queue.append((nxt, distance + 1))
    return 0


def ladder_wildcards(data):
    a, b, words = ladder_input(data)
    if a == b: return 1
    if b not in words: return 0
    words.add(a); buckets = defaultdict(list)
    for word in words:
        for i in range(len(word)): buckets[(i, word[:i], word[i + 1:])].append(word)
    queue = deque([(a, 1)]); seen = {a}
    while queue:
        word, distance = queue.popleft()
        for i in range(len(word)):
            key = (i, word[:i], word[i + 1:])
            for nxt in buckets.pop(key, []):
                if nxt in seen: continue
                if nxt == b: return distance + 1
                seen.add(nxt); queue.append((nxt, distance + 1))
    return 0


def ladder_explicit(data):
    a, b, words = ladder_input(data)
    if a == b: return 1
    if b not in words: return 0
    words.add(a); adj = {word: [] for word in words}; ordered = list(words)
    for i, word in enumerate(ordered):
        for nxt in ordered[i + 1:]:
            if one_letter(word, nxt): adj[word].append(nxt); adj[nxt].append(word)
    queue = deque([(a, 1)]); seen = {a}
    while queue:
        word, distance = queue.popleft()
        if word == b: return distance
        for nxt in adj[word]:
            if nxt not in seen: seen.add(nxt); queue.append((nxt, distance + 1))
    return 0


SOLUTIONS = {
    'number-of-islands': {'dfs': islands_dfs, 'bfs': islands_bfs, 'land-dsu': islands_dsu},
    'max-area-of-island': {'dfs': area_dfs, 'bfs': area_bfs, 'land-dsu': area_dsu},
    'pacific-atlantic-water-flow': {'reverse': ocean_reverse, 'each-cell': ocean_each, 'reverse-dfs': ocean_dfs},
    'surrounded-regions': {'border': surrounded_border, 'regions': surrounded_regions, 'boundary-dfs': surrounded_dfs, 'boundary-dsu': surrounded_dsu},
    'rotting-oranges': {'bfs': oranges_bfs, 'rounds': oranges_rounds},
    'walls-and-gates': {'multi-bfs': gates_multi, 'per-room': gates_room, 'room-backtracking': gates_backtracking},
    'clone-graph': {'dfs': clone_dfs, 'bfs': clone_bfs},
    'course-schedule': {'kahn': courses_kahn, 'dfs': courses_dfs},
    'course-schedule-ii': {'kahn': course_order_kahn, 'dfs': course_order_dfs, 'prerequisite-dfs': course_order_prerequisites},
    'redundant-connection': {'dsu': redundant_dsu, 'path-search': redundant_path, 'low-link': redundant_lowlink, 'peel-leaves': redundant_peel},
    'number-of-connected-components-in-an-undirected-graph': {'dfs': components_dfs, 'dsu': components_dsu, 'queue-components': components_bfs},
    'graph-valid-tree': {'edges-connectivity': valid_tree_edges, 'dsu': valid_tree_dsu, 'dfs-parent': valid_tree_dfs, 'bfs-parent': valid_tree_bfs},
    'word-ladder': {'bfs': ladder_bfs, 'bidirectional': ladder_bidirectional, 'mutate-letters': ladder_mutate, 'wildcard-buckets': ladder_wildcards, 'explicit-word-graph': ladder_explicit},
}
