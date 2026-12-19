import { lesson as L } from './course.js';

export const systems = {
  events: [
    L('queue','Queues absorb bursts, not endless overload','A photo service accepts 50 images per second for ten seconds. Workers can resize only 30 per second.', 'Uploads|Queue|Workers|Album', [
      ['01','50 jobs/s','A queue holds work until a consumer can process it. Each job refers to an uploaded file.'],
      ['12','30 jobs/s','The workers take 30 each second. The other 20 remain queued after the first second.'],
      ['11','200 waiting','After ten seconds 200 jobs are waiting. A growing queue delays users even when uploads return quickly.'],
      ['12','Drain at 30/s','If arrivals stop, the backlog drains in about 6.7 seconds in this steady-rate model. If arrivals continue, add capacity or slow admission.'],
      ['23','Check oldest job','Measure both queue depth and the age of the oldest waiting item. Bound retries and isolate repeatedly failing jobs.']
    ],'Would another queue double the resize rate?', 'No. Processing capacity is the bottleneck. Extra queues can isolate workloads but cannot resize a photo.'),
    L('delivery','Crash between effect and acknowledgement','A worker sends a receipt and crashes before the queue knows it finished. Make duplicate delivery harmless.', 'Queue|Worker|Sender|Ledger', [
      ['01','Deliver event 17','At-least-once delivery means the consumer may receive an event again if acknowledgement is missing.'],
      ['12','Send receipt','The sender accepts the email. The worker fails before it can acknowledge the event.'],
      ['01','Redeliver 17','The replacement worker sees the same task. Sending blindly can create a duplicate.'],
      ['12','Use operation 17','Use a sender that deduplicates the stable operation ID across attempts. Keep its record for the entire retry window.'],
      ['13','Record success','Persist the accepted outcome and acknowledge only after durable handling. A local ledger alone cannot close a gap at an external provider.']
    ],'Why not acknowledge first?', 'A crash after acknowledgement but before sending loses the email. The queue would have no reason to deliver it again.'),
    L('outbox','Publish an event after an order','A purchase and its notification must survive a crash between a database and a message broker.', 'Order API|Database|Relay|Broker', [
      ['01','Commit order 9','The order is now durable. A fulfillment worker still needs to hear about it.'],
      ['03','Publish separately','The first design writes the database and then sends an event using a second independent operation.'],
      ['03','Publisher crashes','A crash in the gap leaves a real order with no fulfillment job. Reversing the order can publish an uncommitted order.'],
      ['01','Save order + event','Store the order and a pending outbox record in one database transaction. Both changes survive or both disappear.'],
      ['23','Relay event 9','A relay reads committed records and publishes them. A crash before marking delivery can still create duplicates, so consumers deduplicate.']
    ],'How would you detect a broken relay?', 'Track the oldest pending event and the rate of successfully forwarded events. A healthy order API can hide a growing backlog.'),
    L('saga','A multi-step checkout','Reserve a room and collect a payment through independent services. Decide how to recover after one step fails.', 'Coordinator|Hotel|Payments|Support', [
      ['01','Hold room','A saga splits work into local transactions. Keep a durable record of each completed step.'],
      ['02','Request payment','A first version assumes every payment request ends with an immediate yes or no.'],
      ['20','Reply lost','A missing reply leaves the outcome unknown. Charging again with a new key could charge the guest twice.'],
      ['02','Resolve by key','Check the original operation. If it definitely declined, compensate by releasing the hold. If paid, confirm the reservation.'],
      ['03','Reconcile unknowns','Record unresolved operations for retry or review. A compensation is new work that can also fail, so make it safe to repeat.']
    ],'What if payment succeeds after a hold expires?', 'Do not silently allocate a room already sold to someone else. Follow an explicit refund or rebooking policy.')
  ],
  operations: [
    L('observability','Follow one slow request','A dashboard says checkout is slow. Decide what to measure before changing code.', 'Browser|Checkout|Database|Trace', [
      ['01','900 ms total','A metric summarizes many requests. The high percentile tells you some requests are slow, but cannot explain one of them.'],
      ['12','Query takes 60 ms','Looking only at database duration leaves 840 ms unexplained. Parallel operations can also overlap.'],
      ['13','Logs lack IDs','Thousands of unrelated log lines arrive together. Timestamps alone are a weak way to join them.'],
      ['13','Carry a trace ID','Use correlated spans, timed records of operations within a request. The long span shows an 800 ms wait for a connection.'],
      ['30','Check pool wait','Compare across slow and fast traces. Add a pool-wait metric and test the suspected bottleneck under load without logging sensitive data.']
    ],'Why keep metrics as well as sampled traces?', 'Metrics can show overall rates and distributions. Sampling may miss an important group of requests.'),
    L('budget','Reliability and error budgets','Set an objective that 99.9% of eligible requests succeed over a month. Work out when to slow releases.', 'Requests|Measure|Budget|Deploy', [
      ['01','1M requests','Define success and which requests count. The observed fraction of good requests is a service-level indicator.'],
      ['12','Target 99.9%','The objective permits 0.1% failures. One million eligible requests yield a budget of 1,000 failures.'],
      ['22','700 failures','An incident consumes 70% of that budget. The same failure count would have a different meaning at a different volume.'],
      ['23','Canary rollout','Send a small share to a new version. Compare failure and latency rates with the old one and stop a bad release early.'],
      ['31','300 left','With the same denominator only 300 more failures fit the objective. Set alerts on how quickly the budget burns.']
    ],'Is this the same as a downtime budget?', 'No. This objective counts requests. A minute at peak traffic can consume more budget than a quiet hour.'),
    L('overload','Rate limits and retry storms','A failing dependency causes every caller to retry at once. Keep useful requests moving.', 'Client|Gateway|Service|Dependency', [
      ['01','100 requests/s','Assume 100 original requests per second. The service calls one dependency for each request.'],
      ['23','Timeout','Clients wait for a slow dependency and hold resources that other requests need.'],
      ['12','Up to 300/s','If every request times out twice and retries twice, each original can cause three attempts. Synchronized retries create spikes.'],
      ['01','Admit a bounded rate','A token bucket spends one token per request and refills at a fixed rate. Its capacity limits bursts. Reject excess requests with retry guidance.'],
      ['23','Probe recovery','Bound the total deadline. Retry safe operations with backoff and random jitter. A circuit breaker can pause calls and allow a few recovery probes.']
    ],'Why agree on one retry layer?', 'Three attempts at each of two nested layers can produce nine calls to the dependency for one original request.'),
    L('restore','Recover from an accidental deletion','A bad deployment removes orders. Decide how much data loss and recovery delay the business can tolerate.', 'App|Primary|Replica|Backup', [
      ['01','Wrong deletion','A mistake removes valid records at noon. The team needs a known good recovery point.'],
      ['12','Copy changes','Replication keeps a second machine current. It also faithfully propagates a valid but mistaken delete.'],
      ['22','Both copies empty','Failing over now returns the same missing data. Availability and historical recovery solve different problems.'],
      ['31','Restore in isolation','Restore a verified backup to a separate environment and replay retained logs to just before the mistake. Reconcile later legitimate writes.'],
      ['10','Check recovery','Compare actual data loss with the recovery point objective and elapsed downtime with the recovery time objective. Rehearse before an incident.']
    ],'Which target does an hourly backup address?', 'It can help a data-loss target if successful and recoverable. It gives no guarantee about how long restoring the service will take.')
  ],
  systems: [
    L('short-links','Design a URL shortener','Convert a long address into a stable short code. Optimize the far more frequent redirects.', 'Visitor|API|Link store|Cache', [
      ['01','Create a short link','Accept a permitted destination, choose an unused code and store the mapping with its owner and expiry.'],
      ['12','GET /abc','The simple path looks up abc and returns an HTTP redirect. Record a missing or expired code as unavailable.'],
      ['12','One viral URL','Millions of identical reads hit one database key. Splitting by code still sends this key to one shard.'],
      ['13','Cache abc','Cache the mapping for a bounded time. Guard creation with a unique key and retry a code collision.'],
      ['30','Check expiry','Reject expired links even on a hit. For links that can be disabled, plan invalidation and avoid unbounded permanent client caching.']
    ],'How do editable destinations affect the design?', 'They require a policy for stale redirects, invalidation and ownership checks. Permanent browser caching can prevent timely changes.'),
    L('feed','A feed for a celebrity','Build a timeline that reads quickly without copying a post a hundred million times on the critical path.', 'Writer|Posts|Timelines|Reader', [
      ['01','Save one post','Store each post once with its author, timestamp and stable ID.'],
      ['31','Merge on read','A first reader fetches recent posts from all followed authors, then merges them. Following thousands makes each read expensive.'],
      ['12','Copy to everyone','Precomputing timelines speeds reads, but a celebrity with 100 million followers makes a huge write burst.'],
      ['12','Hybrid delivery','Fan ordinary posts out asynchronously as IDs. Keep celebrity posts for a separate merge when readers open the feed.'],
      ['23','Merge and filter','Combine both sources in a stable order, remove duplicate IDs and apply current visibility rules. Test unfollows and deleted posts.']
    ], 'Why store IDs instead of whole posts?', 'It is cheaper to fan out references and easier to apply edits and removals when hydrating the current post.'),
    L('chat','Chat after a disconnect','Two phones exchange messages. Restore missing messages when one device goes offline.', 'Sender|Chat API|History|Receiver', [
      ['01','Send message M','Give each send a stable client ID. Define whether the checkmark means stored, delivered or read.'],
      ['13','Push to phone','A live WebSocket is fast while both parties are connected.'],
      ['13','Recipient offline','A socket-only design loses the message when the recipient disconnects. The sender can also retry after a lost acknowledgement.'],
      ['12','Persist sequence 42','Save the message before acknowledging it. Enforce uniqueness by sender and client ID. Assign an order within the conversation.'],
      ['23','Resume after 41','The receiver requests messages after its last durable position and gets 42. Deduplicate any overlap with the live stream.']
    ],'Do unrelated conversations need one global sequence?', 'Usually no. Ordering per conversation avoids a single global bottleneck. Specify how edits and deletions are represented.'),
    L('video','Stream a video on a weak connection','Deliver a long video to a phone whose bandwidth changes during playback.', 'Creator|Encoder|CDN|Phone', [
      ['01','Upload original','Save a durable original and schedule a background encoding job. The viewer should not wait on an upload connection.'],
      ['03','One large file','A single high-quality stream needs 8 megabits per second to play continuously.'],
      ['33','Link drops to 3','The player consumes data faster than it receives it. A finite playback buffer eventually empties.'],
      ['12','Encode variants','Create aligned short segments at several bitrates and publish a manifest describing them. Cache popular segments near viewers.'],
      ['23','Choose 2 Mb/s','The phone switches to a lower bitrate for the next segment. Check startup delay, rebuffering and quality as bandwidth recovers.']
    ],'What cost comes with extra bitrates?', 'More encoding work, storage and cache entries. Choose the ladder using device capabilities and real network conditions.')
  ],
  ml: [
    L('baseline','A prediction needs a baseline','Only ten of 1,000 messages are spam. Decide whether a classifier helps before designing a training cluster.', 'Messages|Labels|Model|Review', [
      ['01','10 spam · 990 good','A feature is information available at prediction time. A label is the later known outcome used for evaluation or training.'],
      ['02','Always say good','This simple rule needs no training. It predicts 990 of 1,000 examples correctly.'],
      ['23','99% accuracy','It catches zero spam. Accuracy hides failure on the rare class that motivated the project.'],
      ['23','8 hits · 2 false','A candidate flags 10 messages, eight really spam. Precision is 8/10 flagged. Recall is 8/10 actual spam.'],
      ['31','Review mistakes','Two legitimate messages were flagged and two spam messages slipped through. Choose a decision threshold using the cost of each error.']
    ],'What changes if false alarms are especially costly?', 'Prioritize precision, consider review before blocking and measure the resulting loss of recall on held-out data.'),
    L('leakage','A model that knows the future','Predict cancellations at booking time. Reconstruct exactly what was known then.', 'History|Features|Train|Test', [
      ['01','Book on Monday','The model may use past trips and the current quote. A later refund does not exist at decision time.'],
      ['12','Use refund flag','A training table assembled today accidentally includes the future refund record.'],
      ['23','Too good in testing','A random split still carries the future flag into both sets. The score collapses when real requests lack it.'],
      ['01','As-of features','Build each feature using only events available at the prediction time. Fit transforms on training data alone.'],
      ['23','Test a later month','Use past data to predict later bookings once their outcomes have matured. Compare offline features with production values.']
    ],'Can splitting by time alone fix a future feature?', 'No. Each row must also respect the prediction cutoff. Otherwise a future fact can leak into either side of the split.'),
    L('recommend','Project · build recommendations','Recommend five videos without scoring a million titles on every request.', 'Viewer|Candidates|Ranker|Feedback', [
      ['01','Top five popular','Start with recent popular videos. This baseline works even when the viewer has no history.'],
      ['02','Score everything','A personalized model might consider every title. One million sequential scores at 10 microseconds each would take 10 seconds.'],
      ['22','Miss a 100 ms goal','Even with a better model, searching the entire library can exceed the response deadline.'],
      ['12','Retrieve 200','Represent viewers and items with vectors called embeddings. Retrieve nearby candidates, filter unavailable items, then score a small set carefully.'],
      ['23','Compare the top 5','Measure whether held-out relevant items appear in the top five. Compare latency, diversity and cold-start results against popularity before a controlled experiment.']
    ],'Can a great ranker fix a missing candidate?', 'No. Measure candidate recall separately because a ranker can only reorder what it receives.'),
    L('retrieval','An assistant grounded in documents','Answer a question about a current policy using only material the reader is permitted to see.', 'Question|Retrieval|Model|Reader', [
      ['02','Ask a policy question','A language model generates tokens, small pieces of text. Attention lets it combine information from the supplied context.'],
      ['23','Answer from memory','A model may produce plausible wording based on older training material.'],
      ['33','Outdated answer','The policy changed last week. Fluency alone gives no evidence that the underlying claim is current.'],
      ['12','Retrieve passages','Search authorized, versioned documents. Provide relevant passages and identifiers within a limited context budget. Treat retrieved text as data.'],
      ['23','Verify each claim','Check citations against the passages. Abstain when evidence is insufficient. Test outdated, missing and access-restricted questions separately.']
    ],'What should you measure beyond answer quality?', 'Measure retrieval coverage, citation support, unauthorized disclosure, abstention, latency and cost per request.')
  ]
};
