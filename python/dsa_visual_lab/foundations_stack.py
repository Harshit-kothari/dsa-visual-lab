"""Stack, expression, fleet and histogram solutions with distinct algorithms."""
import re
from .foundations_common import require, integer, numbers, text, safe, Node


def bracket_input(data):
    value = text(data["s"])
    require(all(char in "()[]{}" for char in value), "Use only bracket characters.")
    return value


def brackets_stack(data):
    stack, matching = [], {")": "(", "]": "[", "}": "{"}
    for char in bracket_input(data):
        if char in "([{":
            stack.append(char)
        elif not stack or stack.pop() != matching[char]:
            return False
    return not stack


def brackets_eliminate(data):
    value = bracket_input(data)
    while True:
        reduced = re.sub(r"\(\)|\[\]|\{\}", "", value)
        if reduced == value:
            return not value
        value = reduced


def stack_operations(data):
    ops, depth = data["ops"], 0
    require(isinstance(ops, list) and len(ops) <= 50, "Use at most 50 stack operations.")
    for op in ops:
        require(isinstance(op, list) and op and op[0] in ("push", "pop", "top", "getMin"), "Invalid stack operation.")
        if op[0] == "push":
            require(len(op) == 2, "push needs one value.")
            integer(op[1]); depth += 1
        else:
            require(len(op) == 1 and depth > 0, "This operation requires a nonempty stack.")
            depth -= int(op[0] == "pop")
    return ops


def minimum_parallel(data):
    values, minima, result = [], [], []
    for op in stack_operations(data):
        if op[0] == "push":
            values.append(op[1]); minima.append(min(op[1], minima[-1]) if minima else op[1]); result.append(None)
        elif op[0] == "pop":
            values.pop(); minima.pop(); result.append(None)
        else:
            result.append(values[-1] if op[0] == "top" else minima[-1])
    return result


def minimum_scan(data):
    values, result = [], []
    for op in stack_operations(data):
        if op[0] == "push":
            values.append(op[1]); result.append(None)
        elif op[0] == "pop":
            values.pop(); result.append(None)
        else:
            result.append(values[-1] if op[0] == "top" else min(values))
    return result


def minimum_paired(data):
    stack, result = [], []
    for op in stack_operations(data):
        if op[0] == "push":
            stack.append((op[1], min(op[1], stack[-1][1]) if stack else op[1])); result.append(None)
        elif op[0] == "pop":
            stack.pop(); result.append(None)
        else:
            result.append(stack[-1][0 if op[0] == "top" else 1])
    return result


def rpn_input(data):
    tokens = data["tokens"]
    require(isinstance(tokens, list) and 0 < len(tokens) <= 70, "Use 1 through 70 postfix tokens.")
    for token in tokens:
        require(isinstance(token, str) and (re.fullmatch(r"-?[0-9]+", token) or token in ("+", "-", "*", "/")), "Invalid postfix token.")
        if token not in ("+", "-", "*", "/"):
            integer(int(token), "operand", -10000, 10000)
    return tokens


def calculate(left, right, operator):
    if operator == "+":
        return safe(left + right)
    if operator == "-":
        return safe(left - right)
    if operator == "*":
        return safe(left * right)
    require(right != 0, "Division by zero is undefined.")
    # Integer arithmetic truncates toward zero without a floating-point conversion.
    return (abs(left) // abs(right)) * (-1 if (left < 0) != (right < 0) else 1)


def rpn_stack(data):
    stack = []
    for token in rpn_input(data):
        if token in ("+", "-", "*", "/"):
            require(len(stack) >= 2, "An operator has too few operands.")
            right, left = stack.pop(), stack.pop()
            stack.append(calculate(left, right, token))
        else:
            stack.append(int(token))
    require(len(stack) == 1, "A valid expression leaves exactly one result.")
    return stack[0]


def rpn_recursive(data):
    tokens, index = rpn_input(data), len(data["tokens"]) - 1
    def read():
        nonlocal index
        require(index >= 0, "An operator has too few operands.")
        token = tokens[index]; index -= 1
        if token not in ("+", "-", "*", "/"):
            return int(token)
        right, left = read(), read()
        return calculate(left, right, token)
    result = read()
    require(index == -1, "Unused postfix operands remain.")
    return result


def rpn_array(data):
    tokens = list(rpn_input(data))
    while len(tokens) > 1:
        index = next((i for i, token in enumerate(tokens) if token in ("+", "-", "*", "/")), -1)
        require(index >= 2, "Invalid postfix expression.")
        result = calculate(int(tokens[index - 2]), int(tokens[index - 1]), tokens[index])
        tokens[index - 2:index + 1] = [str(result)]
    require(re.fullmatch(r"-?[0-9]+", tokens[0]), "A valid expression leaves one number.")
    return int(tokens[0])


def rpn_linked(data):
    nodes = [Node(token) for token in rpn_input(data)]
    for i, node in enumerate(nodes):
        node.previous = nodes[i - 1] if i else None
        node.next = nodes[i + 1] if i + 1 < len(nodes) else None
    head = current = nodes[0]
    while current:
        if current.value in ("+", "-", "*", "/"):
            right = current.previous
            left = right.previous if right else None
            require(left is not None and right is not None, "An operator has too few operands.")
            left.value = str(calculate(int(left.value), int(right.value), current.value))
            following = current.next
            left.next = following
            if following:
                following.previous = left
            current = following
        else:
            current = current.next
    require(head.next is None and re.fullmatch(r"-?[0-9]+", head.value), "A valid expression leaves one number.")
    return int(head.value)


def parentheses_backtracking(data):
    n, result = integer(data["n"], "n", 0, 5), []
    def visit(prefix, opens, closes):
        if len(prefix) == 2 * n:
            result.append(prefix); return
        if opens < n:
            visit(prefix + "(", opens + 1, closes)
        if closes < opens:
            visit(prefix + ")", opens, closes + 1)
    visit("", 0, 0)
    return sorted(result)


def parentheses_catalan(data):
    n, dp = integer(data["n"], "n", 0, 5), [[""]]
    for count in range(1, n + 1):
        dp.append([])
        for inside in range(count):
            for first in dp[inside]:
                for second in dp[count - 1 - inside]:
                    dp[count].append("(" + first + ")" + second)
    return sorted(dp[n])


def parentheses_all_strings(data):
    n, result = integer(data["n"], "n", 0, 5), []
    def visit(prefix):
        if len(prefix) < 2 * n:
            visit(prefix + "("); visit(prefix + ")"); return
        balance = 0
        for char in prefix:
            balance += 1 if char == "(" else -1
            if balance < 0:
                return
        if balance == 0:
            result.append(prefix)
    visit("")
    return sorted(result)


def temperatures_stack(data):
    values = numbers(data["temperatures"], "temperatures", low=-100, high=200)
    waits, stack = [0] * len(values), []
    for i, value in enumerate(values):
        while stack and value > values[stack[-1]]:
            day = stack.pop(); waits[day] = i - day
        stack.append(i)
    return waits


def temperatures_scan(data):
    values = numbers(data["temperatures"], "temperatures", low=-100, high=200)
    waits = [0] * len(values)
    for i in range(len(values)):
        for j in range(i + 1, len(values)):
            if values[j] > values[i]:
                waits[i] = j - i; break
    return waits


def temperatures_jumps(data):
    values = numbers(data["temperatures"], "temperatures", low=-100, high=200)
    waits = [0] * len(values)
    for i in range(len(values) - 2, -1, -1):
        following = i + 1
        while following < len(values) and values[following] <= values[i]:
            if not waits[following]:
                following = len(values); break
            following += waits[following]
        waits[i] = following - i if following < len(values) else 0
    return waits


def fleet_input(data):
    target = integer(data["target"], "target", 1, 100000)
    positions = numbers(data["position"], "position", low=0, high=target - 1)
    speeds = numbers(data["speed"], "speed", low=1, high=10000)
    require(len(positions) == len(speeds) and len(set(positions)) == len(positions), "Car positions must be distinct and position/speed lengths equal.")
    return target, sorted(zip(positions, speeds), reverse=True)


def fleet_envelope(data):
    target, cars = fleet_input(data)
    envelope, fleets = float("-inf"), 0
    for position, speed in cars:
        arrival = (target - position) / speed
        if arrival > envelope:
            fleets += 1; envelope = arrival
    return fleets


def fleet_stack(data):
    target, cars = fleet_input(data)
    stack = []
    for position, speed in reversed(cars):
        arrival = (target - position) / speed
        while stack and stack[-1] <= arrival:
            stack.pop()
        stack.append(arrival)
    return len(stack)


def histogram_input(data):
    return numbers(data["heights"], "heights", low=0, high=10000)


def histogram_pairs(data):
    heights, stack, best = histogram_input(data), [], 0
    for i in range(len(heights) + 1):
        height, start = heights[i] if i < len(heights) else 0, i
        while stack and stack[-1][1] > height:
            start, previous = stack.pop()
            best = max(best, previous * (i - start))
        if not stack or stack[-1][1] < height:
            stack.append((start, height))
    return best


def histogram_intervals(data):
    heights, best = histogram_input(data), 0
    for left in range(len(heights)):
        minimum = float("inf")
        for right in range(left, len(heights)):
            minimum = min(minimum, heights[right])
            best = max(best, minimum * (right - left + 1))
    return best


def histogram_boundaries(data):
    heights = histogram_input(data)
    left, right, stack = [-1] * len(heights), [len(heights)] * len(heights), []
    for i, height in enumerate(heights):
        while stack and heights[stack[-1]] >= height:
            stack.pop()
        left[i] = stack[-1] if stack else -1
        stack.append(i)
    stack.clear()
    for i in range(len(heights) - 1, -1, -1):
        while stack and heights[stack[-1]] >= heights[i]:
            stack.pop()
        right[i] = stack[-1] if stack else len(heights)
        stack.append(i)
    return max((height * (right[i] - left[i] - 1) for i, height in enumerate(heights)), default=0)


def histogram_indices(data):
    heights, stack, best = histogram_input(data), [-1], 0
    for i in range(len(heights) + 1):
        current = heights[i] if i < len(heights) else 0
        while len(stack) > 1 and heights[stack[-1]] > current:
            index = stack.pop()
            best = max(best, heights[index] * (i - stack[-1] - 1))
        stack.append(i)
    return best


def histogram_segment_divide(data):
    heights = histogram_input(data)
    if not heights:
        return 0
    size = 1
    while size < len(heights):
        size *= 2
    tree = [-1] * (2 * size)
    def smaller(first, second):
        if first < 0:
            return second
        if second < 0:
            return first
        return first if heights[first] <= heights[second] else second
    for i in range(len(heights)):
        tree[size + i] = i
    for i in range(size - 1, 0, -1):
        tree[i] = smaller(tree[2 * i], tree[2 * i + 1])
    def query(left, right):
        left, right, best = left + size, right + size + 1, -1
        while left < right:
            if left % 2:
                best = smaller(best, tree[left]); left += 1
            if right % 2:
                right -= 1; best = smaller(best, tree[right])
            left, right = left // 2, right // 2
        return best
    def solve(left, right):
        if left > right:
            return 0
        middle = query(left, right)
        return max(heights[middle] * (right - left + 1), solve(left, middle - 1), solve(middle + 1, right))
    return solve(0, len(heights) - 1)


SOLUTIONS = {
    "valid-parentheses": {"stack": brackets_stack, "eliminate": brackets_eliminate},
    "min-stack": {"parallel-minima": minimum_parallel, "scan-minimum": minimum_scan, "paired-stack": minimum_paired},
    "evaluate-reverse-polish-notation": {"stack": rpn_stack, "reverse-recursion": rpn_recursive, "array-reduction": rpn_array, "linked-reduction": rpn_linked},
    "generate-parentheses": {"backtracking": parentheses_backtracking, "catalan-composition": parentheses_catalan, "all-strings": parentheses_all_strings},
    "daily-temperatures": {"monotonic-stack": temperatures_stack, "forward-scan": temperatures_scan, "jump-dp": temperatures_jumps},
    "car-fleet": {"arrival-envelope": fleet_envelope, "fleet-stack": fleet_stack},
    "largest-rectangle-in-histogram": {"monotonic-stack": histogram_pairs, "all-intervals": histogram_intervals, "smaller-boundaries": histogram_boundaries, "index-stack": histogram_indices, "segment-tree-divide": histogram_segment_divide},
}
