"""Repeatable, dependency-free checks for every foundation teaching solution.

Run from any directory with ``python path/to/python/test_foundations.py``.
The random generators use fixed seeds. Small independent sequence, enumeration,
history, and exact-rational models check the answers rather than copying the
production implementations. Published fixtures also exercise standalone code.
"""
import copy
import inspect
import itertools
import json
import math
from pathlib import Path
import random
import sys
import unittest
from collections import Counter, OrderedDict
from fractions import Fraction

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "python"))
from dsa_visual_lab.foundations import SOLUTIONS
from scripts.generate_python_sources import bundle


class FoundationsTests(unittest.TestCase):
    calls = 0

    def check(self, problem, data, expected):
        for name, function in SOLUTIONS[problem].items():
            with self.subTest(problem=problem, approach=name, input=data):
                before = copy.deepcopy(data)
                self.assertEqual(function(data), expected)
                self.assertEqual(data, before, "Caller input was mutated")
                type(self).calls += 1

    def valid_pairs(self, problem, data, key, offset):
        values = data[key]
        possible = any(values[i] + values[j] == data["target"]
                       for i in range(len(values)) for j in range(i + 1, len(values)))
        for name, function in SOLUTIONS[problem].items():
            with self.subTest(problem=problem, approach=name, input=data):
                before = copy.deepcopy(data)
                pair = function(data)
                self.assertEqual(bool(pair), possible)
                if pair:
                    self.assertEqual(len(pair), 2)
                    self.assertTrue(offset <= pair[0] < pair[1] < len(values) + offset)
                    self.assertEqual(values[pair[0] - offset] + values[pair[1] - offset], data["target"])
                self.assertEqual(data, before)
                type(self).calls += 1

    def test_complete_coverage_fixtures_and_standalone_sources(self):
        packs = json.loads((ROOT / "python/cases-foundations.json").read_text(encoding="utf-8"))
        self.assertEqual(len(SOLUTIONS), 45)
        self.assertEqual(sum(map(len, SOLUTIONS.values())), 151)
        self.assertEqual(set(SOLUTIONS), {pack["id"] for pack in packs})
        fixture_count = snippet_count = 0
        for pack in packs:
            self.assertEqual(set(SOLUTIONS[pack["id"]]), {a["id"] for a in pack["approaches"]})
            for approach in pack["approaches"]:
                function = SOLUTIONS[pack["id"]][approach["id"]]
                self.assertTrue(inspect.isfunction(function))
                self.assertIsNone(function.__closure__, "Registry functions must be independently inspectable")
                namespace = {}
                # Only bundled, reviewed project source is executed by this developer test.
                exec(compile(bundle(function)["code"], f"{pack['id']}/{approach['id']}.py", "exec"), namespace)
                for case in approach["cases"]:
                    with self.subTest(problem=pack["id"], approach=approach["id"], input=case["input"]):
                        original = copy.deepcopy(case["input"])
                        self.assertEqual(function(original), case["output"])
                        self.assertEqual(original, case["input"])
                        fixture_count += 1
                        self.assertEqual(namespace["solve"](copy.deepcopy(original)), case["output"])
                        snippet_count += 1
        self.assertEqual(fixture_count, 644)
        self.assertEqual(snippet_count, 644)

    def test_seeded_array_window_and_linked_oracles(self):
        rng = random.Random(20261217)
        for _ in range(120):
            values = [rng.randrange(-5, 6) for _ in range(rng.randrange(15))]
            heights = list(map(abs, values))
            s = "".join(rng.choice("abc🙂") for _ in range(rng.randrange(20)))
            t = "".join(rng.choice("abc🙂") for _ in range(rng.randrange(6)))
            self.check("contains-duplicate", {"nums": values}, len(values) != len(set(values)))
            self.check("valid-anagram", {"s": s, "t": t}, Counter(s) == Counter(t))
            self.valid_pairs("two-sum", {"nums": values, "target": rng.randrange(-10, 11)}, "nums", 0)
            self.valid_pairs("two-sum-ii-input-array-is-sorted", {"numbers": sorted(values), "target": rng.randrange(-10, 11)}, "numbers", 1)
            triples = sorted({tuple(sorted(v)) for v in itertools.combinations(values, 3) if sum(v) == 0})
            self.check("3sum", {"nums": values}, list(map(list, triples)))
            longest = 0
            for start in set(values):
                end = start
                while end in values:
                    end += 1
                longest = max(longest, end - start)
            self.check("longest-consecutive-sequence", {"nums": values}, longest)
            k, counts = rng.randrange(len(set(values)) + 1), Counter(values)
            self.check("top-k-frequent-elements", {"nums": values, "k": k}, sorted(counts, key=lambda v: (-counts[v], v))[:k])
            small = [rng.randrange(-2, 3) for _ in range(rng.randrange(12))]
            self.check("product-of-array-except-self", {"nums": small}, [math.prod(small[:i] + small[i + 1:]) for i in range(len(small))])
            area = max(((j - i) * min(heights[i], heights[j]) for i in range(len(values)) for j in range(i + 1, len(values))), default=0)
            self.check("container-with-most-water", {"height": heights}, area)
            water = sum(min(max(heights[:i + 1]), max(heights[i:])) - height for i, height in enumerate(heights))
            self.check("trapping-rain-water", {"height": heights}, water)
            profit = max([0] + [heights[j] - heights[i] for i in range(len(values)) for j in range(i + 1, len(values))])
            self.check("best-time-to-buy-and-sell-stock", {"prices": heights}, profit)
            distinct = max((j - i for i in range(len(s) + 1) for j in range(i, len(s) + 1) if len(set(s[i:j])) == j - i), default=0)
            self.check("longest-substring-without-repeating-characters", {"s": s}, distinct)
            k = rng.randrange(len(s) + 1)
            replacement = max((j - i for i in range(len(s) + 1) for j in range(i + 1, len(s) + 1) if j - i - max(Counter(s[i:j]).values()) <= k), default=0)
            self.check("longest-repeating-character-replacement", {"s": s, "k": k}, replacement)
            permutation = any(Counter(s[i:i + len(t)]) == Counter(t) for i in range(len(s) - len(t) + 1))
            self.check("permutation-in-string", {"s1": t, "s2": s}, permutation)
            candidates = [s[i:j] for i in range(len(s) + 1) for j in range(i + 1, len(s) + 1) if not (Counter(t) - Counter(s[i:j]))]
            self.check("minimum-window-substring", {"s": s, "t": t}, min(candidates, key=len) if t and candidates else "")
            k = rng.randrange(1, len(values) + 1) if values else 1
            self.check("sliding-window-maximum", {"nums": values, "k": k}, [max(values[i:i + k]) for i in range(len(values) - k + 1)])
            waits = [next((j - i for j in range(i + 1, len(values)) if heights[j] > height), 0) for i, height in enumerate(heights)]
            self.check("daily-temperatures", {"temperatures": heights}, waits)
            rectangle = max((min(heights[i:j]) * (j - i) for i in range(len(values)) for j in range(i + 1, len(values) + 1)), default=0)
            self.check("largest-rectangle-in-histogram", {"heights": heights}, rectangle)
            distinct_values = sorted(set(values))
            pivot = rng.randrange(len(distinct_values)) if distinct_values else 0
            rotation = distinct_values[pivot:] + distinct_values[:pivot]
            target = rng.randrange(-8, 9)
            if rotation:
                self.check("find-minimum-in-rotated-sorted-array", {"nums": rotation}, min(rotation))
            self.check("search-in-rotated-sorted-array", {"nums": rotation, "target": target}, rotation.index(target) if target in rotation else -1)
            second = sorted(rng.randrange(-10, 11) for _ in range(rng.randrange(10)))
            if values or second:
                merged = sorted(values + second)
                middle = len(merged) // 2
                median = merged[middle] if len(merged) % 2 else (merged[middle - 1] + merged[middle]) / 2
                self.check("median-of-two-sorted-arrays", {"nums1": sorted(values), "nums2": second}, median)
            self.check("reverse-linked-list", {"values": values}, values[::-1])
            reordered = []
            for i in range((len(values) + 1) // 2):
                reordered.append(values[i])
                if i != len(values) - 1 - i:
                    reordered.append(values[-1 - i])
            self.check("reorder-list", {"values": values}, reordered)
            self.check("merge-two-sorted-lists", {"list1": sorted(values), "list2": second}, sorted(values + second))
            if values:
                n = rng.randrange(1, len(values) + 1)
                self.check("remove-nth-node-from-end-of-list", {"values": values, "n": n}, values[:len(values) - n] + values[len(values) - n + 1:])
            k = rng.randrange(1, 9)
            grouped = sum((values[i:i + k][::-1] if len(values[i:i + k]) == k else values[i:i + k] for i in range(0, len(values), k)), [])
            self.check("reverse-nodes-in-k-group", {"values": values, "k": k}, grouped)
            pairs = [[value, rng.choice([None] + list(range(len(values))))] for value in values]
            self.check("copy-list-with-random-pointer", {"nodes": pairs}, pairs)
            position = rng.randrange(-1, len(values))
            self.check("linked-list-cycle", {"values": values, "pos": position}, position >= 0)
            n = rng.randrange(1, 20)
            duplicate = rng.randrange(1, n + 1)
            multiplicity = rng.randrange(2, n + 2)
            repeated = [duplicate] * multiplicity + [v for v in range(1, n + 1) if v != duplicate][:n + 1 - multiplicity]
            rng.shuffle(repeated)
            self.check("find-the-duplicate-number", {"nums": repeated}, duplicate)
            groups = [sorted(rng.randrange(-10, 11) for _ in range(rng.randrange(8))) for _ in range(rng.randrange(7))]
            self.check("merge-k-sorted-lists", {"lists": groups}, sorted(sum(groups, [])))
            for name, function in SOLUTIONS["encode-and-decode-strings"].items():
                words = ["".join(rng.choice(["#", ",", "🙂", "a", "\0", "\u2300", "\u23ab"]) for _ in range(rng.randrange(8))) for _ in range(rng.randrange(10))]
                with self.subTest(codec=name, words=words):
                    self.assertEqual(function({"strs": words})["decoded"], words)
                    type(self).calls += 1

    def test_seeded_cache_time_search_and_expression_oracles(self):
        rng = random.Random(1432)
        for _ in range(140):
            capacity, ops, cache, expected = rng.randrange(7), [], OrderedDict(), []
            for _ in range(40):
                key = rng.randrange(9)
                if rng.randrange(3):
                    value = rng.randrange(-10, 11)
                    ops.append(["put", key, value]); cache[key] = value; cache.move_to_end(key)
                    expected.append(None)
                    if len(cache) > capacity:
                        cache.popitem(last=False)
                else:
                    ops.append(["get", key]); expected.append(cache.get(key, -1))
                    if key in cache:
                        cache.move_to_end(key)
            self.check("lru-cache", {"capacity": capacity, "ops": ops}, expected)
            ops, versions, expected, times = [], {}, [], {}
            for _ in range(40):
                key = rng.choice(["a", "b", "c"])
                if rng.randrange(2):
                    timestamp = times.get(key, 0) + rng.randrange(1, 5)
                    times[key] = timestamp
                    value = str(rng.randrange(100))
                    ops.append(["set", key, value, timestamp]); versions.setdefault(key, []).append((timestamp, value)); expected.append(None)
                else:
                    timestamp = rng.randrange(60)
                    ops.append(["get", key, timestamp])
                    eligible = [value for time, value in versions.get(key, []) if time <= timestamp]
                    expected.append(eligible[-1] if eligible else "")
            self.check("time-based-key-value-store", {"ops": ops}, expected)
            piles = [rng.randrange(1, 50) for _ in range(rng.randrange(1, 15))]
            hours = rng.randrange(len(piles), 100)
            speed = next(k for k in range(1, max(piles) + 1) if sum((p + k - 1) // k for p in piles) <= hours)
            self.check("koko-eating-bananas", {"piles": piles, "h": hours}, speed)
            positions = rng.sample(range(100), rng.randrange(20))
            speeds = [rng.randrange(1, 15) for _ in positions]
            envelope, fleets = Fraction(-1), 0
            for position, speed in sorted(zip(positions, speeds), reverse=True):
                arrival = Fraction(100 - position, speed)
                if arrival > envelope:
                    fleets += 1; envelope = arrival
            self.check("car-fleet", {"target": 100, "position": positions, "speed": speeds}, fleets)
            values = sorted(rng.randrange(-15, 16) for _ in range(12))
            matrix, target = [values[i:i + 4] for i in range(0, 12, 4)], rng.randrange(-20, 21)
            self.check("search-a-2d-matrix", {"matrix": matrix, "target": target}, target in values)
            target = rng.randrange(-20, 21)
            for name, function in SOLUTIONS["binary-search"].items():
                with self.subTest(search=name, values=values, target=target):
                    index = function({"nums": values, "target": target})
                    self.assertEqual(index >= 0, target in values)
                    if index >= 0:
                        self.assertEqual(values[index], target)
                    type(self).calls += 1
            first, second = rng.randrange(10**15), rng.randrange(10**15)
            self.check("add-two-numbers", {"list1": list(map(int, str(first)[::-1])), "list2": list(map(int, str(second)[::-1]))}, list(map(int, str(first + second)[::-1])))
            ops, stack, expected = [], [], []
            for _ in range(40):
                op = rng.choice(["push", "pop", "top", "getMin"]) if stack else "push"
                if op == "push":
                    value = rng.randrange(-10, 11); stack.append(value); ops.append([op, value]); expected.append(None)
                elif op == "pop":
                    stack.pop(); ops.append([op]); expected.append(None)
                else:
                    ops.append([op]); expected.append(stack[-1] if op == "top" else min(stack))
            self.check("min-stack", {"ops": ops}, expected)
            def expression(depth):
                if not depth or rng.randrange(3) == 0:
                    value = rng.randrange(-5, 6)
                    return [str(value)], value
                left, first = expression(depth - 1)
                right, second = expression(depth - 1)
                op = rng.choice("+-*" if second == 0 else "+-*/")
                value = (first + second if op == "+" else first - second if op == "-" else first * second if op == "*"
                         else abs(first) // abs(second) * (-1 if (first < 0) != (second < 0) else 1))
                return left + right + [op], value
            tokens, expected = expression(3)
            self.check("evaluate-reverse-polish-notation", {"tokens": tokens}, expected)

    def test_small_parentheses_and_ascii_contract(self):
        for n in range(6):
            answers = [function({"n": n}) for function in SOLUTIONS["generate-parentheses"].values()]
            self.assertEqual(answers[0], answers[1]); self.assertEqual(answers[1], answers[2])
            for answer in answers[0]:
                self.assertEqual(len(answer), 2 * n)
                balance = 0
                for char in answer:
                    balance += 1 if char == "(" else -1
                    self.assertGreaterEqual(balance, 0)
                self.assertEqual(balance, 0)
            type(self).calls += 3
        # Unicode characters whose lowercase form resembles ASCII are still ignored.
        for value in ("Ka", "İA", "ſ A"):
            self.check("valid-palindrome", {"s": value}, True)

    def test_invalid_inputs_and_teaching_limits(self):
        invalid = [
            ("contains-duplicate", {"nums": [True]}),
            ("top-k-frequent-elements", {"nums": [1], "k": 2}),
            ("product-of-array-except-self", {"nums": [2] * 15}),
            ("valid-sudoku", {"board": [["1"]]}),
            ("trapping-rain-water", {"height": [-1]}),
            ("two-sum-ii-input-array-is-sorted", {"numbers": [2, 1], "target": 3}),
            ("longest-repeating-character-replacement", {"s": "a", "k": 2}),
            ("sliding-window-maximum", {"nums": [1], "k": 0}),
            ("valid-parentheses", {"s": "(a)"}),
            ("min-stack", {"ops": [["getMin"]]}),
            ("evaluate-reverse-polish-notation", {"tokens": ["1", "0", "/"]}),
            ("generate-parentheses", {"n": 6}),
            ("car-fleet", {"target": 10, "position": [1, 1], "speed": [2, 3]}),
            ("binary-search", {"nums": [2, 1], "target": 1}),
            ("search-a-2d-matrix", {"matrix": [[1], [2, 3]], "target": 1}),
            ("koko-eating-bananas", {"piles": [], "h": 1}),
            ("find-minimum-in-rotated-sorted-array", {"nums": [2, 2]}),
            ("time-based-key-value-store", {"ops": [["set", "a", "b", 2], ["set", "a", "c", 1]]}),
            ("median-of-two-sorted-arrays", {"nums1": [], "nums2": []}),
            ("remove-nth-node-from-end-of-list", {"values": [], "n": 1}),
            ("copy-list-with-random-pointer", {"nodes": [[1, 1]]}),
            ("add-two-numbers", {"list1": [1, 0], "list2": [2]}),
            ("find-the-duplicate-number", {"nums": [1, 1, 2, 2]}),
            ("lru-cache", {"capacity": -1, "ops": []}),
            ("merge-k-sorted-lists", {"lists": [[2, 1]]}),
            ("reverse-nodes-in-k-group", {"values": [1], "k": 0}),
        ]
        for problem, data in invalid:
            for name, function in SOLUTIONS[problem].items():
                with self.subTest(problem=problem, approach=name, invalid=data):
                    before = copy.deepcopy(data)
                    with self.assertRaises(ValueError):
                        function(data)
                    self.assertEqual(before, data)

    @classmethod
    def tearDownClass(cls):
        print(f"Verified {cls.calls:,} seeded independent approach calls, 644 fixtures and 644 standalone snippet executions.")


if __name__ == "__main__":
    unittest.main(verbosity=2)
