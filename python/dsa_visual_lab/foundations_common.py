"""Small validated teaching inputs and actual linked-node structures."""
import json

SAFE_INTEGER = 2**53 - 1


def require(condition, message):
    if not condition:
        raise ValueError(message)


def integer(value, name="value", low=-1000000, high=1000000):
    require(type(value) is int and low <= value <= high, f"{name} must be an integer in [{low}, {high}].")
    return value


def numbers(value, name="nums", limit=40, low=-1000000, high=1000000):
    require(isinstance(value, list) and len(value) <= limit, f"{name} must contain at most {limit} integers.")
    return [integer(x, name, low, high) for x in value]


def utf16_key(value):
    return value.encode("utf-16-be", errors="surrogatepass")


def utf16_length(value):
    return len(utf16_key(value)) // 2


def text(value, name="s", limit=100):
    require(isinstance(value, str) and utf16_length(value) <= limit, f"{name} must be a string of at most {limit} UTF-16 units.")
    return value


def strings(value, name="strs", limit=24):
    require(isinstance(value, list) and len(value) <= limit, f"{name} must contain at most {limit} strings.")
    return [text(s, name, 40) for s in value]


def ordered(values):
    require(all(a <= b for a, b in zip(values, values[1:])), "Values must be sorted in nondecreasing order.")
    return values


def nonnegative(values):
    require(all(x >= 0 for x in values), "Values must be nonnegative.")
    return values


def safe(value):
    require(abs(value) <= SAFE_INTEGER, "An intermediate product exceeds the safe integer teaching range.")
    return value


def compact_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


class Node:
    def __init__(self, value, next_node=None):
        self.value = value
        self.next = next_node
        self.random = None


def make_nodes(values, name="values", limit=30):
    nodes = [Node(x) for x in numbers(values, name, limit, -10000, 10000)]
    for first, second in zip(nodes, nodes[1:]):
        first.next = second
    return (nodes[0] if nodes else None), nodes


def read_nodes(head):
    result, seen = [], set()
    while head is not None:
        require(head not in seen, "An unexpected next-pointer cycle was produced.")
        seen.add(head)
        result.append(head.value)
        head = head.next
    return result
