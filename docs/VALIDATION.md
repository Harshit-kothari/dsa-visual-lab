# Validation — version 0.5.0

Local build on 18 December 2026, release identifier `29753b1ee8e7fd1e`.

- All 1,101 application tests and 32 Python test groups passed. Each target passed 93 asset hash checks and local module import validation.
- All 150 NeetCode lessons have a first idea, a unique scene title and goal, an ordered route, an edge case with a known outcome and a related lesson. The routes contain 391 stages. All 542 Python approaches are selectable.
- Each core approach recorded an intermediate decision for the default and guided edge input. The 542 edge runs were checked in the browser model, Python registry and standalone downloads. Scene tests cover raw and composed frames including the guided inputs at a simulated width of 320 pixels.
- The full app retains 25 additional playable problems. All 175 lessons together include 592 Python solutions, 525 questions and 346 verified examples. Import verification retained 36,347 entries from 2,350 CSVs. The remaining 3,221 indexed company problems have metadata only.
- Browser checks during development included a phone-width rainwater run with heights `[4,0,1,0,3]`, total 8, a change of approach, edge playback and restoration of the custom heights. Two Sum showed the original indices, active comparison, Python download, practice questions and growth factors of 16× and 4× when increasing n from 4 to 16. Tested widths included 320, 360 and 390 pixels. Physical phone browsers and router firewall behavior were outside these checks.

## Limits

The player highlights recorded algorithm steps mapped to pseudocode. It does not trace a Python interpreter. Example sizes and recursion are bounded. The 52 growth sliders use relative complexity terms, not benchmarks. The other guided lessons give the actual time and space formulas, including extra input dimensions. Conceptual brute force baselines are distinguished from the runnable approaches in each progression. Saved work is per browser and origin. The Wi-Fi preview needs its host online.

# Historical validation — version 0.4

Completed17 December2026 (Asia/Calcutta). Earlier version0.2 evidence is retained below. The current release is311dd79d146e653b.

## Coverage and automated checks

- 999 application tests and24 persisted Python unittest groups passed, zero failures.
- All170 playable problems have581 real Python implementations under matching approach IDs. The Python library and all581 independently executable source snippets each pass2,267 default/fixture executions, using original task validators for nonunique answers.
- The Python source bundle is1,839,201 bytes. Every copied/downloaded solution includes its required imports, helpers and `solve(input_data)` entry point. A real downloaded Two Sum file executed independently and returned `[0,1]`.
- UTF-8 input and ASCII-safe JSON output are verified under a simulated Windows cp1252 console, including emoji. Naive recursive variants retain deterministic2,000-expansion teaching budgets; tests cover16 expensive inputs, budget reset and a successful memoized alternative.
- Both release directories passed all70 asset hashes and local module import checks.

- 170 runnable problems: the complete150-problem curriculum plus20 independently implemented company-priority lessons.
- 581 algorithms,510 original practice questions and336 examples paired with known-answer fixtures.
- 39 problem-specific semantic scenes, tested against real execution frames for every included approach and known-answer fixture. The remaining lessons use detailed trace layouts;170 narrative profiles supply original identities and prediction questions. Profiles are not counted as implemented renderers.
- Rainwater tests compare all four approaches against an independent per-column oracle on generated elevation maps. They check monotone fills, exact totals, stack basin layers, no premature survey fills and immutable snapshots.
- The20 new lessons have51 dedicated tests, including independent asteroid/LFU/calculator references, generated decodings, exhaustive small permutations,3,999 Roman numeral round trips and bounded trace sizes.
- Company import verification preserves470 companies,3,396 distinct problems,2,350 CSV files and36,347 rows; every original field round-trips. Synthetic importer checks cover quoted values, Unicode, extra columns, collisions, empty files, host validation and corruption.
- Company tests verify distinct-company ranking across windows, raw metrics, isolated source windows, status filters, pending deep links, accessibility announcements/focus and original profiles.
- Generated extension routing covers all170 playable problems. Unknown supported problem slugs open the pending catalog search.
- All519 audited NeetCode reference headings remain mapped across the original542 approaches. See COVERAGE.md, EXPANSION.json and SCENE_COVERAGE.json for separate ledgers.

## Browser observations

The built page was inspected in the browser. A custom rain pool `[3,0,1,0,3]` started dry, showed one proved unit during stack execution and finished with column depths `[0,3,2,3,0]`, total8. The company browser searched Amazon, filtered animated lessons and opened Longest Common Prefix with its original statement, verified examples and actual runner source. The pending search showed Longest Valid Parentheses explicitly unavailable with a contribution brief; it did not substitute another problem. No app console errors were observed.

The final built Code tab displays highlighted Python functions with collapsed supporting definitions and complete-copy/download controls. Every rainwater approach was checked with `[3,0,1,0,3]`; all four produced `[0,3,2,3,0]`, total8. A fresh pending-company URL opened the correct unavailable problem and its Browse dialog immediately contained150 curriculum rows.

With the preview server stopped, the final release reloaded, showed Python source, searched the full company index, opened Decode String, processed custom input `2[ab3[c]]` to `abcccabccc`, and saved a reusable lesson. Saved lessons displayed the authored company-problem title. Python source also opened for that new lesson offline. Navigating back to the classic rainwater example produced6 and retained Offline ready, with no console errors. The preview server was then restored.

The browser uses reviewed bundled JavaScript instrumentation for animation; Python solutions run through the local library/CLI or independently downloaded files. The app does not interpret arbitrary pasted Python.

## Practical limits

There are3,226 indexed company problems awaiting reviewed runners. Current geometric scene coverage is39/170, separate from narrative coverage. Passing tests and sampled browser checks do not independently certify all algorithms or establish frame-rate guarantees on every device. The website requires a successful complete cache before offline use; the packaged extension includes all runtime files. Store installation and physical-device testing remain separate. No GitHub remote publication or store submission was performed.

---

# Validation — version0.2

Completed16 December2026.

## Automated verification

- 921 tests passed, zero failures/skips.
- Exactly150 unique catalog problems have real bundled runners.
- 542 local algorithm implementations; all519 audited reference approach headings mapped.
- All150 public solution pages were successfully fetched for the dated heading inventory.
- All150 original task descriptions have field-specific input/output descriptions, with296 examples paired with their actual known-answer fixtures.
- Every runner source and all215 indexed helper definitions retain their significant tokens after formatting and parse as JavaScript. Displayed source is not executed by the app.
- Algorithm tests cover known answers, boundaries, precondition rejection, nonmutation and independent randomized/differential comparisons.
- Production-engine fixtures cover immutable trace capture, bounded execution, recipe keys and import/routing contracts.
- Motion tests cover persistent actor identity, pointer movement, expanding windows, node/edge timing, nested movement, interruption, reduced motion and measurement-free scrubbing.
- Mocked storage tests cover IndexedDB failures, local/session fallback, quota errors and deletion behavior.
- Both built distributions passed SHA-256 integrity verification for55 assets and local module import resolution.

## Browser observations

Checked the actual built website in the browser:

- Problem and Code tabs display original task descriptions, examples, formatted actual runner source and expandable helper definitions.
- Editing Two Sum input invalidated the previous trace; `[8,5,6,3]` with target9 computed `[2,3]`.
- One-pass Two Sum showed current pointer positions and the seen-value map.
- Problem search selected Reverse Linked List, and its iterative trace showed directed next links in a linear node layout.
- A longest-substring lesson displayed the current moving window and correct step narration.
- No app console errors were observed during these interactions.
- The complete release reached **Offline ready**.
- With the preview server deliberately stopped, the page reloaded, executed the longest-substring algorithm to result3, displayed its code and saved a reusable lesson. Navigating to Two Sum while offline preserved the saved-item count.
- The local preview server was restored after this test.

## Practical limits

This is a free MVP with reusable scene families, rather than150 bespoke narrated videos. Browser checks sampled representative scenes; they do not establish frame-rate guarantees on every device or independently certify every algorithm. Full physical mobile-device and store-installation testing remain follow-up work. The source implementation, tests, exact coverage ledger and input limits are included for review. No GitHub remote publication or extension-store submission was performed.
