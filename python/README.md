# Python solutions

Every playable browser approach has a matching original Python 3.10+ function. Only the standard library is used.

From this directory:

```sh
python -m dsa_visual_lab --list
python -m dsa_visual_lab longest-common-prefix vertical --input '{"strs":["flower","flow","flight"]}'
```

The same JSON input object is used in the visual player, library and CLI. Standard input is accepted when `--input` is omitted. Batch mode accepts one JSON request per line:

```json
{"problem":"two-sum","approach":"one-pass-map","input":{"nums":[2,7,11,15],"target":9}}
```

```sh
python -m dsa_visual_lab --batch
```

Use `from dsa_visual_lab import solve` when the `python` directory is on your Python path. The public `solve(problem, approach, input_data)` API preserves the caller's input. Approach implementations also validate teaching constraints as appropriate. Algorithms that admit several valid outputs may produce a different valid ordering; the application tests use the task's validator.

The browser Code tab displays these actual functions. A source bundler includes required imports, constants, data structures and helper algorithms in each copied/downloaded solution. Each standalone file has `solve(input_data)` and a JSON stdin entry point, so it can run without this package. Snippets are checked independently from the package imports.

The `cases-*.json` files are generated from executable animation models and their reviewed fixtures. Rebuild them with `node scripts/export_python_cases.mjs` from the project root. The browser never interprets uploaded Python; animation models are shipped with the extension, and source viewing is passive.

From the project root, run the persisted independent and differential checks:

```sh
npm run test:python
npm test
```

New algorithms must be added under matching problem and approach IDs, implemented as the actual named method, and covered by fixtures and useful edge cases. A wrapper may select a real variant in a shared helper; mapping every approach to the same optimal method is not acceptable.
