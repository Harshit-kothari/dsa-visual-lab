# Source attribution

## Python workshop

The offline workshop includes a modified distribution of CPython 3.14.11, copyright the Python Software Foundation and contributors. See [the distributed Python license](design/PYTHON-LICENSE.txt) and the [upstream WASI build](https://github.com/brettcannon/cpython-wasi-build/releases/tag/v3.14.11). The release archive is `python-3.14.11-wasi_sdk-24.zip` with SHA-256 `b14b2a33a64ab8b48cc21ab0fcc87d6164de8b60edb174d75a031ccea5112a81`.

The packaging script removes WebAssembly custom sections, limits guest linear memory to 64 MiB, and packages the command module with a read-only zip of the supplied Python library sources. To reproduce the bundle, place the archive in `dist/` and run `python scripts/pack_store_python.py`. The normal build uses the checked-in bundle.

## Problem catalog

The problem catalog (`data/catalog.json`) is derived from the `neetcode150` entries in NeetCode's public `.problemSiteData.json`:

https://github.com/neetcode-gh/leetcode/blob/main/.problemSiteData.json

That repository is MIT licensed, copyright (c) 2022 neetcode-gh. The full upstream notice is preserved in `docs/NEETCODE_METADATA_LICENSE.txt` and accompanies distributions.

`data/source-audit.json` records public solution-page URLs, retrieval status, canonical problem slugs and factual numbered approach headings, audited on16 December2026. It does not contain full editorial text, source solution code, videos, or paid course material. Original NeetCode problem statements and editorial content are linked at their source and remain subject to their own rights and terms.

The project's teaching implementations, explanations, pseudocode, visualizers and questionnaire prompts are independently authored. DSA Visual Lab is not affiliated with or endorsed by NeetCode, LeetCode, Microsoft or Google. Algorithm names and problem titles identify the referenced learning tasks.

No third-party npm or CDN packages are required by this release.

The company index (`data/company-catalog.json`) preserves factual problem metadata and source row fields from [liquidslr/leetcode-company-wise-problems](https://github.com/liquidslr/leetcode-company-wise-problems), pinned to commit `2b71796266751b4736a7ef180efb6847879166ee`. The snapshot contains no root LICENSE/COPYING file. This project's MIT license does not relicense that third-party material. Source labels and raw metrics are historical, not verified current interview probabilities. No full problem statements or editorial solutions were obtained from this dataset. See `docs/COMPANY_DATA.md` for provenance, schema and verification.
