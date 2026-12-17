"""Run with python python/test_structures.py; no dependencies or network needed."""
import copy
import json
from pathlib import Path
import random
import runpy
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'python'))
from dsa_visual_lab.structures import SOLUTIONS

UNORDERED = {'subsets', 'subsets-ii', 'combination-sum', 'combination-sum-ii', 'permutations', 'palindrome-partitioning', 'n-queens'}


def normalized(problem, answer):
    if problem in UNORDERED:
        return sorted(json.dumps(part, sort_keys=True, ensure_ascii=True) for part in answer)
    return answer


class StructureLessons(unittest.TestCase):
    def call(self, problem, approach, data):
        snapshot = copy.deepcopy(data)
        answer = SOLUTIONS[problem][approach](data)
        self.assertEqual(data, snapshot, (problem, approach, 'changed caller input'))
        return answer

    def agree(self, problem, data):
        answers = [normalized(problem, self.call(problem, method, data)) for method in SOLUTIONS[problem]]
        self.assertTrue(all(answer == answers[0] for answer in answers), (problem, data, answers))

    def test_every_exported_fixture_and_registry_key(self):
        cases = json.loads((ROOT / 'python/cases-structures.json').read_text(encoding='utf8'))
        self.assertEqual(len(SOLUTIONS), 53)
        self.assertEqual(sum(map(len, SOLUTIONS.values())), 175)
        self.assertEqual(set(SOLUTIONS), {pack['id'] for pack in cases})
        count = 0
        for pack in cases:
            self.assertEqual(set(SOLUTIONS[pack['id']]), {a['id'] for a in pack['approaches']})
            for approach in pack['approaches']:
                for case in approach['cases']:
                    with self.subTest(problem=pack['id'], approach=approach['id'], input=case['input']):
                        actual = self.call(pack['id'], approach['id'], case['input'])
                        self.assertEqual(normalized(pack['id'], actual), normalized(pack['id'], case['output']))
                    count += 1
        self.assertGreaterEqual(count, 626)

    def test_every_standalone_snippet(self):
        # Only locally reviewed project code is compiled; no imported user code.
        bundle = runpy.run_path(str(ROOT / 'scripts/generate_python_sources.py'))['bundle']
        cases = json.loads((ROOT / 'python/cases-structures.json').read_text(encoding='utf8'))
        for pack in cases:
            for approach in pack['approaches']:
                namespace = {}
                code = bundle(SOLUTIONS[pack['id']][approach['id']])['code']
                exec(compile(code, f"{pack['id']}/{approach['id']}.py", 'exec'), namespace)
                for case in approach['cases']:
                    with self.subTest(problem=pack['id'], approach=approach['id']):
                        data = copy.deepcopy(case['input']); actual = namespace['solve'](data)
                        self.assertEqual(data, case['input'])
                        self.assertEqual(normalized(pack['id'], actual), normalized(pack['id'], case['output']))

    def test_seeded_selection_and_median_oracles(self):
        rng = random.Random(4137)
        for _ in range(100):
            values = [rng.randrange(-20, 21) for _ in range(rng.randrange(1, 24))]
            k = rng.randrange(1, len(values) + 1)
            for method in SOLUTIONS['kth-largest-element-in-an-array']:
                self.assertEqual(self.call('kth-largest-element-in-an-array', method, {'nums': values, 'k': k}), sorted(values, reverse=True)[k - 1])
            medians = []
            for n in range(1, len(values) + 1):
                prefix = sorted(values[:n]); mid = n // 2
                medians.append(prefix[mid] if n % 2 else (prefix[mid - 1] + prefix[mid]) / 2)
            for method in SOLUTIONS['find-median-from-data-stream']:
                self.assertEqual(self.call('find-median-from-data-stream', method, {'nums': values}), medians)
            points = [[rng.randrange(-5, 6), rng.randrange(-5, 6)] for _ in range(rng.randrange(15))]
            k = rng.randrange(len(points) + 1)
            expected = sorted(points, key=lambda p: (p[0] ** 2 + p[1] ** 2, p[0], p[1]))[:k]
            for method in SOLUTIONS['k-closest-points-to-origin']:
                self.assertEqual(self.call('k-closest-points-to-origin', method, {'points': points, 'k': k}), expected)

    def test_seeded_grid_components_independent_oracle(self):
        rng = random.Random(227)
        for _ in range(100):
            h, w = rng.randrange(6), rng.randrange(6)
            board = [[rng.randrange(2) for _ in range(w)] for _ in range(h)]
            remaining = {(r, c) for r in range(h) for c in range(w) if board[r][c]}; sizes = []
            while remaining:
                todo = [remaining.pop()]; size = 0
                while todo:
                    r, c = todo.pop(); size += 1
                    for point in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                        if point in remaining: remaining.remove(point); todo.append(point)
                sizes.append(size)
            for method in SOLUTIONS['number-of-islands']:
                self.assertEqual(self.call('number-of-islands', method, {'grid': board}), len(sizes))
            for method in SOLUTIONS['max-area-of-island']:
                self.assertEqual(self.call('max-area-of-island', method, {'grid': board}), max(sizes, default=0))

    def test_seeded_bounded_flight_paths_independent_oracle(self):
        rng = random.Random(9721)
        for _ in range(100):
            n = rng.randrange(1, 7); flights = [[u, v, rng.randrange(12)] for u in range(n) for v in range(n) if u != v and rng.randrange(4) == 0]
            src, dst, k = rng.randrange(n), rng.randrange(n), rng.randrange(4); best = float('inf')
            # Exhaustively enumerate every allowed walk, including revisits.
            def walk(u, left, cost):
                nonlocal best
                if u == dst: best = min(best, cost)
                if not left: return
                for a, b, weight in flights:
                    if a == u: walk(b, left - 1, cost + weight)
            walk(src, k + 1, 0)
            expected = best if best != float('inf') else -1
            data = {'n': n, 'flights': flights, 'src': src, 'dst': dst, 'k': k}
            for method in SOLUTIONS['cheapest-flights-within-k-stops']:
                self.assertEqual(self.call('cheapest-flights-within-k-stops', method, data), expected)

    def test_seeded_tree_grid_and_backtracking_variants(self):
        rng = random.Random(8041)
        for _ in range(60):
            values = [rng.randrange(-9, 10) for _ in range(rng.randrange(1, 16))]
            for problem in ('invert-binary-tree', 'maximum-depth-of-binary-tree', 'diameter-of-binary-tree', 'balanced-binary-tree', 'count-good-nodes-in-binary-tree', 'binary-tree-level-order-traversal', 'binary-tree-right-side-view', 'validate-binary-search-tree', 'binary-tree-maximum-path-sum'):
                self.agree(problem, {'tree': values})
            h, w = rng.randrange(5), rng.randrange(5)
            self.agree('rotting-oranges', {'grid': [[rng.randrange(3) for _ in range(w)] for _ in range(h)]})
            self.agree('surrounded-regions', {'board': [[rng.choice('OX') for _ in range(w)] for _ in range(h)]})
            self.agree('pacific-atlantic-water-flow', {'heights': [[rng.randrange(7) for _ in range(w)] for _ in range(h)]})
            self.agree('walls-and-gates', {'rooms': [[rng.choice([-1, 0, 2147483647]) for _ in range(min(w, 4))] for _ in range(min(h, 4))]})
            n = rng.randrange(1, 4)
            self.agree('swim-in-rising-water', {'grid': [[rng.randrange(12) for _ in range(n)] for _ in range(n)]})
            self.agree('task-scheduler', {'tasks': rng.choices('ABCD', k=rng.randrange(25)), 'n': rng.randrange(6)})
            self.agree('subsets-ii', {'nums': [rng.randrange(-2, 3) for _ in range(rng.randrange(7))]})
            self.agree('combination-sum-ii', {'candidates': [rng.randrange(1, 8) for _ in range(rng.randrange(7))], 'target': rng.randrange(15)})
            self.agree('permutations', {'nums': rng.sample(range(8), rng.randrange(6))})
            self.agree('palindrome-partitioning', {'s': ''.join(rng.choices('abc', k=rng.randrange(8)))})


if __name__ == '__main__':
    unittest.main(verbosity=2)
