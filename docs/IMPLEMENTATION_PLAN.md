# DSA Visual Lab — implementation plan

Prepared 16 December 2026. This is a runnable application and browser-extension project, independent of the existing interview coaching files.

## Product contract

Teach how alternative algorithms solve a problem. A visualization must be computed from the learner's current input by an actual bundled runner, with named state, decisions, and intermediate steps. It is not a recording, an animation of the NeetCode website, or a generated sequence that merely looks plausible. No account, inference endpoint, subscription, or live NeetCode connection is required for execution.

Initial curriculum: the 150 entries flagged neetcode150 in NeetCode's public MIT-licensed repository metadata. Keep a dated source audit and explicit approach coverage. The current hosted curriculum and repository can categorize a problem differently; preserve source provenance rather than silently merging lists. Read publicly available reference pages to identify approaches; author teaching content and instrumented implementations independently. Link to NeetCode for the full original statements/editorials.

## Architecture and decisions

Use native ES modules, semantic HTML, CSS, and a small Node HTTP/build tool with no third-party runtime or build dependencies. This reduces setup, bundle size, review complexity, and the opportunity for extension remote-code violations. React/TypeScript can be introduced when UI complexity justifies a build pipeline, rather than becoming a prerequisite for the first working release.

The same assets run as a website, local program, and full-page Manifest V3 extension. The extension's action reads the current tab URL under activeTab and opens its bundled application at the corresponding problem. It never scrapes accounts, reads submissions, injects code into NeetCode, or calls an AI service.

### Execution

Problem pack → validated JSON input → bundled algorithm in a dedicated Worker → immutable event frames and actual answer → specialized visual panels → replay. The Worker keeps execution off the UI thread and can be terminated on timeout. It is a responsiveness boundary; imported arbitrary code is not supported.

Frames include a pseudocode line, decision message, arrays, named pointers, variables, and optional matrix, level-order tree, or node-edge graph. Each emitted frame is cloned before the runner changes state. The player supports play/pause, next/previous, scrubber, speed, synchronized pseudocode and structured state. Large arrays/matrices and traces have explicit teaching limits. If a run hits a limit, it is reported as incomplete and cannot be presented as a completed algorithm.

### Data and availability

1. Ship the entire catalog and all reviewed runner modules inside every release.
2. Build an in-memory Map for problem and approach lookups. Search 150 entries locally.
3. Store named reusable input scenarios, approach IDs/versions, notes, questionnaire answers and progress in IndexedDB. Fall back to clearly labelled device-local storage when IndexedDB is unavailable.
4. Export a portable JSON backup. Imports validate size, schema, known problem/approach IDs and plain data; never eval, interpret remote commands, or import executable modules.
5. Bundle content in the extension for offline availability immediately. The website caches a complete release through a service worker; offline readiness appears only after cache success. Browser data can be cleared or evicted, so provide backup and request persistent storage where supported; do not promise absolute permanence.
6. A generated integrity manifest records SHA-256 for release files. Website/extension updates deliver reviewed code; the MVP has no background remote catalog/code updater. A future passive catalog updater must verify integrity, retain a last-known-good version, and keep runnable logic packaged.

## Implementation milestones and acceptance

### 1. Source inventory

Import exactly 150 stable entries and their categories, difficulty, question/solution references and video URLs. Audit every solution page, recording HTTP status, canonical NeetCode problem slug and numbered approach headings. Keep failures and retries visible. Do not redistribute the complete scraped HTML or editorial prose. Acceptance: unique 150 IDs; dated audit rows for every entry, with source failures counted.

### 2. Execution and trace contract

Add schema checks, bounded serialization, immutable frame capture, capped traces and time-limited Workers. Each approach returns the computed answer; narration explains each emitted transition. Acceptance: tests demonstrate custom inputs change outputs/frames, frame mutations cannot rewrite history, invalid inputs are readable errors, incomplete runs are not labelled successful.

### 3. Curriculum packs

Split authorship across foundations (arrays, pointers, windows, stack, binary search, lists), structures (trees, tries, heaps, backtracking, graphs), and optimization (DP, greedy, intervals, geometry, bits). For each problem author summary, default input, alternative algorithms, idea, complexity, original pseudocode, tests and problem-specific questions. Acceptance: coverage report derives from real exported runner functions, not catalog membership. Each supported approach must pass known-answer fixtures; use differential/property checks for core patterns. Source headings not implemented remain explicitly outside verified approach coverage.

### 4. Learning workspace

Search and category navigation; approach selector; JSON input plus generated convenient field editors; input presets; algorithm-specific visual state; named pointer markers; chronological narration; synchronized pseudocode; output; time/space; source references. Support keyboard controls and narrow screens. Acceptance: learner can enter a new Two Sum example, compare brute force and hash-based approaches, inspect complement lookup order and replay backward.

### 5. Saving and questionnaire

Save a reusable scenario with name, input, approach, notes and question answers. Reopening reruns the packaged algorithm locally, so no model tokens or network requests are needed. Export/import complete backups. Questions cover prediction, invariant, edge cases, complexity and approach tradeoffs; answer reveals are separate from the learner's own responses. Acceptance: persistence survives reload; scenario exports round-trip; malformed imports cannot overwrite the library or execute code.

### 6. Community contributions

Two contribution tracks: passive scenario/quiz packs can be exported and imported immediately; new executable algorithms require a repository pull request, review and a new application/extension release. Include a schema, contribution template, test commands and CI. Users enter their own GitHub repository URL in project settings for an issue link; no invented upstream repository. Acceptance: exported passive contribution validates, unknown algorithms are rejected, and a contributor can add an approach with tests using the guide.

### 7. Distribution

Node-based local serving; static web output; complete unpacked Edge/Chrome extension; optional ZIP made by standard Python library; GitHub Pages deployment workflow. No publication or store submission happens automatically. Acceptance: both distributions have every local import, correct relative asset paths, no CDN scripts or secrets, and a reproducible integrity manifest.

### 8. Validation

Run all known-answer fixtures for all real approaches, registry/catalog integrity, trace limit/immutability, persistence schema round-trip, extension URL routing, release integrity and HTTP smoke checks. Inspect actual UI interactions if browser tooling is available. Report what was tested and what was not; tests alone are not an independent proof of algorithm correctness or pedagogical quality.

### 9. Full editorial-variant parity

The first implementation may cover the whole problem list before every source editorial variant is implemented. Track these separately. Compare audited headings to packaged approaches, add missing materially distinct variants, validate complexity and deterministic traces, and review difficult structures visually. Do not label source parity complete from a 150/150 problem counter.

### 10. Later enhancements

Side panel; friendlier per-problem forms; independently reviewed Python pseudocode; richer heap/trie/list renderers; side-by-side synchronized comparison; reference videos as links; spaced repetition; automatic passive catalog updates; optional local AI assistant. Arbitrary-code tracing, model fine-tuning and mandatory cloud services remain separate projects.

## Free starting deployment and optional costs

Start with bundled content + IndexedDB + repository pull requests + a free static host. No live database is necessary for retrieving a small immutable curriculum. The executable extension works without hosting. Website offline use begins after its first successful complete cache.

| Choice | Starting price (USD) | What it would add | Recommendation |
| --- | --- | --- | --- |
| Bundled catalog/runners + device IndexedDB | $0 | Fast offline execution and private progress | MVP default |
| GitHub public repo + GitHub Pages | $0 within limits | Version history, community PRs, static website | First publishing target |
| Cloudflare static hosting | Free tier | Alternative static distribution | Optional mirror |
| Cloudflare Workers Paid | From $5/month plus usage | Moderation/submission API and server-side sync | Only when needed |
| Supabase Free | $0 within limits | Optional accounts and cross-device database | Not necessary for MVP; inactivity pausing affects availability |
| Supabase Pro | From $25/month plus usage | Managed database/account infrastructure | Later sync feature |
| Edge Add-ons registration | $0 | Public extension-store distribution | First store |
| Chrome Web Store registration | One-time fee | Public Chrome store distribution | Optional; verify fee at registration |

Pricing checked 16 December 2026, excludes taxes and usage add-ons. Sources: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits ; https://developers.cloudflare.com/workers/platform/pricing/ ; https://www.cloudflare.com/plans/developer-platform/ ; https://supabase.com/pricing ; https://supabase.com/kb/faqs/platform/free-postgres-for-side-projects ; https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/create-dev-account ; https://developer.chrome.com/docs/webstore/register . No free host guarantees unlimited usage or permanent availability. The offline release plus exportable backups removes hosting from the learning hot path.


## Version0.4 implementation addendum —17 December2026

The free release now has170 runnable problems,581 Python approach implementations, corresponding input-dependent browser traces,39 semantic scenes,170 narrative profiles and510 original questions. The full company snapshot has470 companies and3,396 problem entities, retaining all source rows and historical window labels. Python functions and independently bundled downloads use the standard library and pass the same production fixtures as the animation models. The source repository includes repeatable independent Python tests and a CLI.

Retrieval stays local: the compact company JSON is loaded on opening Companies; the Python source bundle is loaded on first opening Code. Both are included in the integrity-checked offline release and every extension package. Custom inputs regenerate execution; saved scenarios store inputs and teaching notes rather than repeated AI responses. No database host, inference API or paid account is needed.

Remaining animation work is ordered by distinct company membership, as requested. `docs/EXPANSION.json` is the reproducible queue of3,226 pending problems. Next shared problems include Longest Valid Parentheses, Maximal Square and Reverse Words in a String. Each new pack follows catalog metadata → original task/input contract → distinct Python solutions → traced animation models → problem-shaped scene → prediction/invariant/edge-case questions → fixture/property/source checks → reviewed release. Community briefs specify this work without accepting executable uploads.

Semantic scene coverage and executable coverage remain separate:131 existing lessons still use trace layouts with their own narrative identity; they can gain dedicated scenes without changing saved inputs. Prioritize the most shared company problems when adding runners, while improving high-value scene families and reusing verified motion primitives. Update every coverage ledger when shipping a batch.
