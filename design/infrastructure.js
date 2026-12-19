import { lesson as L } from './course.js';

export const infrastructure = {
  network: [
    L('dns','From a URL to a connection','A phone opens a new shop for the first time. Identify the separate jobs of DNS, transport and encryption.', 'Phone|DNS|Old host|New host', [
      ['01','Resolve the name','DNS translates a name into addressing information. A resolver can return an address from its cache.'],
      ['02','Connect to A','For HTTPS over HTTP/2 the client establishes TCP, then uses TLS to authenticate the host and encrypt traffic.'],
      ['02','Old address cached','The site moves to B. Some clients still contact A because their cached answer has not expired.'],
      ['01','Refresh address','Plan the transition in advance. Lower the time to live before the move and keep the old host serving during the overlap.'],
      ['03','Connect to B','After refresh the phone reaches B. The certificate must still match the original hostname. DNS alone proves no server identity.']
    ],'Why can a migration fail for only some people?', 'Their resolvers may have cached different answers at different times. Keep both paths working during the transition.'),
    L('api','Give retries a stable identity','A client wants to create one order. The server succeeds, but the phone never receives the response.', 'Phone|Orders API|Order store|Reply', [
      ['01','POST order','Agree on a request body, amount, currency, caller identity and success or error response.'],
      ['12','Create order 51','The server commits the purchase. The network times out before the response reaches the phone.'],
      ['01','POST again','A fresh create request could make order 52. A timeout tells the caller nothing about whether a write committed.'],
      ['12','Save request key','On the improved run the phone uses the same unique operation key on both attempts. Save it with the order and enforce uniqueness per caller.'],
      ['13','Return order 51','Replay the original outcome for the same key and payload. Reject reuse for a different payload. Define how long the key survives.']
    ],'Why not deduplicate by cart contents?', 'Two deliberate orders could contain identical items. An operation key distinguishes user intent from retransmission.'),
    L('push','Polling or a live connection?', 'A scoreboard changes at unpredictable times. Keep viewers current without asking for the same score every second.', 'Viewer|Edge|Score API|Events', [
      ['02','What is the score?','Polling means the client repeatedly asks for the current value. One request is easy to implement.'],
      ['02','Once a second','With 10,000 viewers this becomes 10,000 requests per second, even between goals.'],
      ['20','No change','Most responses repeat the same value. Longer polling intervals reduce work but delay updates.'],
      ['31','Goal scored','Push changes to connected viewers. Server-sent events fit a one-way text feed. WebSockets allow messages in both directions.'],
      ['10','Resume from 42','Use a last-seen event ID on reconnect. Replay missed events when available or send a fresh snapshot. Budget for open connections.']
    ],'When is ordinary polling acceptable?', 'A small dashboard updated every few minutes may need neither a live connection nor a replay log.'),
    L('edge','Proxy, load balancer and CDN','Separate the jobs of routing, sharing work and serving a nearby copy of a public file.', 'Browser|Edge cache|Router|Origin pool', [
      ['03','Fetch a poster','A browser first asks the origin server for a public 2 MB poster.'],
      ['03','1000 downloads','Serving every request from the origin transfers 2 GB there for this single version.'],
      ['33','Busy origin','The server spends capacity sending identical files and delays personalized requests.'],
      ['12','Miss → proxy','A content delivery network stores public copies near readers. On a miss a reverse proxy can route the request to a healthy origin.'],
      ['10','Hit → 2 MB','With one shared cache and one miss, the origin sends 2 MB. Viewers still collectively receive 2 GB. Keep private receipts outside that shared cache.']
    ],'What does a load balancer change?', 'It distributes requests across backends. It does not by itself make a request disappear or reduce total response bytes.')
  ],
  sql: [
    L('tables','Keys, joins and constraints','Show all customers, including those without orders. Avoid repeating names in every order.', 'Report|Customer|Order|Result', [
      ['01','Two customers','A primary key uniquely identifies each customer. Mia has ID 7 and Ali has ID 8.'],
      ['12','Match customer ID','A foreign key on orders refers to a customer. Only Mia has an order. An inner join returns matching rows.'],
      ['23','Ali disappears','Counting the joined rows misses customers with no match. The report is incomplete.'],
      ['12','Use LEFT JOIN','Start from customers and keep each customer even when the order side is NULL. Group by customer ID.'],
      ['23','Mia 1 · Ali 0','Count the non-null order IDs. Keeping the name once in the customer table also prevents inconsistent copies after a rename.']
    ],'Why does COUNT(*) give Ali one?', 'The left join preserves one row for Ali. COUNT(order.id) ignores its null order field.'),
    L('index','Follow a B-tree index','Find one account among a million rows. Follow a small directory of key ranges to the data.', 'Query|Root|Leaf|Table', [
      ['03','Find ID 723','A direct scan compares the requested ID against rows until it finds the match or proves absence.'],
      ['33','Scan pages','Rows live on pages. A large scan can read many pages unrelated to ID 723.'],
      ['33','Repeat 1000 times','Running the lookup for every screen refresh multiplies the wasted reads.'],
      ['12','Range 700–799','A B-tree stores sorted separators. Follow the appropriate child pointers until a leaf provides the matching entry.'],
      ['23','Fetch row 723','Read the row when needed. Compare the query plan and measured reads. Every index also costs storage and writes when indexed data changes.']
    ],'Why might the planner still choose a scan?', 'Reading most of a table sequentially can cost less than many scattered lookups. Selectivity and table size matter.'),
    L('atomic','A transfer must balance','Move 20 credits between two accounts. A crash can happen after any statement.', 'Transfer|Account A|Account B|Commit', [
      ['01','A = 60, B = 10','The total starts at 70. A successful transfer must conserve that total.'],
      ['01','A becomes 40','Committing the debit separately makes it durable before the credit exists.'],
      ['13','Crash before credit','A now has 40 while B still has 10. The system lost 20 credits.'],
      ['02','One transaction','Start over. Debit A and credit B in one transaction. Validate funds and protect concurrent changes, then commit both together.'],
      ['30','A = 40, B = 30','An aborted transaction leaves the old pair. A successful commit gives the new pair. Atomicity makes those two writes one unit.']
    ],'Does atomicity alone prevent all concurrent mistakes?', 'No. Isolation and the chosen read/write operations determine whether overlapping transactions can violate a business rule.'),
    L('locks','When two transactions collide','Two editors update version 7 of a document. Preserve both users’ intent when one edit finishes first.', 'Editor A|Editor B|Row v7|Conflict', [
      ['02','Read v7','A loads the document. A version number identifies the snapshot A actually saw.'],
      ['12','B saves v8','B stores a change while A is typing. The current row is now version 8.'],
      ['02','Blind overwrite','Saving the old document without a check would erase B’s work. Holding a database lock while A types would block everyone.'],
      ['02','Require v7','Change the row only if its version is still 7, incrementing the version in the same write. The condition now fails.'],
      ['23','0 rows changed','Report a conflict, reload version 8 and offer a merge. Under frequent contention, compare with short transactions that lock rows before modifying them.']
    ],'How can locking two accounts deadlock?', 'A holds row 1 and waits for row 2 while B does the reverse. Use a consistent ordering and retry a transaction aborted by the database.')
  ],
  storage: [
    L('models','Pick storage by the question','A shop needs order histories and product details. Start from two actual read and write patterns.', 'Storefront|Orders|Products|Search', [
      ['01','List my orders','A relational store fits structured orders linked to customers and payment constraints.'],
      ['02','Fetch a product','A document can group varying product attributes when the page reads them together. A relational JSON column may also suffice.'],
      ['22','Copy all orders','Embedding every past order creates an unbounded document. Independent writes now compete to change it.'],
      ['01','Key by customer','Keep orders separately and index customer plus date for history. For huge ordered streams, evaluate a partitioned wide-column model.'],
      ['23','Search projection','Build a searchable copy only if queries warrant it. Define rebuild and freshness rules before adding another database.']
    ],'When would a key-value store be enough?', 'When the access path is mostly exact key lookup, such as session ID to session data, and required consistency and expiry behavior are available.'),
    L('cache','A cache that lies for 60 seconds','A product price changes from 20 to 15. Decide who is allowed to see the previous price.', 'Shopper|Cache|Database|Checkout', [
      ['01','Read product','A cache is a reusable copy. A miss means the product is absent from the cache.'],
      ['12','Store 20 for 60 s','The app reads 20 from storage and caches it with a 60-second lifetime to speed repeated reads.'],
      ['21','Price drops to 15','The database changes while the cache still contains 20. A hit can now return a stale price.'],
      ['21','Evict after commit','Invalidate the cached key after the write commits. Bound stale data with expiry as a fallback and guard stale refills with versions where needed.'],
      ['32','Verify at purchase','At checkout use the authoritative price or an agreed quote. Test a lost invalidation and a burst of simultaneous misses.']
    ],'What happens when a popular key expires?', 'Many callers can miss together. Coalesce concurrent fills or stagger refreshes to protect the store.'),
    L('blobs','Separate files from metadata','A creator uploads a 1 GB video. Let other people see a title before they download a byte of video.', 'Creator|API|Object store|Catalog', [
      ['01','Create video','A small metadata record can track owner, title, storage key and status.'],
      ['01','Proxy 1 GB','The first design sends the whole file through an application process before storage.'],
      ['12','Connection drops','A late failure can require a full resend. Long uploads occupy network capacity on the application servers.'],
      ['02','Upload parts','Give the authorized creator a short-lived scoped upload target. Split the blob into numbered parts and retry only missing ones.'],
      ['13','Publish when ready','Verify the complete object before marking metadata ready. Clean up abandoned uploads and check permissions on later reads.']
    ],'Why keep a pending state?', 'The metadata can exist while the upload is incomplete. Pending prevents a broken object from appearing as a playable video.'),
    L('search','An inverted index for search','Find documents containing both “blue” and “bike” without scanning each description.', 'Query|Blue|Bike|Matches', [
      ['03','Search two words','A direct search reads every document and checks for both tokens.'],
      ['03','Repeat on each edit','As the catalog grows, reading every description for every query becomes expensive.'],
      ['33','Full scan stalls','An ordinary index on the entire title does not directly answer arbitrary word membership.'],
      ['01','Blue → 2, 5, 8','Build an inverted index from each normalized token to its document IDs. Blue occurs in documents 2, 5 and 8.'],
      ['23','Bike → 5, 8, 9','Intersect the two sorted lists. Documents 5 and 8 contain both words. Update postings when descriptions change.']
    ],'What extra data supports exact phrase search?', 'Keep token positions so the engine can verify order and adjacency instead of only membership.')
  ],
  distributed: [
    L('shards','Shards and hot keys','Spread customer records across machines while keeping a predictable lookup path.', 'Router|Shard A|Shard B|Shard C', [
      ['01','One database','A shard owns a subset of the records. The first version puts everything on A.'],
      ['02','ID modulo 2','Divide by the remainder of an ID hashed into two buckets. Reads can now locate an owner without scanning both machines.'],
      ['03','Add a third shard','Changing the modulus remaps many existing keys. A very popular key also stays hot even when the average load falls.'],
      ['03','Move ranges','Use stable virtual buckets and move selected buckets to C. Consistent hashing is another way to limit movement when membership changes.'],
      ['02','Verify routing','Copy and reconcile data before switching ownership. Test old routers during cutover. A single hot key may need caching or a different key.']
    ],'Can adding shards fix every overloaded write?', 'No. All updates to one indivisible counter may still land on a single owner. Consider partitioned counters if the semantics permit.'),
    L('replication','Why your update disappears','A user edits a profile and immediately refreshes. A read replica can be behind the writer.', 'Phone|Primary|Replica|Router', [
      ['01','Set name to Jo','A primary accepts writes. A replica keeps another copy for availability or read capacity.'],
      ['10','Write committed','With asynchronous replication the primary can acknowledge before the replica applies the update.'],
      ['32','Read old name','A refresh routed to the replica still says Sam. The write succeeded but the read came from an older version.'],
      ['31','Read the writer','Route that session to the primary after a change or wait for a replica to reach the acknowledged version.'],
      ['12','Replica catches up','Refresh again and verify Jo. During a primary failure, unreplicated committed writes can be lost depending on the configured guarantee.']
    ],'What does synchronous replication cost?', 'Waiting for remote acknowledgement adds network delay and can block progress when the required replicas are unreachable.'),
    L('partition','CAP during a network split','Two regions cannot communicate. Both receive a request to claim the same username. Decide which promise takes priority.', 'Client A|Region A|Region B|Client B', [
      ['01','Claim @sam','The rule requires one globally agreed owner. A network partition means messages between regions cannot get through.'],
      ['32','Same name in B','Both sides still see @sam as free. Each would like to reply immediately.'],
      ['12','Link unavailable','If both confirm independently they violate the single-owner rule. Waiting or rejecting sacrifices availability for that operation.'],
      ['01','Require authority','Permit only an authorized leader with the required quorum to assign a name. An isolated side without authority must defer.'],
      ['23','Show pending','The isolated side may still serve a labeled cached profile. CAP concerns the choice during a partition, and different operations can make different choices.']
    ],'Does CAP require always choosing two of three?', 'No. The conflict appears during a partition when you require both linearizable behavior and a successful response at every non-failing participant.'),
    L('consensus','Three replicas agree on a log','A leader proposes a change. See why simply picking the machine with the latest wall clock is unsafe.', 'Client|Leader|Peer B|Peer C', [
      ['01','Append entry 9','A consensus protocol lets participants agree on an ordered log. The leader proposes an entry in its current term.'],
      ['11','Local write only','If the leader answers after writing only its own copy, losing that machine can lose the promised entry.'],
      ['13','C unreachable','The leader cannot wait for all three on every operation if it must tolerate one failure.'],
      ['12','B persists entry','In this three-member Raft example the leader and B form a majority. A current-term entry replicated on both can commit.'],
      ['10','Confirm entry 9','Reply after commit and application. Election and log rules protect committed entries. Neither an isolated node nor a timestamp can replace those rules.']
    ],'How many nodes are needed for progress in a group of five?', 'A majority is three. Any two majorities intersect. The protocol also needs correct voting, term and log rules.')
  ]
};
