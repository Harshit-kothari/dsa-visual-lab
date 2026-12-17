"""All 53 structure packs and all 175 named algorithm approaches in Python."""
from .structures_trees import SOLUTIONS as TREE_SOLUTIONS
from .structures_search import SOLUTIONS as SEARCH_SOLUTIONS
from .structures_heaps import SOLUTIONS as HEAP_SOLUTIONS
from .structures_graphs import SOLUTIONS as GRAPH_SOLUTIONS
from .structures_advanced import SOLUTIONS as ADVANCED_SOLUTIONS

SOLUTIONS = {
    **TREE_SOLUTIONS,
    **SEARCH_SOLUTIONS,
    **HEAP_SOLUTIONS,
    **GRAPH_SOLUTIONS,
    **ADVANCED_SOLUTIONS,
}
