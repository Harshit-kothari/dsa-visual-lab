import {lesson as L} from './course.js';

export const architectureUnits=[
  {
    id:'scale',title:'Scaling reads and writes',
    subtitle:'Calculate where requests pile up. Reduce duplicate work, spread independent keys and protect shared capacity.',
    scope:'Read amplification, cache stampede, Redis, write batching, consistent hashing, virtual nodes, load shedding, admission control and capacity planning.',
    drill:'A launch sends 10,000 requests over 10 seconds. Give every worker a rate of 120 per second. Estimate the backlog for four workers, then verify in the traffic lesson.',
    terms:[
      ['Saturation','A resource has no spare capacity. Once demand exceeds the service rate, work waits or gets rejected.'],
      ['Coalescing','One operation fetches a shared result while other callers wait for it. Use a key that includes all relevant permissions and filters.'],
      ['Write amplification','One logical change may require several physical writes to indexes, replicas and log files. Include these costs when planning capacity.'],
      ['Virtual node','A physical server owns multiple positions on a hash ring, helping distribute keys more evenly when membership changes.'],
      ['Admission control','Decide whether to accept more work before promising completion. Return a retry signal or a reduced result when the system is saturated.']
    ],
    lessons:[
      L('traffic','How many workers do we need?', 'A service receives a burst of requests. Change the arrival pattern, worker count and payload below to see which constraint matters.', 'Clients|Queue|Workers|Replies',[
        ['01','10,000 in 10 seconds','Assume one request per user. At a steady arrival rate this gives 1,000 requests each second. A simultaneous launch creates a different queue.'],
        ['12','4 × 120 = 480/s','Four independent workers each finish 120 requests per second. This estimate assumes storage and networking can keep up.'],
        ['11','5,200 still waiting','After ten seconds, 10,000 arrived and 4,800 completed. Waiting work equals arrivals minus completions when nothing is dropped.'],
        ['12','Scale to nine','Ceiling of 1,000 divided by 120 gives nine workers. With evenly spaced demand they can keep up, but there is little margin.'],
        ['23','Check bytes too','At 10 kB per response and 1,000 per second, replies need 10 MB/s before overhead. Test a burst separately and include a limit on waiting work.']
      ],'Why might the same nine workers still fail?', 'The model has independent workers. Shared storage, an outbound bandwidth limit, a full queue or highly variable service times can add delay or reject work.'),
      L('stampede','A thousand identical misses','A popular chart expires at noon. A thousand readers ask for it before the first database query finishes.', 'Readers|Cache|API|Database',[
        ['01','Hot chart expires','A cache stores a copy with an expiry time. At noon the entry is absent for everyone.'],
        ['23','Fetch on each miss','Each request starts the same expensive database query. A healthy cache hit rate yesterday does not help this second.'],
        ['33','1,000 copies of work','A database that handles 100 such queries per second now faces ten seconds of work from a single key.'],
        ['22','Share one fetch','Keep a pending result per key. In one process, the first caller fetches and the rest wait on it with deadlines. Clear the pending result on failure.'],
        ['21','Fill and release','Cache the result and wake the waiters. Across ten independent processes there can still be ten fetches. Test expiry, failure and callers with different permissions.']
      ],'Does randomizing expiry solve one hot key?', 'It spreads expirations of different keys. A single key may still receive thousands of concurrent misses.'),
      L('batches','Group writes without losing them','A sensor submits 1,000 readings per second. Each database call spends 5 ms setting up before writing any data.', 'Sensors|Log|Batcher|Database',[
        ['01','Accept readings','Give each reading an ID. Acknowledge acceptance only after the agreed durable append.'],
        ['23','One call per row','One serial writer spends at least five seconds in setup to ingest a second of readings.'],
        ['12','Lag grows','The log keeps accepting readings, but queries fall further behind. Track the age of the oldest unprocessed item.'],
        ['23','100 rows per call','Flush at 100 items or a time deadline. Ten full batches now spend 50 ms in setup per second, plus actual write time.'],
        ['21','Commit then advance','Move the checkpoint after the database commits. Crash between commit and checkpoint, replay and verify unique reading IDs prevent duplicates.']
      ],'What does an oversized batch cost?', 'Low-volume readings wait longer, retries repeat more work and a transaction can hold locks for longer.'),
      L('ring','A cache grows from three to four','Adding an empty cache server should move only part of the key space. Track the owners of keys 20 and 50.', 'Router|Node 10|Node 40|Node 80',[
        ['01','Pick by remainder','Number the old nodes 0, 1 and 2. A first router sends a key to its remainder after division by three.'],
        ['03','Key 20 → index 2','The old remainder is two. With four nodes the same key goes to index zero.'],
        ['00','Many keys move','The modulus changed for all keys, so many warm entries must be fetched again. Try key 50 too.'],
        ['02','Walk clockwise','Replay using a ring with nodes at 10, 40 and 80. Assign each key to the next node clockwise. Key 20 goes to 40 and 50 to 80.'],
        ['03','Insert node 60','Now only keys greater than 40 and at most 60 move to the new node. Key 20 stays at 40 and 50 moves to 60. Use multiple positions per server to improve balance.']
      ],'Will a ring spread one extremely hot key?', 'One key still has one primary owner under this rule. Replicate safe reads or split the work when the data model allows it.')
    ]
  },
  {
    id:'services',title:'Design across multiple services',
    subtitle:'Propose an API, identify durable state and replay the failure of a service that a user depends on.',
    scope:'File sync, resumable upload, geospatial search, ride matching, job schedulers, workflow history, web crawlers, notification priority, collaboration and duplicate operations.',
    drill:'Pick file sync or dispatch. Draw three failure paths and define how another machine resumes each one. Explain whether the client should retry.',
    terms:[
      ['Manifest','A versioned list of chunks and metadata that together describe a complete file. Publish it only when the required chunks exist.'],
      ['Spatial index','Organize nearby points into searchable groups. Check real distance after searching candidate cells.'],
      ['Lease','Temporary authority to work on a task. A slow worker can resume after expiry so writes may also need a version check.'],
      ['Fencing token','A monotonically increasing generation. A destination that checks it can reject updates from a worker with an older generation.'],
      ['Operation ID','A stable identifier distinguishes one intent retried many times from several different actions with identical content.']
    ],
    lessons:[
      L('sync','Resume a broken upload','Send a 24 MB design file over an unreliable connection. Lose the network just after 16 MB.', 'Laptop|Upload API|Blob store|Manifest',[
        ['01','Create upload','Associate the upload ID with a user, file version, expected size and permitted destination.'],
        ['02','Send one big file','A simple upload sends the entire file in one request. Failure before the final response leaves the client unsure what arrived.'],
        ['02','Disconnect at 16 MB','If incomplete transfers cannot resume, the retry resends all 24 MB. Up to 40 MB have crossed the link.'],
        ['12','Three 8 MB chunks','Replay with numbered parts. Ask the server for the verified parts of this upload. If one and two arrived, send only part three.'],
        ['13','Publish version','Verify the ordered list, lengths and integrity of all chunks before publishing the manifest. Retries return the same version. Clean up abandoned chunks.']
      ],'What prevents two laptops losing each other’s edits?', 'Publish against an expected base version. On a mismatch, merge or preserve both versions for conflict resolution.'),
      L('nearby','Find a nearby courier','A courier is 30 metres away across a grid boundary. A second one is 900 metres away inside the same cell.', 'Rider|Grid|Candidates|Dispatch',[
        ['01','Find within 500 m','The system receives coordinates and a radius. A spatial index groups nearby points for fast lookup.'],
        ['12','Read one cell','Looking only inside the rider’s cell retrieves the 900 metre candidate. Cell membership alone cannot tell distance.'],
        ['23','Nearest missing','The closer courier belongs to an adjacent cell. A smaller grid alone still has boundaries.'],
        ['12','Cover the radius','Fetch every cell that intersects the search area. Remove duplicate records, check location freshness and filter by actual distance.'],
        ['23','Offer to courier','Only the 30 metre courier qualifies. Claim availability conditionally and expire unanswered offers. Driving time may differ from straight-line distance.']
      ],'What happens in a packed downtown cell?', 'Subdivide dense regions, cap candidate batches and measure latency. A fixed grid can still create very hot partitions.'),
      L('jobs','A report outlives its request','A report takes eight minutes to generate. The browser gives up after thirty seconds.', 'Browser|Job store|Worker|Output',[
        ['01','Request report','Give the job an ID and record who can read the result. Decide whether a repeated request means a retry or a new report.'],
        ['02','Wait on connection','The first version waits on one HTTP response while a worker scans the data.'],
        ['20','Client times out','The worker could still be running. Refreshing starts a second expensive copy and the first result has no owner.'],
        ['12','Lease durable job','Return an accepted response and status URL. A worker claims a durable job with a renewable lease and writes checkpoints.'],
        ['23','Publish once','After a crash, resume from the checkpoint. Commit the output reference only for the current lease generation. Authorize the status and download paths.']
      ],'Is a lease enough to stop a paused worker?', 'The process can resume late. Check its generation at the destination and prevent duplicate external effects separately.'),
      L('collab','Two editors, one drawing','Two offline users change a rectangle. One changes its color and one moves it to the right.', 'Editor A|Sync|Document|Editor B',[
        ['01','Color → blue','Editor A changes the color at version 7 and keeps a local pending operation.'],
        ['31','Position → 40','Editor B moves the same rectangle from x = 10 to x = 40 using the same initial version.'],
        ['12','Last snapshot wins','Replacing the entire object with B’s version loses A’s color. Each edit was valid in isolation.'],
        ['12','Apply field edits','Describe each edit by object ID, field, value and operation ID. Let a server order edits, deduplicate retries and define a same-field policy.'],
        ['23','Blue at x = 40','Both clients replay missing operations in order. Verify convergence after a reconnect. Text insertions and delete conflicts need additional rules.']
      ],'Can field updates solve simultaneous text insertions?', 'No. Both affect the same field. Use a defined text operation model with transformation, a suitable replicated data type or explicit conflict resolution.')
    ]
  },
  {
    id:'dataflow',title:'Search, streams and analytics',
    subtitle:'Keep derived views fresh and count events under delay, duplication and skew.',
    scope:'Change data capture, inverted indexes, Kafka offsets, Flink windows, event time, top K, autocomplete, sketches, search ranking, metrics cardinality and time series.',
    drill:'Build a leaderboard for the last hour. Specify late event policy, deduplication window, partition key, correction strategy and how you would check a sample.',
    terms:[
      ['Change data capture','Read committed changes from a database log or change stream and apply them to a downstream system. Track a restart position.'],
      ['Watermark','An estimate of progress in event time. It helps decide when to emit a window and how to treat events arriving later.'],
      ['Top K','Return the K highest ranked entries. A bounded heap can select them from a stream of already aggregated scores.'],
      ['Trie','A tree of prefixes. Following letters narrows the remaining possible completions to one subtree.'],
      ['Cardinality','Number of distinct values or combinations. Per-request IDs as metric labels can generate a new time series per request.']
    ],
    lessons:[
      L('cdc','From database to search index','A product title changes. Search must eventually show its new name even if the index was offline.', 'Catalog|Database|Relay|Search',[
        ['01','Rename at version 9','Treat the database as authoritative. Define how long search may legitimately show an old name.'],
        ['03','Write index next','A separate update works while both systems are available and no competing operation intervenes.'],
        ['03','Index offline','The first write succeeds and the second fails. A later search still shows the obsolete title.'],
        ['12','Read committed log','Capture the update from a durable change stream. A relay tracks its position and applies changes to the search service.'],
        ['23','Apply newer version','Reject stale updates by version, include tombstones for deletes and checkpoint after acknowledgement. Test replay and monitor indexing lag.']
      ],'What if the relay falls behind log retention?', 'Rebuild from a consistent snapshot with a known log position, then replay subsequent changes. Alert before that recovery becomes necessary.'),
      L('windows','Count late arrivals','A click occurs at 09:59:58 and reaches analytics at 10:00:04. Which minute gets the click?', 'Device|Log|Window|Chart',[
        ['01','Event at 09:59:58','Store event ID, occurrence time and arrival time. State that the chart groups clicks by occurrence minute.'],
        ['12','Process at 10:00:04','A processing-time counter increments the 10:00 bucket because that is when the worker saw the click.'],
        ['23','Wrong minute','Traffic during an outage appears to collapse and then spike at recovery. A retry may even count a click twice.'],
        ['12','Bucket by event time','Assign it to 09:59 and deduplicate by ID. Use a watermark and keep recent windows available for bounded corrections.'],
        ['23','Revise the result','Publish an updated value keyed by minute. Test a duplicate, an event exactly at 10:00 and one beyond the allowed correction period.']
      ],'Why avoid waiting for every event?', 'A device may never reconnect. Publish provisional answers with an explicit late-data policy and reconcile older data separately.'),
      L('top-k','The most played song','Two regions report their local winner. Can a song that won neither region still win globally?', 'Region A|Region B|Merge|Chart',[
        ['02','A leads with 10','In region A, song A has ten plays and song C has nine. Only the local winner is forwarded.'],
        ['12','B leads with 10','In region B, song B has ten plays and song C has nine. The merge sees A and B only.'],
        ['23','Missing 18 plays','Song C has eighteen worldwide. Local winners from overlapping song sets do not preserve the global winner.'],
        ['02','Group by song ID','Route partial counts for the same time window and song to one logical owner. Sum each song before selecting local winners from disjoint groups.'],
        ['23','C wins with 18','Merge the per-owner candidates under a consistent tie rule. For exact top K, keep K candidates per owner after aggregation.']
      ],'How would you handle one viral song?', 'Pre-aggregate small time buckets or split the counter across stripes, then combine all partial counts for that song before ranking.'),
      L('suggest','Suggest words while typing','Typing “ca” returns more completions than the phone can display. Return five quickly and prevent a slow reply from replacing a new one.', 'Phone|API|Prefix tree|Ranker',[
        ['01','Type ca','Make suggestions a read-only operation. Normalize text consistently during both indexing and lookup.'],
        ['12','Scan dictionary','A first version filters every word by prefix, then sorts the matching words by popularity.'],
        ['10','Old result arrives','The response for ca arrives after the result for cat. A fast server alone cannot guarantee the order of responses.'],
        ['23','Keep top five','Traverse a trie by prefix. Cache a ranked list for frequently used prefixes and rebuild it as counts change. Measure memory and freshness.'],
        ['10','Match request version','Tag requests with a local sequence. Display only a result matching the latest input. Test deletion, accents and a previously unseen prefix.']
      ],'Does debouncing remove the need for request IDs?', 'No. It reduces overlap, but two requests can still finish in reverse order.')
    ]
  },
  {
    id:'agents',title:'Optional · AI application design',
    subtitle:'Make retrieval, tool execution and evaluation observable. Keep changes under explicit user control.',
    scope:'Tokens, context windows, embeddings, retrieval, agent loops, tools, deadlines, permission checks, offline evaluation, latency, cost and privacy.',
    drill:'Design a read-only help assistant. Trace an unsupported question, a document update and a permission change. Define one test for each failure.',
    terms:[
      ['Context window','The input and generated tokens a model can handle together under its configured limits. Reserve capacity for the response.'],
      ['Grounding','Connect a claim to relevant evidence the reader can check. Verify that the evidence actually supports the specific claim.'],
      ['Tool call','A structured request to an external operation. Application code validates arguments and authorization before execution.'],
      ['Evaluation set','A collection of representative cases with explicit expected outcomes. Keep held-out cases separate from prompt tuning.'],
      ['Abstention','Decline to give a definitive answer when available evidence is insufficient. Measure whether the system abstains at the right times.']
    ],
    lessons:[
      L('context','Fit a long document into context','A guide has 30,000 tokens. The model has an 8,000-token limit. Keep enough room for a useful answer.', 'Reader|Budget|Retriever|Model',[
        ['01','Reserve the answer','Tokens are chunks of input and output text. Reserve 1,000 tokens for the reply and 1,000 for instructions and the question.'],
        ['13','Paste entire guide','Adding the whole guide exceeds the available 6,000 input tokens for evidence.'],
        ['33','Last chapter lost','Taking the first 6,000 tokens always loses the last chapter even when it has the only relevant fact.'],
        ['12','Rank permitted sections','Split the guide at headings, search only accessible passages and select relevant, nonduplicate evidence within the budget.'],
        ['23','Answer with sources','Include stable section references. Test a question answered at the end and one with no supporting passage. Count tokens with the deployed tokenizer.']
      ],'Why reserve output space first?', 'Using the entire budget for input can truncate or prevent the answer. The budget must cover the format and expected response as well.'),
      L('agent-loop','An assistant that knows when to stop','A support assistant can check delivery status. Its tool times out. Prevent a repeated loop from consuming the whole budget.', 'User|Controller|Model|Lookup',[
        ['01','Track my order','The controller records the task, allowed actions, deadline and remaining attempts. The model can propose a step.'],
        ['23','Propose lookup','In a naive loop each timeout is returned to the model as another reason to retry the same lookup.'],
        ['32','Timeout again','No new information appears. Each iteration adds delay and cost and may overload an already slow dependency.'],
        ['13','Limit attempts','The controller validates the order and actor, allows only a bounded number of safe retries and stops on a deadline or repeated unchanged result.'],
        ['10','Report uncertainty','Return the last verified status with its time, or clearly state that status is unavailable. Test success, repeated timeout and cancellation.']
      ],'Which part must enforce the limit?', 'The controller that executes operations. Instructions to a model cannot guarantee an upper bound.'),
      L('approval','Suggest an edit before applying it','A writing tool suggests a change to a shared document. The document changes again while the author reads the suggestion.', 'Author|Assistant|Policy|Document',[
        ['01','Draft correction','Capture the current document version and the proposed change. Display the expected result to the author.'],
        ['13','Replace document','A naive integration writes a full updated snapshot as soon as the assistant returns it.'],
        ['33','New text erased','A collaborator added a paragraph while the suggestion was being prepared. The old snapshot lacks that paragraph.'],
        ['02','Approve the exact edit','Bind approval to the document ID, version and proposed edit. Recheck access when writing and require an expected version.'],
        ['23','Reject stale edit','A version mismatch returns a conflict. Recompute the preview and ask again. Verify the collaborator’s text survives and replay cannot duplicate the change.']
      ],'Does access to read a document grant write access?', 'No. Authorize each operation separately at the point where it executes.'),
      L('evaluation','Measure whether answers improve','A new assistant answers more questions but sometimes invents references. Decide how to compare the two versions.', 'Cases|Runner|Review|Release',[
        ['01','Freeze examples','Create representative questions with accessible evidence, expected answers and cases that require abstention.'],
        ['12','Count replies','A first metric rewards answering everything. The new version rises from 80 to 98 replies on 100 questions.'],
        ['22','Wrong incentives','Some of those extra answers have no supporting passage. Coverage alone rewards confident mistakes.'],
        ['12','Score evidence','Compare both versions on the same held-out cases. Track correctness, evidence support, appropriate abstention, response time and cost separately.'],
        ['23','Check regressions','Review changed failures by category. A permission violation can block release even with better average quality. Add a staged rollout and rollback signal.']
      ],'Why keep some examples unseen?', 'Repeatedly tuning against the same examples can make scores rise without a real improvement on new questions.')
    ]
  }
];
