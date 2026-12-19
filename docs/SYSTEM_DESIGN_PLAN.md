# Learn low-level and high-level design visually

Open the [home page](https://harshit-kothari.github.io/dsa-visual-lab/) on a computer or phone. The two courses have separate tables of contents, search, review counts and resume links. Begin either one without completing the other. Progress stays in this browser on this device. The optional reference links open other sites and can require a subscription.

## Your first two sessions

1. **[Low-Level Design](https://harshit-kothari.github.io/dsa-visual-lab/design.html#lld).** Start with [two playlists](https://harshit-kothari.github.io/dsa-visual-lab/design.html#identity). Predict what the second playlist will contain. Track the arrows into memory, switch to the sequence diagram, then check the Python example. Try moving the list into the class body. Explain which assertion would fail.
2. **[High-Level Design](https://harshit-kothari.github.io/dsa-visual-lab/design.html#hld).** Start with [sending a message](https://harshit-kothari.github.io/dsa-visual-lab/design.html#request). Pause when the phone times out. Decide whether data was lost and what the phone can safely repeat. Redraw the sequence if two messages intentionally have the same text.

## How to study

Use five 45–60 minute sessions per week as a starting pace. Each section has four guided examples and a practical assignment. Do two sections a week if you can explain the failure and reproduce the fix without looking.

- On days 1 and 2, try two examples per day. Step through the problem, first attempt, limit, improvement and verification. An arrow between columns is a message. An arrow returning to its own column is a local change.
- On day 3, redraw from memory. Change one assumption. Write a test or redo the calculation. Open the suggested readings after your attempt.
- On day 4, implement or sketch the section assignment. Explain the alternative you rejected and what would make it preferable.
- On day 5, run a timed interview. Revisit missed questions next week. Mark a lesson reviewed when you can explain the relevant rule in your own words.

### Practice one decision at a time

Open **How to break this problem down** in a lesson. Define success, name the participants, sketch a simple version, find a counterexample, change one decision and verify the result. Use **Explore** to switch between inputs at the same step. Open **Custom input** and type within the displayed bounds. A change pauses playback at the current step. **Compare designs** shows steps 3 and 5 with the same values. Use **Original walkthrough** to review the original explanation. Switch to **Sequence** to trace the original calls.

Try [write skew](https://harshit-kothari.github.io/dsa-visual-lab/design.html#skew) with 7 operators and 7 leave requests. Check who stays after the fix. Then keep 7 operators and allow only 6 requests. Explain why that input hides the failure. For [LRU](https://harshit-kothari.github.io/dsa-visual-lab/design.html#lru), set capacity to 4 and read key 1. Predict which key goes next. Use **Save input** to keep one configuration per lesson in this browser. **Reset** removes it.

Choose [LLD practice](https://harshit-kothari.github.io/dsa-visual-lab/design.html#practice-lld) or [HLD practice](https://harshit-kothari.github.io/dsa-visual-lab/design.html#practice-hld) to tackle a different problem for every lesson. Put a test case or a calculation into your draft. Open the hint if stuck. Compare your solution with the worked check before marking it solved. You can revisit a draft or return directly to the lesson.

## Low-Level Design · 52 lessons

| Section | What to build or explain |
| --- | --- |
| 1. Python objects | Two playlists with independent state. Defend identity, encapsulation, composition and substitutability. |
| 2. Principles | Extend a rental quote, convert units, add receipt delivery and handle duplicate callbacks. |
| 3. Patterns | Copy a template, construct a valid export, publish via a facade and undo an edit. |
| 4. Creation and lifetime | Compare factories, related product families, singleton scope and the Bridge pattern. |
| 5. Sharing and wrapping | Wrap a price calculation, lazy-load photos, share map icons and stream a preview. |
| 6. Coordinating behavior | Coordinate widgets, protect an import workflow, audit mixed content and restore a drawing. |
| 7. Testable code | Represent an author and articles, enforce parcel states, inject a fake store and test the exact expiry boundary. |
| 8. Identity, ownership and transactions | Choose stable keys, freeze an invoice, isolate adapters and protect a multi-write transaction. |
| 9. Concurrency | [Reorder two increments](https://harshit-kothari.github.io/dsa-visual-lab/design.html#counter). Break a lock cycle, bound a queue and return a permit after a failure. |
| 10. Refactoring, testing and cancellation | Preserve a shipping threshold during refactoring, order rules, test state changes and cancel a preview safely. |
| 11. Applied cases | Allocate a parking space, recover a failed vending operation, schedule elevator stops and balance expenses. |
| 12. Stateful components | Evict the least recently used entry, lend library copies, validate rook movement and schedule fairly. |
| 13. Interviews | Model a board game, a recursive directory, logging and inventory alerts. Code one slice and defend the tests. |

Every LLD lesson contains a small Python 3.10+ example with assertions, tested by the repository test suite. These illustrate one design decision at a time. Run the examples locally to edit them. The browser plays authored diagrams.

## High-Level Design · 76 lessons

| Section | What to build or explain |
| --- | --- |
| 1. Fundamentals | Trace a request, define requirements and estimate latency, throughput and storage. |
| 2. Networking and APIs | Trace DNS and connection setup, safe retries, live delivery and edge routing. |
| 3. Inside a request path | Frame a TCP message, balance uneven servers, size connection pools and estimate fan-out latency. |
| 4. Service boundaries and API contracts | Compare a modular monolith with a service split, paginate changing data, isolate tenants and handle webhook retries. |
| 5. SQL | Choose keys and joins, follow an index, protect an atomic transfer and detect a conflicting write. |
| 6. Storage engines | Recover a write-ahead log, compact sorted files, pin a snapshot and select a composite index. |
| 7. Storage | Choose models, limit stale reads, separate blobs from metadata and search an inverted index. |
| 8. Distributed systems | Explain sharding, replica lag, a partition and a three-member consensus group. |
| 9. Ordering, agreement and overload | Order events with logical clocks, overlap quorums, open a circuit breaker and tune a token bucket. |
| 10. Workflows | Handle duplicate delivery, a broken event publisher and an uncertain payment. |
| 11. Scaling | [Change the load](https://harshit-kothari.github.io/dsa-visual-lab/design.html#traffic). Coalesce identical misses, batch writes and add a node to a cache ring. |
| 12. Coordination under pressure | Avoid write skew, fence late writers, size a consumer group and delay scale-down. |
| 13. Operations | Define a reliability objective, read a trace, limit overload and rehearse recovery. |
| 14. Changing a live system | Migrate a schema, inspect a canary release by version, rehearse failover and estimate network egress. |
| 15. Interview cases | Explain a short-link service, a feed, chat and video delivery. |
| 16. Services | Resume an upload, find a nearby courier, restart a report and merge edits. |
| 17. Data systems | Update a search index from a log, count late events, rank top K and avoid stale suggestions. |
| 18. Optional ML | Start with a baseline, avoid leakage, rank recommendations and retrieve supporting material. |
| 19. Optional AI | Budget context, stop a tool loop, validate an approved edit and compare quality on held-out cases. |

The traffic model adds arrivals before service each second. For a steady run, cumulative arrivals are floor(total × seconds / 10). A burst places all work in the first second. Each worker completes up to the configured rate, limited by available work. Waiting requests equal arrivals minus completions. Outbound payload equals completions times bytes per response. This model assumes independent workers and no queue limit. It generates no real traffic and cannot predict production latency.

### Rehearse an interview

**LLD, 40 minutes.** Spend 5 minutes on use cases and exclusions, 7 on entities and invariants, 6 on interfaces and interactions, 15 implementing the critical path in Python and 7 on tests, concurrency and one changed requirement.

**HLD, 45 minutes.** Spend 5 minutes on scope and quality goals, 5 on useful capacity estimates, 5 on entities, APIs and data shape, 10 on a simple working architecture, 15 on two deep dives and 5 defending tradeoffs. Adjust to the interviewer’s time and feedback.

Score five things from 0 to 2. Give 0 for missing, 1 for asserted and 2 for demonstrated with a trace, test or calculation. Score scope, data ownership, correctness under failure, scaling reasoning and clarity. Any missed correctness rule gets a replay even with a high total.

## Using the resource library

The [Resources view](https://harshit-kothari.github.io/dsa-visual-lab/design.html#sources) groups reading and video links by topic. Each lesson also suggests a smaller selection under **Read or watch next**. Some references have paid sections. The local curriculum has no paid service dependency.

- Use [Hello Interview LLD](https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery) and [HLD](https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery) after a first attempt. In your own account, choose a matching guided case when available. Record a short personal note about one decision you missed, close the reference, and redraw the solution. Keep account-only content private.
- Start with [Python classes](https://docs.python.org/3/tutorial/classes.html), [Architecture Patterns with Python](https://www.cosmicpython.com/book/preface.html) and the [pattern catalog](https://refactoring.guru/design-patterns/catalog). Use [AlgoMaster LLD](https://algomaster.io/learn/low-level-design/course-introduction) as a checklist. [Interactive coding challenges](https://github.com/donnemartin/interactive-coding-challenges) is useful for small coding tests.
- For HLD, consult the [System Design Primer](https://github.com/donnemartin/system-design-primer#index-of-system-design-topics), [C4](https://c4model.com/), [AlgoMaster HLD](https://algomaster.io/learn/system-design/course-introduction) and [NeetCode courses](https://neetcode.io/courses). Use [NeetCode design prompts](https://neetcode.io/practice/system-design) to test yourself.
- Deepen the hardest topics with [Stanford networking](https://cs144.github.io/), [CMU databases](https://15445.courses.cs.cmu.edu/), [PostgreSQL isolation](https://www.postgresql.org/docs/current/transaction-iso.html), [MIT distributed systems](https://pdos.csail.mit.edu/6.5840/), [Google SRE](https://sre.google/books/) and [OpenTelemetry traces](https://opentelemetry.io/docs/concepts/signals/traces/).
- For the optional track, study [Google ML](https://developers.google.com/machine-learning/crash-course) and [Full Stack Deep Learning](https://fullstackdeeplearning.com/course/2022/) before the [NeetCode project](https://neetcode.io/practice/machine-learning/project). The supplied [Pillow Academy video](https://www.youtube.com/watch?v=NXeZgUuAXvI) is an optional listening link. Revisit the examples about feeds, location search, file transfers and autocomplete after each related section.

## Product roadmap

Every lesson has its own interactive model and an animated sequence. Every model accepts typed parameters within its teaching limits. Categorical events use a menu alongside an editable detail. The counter and traffic experiments offer additional controls. Drafts, solved problems and review marks stay in this browser and are separate from the DSA backup format.

1. **Free-form experiments.** Extend the bounded inputs with editable objects, schemas, state transitions and query plans. Keep a repeatable run and a numerical or logical check for each change.
2. **Excalidraw import and mapping.** Start with user-exported drawing files and a local preview. Map boxes to typed components and arrows to calls, responses or events. Ask the learner to resolve ambiguous arrows, units and missing capacities. A drawing alone cannot supply those facts.
3. **Scenario engine.** Specify requests per user, arrival distribution, payload sizes, service rates, queue bounds, timeouts, replica delays and failure injection. Keep a deterministic event trace for small cases and clearly labeled aggregated estimates for larger ones. Validate conservation of requests and bytes and compare against small known outcomes.
4. **Design review before playback.** Report missing ownership, conflicting writes, unbounded queues, retry loops, missing deduplication and undefined failure paths as checks with evidence. Let a learner replay a counterexample, apply one edit and compare the same load. Distinguish provable failures from assumptions that require clarification.
5. **Optional model and browser integration.** Add an opt-in local model or an explicitly configured provider for explanatory critique. Show exactly what diagram data would leave the device. Keep deterministic checks and playback usable without AI. Add a browser side panel after the import format and simulation tests are stable.

The current application does not inspect arbitrary drawings, run an AI critic, benchmark production capacity or access private study accounts.
