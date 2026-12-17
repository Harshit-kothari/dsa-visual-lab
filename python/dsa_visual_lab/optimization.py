"""Bundled Python solutions for every optimization-group approach."""
from .optimization_dp1 import SOLUTIONS as one_dimensional
from .optimization_dp2 import SOLUTIONS as two_dimensional
from .optimization_greedy import SOLUTIONS as greedy_and_intervals
from .optimization_bits import SOLUTIONS as geometry_and_bits

SOLUTIONS = {**one_dimensional, **two_dimensional, **greedy_and_intervals, **geometry_and_bits}
