// New scenarios exercise the rule from each lesson in a different domain.
export const exercises = {
  'value-key': [
    'Two buses display route 12. Vehicle 81 moves to route 9 after recording 14 trips. Vehicle 82 stays on 12 with six trips. How should the depot look up trip counts?',
    'Separate what identifies a vehicle from the route it currently serves.',
    'Key trip counts by vehicle ID. Update the route field on 81. Reload both vehicles and verify that 81 still has 14 trips, 82 still has six and the fleet total is 20.'
  ],
  'defensive-copy': [
    'A coach publishes two relay teams, [Ana, Bo] and [Cy, Di]. The signup form then swaps Bo and Di. Keep the published lineup unchanged even if a viewer edits their copy.',
    'Trace both the outer collection and the objects inside it. Which ones are mutable?',
    'Capture each team as a tuple of immutable names and store the teams in an outer tuple. Return the snapshot or a fresh editable copy. Change the original teams and a viewer copy, then check that the published first pair is still Ana and Bo.'
  ],
  'ports': [
    'A browser submits a timer of 3 minutes. A voice assistant submits 180 seconds. Design one scheduling operation that supports both and can run in a test without waiting.',
    'Normalize the duration at the edge and replace the clock with a callable.',
    'Use a scheduler accepting seconds and an injected clock. Convert browser minutes to seconds and pass voice seconds through. At clock value 40 both deadlines must be 220. Reject negative durations before creating a timer.'
  ],
  'unit-work': [
    'A student spends seven of ten credits to enroll in a workshop. The enrollment insert fails. What should a retry see, and what if a successful response is lost?',
    'Distinguish a rolled-back attempt from a committed attempt with a missing reply.',
    'Commit the conditional debit and unique enrollment row together. A failed insert restores ten credits and zero rows. After success, a duplicate request for that same enrollment returns the existing result. Verify three credits and one enrollment.'
  ],
  'refactor': [
    'A trail map flags paths longer than 8 km as difficult. The mobile legend flags exactly 8 km too. Product confirms that 8 km is moderate. Repair both checks without changing the intended cutoff.',
    'Test three distances using integer metres. Separate the behavior correction from the extraction.',
    'Expect moderate at 7,999 and 8,000 metres and difficult at 8,001. Fix the mobile comparison first. Extract the shared distance rule, then run the same expectations against both views.'
  ],
  'rule-chain': [
    'A print job requires a supported file type, at most 20 pages and enough credit at two units per page. Which checks run for a 21-page PDF with 50 credits? What should happen to the printer?',
    'Put the irreversible action after every required check. Record the checks reached.',
    'Accept PDF, reject 21 pages and stop before charging or printing. Verify unchanged credits and an empty print queue. A 20-page PDF with 40 credits should consume exactly 40 and enqueue one job.'
  ],
  'state-tests': [
    'A download can start, pause, resume or finish. After finishing it must never resume. Find a short action sequence that catches a stale paused flag and design a broader test.',
    'Try a delayed completion callback while paused. Compare each step with one explicit lifecycle state.',
    'Define finish from paused as valid. Run start, pause, finish, resume. The last action must leave the job finished with no running worker. Generate more sequences and verify that every suffix after a valid finish preserves that state.'
  ],
  'cancel-task': [
    'A report worker holds one of two permits while it waits for data. A timeout cancels it before any rows arrive. How do you prove no permit or background task was left behind?',
    'Pause at a known await point and let the worker finish its cleanup before checking the pool.',
    'Acquire the permit in an async context manager and signal when the wait starts. Cancel and await the worker, allowing cancellation to propagate. Two replacement workers must now acquire permits together. A third must wait until one exits.'
  ],
  modular: [
    'A dashboard loads 12 sensor readings through 12 sequential calls at 15 ms each. The service accepts batches of at most five. How much network waiting can you remove while keeping separate deployments?',
    'Count the batches, including the last partial one. Ignore computation and payload costs for this estimate.',
    'Send sequential batches of five, five and two. Network wait falls from 180 ms to 45 ms, saving 135 ms. Verify 12 distinct sensor IDs and ask for a shared snapshot version if the chart requires one consistent instant.'
  ],
  cursor: [
    'A contest orders scores descending and breaks ties by smaller player ID first. Page one returns (90, 2) and (80, 4). The other entries are (80, 7) and (70, 9). A new (95, 3) arrives. What comes next?',
    'Keep both sort fields. The ID comparison runs in the opposite direction to the score comparison.',
    'Continue below score 80 or at score 80 with ID greater than 4. Return (80, 7) and (70, 9). Check that the tie survives and the new leader waits for refresh. Mutable scores would need snapshot semantics for a fixed ranking.'
  ],
  tenant: [
    'Two schools both have student 42. Counselors can see notes, teachers can only see attendance. A counselor warms the cache. How do you safely serve the next teacher request?',
    'The school, student and permitted view can all change the response.',
    'Authenticate the teacher and check current school and student access. Read an attendance-only entry keyed by school, student and allowed view. Verify that neither notes nor another school’s attendance appear. Revoke access and confirm a cache hit still returns no data.'
  ],
  webhooks: [
    'Two calendar providers both send event 11. One provider retries twice after a timeout. How many reminders should be scheduled for these two distinct events, including after a worker restart?',
    'Scope the event ID to its sender and separate receiving from processing.',
    'Verify each sender and commit a unique inbox row per provider and event ID before acknowledging. Create each local reminder and mark its event processed in one transaction. Four deliveries should yield two inbox rows and two reminders even after replay.'
  ],
  clocks: [
    'A game server has logical time 4. It increments before sending a move to a spectator at logical time 9. The spectator immediately sends an acknowledgement. What labels do both processes record?',
    'Advance by one on each send. On receive, advance one beyond the larger of the local and incoming counters.',
    'The server sends 5. The spectator receives at 10 and sends 11. The server receives at 12. Check that each send precedes its matching receipt. The seven ticks from 5 to 12 do not measure network delay.'
  ],
  quorum: [
    'A feature flag has five fixed replicas. A single writer commits after three acknowledgements. With no updates in flight, how many read replies guarantee contact with at least one updated copy?',
    'Test the smallest read that exceeds the number of stale replicas.',
    'At most two copies can be stale. Read three and select the highest version. A two-copy read can miss all updated replicas. With two replicas offline, a read can still succeed if all three survivors answer.'
  ],
  breaker: [
    'An optional weather tile opens its circuit after two failures. The second failure occurs at second 6. Cooldown lasts 12 seconds. What happens to calls at seconds 10 and 18 if the recovery probe fails immediately?',
    'Measure the cooldown from the failure that opened the breaker. Allow one trial at the boundary.',
    'At 10 serve the fallback without calling weather. At 18 allow one probe and keep concurrent requests on fallback. Its failure restarts the cooldown, so the next trial is at 30. Check the dependency saw just one call from 10 through 29.'
  ],
  bucket: [
    'An image tool starts with six tokens and refills at two per second. Each render costs three tokens. Three renders arrive together at time zero. Two more arrive at 1.0 and 1.5 seconds. Which succeed?',
    'Cap the refill at six. A rejected render consumes no tokens.',
    'Accept two at zero and reject the third. At 1.0 only two tokens exist, so reject. At 1.5 the third token arrives and the final render succeeds. Verify three completions and zero tokens left.'
  ],
  migration: [
    'A catalog is adding integer price_cents beside a decimal price. A backfill reads 12.50 at version 7. An edit sets 13.00 at version 8 before the copy runs. How do you switch readers safely?',
    'First cover every writer. Guard the backfill against changing source versions.',
    'Require writers to update both fields atomically. Reject the stale version-7 copy and reread version 8. Verify the pair 13.00 and 1300, compare both read paths, then switch. Keep dual writes through rollback and test repeating the batch.'
  ],
  canary: [
    'An upload release serves 200 requests with six failures. The old version serves 1,800 with 18 failures. Stop when the candidate exceeds the control by at least 1.5 percentage points after 200 candidate requests. Do you continue?',
    'Compare rates within each version before looking at the overall dashboard.',
    'The candidate fails 3% and the control fails 1%. The two-point gap triggers the stop rule even though the combined rate is 24 / 2,000 = 1.2%. Route back, verify recovery and check that the cohorts had comparable file sizes.'
  ],
  failover: [
    'A journal commits two entries per second. The last acknowledged entry is 220 and the standby has 212. The recovery point target allows three seconds of loss. Is immediate promotion acceptable?',
    'Count the missing entries, convert to time and consider whether the old writer can still accept changes.',
    'Entries 213 through 220 span four seconds at the stated rate. Fence the old writer and recover at least through 214 to meet the three-second target. Confirm the actual recoverable versions before promotion and measure downtime separately.'
  ],
  cost: [
    'A cache serves 90 one-MB images locally and misses on ten 20-MB videos. Each miss fetches one complete file. How much origin traffic does caching save and how many bytes still reach users?',
    'Compare the request hit fraction with the share of bytes in the smaller files. Use decimal units.',
    'Without caching the origin would send 290 MB. It now sends 200 MB. The edge still delivers all 290 MB, or 290 million bytes. Origin savings are 90 / 290 ≈ 31%, despite a 90% request hit rate.'
  ]
};
