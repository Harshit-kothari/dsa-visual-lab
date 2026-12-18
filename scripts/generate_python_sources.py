"""Bundle actual inspectable Python definitions as passive offline source data.

The browser displays these strings; it never evaluates Python or remote code.
Each complete snippet is compiled and executable with its own solve(input_data)
entry point. Dependencies are taken from function globals, not an AI service.
"""
import ast
import hashlib
import importlib
import inspect
import json
from pathlib import Path
import sys
import textwrap
import types
from functools import lru_cache

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "python"))
from dsa_visual_lab import registry


@lru_cache(maxsize=None)
def definition_info(value):
    source = textwrap.dedent(inspect.getsource(value))
    names = {node.id for node in ast.walk(ast.parse(source)) if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load)}
    return source, names


@lru_cache(maxsize=None)
def module_imports(module_name):
    module = importlib.import_module(module_name)
    source = Path(module.__file__).read_text(encoding="utf-8")
    imports = set()
    for node in ast.parse(source).body:
        if isinstance(node, ast.Import) and not any(alias.name.startswith("dsa_visual_lab") for alias in node.names):
            imports.add(ast.get_source_segment(source, node))
        elif isinstance(node, ast.ImportFrom) and not node.level and node.module != "__future__" and not (node.module or "").startswith("dsa_visual_lab"):
            imports.add(ast.get_source_segment(source, node))
    return imports


def bundle(function):
    definitions, bindings, imports, visiting = [], {}, set(), set()

    def visit(name, value):
        if name in bindings:
            if bindings[name] is not value and bindings[name] != value:
                raise ValueError(f"Conflicting dependency {name} in {function.__module__}")
            return
        bindings[name] = value
        if inspect.isfunction(value) or inspect.isclass(value) or inspect.isbuiltin(value):
            module_name = getattr(value, "__module__", "")
            if not module_name.startswith("dsa_visual_lab"):
                if module_name != "builtins":
                    imports.add(f"from {module_name} import {value.__name__}" + (f" as {name}" if value.__name__ != name else ""))
                return
            if id(value) in visiting:
                return
            visiting.add(id(value))
            if inspect.isfunction(value) and value.__closure__:
                raise ValueError(f"Hidden closure in {module_name}.{name}; use a named wrapper")
            source, names = definition_info(value)
            module = importlib.import_module(module_name)
            imports.update(module_imports(module_name))
            namespace = value.__globals__ if inspect.isfunction(value) else vars(module)
            for dependency in sorted(names):
                if dependency in namespace and namespace[dependency] is not value:
                    visit(dependency, namespace[dependency])
            definitions.append(source.rstrip())
            if value.__name__ != name:
                definitions.append(f"{name} = {value.__name__}")
        elif isinstance(value, types.ModuleType):
            if value.__name__.startswith("dsa_visual_lab"):
                raise ValueError(f"Import local helper symbols directly: {name}")
            imports.add(f"import {value.__name__}" + (f" as {name}" if value.__name__ != name else ""))
        elif isinstance(value, (str, int, float, bool, list, tuple, dict, set, frozenset, type(None))):
            representation = repr(value)
            if "<" in representation and not isinstance(value, str):
                raise ValueError(f"Unsupported runtime constant: {name}")
            if isinstance(value, float) and representation in ("inf", "-inf", "nan"):
                representation = f"float({representation!r})"
            definitions.append(f"{name} = {representation}")
        elif name != "__builtins__":
            raise ValueError(f"Unsupported global dependency: {name} ({type(value).__name__})")

    visit(function.__name__, function)
    parts = ["from __future__ import annotations", *sorted(imports), "", *definitions]
    if function.__name__ != "solve":
        parts.append(f"def solve(input_data):\n    return {function.__name__}(input_data)")
    code = "\n\n".join(parts) + "\n"
    compile(code, f"<python:{function.__name__}>", "exec")
    return {"code": code, "algorithm": textwrap.dedent(inspect.getsource(function)).rstrip() + "\n", "support": "\n\n".join(["from __future__ import annotations", *sorted(imports), *definitions[:-1]]) + "\n"}


def main():
    expected = json.loads((ROOT / "data/playable-catalog.json").read_text(encoding="utf-8"))
    implementations = registry()
    if set(implementations) != {row["id"] for row in expected}:
        raise ValueError("Python and playable problem catalogs differ")
    for group in ("foundations", "structures", "optimization", "company", "company_next"):
        cases = json.loads((ROOT / f"python/cases-{group}.json").read_text(encoding="utf-8"))
        for pack in cases:
            if set(implementations[pack["id"]]) != {approach["id"] for approach in pack["approaches"]}:
                raise ValueError(f"Python approach coverage differs: {pack['id']}")
    result = {"schemaVersion": 1, "language": "python", "pythonVersion": "3.10+", "problems": {}}
    for problem, approaches in implementations.items():
        result["problems"][problem] = {}
        for approach, function in approaches.items():
            source = bundle(function)
            result["problems"][problem][approach] = {"entryPoint": "solve", **source, "module": function.__module__, "sha256": hashlib.sha256(source["code"].encode()).hexdigest()}
    destination = ROOT / "data/python-solutions.json"
    destination.write_text(json.dumps(result, ensure_ascii=True, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print(f"Bundled Python sources: {len(implementations)} problems / {sum(map(len, implementations.values()))} approaches; {destination.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
