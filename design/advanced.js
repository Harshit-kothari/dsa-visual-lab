import {lesson as L} from './course.js';

export const advanced = [
  {
    id:'interfaces',title:'Service boundaries and API contracts',
    subtitle:'Start with a user action. Decide which component owns the rule, what a caller can rely on and what to do when the world changes between calls.',
    scope:'Modular monoliths, microservices, remote calls, batching, pagination, tenant isolation, object authorization, webhooks, acknowledgements and duplicate delivery.',
    drill:'Design a reporting service for two companies. Sketch a list endpoint, a download and a completion callback. Insert a report between pages, revoke access during a download attempt and lose a callback response. Trace each outcome.',
    terms:[
      ['Module and service','A module groups behavior behind an interface. A service runs behind a communication boundary and can be deployed separately. A single application can contain many modules.'],
      ['Network round trip','The time for a request to travel to a remote component and for its response to return. Sequential round trips add to the time spent waiting.'],
      ['Cursor','A bookmark describing where to continue a query. A stable sort order and a unique tie breaker tell the next query which records follow it.'],
      ['Tenant','An organization or workspace sharing infrastructure with others. Access to one tenant should reveal only the resources that the user may read there.'],
      ['Authorization','Check whether this actor may perform this action on this resource now. Authentication establishes who the actor is.'],
      ['Webhook','A service sends an HTTP request to a registered destination when an event occurs. A retry may deliver the same event more than once.']
    ],
    lessons:[
      L('modular','When should a module become a service?','A shop needs a price for every item in a basket. Draw the ownership boundary first, then measure the cost of putting a network between the two teams.', 'Shopper|Checkout|Prices|Catalog',[
        ['01','Five items to price','Checkout owns the basket. Pricing owns discounts. Give pricing an operation that accepts a basket and returns a quote with its pricing version. Both modules can initially run in one application.'],
        ['12','One remote call per item','Try deploying pricing separately. Checkout asks about each item in sequence. Assume each network round trip costs 20 ms and ignore computation for this estimate.'],
        ['21','100 ms of waiting','Five calls cost 5 × 20 = 100 ms before any calculation. A price change between calls could even mix versions. Ten more items would add another 200 ms.'],
        ['12','Pass the whole basket','Keep a clear module interface. If the teams need separate deployments, send one batch and have pricing read one consistent catalog version. Otherwise the same operation can stay local.'],
        ['23','Check one version','The batch pays one 20 ms network round trip in this model. A local call avoids that trip. Test an unknown item, a price update and a large cart. Measure computation and payload size separately.']
      ],'When would you pay for a separate service?', 'A price engine might need independent releases, failure isolation or much more computing capacity than checkout. Show which requirement pays for the new deployment and recovery work.'),
      L('cursor','A moving list between pages','A reader scrolls through articles ordered by decreasing ID. Return each of the original six articles once even as newer ones arrive.', 'Reader|API|Articles|Page',[
        ['01','Request three articles','Start with 9, 8, 7, 6, 5, 4. Assume IDs are unique, immutable and increase with each publication. The first page contains 9, 8, 7.'],
        ['12','Skip three next time','An offset tells the store how many rows to skip. On the unchanged list, skipping three would return 6, 5, 4.'],
        ['23','Article 10 arrives','The list is now 10, 9, 8, 7, 6, 5, 4. Skipping three returns 7, 6, 5. The reader sees 7 twice because a position moved.'],
        ['12','Continue below ID 7','Send the last displayed ID in a cursor. Ask for IDs strictly below 7, in descending order, with a limit of three. Keep the same filters and access checks on each request.'],
        ['23','Return 6, 5, 4','Join the pages and check that all six original IDs appear once. A refresh can show 10. For a point-in-time export, use a stable snapshot if records can change or disappear.']
      ],'What if two articles have the same publication time?', 'Order by publication time and a unique ID together. Keep both values in the cursor and request rows strictly after that pair in the chosen order.'),
      L('tenant','Two workspaces, one report number','Red and Blue both have a report numbered 7. Make the shared cache fast while protecting the boundary between their users.', 'Reader|API|Policy|Cache',[
        ['01','Open Red report 7','Identify the signed-in reader and their selected workspace. A report number is unique only inside that workspace. The complete resource identity is the pair Red and 7.'],
        ['13','Cache by number','An early implementation verifies Red membership, loads the report and saves it under the key 7. It checks permissions only when it needs the database.'],
        ['31','Wrong workspace','A Blue member asks for their own report 7. The cache returns Red’s bytes. A correct database filter cannot protect a response that never reaches the database.'],
        ['12','Authorize every read','Use a trusted identity and verify current membership and report permission before serving data. Restrict the database lookup to that workspace and report. Repeat the policy check even on a cache hit.'],
        ['13','Separate Red and Blue','Include tenant and report ID in the cache key. Include the permitted view if users see different fields. Warm both entries, revoke one reader and verify the revoked reader receives no bytes.']
      ],'Is a workspace prefix enough by itself?', 'No. A name identifies a resource. The policy still has to decide whether this reader may access it. Test an existing member, a removed member and a member of another workspace.'),
      L('webhooks','A callback arrives twice','A shipping partner sends event E7 when a parcel ships. The receiver should apply the change once even if the first response is delayed.', 'Partner|Receiver|Inbox|Shipment',[
        ['01','Deliver event E7','A webhook lets the partner notify a registered endpoint. The partner needs an acknowledgement so it knows when to stop retrying. Give each event a stable identity across attempts.'],
        ['13','Apply immediately','The first receiver appends a shipped entry to the tracking history, then sends a success response. The partner times out before the response arrives.'],
        ['01','Second attempt','E7 returns. Appending again creates two entries from one shipment. The sender cannot tell whether its first call failed before or after the change.'],
        ['12','Store before replying','Verify the sender using its documented library. Atomically insert the event in a durable inbox keyed by partner and event ID. Acknowledge after commit, including a previously recorded valid duplicate.'],
        ['23','One tracking entry','A worker applies the update and marks the inbox record processed in the same database transaction. Replay both deliveries and a worker restart. Two requests should yield one tracking entry.']
      ],'What if the change also sends an email?', 'A database transaction cannot commit an external email atomically. Record a pending notification with the change, then retry through a delivery service that deduplicates by a stable notification ID.')
    ]
  },
  {
    id:'coordination',title:'Ordering, agreement and overload',
    subtitle:'Follow two machines that disagree about time or state. Set a precise rule for which answer is safe and when to stop accepting more work.',
    scope:'Clock skew, happens-before, Lamport clocks, replica quorums, version reconciliation, request deadlines, circuit breakers, recovery probes, fixed windows and token buckets.',
    drill:'Draw a three-replica document store. Choose read and write counts, freeze one copy and pause the preview service. Decide which operations may continue and how much traffic to admit during recovery.',
    terms:[
      ['Clock skew','Two machines may report different wall-clock times at the same instant. Synchronization can reduce the difference without guaranteeing that all clocks agree.'],
      ['Happens-before','An event precedes a later event on the same process. A message send also precedes its receipt. Chains of these relationships establish causal order.'],
      ['Logical clock','A counter labels events according to ordering rules. Its differences do not measure elapsed seconds.'],
      ['Quorum intersection','When read and write sets overlap, at least one participant in the read also saw the write. The reader still needs a rule for reconciling versions.'],
      ['Circuit breaker','A caller tracks repeated failures and temporarily stops sending requests to an unhealthy dependency. It admits a limited number of probes to check recovery.'],
      ['Token bucket','A bounded store of request credits replenishes over time. Capacity limits an immediate burst while the refill rate controls long-term throughput.']
    ],
    lessons:[
      L('clocks','A reply appears before its request','A sender records 105 seconds. The receiving machine records 98. Rebuild the causal order without assuming their clocks agree.', 'Sender|Network|Receiver|Timeline',[
        ['01','Send at 105','An event is one change we want to order. Sending a message must happen before receiving that same message. The sender writes its local wall time of 105 in a log.'],
        ['12','Receive at 98','The receiving machine’s clock is behind. It records 98 for receipt and sends its log to a shared timeline.'],
        ['23','Receipt sorts first','Sorting the two records by wall time puts receipt before send. Subtracting the clocks yields a misleading negative seven seconds.'],
        ['02','Carry logical time 1','Replay with both logical counters at zero. Increment before sending, so the message carries 1. On receipt take the larger of the local and incoming counters, then add one.'],
        ['23','Receipt gets 2','The receiver assigns max(0, 1) + 1 = 2. The timeline now respects the send and receive order. For durations, time the round trip with a monotonic clock on one machine.']
      ],'If event X has 3 and event Y has 5, did X cause Y?', 'The numbers alone cannot establish that. Independent events can receive different numbers too. Follow the message links or track richer causal information such as vector clocks.'),
      L('quorum','Which replicas must answer?','Three fixed replicas hold a setting. A single writer assigns increasing versions. After a completed write, can a read still return the old setting?', 'Client|Copy A|Copy B|Copy C',[
        ['01','Write version 2','All three copies start at version 1. The service sends version 2 to each and promises success after two durable acknowledgements. Call that write count W = 2.'],
        ['02','A and B confirm','A and B store version 2. C is delayed and still has version 1. The client already received a successful write response.'],
        ['30','One stale reply','With a required read count R = 1, the client can accept C alone. The completed write touched two replicas and the read touched a third. These sets can be disjoint.'],
        ['03','Require two responses','Set R = 2. Any two of the three must include A or B. With N = 3 copies, R + W = 4 exceeds N, so a read and completed write must overlap.'],
        ['20','Choose newest version','Suppose C returns 1 and B returns 2. Compare the versions and return 2. Test again with B unavailable. With two unavailable copies this policy cannot complete a read.']
      ],'Does overlap alone guarantee every consistency property?', 'No. This example assumes a fixed replica set, a single ordered writer and no concurrent updates. Handling unfinished writes, competing writers and changing membership needs additional rules.'),
      L('breaker','When to stop calling a slow service','A catalog can show product details without recommendations. Keep the main page responsive when recommendations stop answering.', 'Reader|Catalog|Breaker|Recommender',[
        ['01','Open the catalog','Identify what the page must deliver. Product details are essential and recommendations are optional. Reserve only a bounded part of the page deadline for that optional call.'],
        ['23','Allow normal calls','A closed breaker lets calls pass. In the first design each request waits for its own timeout, even while previous requests already show that recommendations are unavailable.'],
        ['32','Three timeouts','Every new page continues to wait. Occupied workers can delay unrelated requests. Count three consecutive dependency timeouts as the threshold in this example.'],
        ['12','Open for ten seconds','On the third timeout, open the breaker. For ten seconds skip this dependency and return product details without recommendations. Bound concurrent calls too, since some requests were already in flight.'],
        ['23','Probe once','After the cooldown allow one trial while other requests keep the fallback. A successful trial closes the breaker. A timeout opens it for another cooldown. Test both outcomes with a controlled clock.']
      ],'What if the dependency checks access permissions?', 'Omitting recommendations is safe. Skipping a required policy decision could expose private data. If valid permission cannot be established, defer or deny the protected operation.'),
      L('bucket','Ten requests across one boundary','A gateway wants a steady rate of five requests per second and space for a short burst of five. Compare two policies with the same arrivals.', 'Client|Gateway|Limiter|Service',[
        ['01','Two groups of five','Five requests arrive at 0.99 seconds and another five at 1.01 seconds. The groups are only 20 milliseconds apart. Assume all requests share one quota.'],
        ['12','Reset every second','A fixed window counts the first five against the interval starting at zero. It resets to zero at one second, so the second group also fits.'],
        ['13','Ten pass in 20 ms','Both windows obey their own limit, but the service absorbs twice the intended immediate burst. The reset time matters as much as the count.'],
        ['12','Refill continuously','Replay with a bucket initially holding five tokens. Spend one per accepted request and refill at five per second up to capacity. The first group empties the bucket.'],
        ['13','Only 0.1 token','After 0.02 seconds the bucket has gained 5 × 0.02 = 0.1 token. No second-group request has a full token. At 1.19 seconds one request can pass if none was accepted in between.']
      ],'What if two gateways each own a full bucket for the same client?', 'Together they can admit ten immediately. Route a quota to one owner, coordinate atomic updates or divide the budget across gateways and state how much imbalance is acceptable.')
    ]
  },
  {
    id:'evolution',title:'Changing a live system',
    subtitle:'Deploy a feature, move its data, survive losing a region and estimate its operating cost. Make the rollback decision before starting a change.',
    scope:'Compatible schema changes, backfills, rollback, canary releases, cohorts, regional disaster recovery, fencing, recovery objectives, CDN economics and network egress.',
    drill:'Move a document service to a new data model. Write a phased rollout with a rollback point. Inject an old writer, a failing release and a regional outage. Estimate the transfer cost of serving a day of downloads.',
    terms:[
      ['Backfill','Populate a new field or store from existing records. Work in restartable batches that avoid overwriting newer writes.'],
      ['Canary release','Expose a candidate version to a small share of traffic and compare it with a stable version before exposing more users.'],
      ['Cohort','A group of requests or users sharing an attribute such as a release version. Compare groups with similar traffic and workloads.'],
      ['Recovery objectives','A recovery time objective sets a target for how quickly service returns. A recovery point objective sets a target for how much recent data may be lost, measured in time.'],
      ['Fencing','Prevent an old writer from making further changes after authority transfers. A storage system can enforce this by checking a generation on each write.'],
      ['Egress','Data leaving a network or service. Track each transfer path separately because network providers can charge different rates for different paths.']
    ],
    lessons:[
      L('migration','Rename a field without losing edits','A profile service wants to replace name with display_name. Old and new application versions may both be running as existing records are copied.', 'Old app|Profile DB|Backfill|New app',[
        ['01','Read name at v1','The old application expects name. Renaming the column immediately would break those readers. Add the new column first and keep the original available.'],
        ['12','Copy a snapshot','A background job reads Sky at version 1. It intends to fill display_name later. In the meantime the old application still accepts edits.'],
        ['01','Edit arrives at v2','The user changes name to River at version 2. A blind copy of the earlier Sky could leave the two fields disagreeing. Switching readers now would appear to undo the edit.'],
        ['31','Guard the copy','First ensure every active writer updates both fields together, using a compatibility layer or waiting for old writers to drain. Copy only when the source version still matches. Reread changed rows and retry safely.'],
        ['13','Verify River twice','Check that both fields read River at version 2. Compare old and new reads across the dataset before switching traffic. Keep both writes through the rollback period and retire name only after all old users are gone.']
      ],'What happens if a batch crashes halfway through?', 'Checkpoint committed ranges. Repeating a range should be harmless because the job checks current versions and never replaces newer data with an older snapshot.'),
      L('canary','A small release hides a big regression','A new search version handles one in ten requests. Decide whether to continue the rollout after 1,000 requests.', 'Router|Stable|Candidate|Monitor',[
        ['01','Route 900 to stable','Use the existing version as a control. Nine of its 900 requests fail, a rate of 1%. Keep traffic assignment comparable across clients and regions.'],
        ['02','Route 100 to new','The candidate receives 100 requests and fails eight. The first dashboard combines both releases into one success metric.'],
        ['23','17 failures overall','Across all traffic the error rate is 17 / 1,000 = 1.7%. A global alarm at 2% stays silent even as the candidate harms its users.'],
        ['13','Compare by version','Compute 8 / 100 = 8% on the candidate and 9 / 900 = 1% on the control. The observed gap is seven percentage points. Check the sample size, client mix and latency too.'],
        ['30','Pause and investigate','With a predeclared stop rule for this gap and sample, route traffic back to stable. Verify the error rate recovers. Increase exposure only after fixing and retesting the candidate.']
      ],'Why compare a control running at the same time?', 'A shared dependency or sudden traffic change can hurt both versions. A current control makes those changes easier to distinguish from a release-specific regression.'),
      L('failover','A region disappears mid-write','The primary accepts one versioned write per second. The standby copies updates asynchronously. Decide which writes could disappear if you switch now.', 'Client|Primary|Standby|Control',[
        ['01','Confirm through v105','The primary acknowledges writes 101 through 105. Acknowledgement here requires a durable local write. Remote copying happens later.'],
        ['12','Standby has v102','The standby has only reached 102 when the primary becomes unreachable. At one write per second it is three seconds behind.'],
        ['32','Promote immediately?','Immediate promotion could lose 103, 104 and 105. The old primary may also still be accepting writes during a network split. Two active writers can create conflicting histories.'],
        ['31','Fence the old writer','Before enabling a replacement, establish exclusive write authority through a reliable control mechanism. If the old writer cannot be fenced, hold writes. Compare the possible three-second gap with the agreed recovery objective.'],
        ['32','Check recovery goals','If losing that interval is acceptable and fencing is verified, promote the standby and redirect clients. Otherwise recover the missing writes first. Measure the outage, verify accepted versions and reconcile before rejoining the old region.']
      ],'Would a faster traffic redirect protect unreplicated writes?', 'Routing changes where clients connect. A zero-loss requirement for acknowledged writes needs a durability protocol that includes the required remote failure domain before replying, with a latency and availability cost.'),
      L('cost','Count the bytes behind a cache hit','Ten thousand readers each download a 2 MB public file. Separate traffic reaching the origin from traffic reaching readers before comparing costs.', 'Readers|Edge|Origin|Ledger',[
        ['02','10,000 downloads','Assume identical 2 MB responses and decimal units, with 1 GB equal to 1,000 MB. Ignore protocol overhead, retries and compression.'],
        ['23','20 GB directly','Without a cache, the origin sends 10,000 × 2 MB = 20,000 MB, or 20 GB. Multiply by the direct transfer rate per GB for this route.'],
        ['13','A misleading estimate','An 80% cache hit rate leaves 2,000 misses. Calling 4 GB the total transfer overlooks the file bytes the edge still delivers to every reader.'],
        ['12','Count each path','The origin sends 2,000 × 2 MB = 4 GB to the edge. The edge sends the full 20 GB to readers. Apply separate rates to origin fills, edge delivery and requests.'],
        ['13','Compare both totals','For this simplified model compare 20 times the direct rate with 4 times the fill rate plus 20 times the edge rate and any extra fees. Test zero hits and all hits. A smaller origin load alone does not guarantee a lower bill.']
      ],'Would an 80% request hit rate always save 80% of origin bytes?', 'Only with equally sized responses under these assumptions. A few misses for very large files can dominate transfer. Measure the fraction of bytes served from cache as well.')
    ]
  }
];
