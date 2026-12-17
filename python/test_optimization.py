"""Reproducible known-answer and independent small-input differential checks."""
import copy
import itertools
import json
import math
from pathlib import Path
import random
import re
import unittest

from dsa_visual_lab.optimization import SOLUTIONS
from dsa_visual_lab.optimization_dp1 import _expansion_budget


def all_subsequences(values):
    return [tuple(values[i] for i in range(len(values)) if mask >> i & 1) for mask in range(1 << len(values))]


def is_subsequence(needle, haystack):
    iterator = iter(haystack)
    return all(any(candidate == value for candidate in iterator) for value in needle)


def interval_components(intervals):
    # Overlap components are an independent graph-based oracle for interval merging.
    remaining, output = set(range(len(intervals))), []
    while remaining:
        component, pending = [], [remaining.pop()]
        while pending:
            i = pending.pop()
            component.append(i)
            neighbors = {j for j in remaining if max(intervals[i][0], intervals[j][0]) <= min(intervals[i][1], intervals[j][1])}
            remaining -= neighbors
            pending.extend(neighbors)
        output.append([min(intervals[i][0] for i in component), max(intervals[i][1] for i in component)])
    return sorted(output)


def shortest_jumps(values):
    frontier, seen, distance = {0}, {0}, 0
    while frontier:
        if len(values) - 1 in frontier:
            return distance
        following = {j for i in frontier for j in range(i + 1, min(len(values), i + values[i] + 1))} - seen
        seen |= following
        frontier, distance = following, distance + 1
    return -1


class OptimizationTests(unittest.TestCase):
    def check_variants(self, problem, data, expected):
        for approach, solve in SOLUTIONS[problem].items():
            with self.subTest(problem=problem, approach=approach, data=data):
                supplied = copy.deepcopy(data)
                self.assertEqual(solve(supplied), expected)
                self.assertEqual(supplied, data)

    def test_all_exported_known_answers_and_inputs_are_preserved(self):
        cases = json.loads(Path(__file__).with_name("cases-optimization.json").read_text(encoding="utf-8"))
        for problem in cases:
            self.assertEqual(set(SOLUTIONS[problem["id"]]), {approach["id"] for approach in problem["approaches"]})
            for approach in problem["approaches"]:
                for case in approach["cases"]:
                    with self.subTest(problem=problem["id"], approach=approach["id"], data=case["input"]):
                        supplied = copy.deepcopy(case["input"])
                        self.assertEqual(SOLUTIONS[problem["id"]][approach["id"]](supplied), case["output"])
                        self.assertEqual(supplied, case["input"])

    def test_plain_recursion_budget_is_exact_deterministic_and_reset_per_run(self):
        visit = _expansion_budget()
        for _ in range(2000):
            visit()
        message = "The plain recursion exceeds 2000 calls. Reduce the input or choose a memoized approach."
        with self.assertRaisesRegex(ValueError, re.escape(message)):
            visit()
        expensive = [
            ("climbing-stairs", "reference-recursion", {"n": 20}),
            ("min-cost-climbing-stairs", "reference-recursion", {"cost": [1] * 20}),
            ("house-robber", "reference-recursion", {"nums": [1] * 20}),
            ("decode-ways", "reference-recursion", {"s": "1" * 20}),
            ("word-break", "reference-recursion", {"s": "a" * 20 + "b", "wordDict": ["a", "aa"]}),
            ("longest-increasing-subsequence", "reference-recursion", {"nums": list(range(20))}),
            ("unique-paths", "reference-recursion", {"m": 8, "n": 8}),
            ("longest-common-subsequence", "reference-recursion", {"text1": "a" * 8, "text2": "b" * 8}),
            ("target-sum", "reference-recursion", {"nums": [1] * 14, "target": 100}),
            ("interleaving-string", "reference-recursion", {"s1": "a" * 8, "s2": "a" * 8, "s3": "a" * 15 + "b"}),
            ("distinct-subsequences", "reference-recursion", {"s": "a" * 20, "t": "a" * 10}),
            ("edit-distance", "reference-recursion", {"word1": "a" * 7, "word2": "b" * 7}),
            ("burst-balloons", "reference-brute-force-recursion", {"nums": [1] * 7}),
            ("regular-expression-matching", "reference-recursion", {"s": "a" * 20 + "b", "p": "a*" * 10 + "c"}),
            ("jump-game-ii", "reference-recursion", {"nums": [2] * 20}),
            ("non-overlapping-intervals", "reference-recursion", {"intervals": [[i, i + 1] for i in range(15)]}),
        ]
        for problem, approach, data in expensive:
            with self.subTest(problem=problem):
                for _ in range(2):
                    with self.assertRaisesRegex(ValueError, re.escape(message)):
                        SOLUTIONS[problem][approach](copy.deepcopy(data))
        self.assertEqual(SOLUTIONS["climbing-stairs"]["reference-recursion"]({"n": 5}), 8)
        self.assertEqual(SOLUTIONS["climbing-stairs"]["memo"]({"n": 20}), 10946)

    def test_seeded_arrays_against_exhaustive_selections(self):
        rng = random.Random(1502026)
        for _ in range(24):
            values = [rng.randrange(-3, 4) for _ in range(rng.randrange(1, 7))]
            slices = [values[left:right] for left in range(len(values)) for right in range(left + 1, len(values) + 1)]
            self.check_variants("maximum-subarray", {"nums": values}, max(map(sum, slices)))
            self.check_variants("maximum-product-subarray", {"nums": values}, max(map(math.prod, slices)))
            increasing = [part for part in all_subsequences(values) if all(a < b for a, b in zip(part, part[1:]))]
            self.check_variants("longest-increasing-subsequence", {"nums": values}, max(map(len, increasing)))
            positive = [abs(value) for value in values]
            subsets = all_subsequences(positive)
            self.check_variants("partition-equal-subset-sum", {"nums": positive}, any(2 * sum(part) == sum(positive) for part in subsets))
            target = rng.randrange(-5, 6)
            signed_count = sum(sum(sign * value for sign, value in zip(signs, positive)) == target for signs in itertools.product([-1, 1], repeat=len(positive)))
            self.check_variants("target-sum", {"nums": positive, "target": target}, signed_count)
            jumps = [rng.randrange(4) for _ in values]
            distance = shortest_jumps(jumps)
            self.check_variants("jump-game", {"nums": jumps}, distance >= 0)
            self.check_variants("jump-game-ii", {"nums": jumps}, distance)
            for circular, problem in [(False, "house-robber"), (True, "house-robber-ii")]:
                allowed = []
                for mask in range(1 << len(positive)):
                    if mask & (mask << 1):
                        continue
                    if circular and len(positive) > 1 and mask & 1 and mask >> (len(positive) - 1) & 1:
                        continue
                    allowed.append(sum(value for i, value in enumerate(positive) if mask >> i & 1))
                self.check_variants(problem, {"nums": positive}, max(allowed))

    def test_seeded_strings_against_enumeration_and_standard_regex(self):
        rng = random.Random(2026150)
        for _ in range(24):
            s = "".join(rng.choice("abc") for _ in range(rng.randrange(7)))
            palindromes = [s[left:right] for left in range(len(s)) for right in range(left + 1, len(s) + 1) if s[left:right] == s[left:right][::-1]]
            self.check_variants("palindromic-substrings", {"s": s}, len(palindromes))
            self.check_variants("longest-palindromic-substring", {"s": s}, max(palindromes, key=len, default=""))
            other = "".join(rng.choice("abc") for _ in range(rng.randrange(5)))
            choices = all_subsequences(s)
            self.check_variants("longest-common-subsequence", {"text1": s, "text2": other}, max((len(part) for part in choices if is_subsequence(part, other)), default=0))
            self.check_variants("distinct-subsequences", {"s": s, "t": other}, sum("".join(part) == other for part in choices))
            pattern = "".join(rng.choice("ab.") + ("*" if rng.randrange(3) == 0 else "") for _ in range(rng.randrange(5)))
            self.check_variants("regular-expression-matching", {"s": s, "p": pattern}, re.fullmatch(pattern, s) is not None)
            stars = "".join(rng.choice("()*") for _ in range(rng.randrange(8)))
            count = stars.count("*")
            possible = False
            for meanings in itertools.product(["", "(", ")"], repeat=count):
                iterator, balance, valid = iter(meanings), 0, True
                for char in stars:
                    selected = next(iterator) if char == "*" else char
                    balance += 1 if selected == "(" else -1 if selected == ")" else 0
                    if balance < 0:
                        valid = False
                        break
                possible |= valid and balance == 0
            self.check_variants("valid-parenthesis-string", {"s": stars}, possible)

    def test_seeded_coins_stairs_and_grids(self):
        rng = random.Random(15017)
        for _ in range(24):
            coins = rng.sample(range(1, 6), rng.randrange(4))
            amount = rng.randrange(9)
            combinations = [counts for counts in itertools.product(*(range(amount // coin + 1) for coin in coins)) if sum(count * coin for count, coin in zip(counts, coins)) == amount]
            self.check_variants("coin-change", {"coins": coins, "amount": amount}, min(map(sum, combinations), default=-1))
            self.check_variants("coin-change-ii", {"coins": coins, "amount": amount}, len(combinations))
            n = rng.randrange(13)
            self.check_variants("climbing-stairs", {"n": n}, sum(math.comb(n - two, two) for two in range(n // 2 + 1)))
            rows, columns = rng.randrange(1, 5), rng.randrange(1, 5)
            self.check_variants("unique-paths", {"m": rows, "n": columns}, math.comb(rows + columns - 2, rows - 1))

    def test_seeded_interval_graph_and_demand_oracles(self):
        rng = random.Random(170150)
        for _ in range(30):
            intervals = []
            for _ in range(rng.randrange(7)):
                left = rng.randrange(-4, 7)
                intervals.append([left, left + rng.randrange(1, 5)])
            merged = interval_components(intervals)
            self.check_variants("merge-intervals", {"intervals": intervals}, merged)
            compatible = [part for part in all_subsequences(intervals) if all(max(a[0], b[0]) >= min(a[1], b[1]) for i, a in enumerate(part) for b in part[i + 1:])]
            maximum_kept = max(map(len, compatible))
            self.check_variants("non-overlapping-intervals", {"intervals": intervals}, len(intervals) - maximum_kept)
            self.check_variants("meeting-rooms", {"intervals": intervals}, maximum_kept == len(intervals))
            rooms = max((sum(left <= time < right for left, right in intervals) for time, end in intervals), default=0)
            self.check_variants("meeting-rooms-ii", {"intervals": intervals}, rooms)
            queries = [rng.randrange(-5, 12) for _ in range(5)]
            answers = [min((right - left + 1 for left, right in intervals if left <= point <= right), default=-1) for point in queries]
            self.check_variants("minimum-interval-to-include-each-query", {"intervals": intervals, "queries": queries}, answers)
            pending = sorted([rng.randrange(-5, 10), rng.randrange(-5, 10)])
            self.check_variants("insert-interval", {"intervals": merged, "newInterval": pending}, interval_components(merged + [pending]))


if __name__ == "__main__":
    unittest.main()
