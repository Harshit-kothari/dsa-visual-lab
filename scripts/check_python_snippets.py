"""Exercise only the project's generated, reviewed Python snippets in tests.

This developer script is not exposed as an importer or used by the web app.
It accepts problem IDs, approach IDs and JSON inputs, never supplied code.
"""
from copy import deepcopy
import json
from pathlib import Path
import sys

data = json.loads((Path(__file__).resolve().parents[1] / "data/python-solutions.json").read_text(encoding="utf-8"))
loaded = {}
for line in sys.stdin:
    try:
        request = json.loads(line)
        key = (request["problem"], request["approach"])
        if key not in loaded:
            source = data["problems"][key[0]][key[1]]["code"]
            namespace = {"__name__": "reviewed_snippet"}
            exec(compile(source, f"{key[0]}/{key[1]}.py", "exec"), namespace)
            loaded[key] = namespace["solve"]
        answer = loaded[key](deepcopy(request["input"]))
        print(json.dumps({"answer": answer}, ensure_ascii=True, allow_nan=False))
    except Exception as error:
        print(json.dumps({"error": str(error), "type": type(error).__name__}, ensure_ascii=True))
