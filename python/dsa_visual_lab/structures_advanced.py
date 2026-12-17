"""Euler routes, spanning trees and bounded or minimax shortest paths."""
import heapq
from collections import Counter, defaultdict, deque
import math
from .structures_common import require, integer, number_array, matrix, neighbors, DSU


def itinerary_input(data):
    tickets = data['tickets']; start = data.get('start', 'JFK')
    if start is None: start = 'JFK'
    require(isinstance(start, str) and start and isinstance(tickets, list) and len(tickets) <= 10 and all(isinstance(e, list) and len(e) == 2 and all(isinstance(v, str) and 0 < len(v) <= 10 for v in e) for e in tickets), 'Use at most ten airport tickets and a nonempty start.')
    return tickets, start


def validate_route(tickets, route):
    remaining = Counter(map(tuple, tickets))
    require(len(route) == len(tickets) + 1, 'No route consumes every ticket.')
    for edge in zip(route, route[1:]):
        require(remaining[edge] > 0, 'Invalid ticket route.'); remaining[edge] -= 1
    require(not any(remaining.values()), 'Unused tickets remain.')
    return route


def itinerary_hierholzer(data):
    tickets, start = itinerary_input(data); adj = defaultdict(list)
    for u, v in tickets: adj[u].append(v)
    for row in adj.values(): row.sort(reverse=True)
    stack = [start]; reverse = []
    while stack:
        if adj[stack[-1]]: stack.append(adj[stack[-1]].pop())
        else: reverse.append(stack.pop())
    return validate_route(tickets, reverse[::-1])


def itinerary_backtrack(data):
    tickets, start = itinerary_input(data); itinerary_hierholzer(data); used = [False] * len(tickets); path = [start]
    def visit(u):
        if len(path) == len(tickets) + 1: return True
        choices = sorted((i for i, (source, _) in enumerate(tickets) if not used[i] and source == u), key=lambda i: (tickets[i][1], i)); last = None
        for i in choices:
            if tickets[i][1] == last: continue
            last = tickets[i][1]; used[i] = True; path.append(last)
            if visit(last): return True
            path.pop(); used[i] = False
        return False
    require(visit(start), 'No complete route.')
    return path


def itinerary_recursive(data):
    tickets, start = itinerary_input(data); adj = defaultdict(list); reverse = []
    for u, v in tickets: adj[u].append(v)
    for row in adj.values(): row.sort(reverse=True)
    def visit(u):
        while adj[u]: visit(adj[u].pop())
        reverse.append(u)
    visit(start)
    return validate_route(tickets, reverse[::-1])


def points_input(data):
    points = data['points']; require(isinstance(points, list) and len(points) <= 30 and all(isinstance(p, list) and len(p) == 2 for p in points), 'Use at most 30 numeric points.')
    for point in points: number_array(point)
    return points


def manhattan(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def mst_prim(data):
    points = points_input(data); n = len(points)
    if not n: return 0
    used = [False] * n; best = [float('inf')] * n; best[0] = 0; total = 0
    for _ in range(n):
        u = min((i for i in range(n) if not used[i]), key=lambda i: best[i]); used[u] = True; total += best[u]
        for v in range(n):
            if not used[v]: best[v] = min(best[v], manhattan(points[u], points[v]))
    return total


def mst_kruskal(data):
    points = points_input(data); sets = DSU(len(points)); total = 0
    edges = sorted((manhattan(a, b), i, j) for i, a in enumerate(points) for j, b in enumerate(points) if j > i)
    for weight, u, v in edges:
        if sets.join(u, v): total += weight
        if sets.count == 1: break
    return total


def mst_heap_prim(data):
    points = points_input(data); n = len(points)
    if not n: return 0
    used = [False] * n; heap = [(0, 0)]; total = count = 0
    while heap and count < n:
        weight, u = heapq.heappop(heap)
        if used[u]: continue
        used[u] = True; count += 1; total += weight
        for v in range(n):
            if not used[v]: heapq.heappush(heap, (manhattan(points[u], points[v]), v))
    return total


def weighted_input(n, edges):
    integer(n, 1, 30); require(isinstance(edges, list) and len(edges) <= 120, 'Use at most 120 weighted edges.'); adj = [[] for _ in range(n)]
    for edge in edges:
        require(isinstance(edge, list) and len(edge) == 3, 'Use [source, target, weight] triples.'); u, v, weight = edge
        integer(u, 0, n - 1); integer(v, 0, n - 1)
        require(isinstance(weight, (int, float)) and not isinstance(weight, bool) and math.isfinite(weight) and weight >= 0, 'Nonnegative finite weights required.')
        adj[u].append((v, weight))
    return adj


def delay_input(data):
    n = integer(data['n'], 1, 30); source = integer(data['k'], 1, n) - 1
    require(isinstance(data['times'], list), 'Times must be an array.')
    edges = []
    for edge in data['times']:
        require(isinstance(edge, list) and len(edge) == 3, 'Use weighted triples.')
        u, v, w = edge; edges.append([u - 1, v - 1, w])
    return n, edges, weighted_input(n, edges), source


def arrival_answer(distances):
    maximum = max(distances)
    return maximum if math.isfinite(maximum) else -1


def delay_dijkstra(data):
    n, _, adj, source = delay_input(data); distances = [float('inf')] * n; distances[source] = 0; heap = [(0, source)]
    while heap:
        cost, u = heapq.heappop(heap)
        if cost != distances[u]: continue
        for v, weight in adj[u]:
            if cost + weight < distances[v]: distances[v] = cost + weight; heapq.heappush(heap, (distances[v], v))
    return arrival_answer(distances)


def delay_bellman(data):
    n, edges, _, source = delay_input(data); distances = [float('inf')] * n; distances[source] = 0
    for _ in range(n - 1):
        changed = False
        for u, v, weight in edges:
            if distances[u] + weight < distances[v]: distances[v] = distances[u] + weight; changed = True
        if not changed: break
    return arrival_answer(distances)


def delay_dfs(data):
    n, _, adj, source = delay_input(data); require(n <= 12, 'DFS relaxation permits at most twelve nodes.'); distances = [float('inf')] * n
    for row in adj: row.sort(key=lambda edge: edge[1])
    def visit(u, time):
        if time >= distances[u]: return
        distances[u] = time
        for v, weight in adj[u]: visit(v, time + weight)
    visit(source, 0)
    return arrival_answer(distances)


def delay_floyd(data):
    n, edges, _, source = delay_input(data); distances = [[0 if u == v else float('inf') for v in range(n)] for u in range(n)]
    for u, v, weight in edges: distances[u][v] = min(distances[u][v], weight)
    for k in range(n):
        for u in range(n):
            for v in range(n): distances[u][v] = min(distances[u][v], distances[u][k] + distances[k][v])
    return arrival_answer(distances[source])


def delay_spfa(data):
    n, _, adj, source = delay_input(data); distances = [float('inf')] * n; pending = {source}; queue = deque([source]); distances[source] = 0
    while queue:
        u = queue.popleft(); pending.remove(u)
        for v, weight in adj[u]:
            if distances[u] + weight < distances[v]:
                distances[v] = distances[u] + weight
                if v not in pending: pending.add(v); queue.append(v)
    return arrival_answer(distances)


def swim_input(data):
    board = matrix(data['grid'], lambda v: isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and v >= 0)
    require(board and all(len(row) == len(board) for row in board), 'Use a nonempty square elevation grid.')
    return board


def swim_minimax(data):
    board = swim_input(data); n = len(board); distances = [[float('inf')] * n for _ in board]; distances[0][0] = board[0][0]; heap = [(board[0][0], 0, 0)]
    while heap:
        cost, r, c = heapq.heappop(heap)
        if cost != distances[r][c]: continue
        if (r, c) == (n - 1, n - 1): return cost
        for x, y in neighbors(board, r, c):
            threshold = max(cost, board[x][y])
            if threshold < distances[x][y]: distances[x][y] = threshold; heapq.heappush(heap, (threshold, x, y))


def submerged(board, threshold, dfs=False):
    if board[0][0] > threshold: return False
    n = len(board); seen = {(0, 0)}
    if dfs:
        def visit(r, c):
            if (r, c) == (n - 1, n - 1): return True
            for x, y in neighbors(board, r, c):
                if (x, y) not in seen and board[x][y] <= threshold:
                    seen.add((x, y))
                    if visit(x, y): return True
            return False
        return visit(0, 0)
    queue = deque([(0, 0)])
    while queue:
        r, c = queue.popleft()
        if (r, c) == (n - 1, n - 1): return True
        for x, y in neighbors(board, r, c):
            if (x, y) not in seen and board[x][y] <= threshold: seen.add((x, y)); queue.append((x, y))
    return False


def threshold_binary(board, dfs=False):
    levels = sorted({v for row in board for v in row}); lo, hi = 0, len(levels) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if submerged(board, levels[mid], dfs): hi = mid
        else: lo = mid + 1
    return levels[lo]


def swim_threshold(data):
    return threshold_binary(swim_input(data), False)


def swim_binary_dfs(data):
    return threshold_binary(swim_input(data), True)


def swim_linear(data):
    board = swim_input(data)
    for threshold in sorted({v for row in board for v in row}):
        if submerged(board, threshold, True): return threshold


def swim_paths(data):
    board = swim_input(data); n = len(board); require(n <= 4, 'Simple-path enumeration permits at most four by four cells.'); best = float('inf'); seen = set()
    def visit(r, c, threshold):
        nonlocal best
        if (r, c) in seen: return
        threshold = max(threshold, board[r][c])
        if threshold >= best: return
        if (r, c) == (n - 1, n - 1): best = threshold; return
        seen.add((r, c))
        for x, y in neighbors(board, r, c): visit(x, y, threshold)
        seen.remove((r, c))
    visit(0, 0, 0)
    return best


def swim_union(data):
    board = swim_input(data); n = len(board)
    if n == 1: return board[0][0]
    sets = DSU(n * n); edges = []
    for r in range(n):
        for c in range(n):
            for x, y in ((r + 1, c), (r, c + 1)):
                if x < n and y < n: edges.append((max(board[r][c], board[x][y]), r * n + c, x * n + y))
    for threshold, u, v in sorted(edges):
        sets.join(u, v)
        if sets.find(0) == sets.find(n * n - 1): return threshold


def alien_input(data):
    words = data['words']; require(isinstance(words, list) and len(words) <= 30 and all(isinstance(w, str) and len(w) <= 30 and all('a' <= c <= 'z' for c in w) for w in words), 'Use at most thirty lowercase words.')
    letters = sorted(set(''.join(words))); adj = {c: set() for c in letters}; valid = True
    for a, b in zip(words, words[1:]):
        for x, y in zip(a, b):
            if x != y: adj[x].add(y); break
        else:
            if len(a) > len(b): valid = False
    return letters, adj, valid


def alien_kahn(data):
    letters, adj, valid = alien_input(data)
    if not valid: return ''
    degree = dict.fromkeys(letters, 0)
    for row in adj.values():
        for c in row: degree[c] += 1
    ready = [c for c in letters if not degree[c]]; heapq.heapify(ready); order = []
    while ready:
        c = heapq.heappop(ready); order.append(c)
        for v in adj[c]:
            degree[v] -= 1
            if not degree[v]: heapq.heappush(ready, v)
    return ''.join(order) if len(order) == len(letters) else ''


def alien_dfs(data):
    letters, adj, valid = alien_input(data)
    if not valid: return ''
    state = {}; order = []; cycle = False
    def visit(c):
        nonlocal cycle
        if state.get(c) == 1: cycle = True; return
        if state.get(c) == 2: return
        state[c] = 1
        for v in sorted(adj[c], reverse=True): visit(v)
        state[c] = 2; order.append(c)
    for c in reversed(letters): visit(c)
    return '' if cycle else ''.join(reversed(order))


def flight_input(data):
    n = integer(data['n'], 1, 30); integer(data['src'], 0, n - 1); integer(data['dst'], 0, n - 1); limit = integer(data['k'], 0, 10) + 1
    adj = weighted_input(n, data['flights'])
    return n, data['flights'], adj, limit


def flights_bellman(data):
    n, edges, _, limit = flight_input(data); distances = [float('inf')] * n; distances[data['src']] = 0
    for _ in range(limit):
        new = distances.copy()
        for u, v, weight in edges: new[v] = min(new[v], distances[u] + weight)
        distances = new
    return distances[data['dst']] if math.isfinite(distances[data['dst']]) else -1


def flights_dijkstra(data):
    n, _, adj, limit = flight_input(data); best = [[float('inf')] * n for _ in range(limit + 1)]; best[0][data['src']] = 0; heap = [(0, data['src'], 0)]
    while heap:
        cost, u, used = heapq.heappop(heap)
        if cost != best[used][u]: continue
        if u == data['dst']: return cost
        if used == limit: continue
        for v, weight in adj[u]:
            if cost + weight < best[used + 1][v]: best[used + 1][v] = cost + weight; heapq.heappush(heap, (cost + weight, v, used + 1))
    return -1


def flights_queue(data):
    n, _, adj, limit = flight_input(data); best = [[float('inf')] * n for _ in range(limit + 1)]; best[0][data['src']] = 0; queue = deque([(data['src'], 0)]); pending = {(data['src'], 0)}
    while queue:
        u, used = queue.popleft(); pending.remove((u, used))
        if used == limit: continue
        for v, weight in adj[u]:
            if best[used][u] + weight < best[used + 1][v]:
                best[used + 1][v] = best[used][u] + weight
                if (v, used + 1) not in pending: pending.add((v, used + 1)); queue.append((v, used + 1))
    answer = min(row[data['dst']] for row in best)
    return answer if math.isfinite(answer) else -1


SOLUTIONS = {
    'reconstruct-itinerary': {'hierholzer': itinerary_hierholzer, 'backtrack': itinerary_backtrack, 'recursive-euler': itinerary_recursive},
    'min-cost-to-connect-all-points': {'prim': mst_prim, 'kruskal': mst_kruskal, 'edge-heap-prim': mst_heap_prim},
    'network-delay-time': {'dijkstra': delay_dijkstra, 'bellman-ford': delay_bellman, 'dfs-relax': delay_dfs, 'floyd-warshall': delay_floyd, 'spfa': delay_spfa},
    'swim-in-rising-water': {'minimax': swim_minimax, 'threshold': swim_threshold, 'all-simple-paths': swim_paths, 'linear-thresholds': swim_linear, 'binary-dfs': swim_binary_dfs, 'union-elevation-edges': swim_union},
    'alien-dictionary': {'kahn': alien_kahn, 'dfs': alien_dfs},
    'cheapest-flights-within-k-stops': {'bounded-bellman': flights_bellman, 'state-dijkstra': flights_dijkstra, 'flight-queue': flights_queue},
}
