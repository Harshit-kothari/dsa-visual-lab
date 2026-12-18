"""Python solutions for the next five distinct-company priority problems."""
from bisect import bisect_left, bisect_right
from functools import lru_cache


def checked_integer(value, name, low=0, high=10000):
    if type(value) is not int or not low <= value <= high:
        raise ValueError(f"{name} must be an integer from {low} through {high}")
    return value


def checked_array(value, name, maximum=30):
    if not isinstance(value, list) or len(value) > maximum:
        raise ValueError(f"{name} must contain at most {maximum} integers")
    return [checked_integer(item, name, -10000, 10000) for item in value]


def checked_text(data):
    value = data["s"]
    if not isinstance(value, str) or len(value) > 100:
        raise ValueError("s must contain at most one hundred characters")
    return value


def parentheses_text(data):
    text = checked_text(data)
    if any(character not in "()" for character in text):
        raise ValueError("Use only opening and closing parentheses")
    return text


def valid_parentheses_stack(data):
    """An unmatched boundary measures the valid suffix after each match."""
    text, stack, best = parentheses_text(data), [-1], 0
    for index, character in enumerate(text):
        if character == "(":
            stack.append(index)
        else:
            stack.pop()
            if not stack:
                stack.append(index)
            else:
                best = max(best, index - stack[-1])
    return best


def valid_parentheses_ending_dp(data):
    text = parentheses_text(data)
    ending, best = [0] * len(text), 0
    for index, character in enumerate(text):
        if character == ")":
            previous = ending[index - 1] if index else 0
            opening = index - previous - 1
            if opening >= 0 and text[opening] == "(":
                ending[index] = previous + 2 + (ending[opening - 1] if opening else 0)
                best = max(best, ending[index])
    return best


def binary_matrix(data):
    matrix = data["matrix"]
    if not isinstance(matrix, list) or len(matrix) > 8 or any(not isinstance(row, list) for row in matrix):
        raise ValueError("Use at most eight binary rows")
    width = len(matrix[0]) if matrix else 0
    if width > 8 or any(len(row) != width for row in matrix):
        raise ValueError("Use a rectangular matrix with at most eight columns")
    if any(type(cell) not in (int, str) or cell not in (0, 1, "0", "1") for row in matrix for cell in row):
        raise ValueError("Every cell must be zero or one")
    return [[int(cell) for cell in row] for row in matrix]


def maximal_square_corner_dp(data):
    matrix = binary_matrix(data)
    rows, columns = len(matrix), len(matrix[0]) if matrix else 0
    side = [[0] * (columns + 1) for _ in range(rows + 1)]
    best = 0
    for row in range(rows):
        for column in range(columns):
            if matrix[row][column]:
                side[row + 1][column + 1] = 1 + min(side[row][column + 1], side[row + 1][column], side[row][column])
                best = max(best, side[row + 1][column + 1])
    return best * best


def maximal_square_grow_and_check(data):
    matrix = binary_matrix(data)
    rows, columns = len(matrix), len(matrix[0]) if matrix else 0
    best = 0
    for row in range(rows):
        for column in range(columns):
            for side in range(1, min(rows - row, columns - column) + 1):
                valid = True
                for r in range(row, row + side):
                    for c in range(column, column + side):
                        if matrix[r][c] == 0:
                            valid = False
                            break
                    if not valid:
                        break
                if not valid:
                    break
                best = max(best, side)
    return best * best


def reverse_words_buffer(data):
    words = [word for word in checked_text(data).split(" ") if word]
    return " ".join(reversed(words))


def reverse_words_characters(data):
    words = [word for word in checked_text(data).split(" ") if word]
    characters = list(" ".join(words))
    characters.reverse()
    start = 0
    for end in range(len(characters) + 1):
        if end == len(characters) or characters[end] == " ":
            left, right = start, end - 1
            while left < right:
                characters[left], characters[right] = characters[right], characters[left]
                left += 1
                right -= 1
            start = end + 1
    return "".join(characters)


def rotation_input(data):
    values = checked_array(data["nums"], "nums", 24)
    turns = checked_integer(data["k"], "k", 0, 1000)
    return values, turns % len(values) if values else 0


def rotate_three_reversals(data):
    values, turns = rotation_input(data)

    def reverse(left, right):
        while left < right:
            values[left], values[right] = values[right], values[left]
            left += 1
            right -= 1

    reverse(0, len(values) - 1)
    reverse(0, turns - 1)
    reverse(turns, len(values) - 1)
    return values


def rotate_cycle_replacements(data):
    values, turns = rotation_input(data)
    if not values or not turns:
        return values
    moved = start = 0
    while moved < len(values):
        current, carried = start, values[start]
        while True:
            destination = (current + turns) % len(values)
            values[destination], carried = carried, values[destination]
            moved += 1
            current = destination
            if current == start:
                break
        start += 1
    return values


def rotate_destination_buffer(data):
    values, turns = rotation_input(data)
    result = [None] * len(values)
    for index, value in enumerate(values):
        result[(index + turns) % len(values)] = value
    return result


def job_input(data):
    starts = checked_array(data["startTime"], "startTime", 24)
    ends = checked_array(data["endTime"], "endTime", 24)
    profits = checked_array(data["profit"], "profit", 24)
    if len(starts) != len(ends) or len(ends) != len(profits):
        raise ValueError("All job arrays must have the same length")
    if any(start < 0 or end <= start or profit < 0 for start, end, profit in zip(starts, ends, profits)):
        raise ValueError("Jobs need 0 <= start < end and nonnegative profit")
    return list(zip(starts, ends, profits))


def jobs_end_time_dp(data):
    jobs = sorted(job_input(data), key=lambda job: job[1])
    endings = [job[1] for job in jobs]
    best = [0] * (len(jobs) + 1)
    for index, (start, end, profit) in enumerate(jobs):
        compatible = bisect_right(endings, start, 0, index)
        best[index + 1] = max(best[index], profit + best[compatible])
    return best[-1]


def jobs_start_time_memo(data):
    jobs = sorted(job_input(data), key=lambda job: job[0])
    starts = [job[0] for job in jobs]

    @lru_cache(maxsize=None)
    def best(index):
        if index == len(jobs):
            return 0
        start, end, profit = jobs[index]
        compatible = bisect_left(starts, end, index + 1)
        return max(profit + best(compatible), best(index + 1))

    return best(0)


SOLUTIONS = {
    "longest-valid-parentheses": {"index-stack": valid_parentheses_stack, "ending-dp": valid_parentheses_ending_dp},
    "maximal-square": {"corner-dp": maximal_square_corner_dp, "grow-and-check": maximal_square_grow_and_check},
    "reverse-words-in-a-string": {"word-buffer": reverse_words_buffer, "reverse-characters": reverse_words_characters},
    "rotate-array": {"three-reversals": rotate_three_reversals, "cycle-replacements": rotate_cycle_replacements, "destination-buffer": rotate_destination_buffer},
    "maximum-profit-in-job-scheduling": {"end-time-dp": jobs_end_time_dp, "start-time-memo": jobs_start_time_memo},
}
