// Independent transfer problems. Each tuple contains a prompt, a hint and a worked check.
export const challenges = {
  // Python objects
  identity: [
    'Two students start blank sketchbooks from the same template. If Ana adds a red stroke to her first page, what should Bo see?',
    'Draw the references from both sketchbooks to their page lists and then to each page’s strokes.',
    'Construct a fresh stroke list for each editable page, even if both books share the same immutable paper style. Check that Ana has one stroke, Bo has zero and the template stays blank.'
  ],
  encapsulation: [
    'Design a workshop roster capped at three names. A caller gets the roster and tries to append a fourth name directly.',
    'List every way a caller could change the collection, including through a returned reference.',
    'Keep membership private, expose an immutable snapshot of names and validate capacity and duplicates in join(). Fill all three places, attempt both mutations and verify the roster still has exactly three distinct names.'
  ],
  composition: [
    'A camera supports two lenses and three ways to stabilize an image. Add a third lens without creating a class for every combination.',
    'Write down which responsibility changes when the lens is swapped and which stays fixed.',
    'Give Camera a lens and a stabilizer with independent contracts. Exercise all nine compatible pairs and verify swapping only the lens leaves the selected stabilizer unchanged.'
  ],
  contracts: [
    'Two thermometers implement read_celsius(), but one returns Fahrenheit when its battery is low. Design a test that catches this substitution.',
    'The method’s return type alone cannot specify units or failure behavior.',
    'Require a Celsius value within a stated tolerance or an explicit unavailable result. Test both sensors with a 0 °C reference and with low battery, rejecting a silent reading of 32.'
  ],

  // Principles and patterns
  solid: [
    'A puzzle app calculates scores, formats a leaderboard and uploads it. Add offline tournaments without changing the scoring rules.',
    'Separate the calculation from presentation and from the destination of the result.',
    'Keep scoring pure and inject a destination that accepts the formatted result. Run identical moves with a memory destination and a network test double and assert identical scores and one publication apiece.'
  ],
  strategy: [
    'Route A takes 15 minutes over 8 km and B takes 19 minutes over 5 km. Design a route planner that lets riders favor time or distance.',
    'Let one component select a scoring function and a second apply it to all routes.',
    'Map the requested preference to a duration or distance key, then minimize that key. Verify A wins for time, B wins for distance and an unknown preference produces a clear error.'
  ],
  adapter: [
    'Your music player seeks in seconds while a new engine seeks in milliseconds. Add seek-count logging without changing the player.',
    'Which layer changes the units, and which preserves the player’s operation?',
    'Wrap the engine with an adapter converting seconds to milliseconds, then decorate the adapter to count calls. A 1.25-second seek must reach the engine as 1,250 ms once and increment the counter once.'
  ],
  observer: [
    'A build server reports success twice for build 17 to both a dashboard and a notification channel. How many updates should each get?',
    'Distinguish a change of state from another report about the same state.',
    'Only a running-to-success transition emits a completion event, with a stable identity for downstream deduplication. Send both reports and check for one logical update in each listener, then verify build 18 can trigger its own update.'
  ],

  // Construction and collaboration
  builder: [
    'Build a calendar event from a form where users enter the end time before the start. Prevent an event ending at 09:00 from starting at 10:00 on the same day.',
    'Distinguish an incomplete form from a valid calendar entry.',
    'Store edits in a draft and validate both instants together before creating an immutable event. Reject 10:00–09:00 and zero duration, then accept 08:00–09:00 and check a later draft change leaves it intact.'
  ],
  prototype: [
    'Duplicate a recipe whose ingredient records each have a quantity. Double the flour in the copy and keep the original at 100 g.',
    'Copying a list can leave the two lists pointing to the same ingredient records.',
    'Copy every owned mutable ingredient or replace immutable ingredient values when editing. Confirm the duplicate has 200 g, the source has 100 g and deleting another ingredient affects only the copy.'
  ],
  facade: [
    'Both desktop and mobile video clients must check microphone permission before opening an audio stream. Design one call they can share.',
    'Write the required sequence, then mark the first point where a failure should stop work.',
    'A join_call facade coordinates permissions, stream setup and connection. Verify denial opens zero streams and a connection failure closes the stream it just acquired.'
  ],
  undo: [
    'A drawing tool moves a circle from (2, 5) to (8, 9) and recolors it. Design two undos that restore the original circle.',
    'Store the target’s stable identifier and the previous value of just the property each command changes.',
    'Push one inverse edit per successful action. The first undo restores the color at (8, 9), the second restores (2, 5), and undo on an empty stack leaves the drawing unchanged.'
  ],

  // Modeling and tests
  uml: [
    'A student may join many courses and each course may have many students. Where should the completion date live?',
    'The date is a property of a particular student taking a particular course.',
    'Introduce Enrollment linking exactly one student to one course, with an optional completion date and one row per pair for a single term. Enroll two students in the same course, complete one and verify only that enrollment changes.'
  ],
  lifecycle: [
    'A queued job can start printing or be canceled but a printing job must run to completion. Resolve two competing start and cancel actions.',
    'Draw the arrows out of queued. Each command must check and change the state together.',
    'Serialize both commands against the same job and allow only the first valid transition. Test both orders and confirm a canceled job never prints and a printing job cannot become canceled under this policy.'
  ],
  fake: [
    'A weather widget should keep the last valid reading if the provider times out. How can you test the fallback during a sunny day?',
    'Inject a provider with a controllable sequence of outcomes.',
    'Make a fake return 21 °C, then time out, then return 23 °C. Assert the widget shows fresh 21, stale 21 and fresh 23 in order, plus an unavailable state when the very first call fails.'
  ],
  clock: [
    'A game grants one daily reward per player at midnight UTC. Write a repeatable test for two claims one second apart that should both succeed.',
    'Use calendar dates in the chosen zone and inject the instant supplied to the rule.',
    'Claim at 23:59:59 UTC and again at 00:00:00 UTC on the following day. Both must succeed while another claim at 00:00:01 fails, even if the phone displays a different local time.'
  ],

  // Concurrency
  counter: [
    'In a single-process poll with 12 votes, one worker adds three while another removes two. What results can a split read and write produce?',
    'Let both workers read 12 before either writes, then swap the order of their writes.',
    'A stale writer can leave 15 or 10. Protect the complete read and change with the same lock and verify either order finishes at 13.'
  ],
  'lock-order': [
    'Two photo editors move pictures between album 2 and album 9 in opposite directions. Show how two locks can freeze both operations.',
    'Label each lock with its album ID and draw an arrow from each editor to the lock it still needs.',
    'Taking the source lock first can create a cycle. Require both paths to acquire 2 before 9, special-case a move within one album and verify each photo exists exactly once after both moves.'
  ],
  mailbox: [
    'An audio recorder produces 12 chunks per second and a writer saves 10. When does an initially empty buffer for 20 waiting chunks fill?',
    'Assume smooth rates and count only the difference between production and service.',
    'Two extra chunks accumulate each second, filling the buffer in 10 seconds. Test that the next extra chunk triggers a defined pause, spill or loss signal while waiting memory stays bounded.'
  ],
  permits: [
    'A photo editor allows only two concurrent exports and one raises an exception midway. How should a third export start safely?',
    'Track permits on every exit path, including cancellation and errors.',
    'Each export acquires one permit and returns it in a finally block or context manager. Force one failure while both slots are occupied, verify the third starts afterward and check both permits are available after completion.'
  ],

  // Design cases
  parking: [
    'Two game room controllers in one process need the only available projector. Design checkout and return operations that prevent double assignment.',
    'The availability check and ownership update must form one decision.',
    'Protect the owner map with a shared lock and accept returns only from the current owner. Race the two rooms, verify one winner, reject the other room’s return and let it claim the projector after a valid release.'
  ],
  vending: [
    'After a photo booth charges two credits, the printer jams and its delivery sensor gives no answer. What should happen to the credits?',
    'Separate confirmed failure from an outcome that is still unknown.',
    'Hold the credits against a print ID and block a second dispense for that attempt while the result is unknown. Replay a late success twice and settle exactly once, or refund once on a confirmed failure.'
  ],
  elevator: [
    'A warehouse robot starts at aisle 3 moving upward with stops requested at 10, 5 and 2. Compare total travel in request order and in a directional sweep.',
    'Add absolute differences between consecutive aisles, including the starting position.',
    'Request order costs 7 + 5 + 3 = 15 aisles and a sweep costs 2 + 5 + 8 = 15 too. Check the wait at aisle 5, where the sweep arrives after two aisles of travel instead of twelve.'
  ],
  expenses: [
    'Four teams share 101 indivisible computing credits with the earliest team getting the first spare credit. Can every client reconstruct the allocation?',
    'Use integer quotient and remainder with a defined ordering that breaks ties.',
    'Divide by four to obtain 25 each with one spare, then award it to the earliest team in stable order. Check for 26, 25, 25 and 25, total 101, even if input order changes.'
  ],

  // Object design interviews
  four: [
    'Design a three-in-a-row board with no gravity. A player attempts to overwrite an occupied square before completing a diagonal.',
    'Which component validates a move and which one decides when to change turns?',
    'Have the board reject occupied cells before mutation and let the game advance only after a successful move. Test that an invalid attempt preserves the turn, a diagonal ends play and the next move is rejected.'
  ],
  filesystem: [
    'In a music collection of nested albums, two albums reference the same track. Compute playback time when every occurrence is played.',
    'Distinguish counting repeated tracks from preventing cycles between albums.',
    'A track returns its duration and an album sums child durations, detecting cycles only along the active recursion path. Verify a 90-second track included twice contributes 180 seconds and an album pointing to itself is rejected.'
  ],
  logger: [
    'A build tool writes test results to a terminal and a JSON report, but one output throws an exception. How can the other still receive the result?',
    'Create one normalized event and choose whether each destination is mandatory or best effort.',
    'Attempt each output independently and collect failures for the caller. Force the terminal to fail and verify one valid JSON record still arrives, then fail a mandatory report and check the build flags the missing artifact.'
  ],
  inventory: [
    'A dashboard warns when a disk reaches 90% usage and rearms only after usage falls below 80%. Count warnings for 85, 91, 89, 92, 79, 90 percent.',
    'Keep an armed flag so fluctuating around 90% cannot generate a warning every minute.',
    'Warn at 91, rearm at 79 and warn again at 90. Add a reading of exactly 80 and verify it does not rearm the alert.'
  ],

  // Fundamentals
  request: [
    'A fitness tracker retries syncing a run after losing the reply, then the runner repeats the same route. How can the service count two runs?',
    'A repeat delivery and a new run can have identical coordinates. Identify the original operation.',
    'Persist a run ID on the tracker before syncing and enforce uniqueness per athlete and run ID on the server. Send IDs A, A and B and verify two stored runs with the same route.'
  ],
  requirements: [
    'A campus map must feel fast and show fresh bus positions. Give the team two separate acceptance tests.',
    'Measure the time to display the map and the age of its data independently.',
    'One possible contract requires 95% of opens within two seconds at 500 opens per minute and 99% of displayed positions at most 15 seconds old. Feed in an instant response carrying a one-minute-old position and verify only the freshness test fails.'
  ],
  load: [
    'A podcast app serves 864,000 sessions per day with five metadata requests per session. Estimate average requests per second and peak outbound traffic at eight times average with 20 kB responses.',
    'Use 86,400 seconds per day and decimal kilobytes. Exclude the audio itself.',
    'The app serves 4,320,000 requests per day, averaging 50 per second. Peak traffic is 400 requests per second × 20 kB = 8 MB/s before overhead.'
  ],
  latency: [
    'A bakery has three independent ovens, each baking one loaf in six minutes. With 36 orders per hour, how long is the queue after two hours?',
    'Use an empty starting queue and smooth rates. Distinguish time per loaf from total hourly output.',
    'Three ovens complete 30 loaves per hour, leaving 12 waiting after two hours in the smooth-rate model. A fourth oven raises capacity to 40 per hour while each loaf still takes six minutes.'
  ],

  // Networking and interfaces
  dns: [
    'A reader opens a library site for the first time using HTTPS over TCP. Where does the request stop if the name resolves but the certificate names another site?',
    'Follow name resolution, transport setup and identity verification separately.',
    'The browser resolves an address and connects over TCP, then rejects the unexpected identity during TLS verification. In this ordinary fresh connection, verify no HTTP request is issued until the certificate matches and is trusted.'
  ],
  api: [
    'A drawing app retries a request to create a canvas using the same operation key but a different width. Should it receive another canvas?',
    'Store enough information to distinguish a legitimate retry from accidental key reuse.',
    'Associate the key with the caller, operation, normalized inputs and result as part of a coordinated write. Verify identical retries return the original ID and a conflicting width produces a conflict with no extra canvas.'
  ],
  push: [
    'A ferry board broadcasts one-way departure updates to 3,000 viewers. Compare polling every five seconds with a persistent event stream during a quiet minute.',
    'Count repeated requests separately from open connections and include a recovery plan.',
    'Polling starts 36,000 checks in a minute while server-sent events keep 3,000 connections open with heartbeat overhead. Interrupt one stream and verify resumption from its last event ID or a fresh snapshot.'
  ],
  edge: [
    'A training portal serves the same course logo to everyone and a different progress report to each learner. Which response can be shared at an edge cache?',
    'Trace what a second viewer receives when the cache key is only the URL.',
    'Cache the versioned public logo at the edge and keep personal reports out of shared caches with explicit policy and authorized origin access. Test two accounts requesting the same report URL and confirm their progress stays separate.'
  ],

  // SQL
  tables: [
    'List all authors with their count of published books, including authors with zero. Drafts must not count.',
    'Preserve the authors side of the join and count a non-null book key.',
    'Left-join books by author with the published condition in the join, then group by author ID and count matching book IDs. Verify authors with no books, only drafts and two published books yield 0, 0 and 2.'
  ],
  index: [
    'A note-taking app repeatedly asks for the ten newest notes in one notebook. Choose a composite index that also orders notes sharing the same timestamp.',
    'Put the equality filter before the ordered columns and choose a unique tie breaker.',
    'Use an index on notebook ID, creation time descending and note ID descending, matching the query order. Inspect a realistic query plan for an ordered range scan and verify two equally dated notes have stable order.'
  ],
  atomic: [
    'A game exchanges three wood for one shield and can crash after consuming wood. How do you prevent a player losing resources without receiving a shield?',
    'Express both inventory changes in one database transaction and check that enough wood was available.',
    'Conditionally deduct three wood and add the shield only if the deduction succeeded, committing both changes together. Start with five wood and zero shields and test crashes for only two valid outcomes, (5, 0) and (2, 1).'
  ],
  locks: [
    'Starting from revision 12 of a wiki page, one writer edits the title and another edits the first paragraph. Keep both edits.',
    'Make the expected revision part of each write and distinguish conflicting edits from disjoint ones.',
    'Advance 12 to 13 with a conditional write, then reload and reapply the second writer’s non-overlapping edit against 13. Verify the result at 14 contains both edits and a conflicting edit would prompt for resolution.'
  ],

  // Storage and caching
  models: [
    'A museum needs an exact lookup by artifact ID and a browsing page ordered by acquisition date. Can one store support both?',
    'Write each query and its ordering before introducing another database.',
    'A relational table with an artifact primary key and a second index on acquisition date plus ID supports both access patterns. Test two artifacts on the same date and verify pagination does not skip either.'
  ],
  cache: [
    'A display caches 20 °C for 60 seconds at second 0, then the station reports 26 °C at second 10. How long could it remain stale?',
    'Assume fixed expiry, no early refresh and a fresh source available immediately.',
    'The value may remain stale for 50 seconds, from second 10 to 60. If the display tolerates at most ten seconds of staleness, use a shorter expiry with refresh or invalidation and visibly mark data unavailable or old during outages.'
  ],
  blobs: [
    'A gallery lists 50 high-resolution photographs, each 12 MB. Design a listing that downloads only a 40 kB preview for each photo until one is selected.',
    'Keep searchable metadata and file identifiers separate from the image bytes.',
    'Store original and preview objects separately and return references with metadata. Fifty previews transfer about 2 MB instead of 600 MB in decimal units, and selecting one original adds 12 MB before overhead.'
  ],
  search: [
    'A recipe finder indexes “lemon” in documents 1, 3 and 5, “rice” in 2, 3 and 5, and “nuts” in 5. Find recipes with both lemon and rice excluding nuts.',
    'Combine the sorted document lists by membership, then remove exclusions.',
    'Intersect the first two lists to get 3 and 5, then subtract the nuts list to leave 3. Delete document 3 from the index and verify the same search becomes empty.'
  ],

  // Distributed systems
  shards: [
    'A match generates 80,000 comment writes per second but its single partition handles only 10,000. What could spread the writes?',
    'Partition within the match and account for the extra work to combine comment streams.',
    'Eight perfectly balanced partitions meet the arithmetic minimum with no headroom. Use more buckets selected by comment ID, measure skew, and merge ordered pages across buckets with a stable tie breaker.'
  ],
  replication: [
    'A forum moderator hides a post at version 23, but a replica at version 22 immediately shows it again. How would you preserve read-your-writes?',
    'Carry a lower bound on the version the next read may observe.',
    'Read from a replica that has applied at least version 23 or use the authoritative writer if the replica lags. Delay replication deliberately and verify the moderator never sees version 22 after the acknowledgement.'
  ],
  partition: [
    'During a network split, two regions may show stale drafts but a document may have only one final revision. What can each side do?',
    'Choose a guarantee per operation and draw which side can reach a majority.',
    'Both sides may serve labeled cached drafts. Require current leadership and a quorum for conditional finalization, then verify competing requests yield at most one final version and the isolated side reports that it cannot confirm.'
  ],
  consensus: [
    'A five-member Raft group splits into groups of two and three, with the old leader among the two. Where could a new entry commit?',
    'Count votes for the entire configured group and distinguish an entry written on one machine from a committed entry.',
    'The larger group can elect an eligible leader and replicate a current-term entry to a majority of three, while the old leader cannot commit with two. Verify agreement on committed entries after reconnection.'
  ],

  // Queues and workflows
  queue: [
    'A tutoring app receives 90 submissions per second for 20 seconds, then 40 per second. With graders finishing 60 per second, when does the initially empty queue clear?',
    'Assume no initial backlog and subtract ongoing arrivals from capacity during recovery.',
    'The burst leaves (90 − 60) × 20 = 600 waiting. Net drainage is 20 per second, so the queue clears 30 seconds after the burst, 50 seconds after the start.'
  ],
  delivery: [
    'An importer adds 100 loyalty points for purchase P9 and crashes before acknowledging the message. The broker redelivers P9 twice.',
    'Store an identity for the business effect in the same transaction as the points update.',
    'Insert a unique ledger entry for the customer and purchase and credit only when insertion succeeds. Process all three attempts and verify one ledger entry, an increase of 100 points and eventual acknowledgement.'
  ],
  outbox: [
    'A blog commits a post but crashes before notifying its search index. How can the indexer learn about the post after restart?',
    'Identify the last durable record before the crash and remove the gap between saving and scheduling work.',
    'Commit a versioned indexing event with the post in the same transaction. Restart the relay, replay the event twice and assert the index contains one document at the correct version.'
  ],
  saga: [
    'A print shop reserves paper and authorizes a payment before a courier definitively declines collection. Draw the recovery path.',
    'Give each completed step its own reversible operation and durable status.',
    'Record the rejection, void the authorization and release the paper using repeatable operation IDs. Simulate failure during the void, retry from the recorded state and check no payment hold or paper reservation remains after successful recovery.'
  ],

  // Scaling
  traffic: [
    'At noon 12,000 library renewals arrive in ten seconds, each requiring a 2 kB reply. Estimate the backlog and sent payload after ten seconds for six workers handling 150 renewals per second each.',
    'Assume uniform arrivals and independent workers. Enter the same values in the traffic experiment.',
    'Six workers finish 9,000 requests, leaving 3,000 queued and sending 18 MB in decimal units. Try eight workers to match the average arrival rate and compare the peak queue if everyone arrives together.'
  ],
  stampede: [
    'When a public concert schedule expires, each of 12 processes receives 50 requests before any refresh finishes. How many upstream reads could you save?',
    'Compare one fetch per request against one shared in-flight result per process.',
    'The naive design issues 600 reads and local coalescing issues 12 under the stated timing, saving 588. Fail one refresh, verify all of its waiters get a bounded outcome and confirm a later request can start a fresh fetch.'
  ],
  batches: [
    'A log collector receives 2,400 records per second with a 4 ms setup cost per database call. Compare one call per record with batches of 120.',
    'Compute setup work separately from data transfer and transaction cost.',
    'One serial writer spends 9.6 seconds on setup per second of arrivals, while twenty batches cost 80 ms. Force a quiet period and verify a time limit flushes a partially filled batch.'
  ],
  ring: [
    'Insert a node at 35 on a hash ring with nodes at 15, 55 and 90. Which of keys 4, 15, 20, 35, 50 and 98 change owners?',
    'Walk clockwise to the first node at or beyond each key, wrapping to the beginning when necessary.',
    'Only keys in (15, 35] move from 55 to 35, so 20 and 35 change owners. Check 98 wraps to 15 in both versions and removing 35 reverses the two moves.'
  ],

  // Reliability
  observability: [
    'An invoice endpoint performs 20 ms of setup, runs tax and address lookups in parallel for 150 ms and 80 ms, then spends 30 ms encoding. Estimate total latency.',
    'Draw the two lookups on parallel lanes and identify which one delays the join.',
    'The critical path takes 20 + 150 + 30 = 200 ms with no extra overhead. Halving the address time leaves the path unchanged, while halving tax time reduces it to 20 + 80 + 30 = 130 ms.'
  ],
  budget: [
    'A map API promises 99.95% success over two million requests and has recorded 760 errors. Can it afford a rollout adding 300 more?',
    'Calculate allowable failures across the whole window and compare the rollout with what remains.',
    'The window allows 1,000 failures and 240 remain. Another 300 would exceed the budget by 60, so reduce exposure or defer and verify the rollout’s abort threshold leaves room for normal failures.'
  ],
  overload: [
    'A task calls A, which calls B, which calls C, with three total attempts allowed at each call site. If C consistently fails, what is the maximum number of calls reaching C per original task?',
    'Draw attempts as a branching tree, assuming each failure restarts all downstream work.',
    'The deepest service can receive 3 × 3 × 3 = 27 calls. Retry at one suitable layer with bounded attempts, a deadline and jitter, then check that a permanent failure reaches C at most three times under that policy.'
  ],
  restore: [
    'A drawing app can lose at most five minutes of changes and must recover in 30 minutes. A failure starts at 14:17, the last recoverable change is 14:10 and service returns at 14:40.',
    'Compute the lost history and the time unavailable independently.',
    'The seven-minute data gap misses the recovery point target, while the 23-minute outage meets the recovery time target. Repeat a restore with a recoverable change at 14:15 and verify only two minutes are at risk.'
  ],

  // Complete designs
  'short-links': [
    'Build short invite codes for clubs. Two clubs request “spring” at the same instant, and expired codes must never point an old invite to a different club.',
    'Use one authoritative decision for uniqueness and decide what identity survives expiration.',
    'Atomically insert under a unique code and keep a retired marker after expiry so the code is never reassigned. Race two inserts and verify only one succeeds, then check expired lookups fail even after another club asks for the code.'
  ],
  feed: [
    'A neighborhood app follows local groups and one citywide alert channel with two million followers. How do you publish an alert without blocking on two million inbox writes?',
    'Compare materializing personal inboxes in advance with combining selected streams at read time.',
    'Precompute ordinary group posts and merge recent authorized city alerts at read time from a shared stream. Publish an alert during a delayed fanout and verify it appears once even if both paths briefly contain it.'
  ],
  chat: [
    'A live lecture client disconnects after sequence 40 and receives 43, 41, 41 and 42 on reconnect. Recover a single continuous timeline.',
    'A maximum observed number can hide holes. Track the highest contiguous point.',
    'Buffer 43, request the missing range and deduplicate by stream and sequence. Advance through 41, ignore its repeat, then release 42 and 43 in order and verify the saved cursor is 43.'
  ],
  video: [
    'A lesson streams four-second chunks at 3 Mb/s when the connection falls to 2 Mb/s with just one second buffered. Will the next chunk arrive in time?',
    'Convert bitrate into total chunk size, then divide by available bandwidth assuming no overhead or partial playback.',
    'The 12 Mb chunk needs six seconds, causing a five-second stall from a one-second buffer. A 1 Mb/s rendition takes two seconds per chunk and can rebuild the buffer after an initial one-second stall.'
  ],

  // Service workflows
  sync: [
    'Of five 10 MB survey parts, four reached storage before disconnection but only three acknowledgements arrived. How much should a correct resume upload?',
    'Ask the authoritative upload session which parts have already been verified.',
    'Compare the five expected parts with the verified part IDs and upload just the missing 10 MB. Repeat finalization and verify one published survey and no duplicate file version.'
  ],
  nearby: [
    'A refill station is 1.9 km away in a neighboring grid cell and another is 2.1 km away in the current cell. Which should appear in a 2 km search?',
    'Use a spatial index to narrow candidates, then compare actual distances in consistent units.',
    'Cover all cells touched by the search radius, deduplicate candidates and retain distances at most 2 km. Include the 1.9 km neighbor, exclude the 2.1 km station and test a station exactly on the boundary.'
  ],
  jobs: [
    'A rendering worker pauses with generation 7 until its lease expires and another worker publishes generation 8. What happens when the old worker resumes?',
    'Decide which component must reject an obsolete write, even if the old worker believes it is current.',
    'Write each attempt to a distinct temporary destination and conditionally publish only if its generation is still active. Resume worker 7 last and verify the published output still references generation 8.'
  ],
  collab: [
    'While offline, one editor removes a card and another renames that same card. Design a rule that converges regardless of arrival order.',
    'Choose an explicit delete-versus-edit policy and retain enough information to recognize a delayed operation.',
    'Under a delete-wins policy, retain a deletion marker for the card identity, and give any intentionally recreated card a new identity. Replay both orders with duplicates and verify the old card stays absent on both clients.'
  ],

  // Search and streams
  cdc: [
    'An inventory index receives product versions 11, 13, 12 and 13 again, with 13 representing deletion. Can the older update resurrect it?',
    'Deleting the index entry alone can also erase the version needed to reject stale changes.',
    'Keep a versioned deletion marker long enough to cover stale deliveries and apply only newer versions. Verify 12 and the duplicate 13 have no effect and the item remains absent from search.'
  ],
  windows: [
    'For five-minute windows aligned to the hour, a sensor records an event at 12:04:59 and delivers it at 12:05:07. Which window owns the event, and what about an event at 12:05:00?',
    'Define windows as inclusive at the start and exclusive at the end, based on occurrence time.',
    'The first belongs to [12:00, 12:05) and the second to [12:05, 12:10). With a 30-second late-correction policy after the boundary, revise the earlier bucket once and verify a duplicate does not change it.'
  ],
  'top-k': [
    'North sells 12 buns and 10 pies while South sells 14 cakes and 9 pies. What goes wrong if each shop reports only its winner for the global ranking?',
    'Track each pastry across both shops before choosing a winner.',
    'The two local winners hide the 19 pies sold overall. Combine counts by pastry before selecting the top item and verify pies beat cakes by five, with a deterministic tie rule for equal counts.'
  ],
  suggest: [
    'A user types “pa”, then “par”, then deletes back to “pa”, but the first response arrives last with an older ranking. Which response should appear?',
    'Two requests can have the same text but represent different user actions.',
    'Give every edit an increasing request version and display only the response matching the latest version. Deliver replies in order 3, 2, 1 and verify only version 3 is displayed.'
  ],

  // Machine learning
  baseline: [
    'Of 1,000 factory parts, 20 are defective and a model flags 25, including 15 real defects. Compare it with always predicting a good part.',
    'Compute missed defects, false alarms, precision and recall before comparing accuracy.',
    'The model misses five, raises ten false alarms, has 60% precision and 75% recall, and gets 98.5% correct. The baseline reaches 98% accuracy while missing all 20 defects, so choose using the cost of each error.'
  ],
  leakage: [
    'Predict late deliveries at departure using a dataset with route length, forecast at departure, actual arrival time and the final driver report. Which inputs can you use?',
    'Timestamp every feature by when the prediction service could actually access it.',
    'Use route length and the forecast available at departure, excluding arrival time and the final report. Reconstruct historical inputs as of departure and evaluate on later deliveries to check the serving assumptions.'
  ],
  recommend: [
    'A library recommends five books to a new reader with no borrowing history. One recommended title is unavailable and two editions represent the same work.',
    'Plan a fallback candidate pool and decide which rules apply before final ranking.',
    'Start with popular available books in the reader’s chosen categories, deduplicate by work and refill from eligible alternatives. Verify five distinct available works when enough exist and return fewer when the catalog cannot supply five.'
  ],
  retrieval: [
    'For a regular employee’s question on vacation rules, search finds an old handbook, a current public page and a manager-only memo. Which sources should support the answer?',
    'Apply access and effective-date rules before the selected text reaches the model.',
    'Use only the authorized current page, cite the relevant passage and abstain on unsupported details. Remove access in a test and verify neither the prompt nor a cached answer exposes restricted text.'
  ],

  // AI applications
  context: [
    'A study assistant reserves 1,200 of 6,000 tokens for output plus 800 for instructions and the question. How many of seven 750-token passages including references can fit?',
    'Subtract fixed costs before selecting relevant passages, and round the count down.',
    'There are 4,000 tokens for evidence, so five passages occupy 3,750 and leave 250 unused. Check a sixth would require 4,500 evidence tokens and rank the permitted passages before selecting five.'
  ],
  'agent-loop': [
    'A transit assistant has six seconds to reply to a rider while a train departure service fails repeatedly. Define a stopping rule.',
    'Budget lookup time, delay between retries and the final reply together.',
    'For example, cap two reads at two seconds each, allow at most one second of backoff and reserve one second to reply under an absolute deadline. Force every lookup to time out and verify the assistant stops with an explicit unavailable status.'
  ],
  approval: [
    'After a calendar assistant previews moving a meeting to Friday, another organizer changes attendees before approval. Should the original change run?',
    'Bind consent to the exact event revision and visible proposed change.',
    'Recheck permissions and condition the write on the version shown in the preview. Simulate the intervening edit and verify the write fails safely, the new attendees remain and a fresh preview precedes another attempt.'
  ],
  evaluation: [
    'A help bot answers 90 of 100 questions with 81 supported answers, while its replacement answers 100 with 84 supported. Which measures improve and which decline?',
    'Compare coverage, supported answers divided by attempts and the count of unsupported replies separately.',
    'Coverage rises from 90% to 100% and supported answers rise by three, but support among attempts falls from 90% to 84%. Test an 88% support threshold and verify the replacement fails it with sixteen unsupported replies.'
  ]
};
