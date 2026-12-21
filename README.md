# DSA Visual Lab

## Projects

Start the [chat application](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-build-hld-chat1) with one online recipient. Press **Run Python** and **Play**, then **Disconnect Jo**. The first seven stages introduce direct delivery, reconnecting with an inbox cursor, retry deduplication, queue workers, room fan-out, log sharding and hot rooms. Each of the twelve stages has a practice question. Switch between **LLD** and **HLD** to see the classes and service path change.

Stages 8–12 focus on one ordered conversation. Press **Try failure** and use the arrows beside **Inspect** to compare the same checkpoint across seconds. The highlighted lines and state panels follow the Python run.

| Lesson | Experiment |
| --- | --- |
| [8 · WebSocket sessions](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-build-hld-chat8) | Drop Jo’s connection at second 3. Step to second 5, then advance one request step to see 30 frames drain. |
| [9 · Replicated storage](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-build-hld-chat9) | Compare one and two unavailable copies out of three. Inspect replica positions when the offline copy returns. This is a majority-write model with instantaneous catch-up. |
| [10 · Online presence](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-build-hld-chat10) | Shorten the lease below the heartbeat interval and compare the socket with the directory. |
| [11 · Read receipts](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-build-hld-chat11) | Send an older read position after a newer one. Enable maximum-based merging to preserve progress. |
| [12 · End-to-end encryption](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-build-hld-chat12) | Delay key synchronization and inspect the sealed backlog. In **Try real browser encryption**, send a sample through the in-page relay. |

The Python exercise models key versions and counts. The separate browser example uses [Web Crypto key derivation](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey) and [AES-GCM](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams) on actual bytes. Both endpoints run in one page, use fresh session keys and trust the supplied public keys directly. Use sample messages only. The demonstration omits identity verification, multi-device key management and production session protocols.

#### Optional local WebSocket relay

The published site and offline app need no server for these lessons. For a real [WebSocket](https://www.rfc-editor.org/rfc/rfc6455.html) exchange on the same computer, run `npm start` in the project root. In a second terminal, use a Python environment with the optional [websockets package](https://websockets.readthedocs.io/en/stable/reference/asyncio/server.html). The example was tested with version 15.0.1.

```sh
python -m pip install "websockets==15.0.1"
python scripts/chat_relay.py
```

Open [local stage 12](http://127.0.0.1:4173/design.html#shop-build-hld-chat12), expand **Try real browser encryption** and press **Send via local WebSockets**. Stage 8 uses a fixed unencrypted sample. The relay binds to loopback port 4189 and accepts only the preview origin. If you change the preview port, use the same `DSA_PORT` in both terminals. Each sample opens two sockets, transfers one binary message and closes both connections. Stop both commands with Ctrl+C.

The chat lab simulates up to one million sends in ten one-second batches. Select a load, toggle **Burst**, or edit an individual component. **First issue** shows the failing step. A suggested fix reruns the scenario from the beginning and compares that step. Tap a bar to jump to the end of a second. In stage 2, compare second 3 with second 4 to see the unread backlog drain.

**Edit Python** opens a separate local draft for the current stage. **Use diagram code** imports the latest diagram into that draft. Keep the ten rows, counters and the same ordered sequence of uniquely named checkpoints each second, using zero counts when idle. **Run draft** redraws the path from those checkpoints and classes observed in execution. Switch back with **Edit diagram**. Simulated logs and queues hold counts in memory for a run. There are no real network connections, guaranteed storage or live users.

Open the [store diagram editor](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-build-hld-12) from Projects or **Edit diagram** at any store stage. Run the original, select Inventory and press **+ Add component**. Rename the class to FraudCheck in LLD. At default load, its single 100/s instance rejects half the checkouts. Try two instances and press **First issue** to see where the backlog moves. Click **Connect** and tap another input to move the component. The LLD cards group classes by execution step and HLD shows service capacity.

Each diagram has a fixed lesson route with up to eight custom components. A capacity gate or percentage filter can sit inline on supported steps. A side copy can listen at any step without blocking the main flow. Select Disconnected to keep a class without calling it. Generated Python is saved as a design locally on this device, separately by project and stage. Download it or follow **Python workshop** and choose **Load diagram Python** to edit a copy. Free-form Python runs have their own live diagrams and do not change the saved design.

Two smaller simulations use the same editor and local runtime. Explore cache misses in the [URL shortener](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-build-hld-links) and burst traffic with a worker pool in [Notification delivery](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-build-hld-mail). Each includes a practice question. These are ten one-second batches of traffic with deterministic service limits.

**Run Python** rebuilds the live LLD and HLD diagrams from your stage program. The editor, request flow and both diagram tabs share the selected second, checkpoint and line. Choose **Start** then **Play** to replay from the first visit, or tap a highlighted fault. Select a class to jump to a recorded call. **Show original lesson** switches back to the reference model. An edit clears the outdated run. Drafts survive reloads, and running again restores the live diagrams.

The LLD view reads top-level class definitions, fields, methods, references and observed calls. The HLD view draws recorded checkpoints for each second. It uses the standard store branches and otherwise follows execution order. Add `emit("audit", paid, paid, via="provider")` after the provider checkpoint to draw an extra branch. Give each step a short unique name and use an earlier checkpoint for `via`. A Python exception shows the interrupted step using the next literal checkpoint in the loop when available. Syntax errors have no request trace.

Open the [Python workshop](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-code-12) on a phone or desktop. **Edit & run Python** is available at all 12 stages. Change Python settings or method bodies, then press **Run Python**. Tap a request, select a second or switch **By request** to **By line** to see calls and local values. **Find in editor** selects the exact line. Drafts stay on this device, separately for each stage.

Try **Crash on commit** in [stage 6](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-code-6). Run the draft, examine the transaction and use **Apply & run**. Compare the payment count with the previous run. In stage 12 try reducing `WORKERS` to one. What happens to the queue if you raise it to five? Fix suggestions assume the original capacity rules. Check the new trace if you change those formulas.

The editor runs bundled CPython inside a fresh WebAssembly worker. It adds about 4.7 MB to the offline app and uses no server or API. The runner calls `simulate()` once. Keep the ten returned rows, counter names and `emit` checkpoints for replay. Use `print` inside the function for console output. The simulation groups requests into one-second batches. Guest memory is capped at 64 MiB, execution at 12 seconds and tracing at 4,500 events. The guest has a read-only Python library, no network, no host filesystem and no package installation. Save a copy before replacing a draft. See [runtime credits](THIRD_PARTY_NOTICES.md).

Every store stage has its own runnable Python 3.10+ model. Select a class in **LLD classes** to inspect its definition or a component in **HLD architecture** to see its request handler. **Changes since stage…** lists changes to the settings, classes and call sites. **Full code** opens that stage’s source. **Save .py** includes the current inputs, so you can run the downloaded file locally with `python store_stage_12.py` for stage 12.

In **Request flow**, tap **Play flow** or step by line to watch the Python statements and the resulting variable values. The ten-second overview shows a representative second beside the code. Pick a particular second to synchronize all counts. Select **Workers** on the default workload and raise the worker count to five. Compare the Python setting and peak queue, then try a burst. For an architectural change, limit origin reads in stage 7 and try the stage 8 cache.

The original Request flow and diagram views use a bundled JavaScript model. The editor replays your actual Python run separately. Tests run the generated programs under CPython and compare statement order, displayed locals, per-component counts and per-second outcomes. The numbered stage downloads are batch simulations. The separate launch-report download collects the 12 coding exercises.

Play the store’s [class diagrams](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-lld-1) and [logical architecture](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-hld-1) through all 12 stages. Green marks additions and changes. Tap a component to inspect it. In [Request flow](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-flow), try 10,000 steady visits, then switch to **All at once**. Select a second or a component, step through the calls, and apply the suggested capacity change. What fails next? **Follow 1 buyer** sets one visit and 100% checkout share.

Traffic controls persist while the page is open and are separate from the lesson inputs. A ten-second deterministic model tracks visits, rejected requests, stock declines, receipts and outstanding label jobs. The rates are teaching assumptions. A stage comparison shares the same traffic and starts with fresh inventory.

[Build an online store](https://harshit-kothari.github.io/dsa-visual-lab/design.html#projects). Start with a notebook’s price, design a cart and checkout, then test stock races, cache load, queues, sharding, outages and bandwidth costs. The 12 stages share editable inputs. Change a price, revisit the cart, and follow a purchase through the [launch report](https://harshit-kothari.github.io/dsa-visual-lab/design.html#shop-launch). Try a crash just before commit. Which writes survive?

Each stage has five animated steps and a Python expression to complete. Guided checks compare the three supported expressions with bundled models tested against Python. Your drafts and progress stay on this device. Download `my_shop.py` to edit the complete simulation, fill unfinished placeholders and run `python my_shop.py` with Python 3.10+. The reference download includes the solutions and executable tests. All payments and production loads are simulated.

## Design Lab

Choose [Low-Level Design](https://harshit-kothari.github.io/dsa-visual-lab/design.html#lld) or [High-Level Design](https://harshit-kothari.github.io/dsa-visual-lab/design.html#hld) from the home page on desktop or mobile. The [study plan](docs/SYSTEM_DESIGN_PLAN.md) covers 52 object design lessons with tested Python examples and 76 architecture lessons. Each has a five-step interactive diagram. Choose **Custom input** to type a value and replay all five steps. **Compare designs** shows the failure and the fix for the same input. **Save input** keeps one setup per lesson in this browser. Switch to Sequence to see which participant makes each call.

Try [LLD practice](https://harshit-kothari.github.io/dsa-visual-lab/design.html#practice-lld) or [HLD practice](https://harshit-kothari.github.io/dsa-visual-lab/design.html#practice-hld) for 128 new situations with hints and worked checks. Your drafts, solved problems and review marks stay in this browser. Lessons and search work locally. Optional references open separately.

Run `node scripts/design_single.mjs` to make `dist/Design-Lab.html`. Open that single file directly in a browser or copy it to another device. It needs no server for playback. External references require a connection. Local review marks are separate from the algorithm backup. The [implementation roadmap](docs/SYSTEM_DESIGN_PLAN.md#product-roadmap) describes future Excalidraw and critique tools.

[Open the app](https://harshit-kothari.github.io/dsa-visual-lab/) · [GitHub repository](https://github.com/Harshit-kothari/dsa-visual-lab) · [Automated checks](https://github.com/Harshit-kothari/dsa-visual-lab/actions)

See how algorithms solve a problem, one decision at a time. A free, offline-first learning app and Edge/Chrome extension with custom inputs, alternative solutions, reusable saved lessons, and questionnaires.

No API key, AI service, account, database server, npm package installation, or subscription is required. Every animation comes from a real bundled algorithm executing the current input. Teaching inputs are deliberately bounded so exhaustive approaches stay inspectable.

## Start learning

Open [DSA Visual Lab](https://harshit-kothari.github.io/dsa-visual-lab/) on a phone or computer from any network. Try [Two Sum](https://harshit-kothari.github.io/dsa-visual-lab/?problem=two-sum) or [Trapping Rain Water](https://harshit-kothari.github.io/dsa-visual-lab/?problem=trapping-rain-water). Wait for **Offline ready** before disconnecting. Bookmark the page or add it to the home screen. The public website, local preview and extension each use their own browser storage. Move saved work between them with a backup.

**175 interactive problems · 592 Python solutions · 525 practice questions · 346 worked examples**

Start with **NeetCode 150**. Each lesson opens with the problem, a breakdown of its input and output, and a first idea. Follow 391 guided stages across the curriculum or explore all 542 Python approaches in the selector. Each problem includes a replayable edge case, a related pattern and three practice questions.

- [Get the Edge or Chrome extension](https://github.com/Harshit-kothari/dsa-visual-lab/releases/latest/download/dsa-visual-lab-extension.zip). Extract the ZIP, enable developer mode on the browser’s extensions page, then choose **Load unpacked** and select the folder containing `manifest.json`.
- [Download the source or static website](https://github.com/Harshit-kothari/dsa-visual-lab/releases/latest). To work on the code, clone the repository or extract the source ZIP.

## Start locally

Install Node.js 20+ and Python 3.10+ for development. Start the desktop preview from the project folder.

```sh
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). No `npm install` is necessary: this project uses Node and browser standard libraries only. Keep the terminal running while using the local website. The extension does not need the local server.

## On a phone over the same Wi-Fi

Connect the computer and phone to the same trusted home network. Run the following in the project folder on the computer.

```sh
npm run phone
```

Open the **exact HTTP link printed in the terminal** in the phone browser. Keep the computer awake and the command running. Press Ctrl+C to stop sharing. The default port is 4176. The link can change when the network assigns a new address. On your phone, `127.0.0.1` points back to the phone.

The server accepts read-only requests from the same private subnet for files in the built site. Anyone on that subnet can open the site. It uses plain HTTP and makes no firewall changes. If it times out, check that both devices can reach each other, that neither uses an isolated guest network, and that your firewall permits Node on your trusted private network. If several adapters qualify, set `DSA_LAN_IP` to the computer’s Wi-Fi IPv4 address before running the command.

Phone sessions use separate local storage. Use **Saved → Export backup** and **Import file** to transfer lessons. Keep the server available for loading lessons over Wi-Fi. Service-worker offline caching needs HTTPS or a browser-trusted local origin such as localhost.

## How to study a problem

Open **Browse problems** or press `/`. The list starts with **NeetCode 150** in curriculum order. Use **All lessons** to include the 25 existing company additions. Press Enter to open the first match.

1. Read **Problem** and predict the answer. Play the example or choose **Start solving**. The first idea explains the direct solution and its limits. Some exhaustive ideas are thought experiments. Playback starts with the simplest included approach and moves toward a more efficient method or an explicit tradeoff.
2. In **Visualize**, expand **Custom input**, edit the fields or JSON and choose **Visualize input**. Play, use the arrow keys or drag the timeline. **Live logic** highlights the current pseudocode step. **All variables and step history** lets you jump to the next occurrence of a decision.
3. Move to the next approach with the same input. Try **Play edge case** and then **Restore my input**. Compare time and space under **How the approaches scale**. The slider appears on 52 lessons where the cost expressions can be compared without guessing extra dimensions. The bars show relative growth from size four.
4. Open **Python** for the selected solution. **Copy Python** and **Download .py** include imports, helpers and `solve(input_data)`. Browsers without clipboard access offer manual selection.
5. Answer the questions in **Practice** and compare your reasoning with each explanation. Save an example with your notes and answers for later.

The player follows values, pointers, grid cells, tree nodes and edges as the algorithm runs. It respects reduced motion settings. The final result appears at the end of the trace.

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

All 150 NeetCode lessons and 25 additional company lessons have custom scenes. In Trapping Rain Water, a dry cross-section fills one verified column or basin at a time. In LFU Cache, keys climb floors as they are used. Older keys on a tied floor leave first. Use **Show story** to return from the detailed trace without recomputing the example.

The newest five lessons add 11 Python approaches. Counts combine the five historical windows and count each company once per problem.

| Lesson | Companies | What to watch |
| --- | ---: | --- |
| Longest Valid Parentheses | 25 | Arches connect pairs and a highlighted strip keeps the longest valid span. |
| Maximal Square | 25 | The smallest of three neighboring squares limits a growing tile mosaic. |
| Reverse Words in a String | 25 | Train cars change order while each word keeps its letters. |
| Rotate Array | 25 | Follow equal values by their original seats as passengers move around a wheel. |
| Maximum Profit in Job Scheduling | 23 | Compare the profit from taking or skipping each job on a calendar. |

**Companies** opens a snapshot of 470 companies and 3,396 distinct problems. Filter by company, source time window, difficulty and animation availability. The app preserves 36,347 data rows from 2,350 CSVs in a compact local index. The full index loads on demand and is included in the offline cache. See [the data source and refresh instructions](docs/COMPANY_DATA.md).

The remaining **3,221 problems** have searchable metadata and are marked **Not animated yet**. **Next animations** ranks this work and lets contributors download a brief or the entire [expansion plan](docs/EXPANSION.json). The [scene list](docs/SCENE_COVERAGE.json) tracks actual renderers separately.

On a supported problem page, the extension opens a matching runnable lesson. Indexed problems that are still pending open the expansion search with that slug. It never executes downloaded code or requires an AI API.

## Save and share

- Give an example a name and choose **Save lesson**. Reopening it regenerates steps from the bundled algorithm, without an AI call or network lookup.
- Questionnaire responses and notes are stored on the device. **Reviewed by you** is self-reported review, not an assertion of mastery.
- **Saved lessons → Export backup** creates a portable JSON backup of saved scenarios, notes, questionnaire responses, progress and repository settings.
- **Saved lessons → Import file** accepts backups or passive community contributions. Imports validate before saving; imported scenarios get new IDs and existing progress is preserved. Files contain data only; executable code is never imported.
- **Contribute → Export saved examples** produces a contribution file containing your saved inputs, notes and responses. Review it before sharing.
- **Contribute** opens an issue link for this project’s public GitHub repository. You can enter your fork’s URL instead. Saved examples and notes are exported for you to review and attach; nothing is uploaded automatically.

Device storage can be cleared, evicted or lost with a browser profile. Keep exported backups. The website works offline after its first successful complete service-worker cache; the **Offline ready** badge confirms this. Every released extension includes the whole curriculum and works offline immediately.

## Build the website and extension

```sh
npm run check
npm test
npm run test:python
npm run build
npm run verify:release
python scripts/zip_release.py
```

- `dist/web/`: deploy this directory to a static host.
- `dist/extension/`: complete unpacked Manifest V3 extension.
- `dist/dsa-visual-lab-web.zip` and `dist/dsa-visual-lab-extension.zip`: distributable archives; `dist/dsa-visual-lab-source.zip` is the complete GitHub-ready source project.
- `integrity.json`: SHA-256 hashes for release verification.

In Edge, open `edge://extensions`; in Chrome, open `chrome://extensions`. Enable developer mode, choose **Load unpacked**, and select `dist/extension`. Pin the extension if useful. On a NeetCode or LeetCode problem page, click its toolbar action to open the matching bundled visualization. On other pages it opens the library. It uses only temporary `activeTab` permission, with no content-script scraping or access to logged-in submissions.

The extension works without a server. The ZIP is distributed through GitHub Releases. To update the public website after a release, run **Publish static learning app** on the main branch in GitHub Actions. The workflow checks the curriculum, builds the site and deploys only `dist/web`.

## Curriculum and coverage

The initial catalog is the 150 problems flagged `neetcode150` in NeetCode's public repository metadata. All 150 public solution pages were audited for numbered approach headings; only the headings, URLs, canonical problem slugs, and retrieval status are stored. Full editorial text and solution code are not scraped into this product. Learning explanations, pseudocode, questions and teaching runners are original project content.

Run `npm run check` to regenerate [the coverage ledger](docs/COVERAGE.md). The 150 core problems have 542 implementations mapping all 519 audited approach headings. A heading match establishes which variant the lesson covers. Independent algorithm review is still useful. Teaching variants that relax a constraint, such as division in Product Except Self, explain the tradeoff.

NeetCode's live page and public repository may group a few problems differently. This project's inventory follows the dated public metadata snapshot, and retains canonical NeetCode URLs from the page audit. This is an independent project, not affiliated with NeetCode or LeetCode. See [source attribution](THIRD_PARTY_NOTICES.md).

## Architecture

`catalog → bundled problem/approach → validated custom input → Worker execution → immutable trace → visual replay`

- `src/packs/`: reviewed algorithm runners, examples, original explanations, pseudocode, questions and known-answer tests.
- `src/trace.js`: input checks, immutable frames, bounded memory/step counts, stable input recipe keys.
- `src/worker.js`: execution off the UI thread; the application terminates runs after eight seconds.
- `src/render.js`: arrays/pointers, grids, binary trees and graphs, plus explicit variables.
- `src/scenes.js` and `scenes.css`: semantic problem scenes driven by recorded state.
- `src/paths-*.js`, `src/learning.js` and `src/lesson-ui.js` define the teaching sequence, decision history, growth comparisons and links between patterns.
- `src/company-model.js` and `src/company-ui.js`: lazy local company index, filtering and contribution briefs.
- `src/motion.js`: interruptible keyed motion using browser Web Animations and SVG geometry interpolation.
- `src/statements.js`: original task descriptions and examples paired with known-answer fixtures for every playable problem.
- `python/dsa_visual_lab/`: 592 Python approaches for 175 runnable problems, with a CLI and standard-library helpers.
- `src/python-code.js` and `data/python-solutions.json`: safely highlighted Python source plus complete standalone downloads. `scripts/generate_python_sources.py` builds dependency-complete snippets from the actual library functions.
- `src/code.js` and `src/source-index.js`: internal animation-runner source metadata used by developer verification.
- `src/storage.js`: IndexedDB persistence, labelled fallback storage, schema validation and portable backups.
- `src/app.js`: local search, playback, input editors, notes and contribution export.
- `background.js` and `manifest.json`: browser toolbar action and narrow extension permissions.
- `data/source-audit.json`: source-heading inventory; `docs/COVERAGE.*`: derived implementation coverage.

No executable community code is fetched at runtime. A new algorithm is reviewed and shipped in a new release; passive scenarios can be exchanged immediately. This also avoids Chrome Manifest V3's restrictions on remote executable logic, including logic disguised as JSON.

## Verification and contributing

Tests include algorithm fixtures, independent randomized/differential comparisons, invalid inputs, immutable snapshots, production-engine execution, import validation and extension URL routing. Passing tests do not replace independent algorithm or teaching review. The player highlights original pseudocode for the selected approach.

See [CONTRIBUTING.md](CONTRIBUTING.md), [the detailed implementation plan and hosting costs](docs/IMPLEMENTATION_PLAN.md), and [the storage design](docs/STORAGE.md). Optional AI authoring, account sync and arbitrary-code tracing are future enhancements; the MVP deliberately has no AI dependency.

See [validation evidence and practical limits](docs/VALIDATION.md) and [design and motion decisions](docs/DESIGN_AND_MOTION.md) for release checks and scope.

To re-audit reference headings (network access required):

```sh
npm run audit:sources
npm run check
```

The source auditor uses three concurrent requests with retries and records failures; it is a maintenance tool, not part of normal learning or retrieval.

## License

Project code and original educational content: MIT. NeetCode catalog metadata retains its upstream MIT attribution. Company metadata is separately attributed and is not relicensed by this project; the pinned source snapshot contains no root license file. Full linked NeetCode editorials remain on their original site and are not licensed by this project's MIT license.
