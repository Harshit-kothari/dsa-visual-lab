# DSA Visual Lab

See how algorithms solve a problem, one decision at a time. A free, offline-first learning app and Edge/Chrome extension with custom inputs, alternative solutions, reusable saved lessons, and questionnaires.

No API key, AI service, account, database server, npm package installation, or subscription is required. Every animation comes from a real bundled algorithm executing the current input. Teaching inputs are deliberately bounded so exhaustive approaches stay inspectable.

## Start locally

Install Node.js 20 or later, then from this directory:

```sh
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). No `npm install` is necessary: this project uses Node and browser standard libraries only. Keep the terminal running while using the local website. The extension does not need the local server.

Choose a problem, switch approaches, edit the fields or JSON, and click **Visualize this input**. Play, step forward/backward, or scrub the timeline. Pointer labels, arrays, matrices, trees/graphs, variable state and pseudocode follow the recorded execution. The actual answer is revealed at the end. Arrow keys and Space work outside form controls.

The compact workspace keeps one task visible at a time: **Browse problems** opens the curriculum, **Custom input** expands the input editor, and the **Problem / Visualize / Code / Practice** tabs keep one task visible at a time. Problem statements are independently authored and include verified examples. The Code tab shows the selected Python implementation with expandable imports and helpers. **Copy Python** and **Download .py** include a complete `solve(input_data)` entry point. All 581 approach implementations use only the Python standard library and are checked against the same input/output fixtures as their visual models.

Animations preserve actor identity between real execution states: pointers travel between indices, windows move, grid cells update, nodes shift and new edges draw in. Height profiles, linked lists, tries and heaps use relevant layouts. Browser reduced-motion preferences are respected. Smooth presentation interpolates positions, never invents intermediate algorithm results.

## Run the Python solutions

The website and extension include every Python solution for offline viewing and download. Python is not required to use the browser player. To run solutions locally, install Python 3.10 or later, open the `python` directory and use:

```sh
python -m dsa_visual_lab --list
python -m dsa_visual_lab longest-common-prefix vertical --input '{"strs":["flower","flow","flight"]}'
```

Or use Python directly:

```python
from dsa_visual_lab import solve
answer = solve("two-sum", "one-pass-map", {"nums": [2, 7, 11, 15], "target": 9})
```

Use `--list` for the exact approach IDs. The CLI also reads JSON from standard input and supports newline-separated requests with `--batch`. A downloaded `.py` file is self-contained and reads one JSON input object from standard input. Rebuilding source bundles and running the full developer suite require Python 3.10+ as well as Node.js; no third-party Python packages are needed.

Python implementations provide the teaching source and a local execution API. The browser uses its bundled instrumented animation models to keep playback responsive; fixture and validity checks verify the Python library, each independently executable download, and those visual models. This is not a browser interpreter for arbitrary pasted Python.

## Creative scenes and company practice

Version 0.3 keeps the player small while adding problem-shaped scenes. Trapping Rain Water starts dry and fills only the water proved by the selected algorithm; prefix/suffix surveys, two pointers, repeated scans and stack basin layers have distinct recorded steps. Other scenes use trading charts, staircases, houses, fuel stops, calendars, chessboards, orange crates, islands, letter trails and more. **Show trace / Show story** switches presentation without rerunning the algorithm. Every existing NeetCode lesson has its own original narrative and prediction prompt; narrative profiles and custom geometric renderers have separate coverage in `docs/SCENE_COVERAGE.json`.

**Companies** opens all 470 companies and 3,396 distinct problems from the pinned public company repository. Search locally, choose a source-labelled time window, filter by difficulty or animation availability, and inspect the verbatim source row. The app preserves all 2,350 CSV files and 36,347 rows in one compact, versioned JSON snapshot. It loads the company index when needed; the offline cache includes it. See [data provenance and refresh instructions](docs/COMPANY_DATA.md).

There are now **170 runnable problems and 581 algorithm approaches**: the original 150 plus the 20 previously missing problems shared by the most distinct companies. These include Longest Common Prefix, Decode String, Subarray Sum Equals K, Move Zeroes, Sort Colors, Asteroid Collision, Next Permutation, LFU Cache and more. Statements, source code, questions, custom inputs and saved examples use the same player.

The remaining **3,226 indexed problems are explicitly marked Not animated yet**. The dataset contains metadata, not solutions. **Next animations** ranks pending work by distinct company count, and lets contributors download a problem brief or the whole expansion plan. `docs/EXPANSION.json` records that queue. A catalog entry, narrative profile and implemented semantic renderer are different milestones; none is reported as a working algorithm without a reviewed runner.

On a supported problem page, the extension opens a matching runnable lesson. Indexed problems that are still pending open the expansion search with that slug. It never executes downloaded code or requires an AI API.

## Save and share

- Give an example a name and choose **Save lesson**. Reopening it regenerates steps from the bundled algorithm, without an AI call or network lookup.
- Questionnaire responses and notes are stored on the device. **Reviewed by you** is self-reported review, not an assertion of mastery.
- **Saved lessons → Export backup** creates a portable JSON backup of saved scenarios, notes, questionnaire responses, progress and repository settings.
- **Saved lessons → Import file** accepts backups or passive community contributions. Imports validate before saving; imported scenarios get new IDs and existing progress is preserved. Files contain data only; executable code is never imported.
- **Contribute → Export saved examples** produces a contribution file containing your saved inputs, notes and responses. Review it before sharing.
- Enter the GitHub URL of your own published repository in **Contribute** to enable its issue link. This starter has no fictional upstream URL or automatic uploads.

Device storage can be cleared, evicted or lost with a browser profile. Keep exported backups. The website works offline after its first successful complete service-worker cache; the **Offline ready** badge confirms this. Every released extension includes the whole curriculum and works offline immediately.

## Build the website and extension

```sh
npm run check
npm test
npm run build
npm run verify:release
python scripts/zip_release.py
```

- `dist/web/`: deploy this directory to a static host.
- `dist/extension/`: complete unpacked Manifest V3 extension.
- `dist/dsa-visual-lab-web.zip` and `dist/dsa-visual-lab-extension.zip`: distributable archives; `dist/dsa-visual-lab-source.zip` is the complete GitHub-ready source project.
- `integrity.json`: SHA-256 hashes for release verification.

In Edge, open `edge://extensions`; in Chrome, open `chrome://extensions`. Enable developer mode, choose **Load unpacked**, and select `dist/extension`. Pin the extension if useful. On a NeetCode or LeetCode problem page, click its toolbar action to open the matching bundled visualization. On other pages it opens the library. It uses only temporary `activeTab` permission, with no content-script scraping or access to logged-in submissions.

Browser-store publication is a separate manual step. Edge developer registration is free; Chrome Web Store registration has a one-time fee. The extension itself requires no hosting, API or paid service. This project has not been uploaded to a GitHub account, deployed, or submitted to an extension store automatically.

## Curriculum and coverage

The initial catalog is the 150 problems flagged `neetcode150` in NeetCode's public repository metadata. All 150 public solution pages were audited for numbered approach headings; only the headings, URLs, canonical problem slugs, and retrieval status are stored. Full editorial text and solution code are not scraped into this product. Learning explanations, pseudocode, questions and teaching runners are original project content.

Run `npm run check` to regenerate [the exact coverage ledger](docs/COVERAGE.md). **150 playable problems does not mean that every reference editorial variant has been implemented.** Local algorithm count, reference-heading matches and missing variants are reported separately. Some comparison approaches explicitly relax an original constraint (for example division in Product Except Self); their descriptions say so.

NeetCode's live page and public repository may group a few problems differently. This project's inventory follows the dated public metadata snapshot, and retains canonical NeetCode URLs from the page audit. This is an independent project, not affiliated with NeetCode or LeetCode. See [source attribution](THIRD_PARTY_NOTICES.md).

## Architecture

`catalog → bundled problem/approach → validated custom input → Worker execution → immutable trace → visual replay`

- `src/packs/`: reviewed algorithm runners, examples, original explanations, pseudocode, questions and known-answer tests.
- `src/trace.js`: input checks, immutable frames, bounded memory/step counts, stable input recipe keys.
- `src/worker.js`: execution off the UI thread; the application terminates runs after eight seconds.
- `src/render.js`: arrays/pointers, grids, binary trees and graphs, plus explicit variables.
- `src/scenes.js` and `scenes.css`: semantic problem scenes driven by recorded state.
- `src/company-model.js` and `src/company-ui.js`: lazy local company index, filtering and contribution briefs.
- `src/motion.js`: interruptible keyed motion using browser Web Animations and SVG geometry interpolation.
- `src/statements.js`: original task descriptions and examples paired with known-answer fixtures for every playable problem.
- `python/dsa_visual_lab/`: 170 runnable Python problem modules and all 581 approach implementations, with a CLI and standard-library helpers.
- `src/python-code.js` and `data/python-solutions.json`: safely highlighted Python source plus complete standalone downloads. `scripts/generate_python_sources.py` builds dependency-complete snippets from the actual library functions.
- `src/code.js` and `src/source-index.js`: internal animation-runner source metadata used by developer verification.
- `src/storage.js`: IndexedDB persistence, labelled fallback storage, schema validation and portable backups.
- `src/app.js`: local search, playback, input editors, notes and contribution export.
- `background.js` and `manifest.json`: browser toolbar action and narrow extension permissions.
- `data/source-audit.json`: source-heading inventory; `docs/COVERAGE.*`: derived implementation coverage.

No executable community code is fetched at runtime. A new algorithm is reviewed and shipped in a new release; passive scenarios can be exchanged immediately. This also avoids Chrome Manifest V3's restrictions on remote executable logic, including logic disguised as JSON.

## Verification and contributing

Tests include algorithm fixtures, independent randomized/differential comparisons, invalid inputs, immutable snapshots, production-engine execution, import validation and extension URL routing. Passing tests do not replace independent algorithm or teaching review. The UI uses original pseudocode rather than claiming to trace arbitrary pasted Python/JavaScript code.

See [CONTRIBUTING.md](CONTRIBUTING.md), [the detailed implementation plan and hosting costs](docs/IMPLEMENTATION_PLAN.md), and [the storage design](docs/STORAGE.md). Optional AI authoring, account sync and arbitrary-code tracing are future enhancements; the MVP deliberately has no AI dependency.

The earlier version0.2 release passed921 automated tests and representative browser checks, including reload/execution/code display/saving with the preview server stopped. The current version0.4 passed999 application tests and24 Python test groups; its downloaded Python file and full offline workflow were checked in the browser. Details are recorded in docs/VALIDATION.md. See [validation evidence and practical limits](docs/VALIDATION.md) and [design/motion decisions and agent research](docs/DESIGN_AND_MOTION.md).

To re-audit reference headings (network access required):

```sh
npm run audit:sources
npm run check
```

The source auditor uses three concurrent requests with retries and records failures; it is a maintenance tool, not part of normal learning or retrieval.

## License

Project code and original educational content: MIT. NeetCode catalog metadata retains its upstream MIT attribution. Company metadata is separately attributed and is not relicensed by this project; the pinned source snapshot contains no root license file. Full linked NeetCode editorials remain on their original site and are not licensed by this project's MIT license.
