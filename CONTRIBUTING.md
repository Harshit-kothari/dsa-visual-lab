# Contributing to DSA Visual Lab

## Share a useful example without writing code

1. Choose an existing problem and approach, enter a small custom input, and run it.
2. Add a name and optional notes/questionnaire responses; save the lesson.
3. Use Contribute → Export saved examples. Review your notes before sharing.
4. Attach the JSON file to an issue in the repository you are using, or submit it under `community/examples/` through a pull request.

Examples must refer to a bundled problem and approach. They are passive data: no scripts, HTML, prompts that instruct tools, executable command languages, secrets or API keys. The application validates imports and renders user content as text. An imported file cannot add a new runner or bypass review.

## Add or improve an algorithm

1. Read AGENTS.md and `docs/IMPLEMENTATION_PLAN.md`.
2. Add a pack or approach in the relevant `src/packs/` module and export it through the registry. Use a stable problem slug from `data/catalog.json` or `data/company-catalog.json` and an approach ID unique within that problem. For a new company problem, supply title, difficulty, category and a full original `statement` input/output contract. Start with the highest distinct-company count in `docs/EXPANSION.json`.
3. Write an original Python 3.10+ solution for every approach, together with its instrumented animation model, explanation, complexity analysis and pseudocode. Register Python functions under matching problem/approach IDs in `python/dsa_visual_lab/`. Use normal named functions and standard-library helpers so each solution can be bundled as a standalone `.py` download. Link to references; do not paste commercial editorial prose or copy a third-party implementation without its license and attribution.
4. Emit useful state transitions from real execution. Explain the decision, not only the action. Emit named arrays, pointers, grids, nodes or tree state as appropriate. Pseudocode line numbers are zero-based. Do not fabricate traces or label a generic storyboard as execution.
5. Add at least three problem-specific questions with answers: predict an update, explain an invariant, discuss an edge case or compare approaches. A questionnaire is a self-assessment, not an automatic mastery score.
6. Validate problem-specific preconditions and teaching limits. Exponential variants need particularly small caps. Keep caller input unchanged. State any relaxed original constraints explicitly.
7. Add known-answer and boundary fixtures to `pack.tests`. Use `check(actual,input)` only for genuinely nonunique valid outputs, with a meaningful independent validity test. Add differential/property checks where useful.
8. Set `sourceApproach` only when the implementation really matches that exact heading in `data/source-audit.json`. Missing variants stay visible in the coverage ledger. Friendly UI names can differ.
9. Run `npm run check`, `npm test`, `npm run test:python`, `npm run build`, `npm run verify:release` and inspect the relevant visualization at multiple input sizes. Source generation verifies Python coverage; tests run both the library and dependency-complete downloaded snippets against production fixtures and nonunique-answer validators. Mention limitations in the PR.

New executable algorithms ship in an application/extension release after review. Never add eval, `new Function`, remote script imports, downloaded executable JSON, credentials or a mandatory cloud service. A Worker alone does not safely sandbox arbitrary third-party code.

## Make a problem-shaped animation

Start with the goal, sample input and expected output. In `src/paths-*.js`, give the lesson a `baseline` that explains a direct attempt and its limits. Put a runnable brute force method first when available. Each entry in `stages` must name an existing approach ID, a short label and an insight that motivates the next change. Explain the pattern, what stays true, a common mistake and an edge case that exposes it. Add its independent expected result to `tests/edge-python.test.mjs`. Check **Live logic** at the decision where the answer becomes clear. Connect the lesson to a related pattern in `src/learning.js`.

For now, prioritize improving the NeetCode 150 lessons. The company queue remains available for future work.

Add its identity, focus, actor names and prediction question to the appropriate `data/*story-profiles.json` file. A narrative profile describes the teaching direction; it does not establish that a semantic renderer exists. Export scene definitions from a module in `src/` and register them in `src/scenes.js`. Import scoped CSS in `scenes.css`. See `src/scenes-company-words.js` and its tests for a working example. Every playable lesson must have a unique title and learning goal. Use actual recorded state and stable actor identities. Keep the detailed trace view available. Test every approach, including empty inputs and final states, since different algorithms emit different state shapes.

For incremental fills, visited territory or resolved answers, emit explicit semantic state from the algorithm. Never compute the final answer inside a renderer and reveal it before execution proves it. Rainwater's `frame.story` is the reference example: water levels grow only by proved column depths or bounded basin layers. Browser reduced-motion settings must produce immediate, correct states.

The company browser can export a passive contribution brief or the full expansion plan. These files specify work; importing them cannot add executable algorithms. Keep catalog membership, runnable algorithms, narrative profiles and semantic renderer coverage separate in reviews.

## Review checklist

- Correct answer and intermediate state on the current input.
- Honest complexity, including recursion stack and snapshots kept by the teaching player.
- Clear distinction between algorithm auxiliary space and the player's recorded trace storage.
- Meaningful differences between alternative methods.
- Accessible input/controls and readable state on a narrow screen.
- Portable passive scenarios; no silent network upload.
- Updated tests and honest coverage ledger.
