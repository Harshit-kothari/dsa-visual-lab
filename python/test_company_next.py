"""Independent repeatable checks for the next five company-priority problems.

Run ``python python/test_company_next.py``. Only Python's standard library is
used. Each oracle enumerates small possibilities independently of the selected
teaching algorithm, and every fixture also runs its standalone source bundle.
"""
from collections import Counter
import copy
import inspect
import itertools
import json
from pathlib import Path
import random
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "python"))
from dsa_visual_lab.company_next import SOLUTIONS
from scripts.generate_python_sources import bundle


def longest_valid_oracle(value):
    longest = 0
    for left in range(len(value)):
        for right in range(left + 1, len(value) + 1):
            depth, valid = 0, True
            for character in value[left:right]:
                depth += 1 if character == "(" else -1
                if depth < 0:
                    valid = False
                    break
            if valid and depth == 0:
                longest = max(longest, right - left)
    return longest


def square_oracle(matrix):
    rows, columns = len(matrix), len(matrix[0]) if matrix else 0
    largest = 0
    for row in range(rows):
        for column in range(columns):
            for side in range(1, min(rows - row, columns - column) + 1):
                cells = [int(matrix[r][c]) for r in range(row, row + side) for c in range(column, column + side)]
                if all(cells):
                    largest = max(largest, side * side)
    return largest


def rotate_oracle(values, turns):
    result = [None] * len(values)
    for index, value in enumerate(values):
        result[(index + turns) % len(values)] = value
    return result


def jobs_oracle(data):
    jobs = list(zip(data["startTime"], data["endTime"], data["profit"]))
    largest = 0
    for size in range(len(jobs) + 1):
        for subset in itertools.combinations(jobs, size):
            selected = sorted(subset)
            if all(selected[i - 1][1] <= selected[i][0] for i in range(1, len(selected))):
                largest = max(largest, sum(job[2] for job in selected))
    return largest


class CompanyNextTests(unittest.TestCase):
    calls = 0

    def check(self, problem, data, expected):
        for name, function in SOLUTIONS[problem].items():
            with self.subTest(problem=problem, approach=name, input=data):
                before = copy.deepcopy(data)
                self.assertEqual(function(data), expected)
                self.assertEqual(data, before, "The caller input must be preserved")
                self.assertEqual(function(data), expected, "Runs must be deterministic")
                type(self).calls += 1

    def test_all_fixtures_and_independently_executable_sources(self):
        cases = json.loads((ROOT / "python/cases-company_next.json").read_text(encoding="utf-8"))
        self.assertEqual(len(SOLUTIONS), 5)
        self.assertEqual(sum(map(len, SOLUTIONS.values())), 11)
        self.assertEqual(set(SOLUTIONS), {pack["id"] for pack in cases})
        count = 0
        for pack in cases:
            self.assertEqual(set(SOLUTIONS[pack["id"]]), {approach["id"] for approach in pack["approaches"]})
            for approach in pack["approaches"]:
                function = SOLUTIONS[pack["id"]][approach["id"]]
                self.assertTrue(inspect.isfunction(function))
                self.assertIsNone(function.__closure__)
                namespace = {}
                # This executes only reviewed project source in a developer test.
                source = bundle(function)["code"]
                exec(compile(source, f"{pack['id']}/{approach['id']}.py", "exec"), namespace)
                for case in approach["cases"]:
                    with self.subTest(problem=pack["id"], approach=approach["id"], input=case["input"]):
                        original = copy.deepcopy(case["input"])
                        self.assertEqual(function(original), case["output"])
                        self.assertEqual(original, case["input"])
                        self.assertEqual(namespace["solve"](copy.deepcopy(original)), case["output"])
                        count += 1
        self.assertEqual(count, 66)

    def test_parentheses_exhaustive_substrings_and_seeded_examples(self):
        for length in range(10):
            for characters in itertools.product("()", repeat=length):
                value = "".join(characters)
                self.check("longest-valid-parentheses", {"s": value}, longest_valid_oracle(value))
        rng = random.Random(32471)
        for _ in range(100):
            value = "".join(rng.choice("()") for _ in range(rng.randrange(35)))
            self.check("longest-valid-parentheses", {"s": value}, longest_valid_oracle(value))

    def test_maximal_square_naive_all_cell_oracle(self):
        rng = random.Random(44021)
        for _ in range(180):
            rows, columns = rng.randrange(9), rng.randrange(9)
            matrix = [[rng.choice([0, 1, "0", "1"]) for _ in range(columns)] for _ in range(rows)]
            self.check("maximal-square", {"matrix": matrix}, square_oracle(matrix))

    def test_reverse_words_preserves_non_ascii_space_characters(self):
        rng = random.Random(82191)
        atoms = ["a", "word", "😀", "नमस्ते", "\t", "\n", "\u00a0", "a#b", "\0", "e\u0301"]
        for _ in range(150):
            value = " ".join(" " * rng.randrange(4) + rng.choice(atoms) for _ in range(rng.randrange(9))) + " " * rng.randrange(4)
            expected = " ".join(reversed([word for word in value.split(" ") if word]))
            self.check("reverse-words-in-a-string", {"s": value}, expected)

    def test_rotation_original_index_formula_with_repeated_values_and_full_laps(self):
        rng = random.Random(17273)
        for _ in range(220):
            values = [rng.randrange(-4, 5) for _ in range(rng.randrange(25))]
            turns = rng.randrange(1001)
            expected = rotate_oracle(values, turns)
            self.assertEqual(Counter(expected), Counter(values))
            self.check("rotate-array", {"nums": values, "k": turns}, expected)

    def test_job_scheduling_exhaustive_compatible_subsets(self):
        rng = random.Random(97721)
        for _ in range(180):
            starts = [rng.randrange(12) for _ in range(rng.randrange(10))]
            ends = [start + rng.randrange(1, 7) for start in starts]
            profits = [rng.randrange(21) for _ in starts]
            data = {"startTime": starts, "endTime": ends, "profit": profits}
            self.check("maximum-profit-in-job-scheduling", data, jobs_oracle(data))
        self.check("maximum-profit-in-job-scheduling", {"startTime": [1, 2, 3], "endTime": [2, 3, 4], "profit": [0, 7, 5]}, 12)

    def test_teaching_limits_and_invalid_inputs(self):
        invalid = [
            ("longest-valid-parentheses", {"s": "(a)"}),
            ("longest-valid-parentheses", {"s": "(" * 101}),
            ("maximal-square", {"matrix": [[1]] * 9}),
            ("maximal-square", {"matrix": [[1] * 9]}),
            ("maximal-square", {"matrix": [[1], [1, 0]]}),
            ("maximal-square", {"matrix": [[True]]}),
            ("maximal-square", {"matrix": [[2]]}),
            ("reverse-words-in-a-string", {"s": "😀" * 101}),
            ("reverse-words-in-a-string", {"s": []}),
            ("rotate-array", {"nums": [0] * 25, "k": 1}),
            ("rotate-array", {"nums": [1], "k": -1}),
            ("rotate-array", {"nums": [1], "k": 1001}),
            ("rotate-array", {"nums": [True], "k": 1}),
            ("maximum-profit-in-job-scheduling", {"startTime": [1], "endTime": [], "profit": [1]}),
            ("maximum-profit-in-job-scheduling", {"startTime": [1], "endTime": [1], "profit": [1]}),
            ("maximum-profit-in-job-scheduling", {"startTime": [-1], "endTime": [2], "profit": [1]}),
            ("maximum-profit-in-job-scheduling", {"startTime": [1], "endTime": [2], "profit": [-1]}),
            ("maximum-profit-in-job-scheduling", {"startTime": [1] * 25, "endTime": [2] * 25, "profit": [1] * 25}),
        ]
        for problem, data in invalid:
            for name, function in SOLUTIONS[problem].items():
                with self.subTest(problem=problem, approach=name, invalid=data):
                    original = copy.deepcopy(data)
                    with self.assertRaises(ValueError):
                        function(data)
                    self.assertEqual(data, original)

    def test_largest_supported_inputs_complete(self):
        self.check("longest-valid-parentheses", {"s": "()" * 50}, 100)
        self.check("maximal-square", {"matrix": [[1] * 8 for _ in range(8)]}, 64)
        self.check("reverse-words-in-a-string", {"s": "a " * 50}, " ".join(["a"] * 50))
        self.check("rotate-array", {"nums": list(range(24)), "k": 1000}, rotate_oracle(list(range(24)), 1000))
        self.check("maximum-profit-in-job-scheduling", {"startTime": list(range(24)), "endTime": list(range(1, 25)), "profit": [1] * 24}, 24)

    @classmethod
    def tearDownClass(cls):
        print(f"Company next: {cls.calls:,} seeded/exhaustive approach checks, 66 fixtures and 66 standalone source runs.")


if __name__ == "__main__":
    unittest.main(verbosity=2)
