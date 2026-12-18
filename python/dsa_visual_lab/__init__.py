"""Dependency-free Python implementations for DSA Visual Lab."""
from copy import deepcopy
from functools import lru_cache
import importlib

__version__ = "0.5.0"


@lru_cache(maxsize=1)
def registry():
    """Load the reviewed Python functions, with a stable problem/approach key."""
    result = {}
    for name in ("foundations", "structures", "optimization", "company", "company_next"):
        module = importlib.import_module(f".{name}", __name__)
        for problem, approaches in module.SOLUTIONS.items():
            if problem in result:
                raise ValueError(f"Duplicate Python problem: {problem}")
            result[problem] = approaches
    return result


def solve(problem, approach, input_data):
    """Return an answer while preserving the caller's JSON-compatible input."""
    if not isinstance(input_data, dict):
        raise ValueError("Input must be a JSON object")
    try:
        function = registry()[problem][approach]
    except KeyError as error:
        raise ValueError(f"Unknown problem/approach: {problem}/{approach}") from error
    return function(deepcopy(input_data))
