"""Repeatable independent and differential checks for original Python lessons."""
from copy import deepcopy
import importlib.util
from itertools import permutations
import json
from pathlib import Path
import random
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "python"))
from dsa_visual_lab.company import SOLUTIONS as COMPANY
from dsa_visual_lab.optimization_bits import SOLUTIONS as BITS


class PythonCompanyAndBits(unittest.TestCase):
    def test_complete_fixtures_and_input_preservation(self):
        for group, implementations in (("company", COMPANY), ("optimization", BITS)):
            packs = json.loads((ROOT / f"python/cases-{group}.json").read_text(encoding="utf-8"))
            for pack in packs:
                if pack["id"] not in implementations:
                    continue
                self.assertEqual(set(implementations[pack["id"]]), {a["id"] for a in pack["approaches"]})
                for approach in pack["approaches"]:
                    for case in approach["cases"]:
                        before = deepcopy(case["input"])
                        self.assertEqual(implementations[pack["id"]][approach["id"]](case["input"]), case["output"], (pack["id"], approach["id"]))
                        self.assertEqual(case["input"], before)

    def test_all_standalone_snippets(self):
        spec = importlib.util.spec_from_file_location("bundler", ROOT / "scripts/generate_python_sources.py")
        bundler = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(bundler)
        for group, implementations in (("company", COMPANY), ("optimization", BITS)):
            for pack in json.loads((ROOT / f"python/cases-{group}.json").read_text(encoding="utf-8")):
                if pack["id"] not in implementations:
                    continue
                for approach in pack["approaches"]:
                    source = bundler.bundle(implementations[pack["id"]][approach["id"]])
                    namespace = {}
                    exec(compile(source["code"], "reviewed-snippet.py", "exec"), namespace)
                    for case in approach["cases"]:
                        self.assertEqual(namespace["solve"](deepcopy(case["input"])), case["output"])

    def test_generated_array_and_permutation_cases(self):
        rng = random.Random(20261217)
        for _ in range(180):
            values = [rng.randint(-4, 4) for _ in range(rng.randrange(9))]
            target = rng.randint(-5, 5)
            expected = sum(sum(values[start:end]) == target for start in range(len(values)) for end in range(start + 1, len(values) + 1))
            for solve in COMPANY["subarray-sum-equals-k"].values():
                self.assertEqual(solve({"nums": values, "k": target}), expected)
            expected_missing = next(value for value in range(1, len(values) + 2) if value not in values)
            for solve in COMPANY["first-missing-positive"].values():
                self.assertEqual(solve({"nums": values}), expected_missing)
            expected_zeroes = [value for value in values if value] + [0] * values.count(0)
            for solve in COMPANY["move-zeroes"].values():
                self.assertEqual(solve({"nums": values}), expected_zeroes)
            small = values[:5]
            possibilities = sorted(set(permutations(small)))
            expected_next = list(possibilities[(possibilities.index(tuple(small)) + 1) % len(possibilities)])
            for solve in COMPANY["next-permutation"].values():
                self.assertEqual(solve({"nums": small}), expected_next)

    def test_roman_round_trips(self):
        for value in range(1, 4000):
            outputs = [solve({"num": value}) for solve in COMPANY["integer-to-roman"].values()]
            self.assertEqual(outputs[0], outputs[1])
            for text in outputs:
                for solve in COMPANY["roman-to-integer"].values():
                    self.assertEqual(solve({"s": text}), value)

    def test_fixed_width_oracles(self):
        rng = random.Random(314159)
        for _ in range(250):
            unsigned = rng.randrange(1 << 32)
            for solve in BITS["number-of-1-bits"].values():
                self.assertEqual(solve({"n": unsigned}), unsigned.bit_count())
            reversed_value = int(f"{unsigned:032b}"[::-1], 2)
            for solve in BITS["reverse-bits"].values():
                self.assertEqual(solve({"n": unsigned}), reversed_value)
            left, right = rng.randrange(-(1 << 31), 1 << 31), rng.randint(-100, 100)
            expected = ((left + right + (1 << 31)) % (1 << 32)) - (1 << 31)
            for solve in BITS["sum-of-two-integers"].values():
                self.assertEqual(solve({"a": left, "b": right}), expected)

    def test_matrix_oracles(self):
        rng = random.Random(271828)
        for size in range(9):
            matrix = [[rng.randint(0, 5) for _ in range(size)] for _ in range(size)]
            expected = [list(column) for column in zip(*matrix[::-1])]
            for solve in BITS["rotate-image"].values():
                self.assertEqual(solve({"matrix": matrix}), expected)
            zero_rows = {r for r, row in enumerate(matrix) if 0 in row}
            zero_columns = {c for row in matrix for c, value in enumerate(row) if value == 0}
            expected = [[0 if r in zero_rows or c in zero_columns else value for c, value in enumerate(row)] for r, row in enumerate(matrix)]
            for solve in BITS["set-matrix-zeroes"].values():
                self.assertEqual(solve({"matrix": matrix}), expected)

    def test_invalid_and_large_exponent_boundaries(self):
        for solve in COMPANY["decode-string"].values():
            for text in ("[a]", "0[a]", "2[a", "2a", "31[a]", "2[a]]", "30[30[a]]"):
                with self.assertRaises(ValueError):
                    solve({"s": text})
        for name in ("iterative", "recursive"):
            with self.assertRaises((ValueError, OverflowError)):
                BITS["powx-n"][name]({"x": 2, "n": 2147483647})
            self.assertEqual(BITS["powx-n"][name]({"x": 0.5, "n": 2147483647}), 0)
        for solve in COMPANY["basic-calculator-ii"].values():
            with self.assertRaises(ValueError):
                solve({"s": "1/0"})
            self.assertEqual(solve({"s": "0-3/2"}), -1)


if __name__ == "__main__":
    unittest.main()
