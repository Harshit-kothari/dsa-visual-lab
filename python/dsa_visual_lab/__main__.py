"""Run a problem locally, list approaches, or process newline-separated JSON."""
import argparse
import json
import sys
from . import registry, solve


def response(request):
    try:
        return {"answer": solve(request["problem"], request["approach"], request["input"])}
    except Exception as error:
        return {"error": str(error), "type": type(error).__name__}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("problem", nargs="?")
    parser.add_argument("approach", nargs="?")
    parser.add_argument("--input", help="JSON input, or read stdin if omitted")
    parser.add_argument("--list", action="store_true", help="List every problem and approach")
    parser.add_argument("--batch", action="store_true", help="Read one request per stdin line")
    arguments = parser.parse_args()
    sys.stdin.reconfigure(encoding="utf-8-sig")
    if arguments.list:
        print(json.dumps({key: list(value) for key, value in registry().items()}, ensure_ascii=True))
        return
    if arguments.batch:
        for line in sys.stdin:
            try:
                result = response(json.loads(line))
            except Exception as error:
                result = {"error": str(error), "type": type(error).__name__}
            print(json.dumps(result, ensure_ascii=True, allow_nan=False))
        return
    if not arguments.problem or not arguments.approach:
        parser.error("Specify a problem and approach, or use --list")
    try:
        data = json.loads(arguments.input if arguments.input is not None else sys.stdin.read())
        result = response({"problem": arguments.problem, "approach": arguments.approach, "input": data})
        print(json.dumps(result, ensure_ascii=True, allow_nan=False))
        if "error" in result:
            sys.exit(1)
    except (ValueError, TypeError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
