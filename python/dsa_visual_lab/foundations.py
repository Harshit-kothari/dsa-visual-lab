"""All 45 foundational problems and every distinct bundled teaching approach.

Call SOLUTIONS[problem_slug][approach_id](input_dict) for a JSON-compatible
answer. Each named function is independently inspectable and executable Python.
"""
from .foundations_arrays import SOLUTIONS as ARRAY_SOLUTIONS
from .foundations_windows import SOLUTIONS as WINDOW_SOLUTIONS
from .foundations_stack import SOLUTIONS as STACK_SOLUTIONS
from .foundations_search import SOLUTIONS as SEARCH_SOLUTIONS
from .foundations_linked import SOLUTIONS as LINKED_SOLUTIONS

SOLUTIONS = {**ARRAY_SOLUTIONS, **WINDOW_SOLUTIONS, **STACK_SOLUTIONS,
             **SEARCH_SOLUTIONS, **LINKED_SOLUTIONS}
