# Focused learning interface and motion

Updated16 December2026 for version0.2.

## Layout

One central player replaces the simultaneous input/code/questionnaire card stack. The curriculum lives in a searchable dialog. Problem, Visualize, Code and Practice are separate keyboard-accessible tabs. Custom inputs, detailed pseudocode/state and saved-example naming are disclosures. Full problem descriptions are original project content, with296 fixture-paired examples and explicit notes about lab extensions and small teaching limits.

The Code view exposes the actual instrumented JavaScript entry function before factory wrappers. Calls delegated to named helpers link to expandable exact helper definitions with module provenance. Formatting changes whitespace only; tests compare significant tokens and parse every function/helper. No displayed code is evaluated.

## Motion contract

- Stable keys identify cells, pointer labels, matrix coordinates and graph/tree nodes. Sorting uses value/occurrence identity where original IDs are unavailable; fixed DP cells retain coordinate identity.
- FLIP motion travels from the previous screen position to the new one. Parent movement is subtracted for nested actors so pointer labels do not translate twice.
- Pointer movement, node movement, changed values and new edges have distinct timings, capped below the automatic playback interval.
- SVG labels share node geometry timing so they stay attached while nodes move. Window bands interpolate their size as well as position; reordered bars share the identity of their parent value cell.
- Native Web Animations handles transforms/opacity. SVG numeric geometry uses requestAnimationFrame and the same easing curve. New edges draw by stroke length. Rapid stepping cancels prior jobs.
- The whole canvas never fades on every step. Resizing and scrubbing update immediately. Reduced-motion preference removes nonessential movement.
- Nodes and arrows reflect real runner state. Interpolation is presentation only; it must not produce a fictional intermediate answer or add execution frames.

## Problem-appropriate scenes

Arrays show named moving pointers; sliding windows and binary-search ranges shade their current interval. Two Sum exposes its actual seen-value map and complement equation. Height/price problems use bar profiles. Linked lists use spatial node rows, directed next arrows and null tails. Trees use levels; tries use prefix depth; numeric heap arrays use complete-tree layouts. Grids and DP tables show row/column coordinates and emphasize updated cells. Relevant scalar state remains visible without opening the full inspector.

This is a set of reusable scene families across150 problems and542 algorithms, not a claim of150 individually storyboarded videos. Trace correctness and animation craft both need continued independent review.

## Design/animation agent research

The following public resources were inspected for relevant workflows. They are optional development guidance, not runtime services or installed dependencies, and their popularity is not a guarantee of output quality:

- Anthropic frontend-design guidance: https://github.com/anthropics/skills/tree/main/skills/frontend-design — deliberate visual hierarchy, typography, reduced repetitive chrome.
- Emil Kowalski's design and animation skills: https://github.com/emilkowalski/skills — animation review, appropriate motion, interruption, performance and reduced-motion principles.
- Agency Agents: https://github.com/msitarzewski/agency-agents — role-oriented design and engineering agent profiles.

Separate task agents in this project handled motion implementation, original problem content and readable source code. External prompts were not installed or treated as authority to execute software.

Browser implementation references: https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API and https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion . No motion library, CDN, inference service or API key is required.
