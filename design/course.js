// Each numbered endpoint refers to one of four participants. The player never
// evaluates lesson text or treats an authored walkthrough as a live system.
export function lesson(id, title, goal, nodes, steps, question, answer) {
  return {id, title, goal, nodes: nodes.split('|'), steps: steps.map(([route,label,text]) =>
    ({from:Number(route[0]),to:Number(route[1]),label,text})), question, answer};
}

export const phases = ['Understand', 'First attempt', 'Find the limit', 'Improve', 'Verify'];
export const sections = [
  ['basics', 'How a system works', 'Start with one person trying to do one thing. Trace the request, name the rules and measure the work.',
    'Requirements and constraints, inputs and outputs, state, processes and threads, client/server, APIs, latency, throughput, percentiles, availability, storage estimates, units and traffic spikes.',
    'Draw an article search for one visitor. Explain where the truth lives, then estimate a peak minute.'],
  ['objects', 'Python object design', 'Model one process. Give every rule an owner and every dependency a reason to exist.',
    'Types, objects, fields, methods, constructors, object identity, encapsulation, immutability, value objects, inheritance, composition, polymorphism, abstract classes, protocols, UML classes and sequence diagrams.',
    'Implement Playlist and Track in Python. Prove adding to one playlist leaves the other unchanged.'],
  ['principles', 'Principles & patterns', 'Change one requirement. Notice which classes must change with it.',
    'Cohesion, coupling, SOLID, DRY, KISS, YAGNI, dependency injection, Strategy, Factory, Builder, Adapter, Decorator, Facade, Composite, Proxy, Observer, State, Command, Iterator and Singleton tradeoffs.',
    'Add a weekend price and a second payment provider without editing the rental rules.'],
  ['lld', 'Low-level design cases', 'Build class diagrams, public interfaces and testable state machines. Try a change after your first design.',
    'Use cases, invariants, entity lifecycles, exceptions, repositories, test doubles, unit and integration tests, thread safety, locks and deadlocks. Practice parking, elevator, vending, expenses, library, chess, logging, LRU and filesystem designs.',
    'Present a parking lot in 35 minutes. Implement a working allocation path, then handle two gates racing.'],
  ['network', 'Networks & APIs', 'Follow bytes between machines. Decide how peers address, authenticate and communicate with one another.',
    'IP, ports, DNS, TCP, TLS, HTTP, cookies, authentication vs authorization, REST, GraphQL, RPC, gRPC, pagination, versioning, webhooks, polling, SSE, WebSockets, proxies, gateways, load balancing and CDNs.',
    'Sketch a mobile client reconnecting after losing its network. Identify which messages can be safely retried.'],
  ['sql', 'Relational databases', 'Make invalid states hard to store. Trace how queries find and change rows.',
    'Tables, keys, constraints, joins, SQL, normalization, denormalization, query plans, B-tree and composite indexes, transactions, ACID, isolation, MVCC, locking, deadlocks, migrations and backups.',
    'Write the tables, uniqueness constraints and conditional update for a username claim. Test a conflicting request.'],
  ['storage', 'Storage & caching', 'Choose storage by access pattern and decide when a stale answer is tolerable.',
    'Key-value, document, graph, wide-column and time-series stores, partition keys, blob storage, file and block storage, data lakes, warehouses, OLTP vs OLAP, LSM trees, caches, TTL, eviction, invalidation, hot keys, search and inverted indexes.',
    'Compare storing a video, its metadata and its captions. Select a different read path for each.'],
  ['distributed', 'Distributed systems', 'Design for messages that arrive late, twice or never, and for machines that disagree.',
    'Vertical and horizontal scaling, sharding, consistent hashing, replication, leader election, consensus, Raft, clocks, ordering, quorums, CAP under partition, strong and eventual consistency, failover and multi-region tradeoffs.',
    'Partition a cluster on paper. Specify exactly which reads and writes still succeed on each side.'],
  ['events', 'Queues & workflows', 'Split a long operation into steps that can survive a crash or a retry.',
    'Queues vs logs, publish/subscribe, partitions, offsets, delivery guarantees, duplicate handling, idempotency, outbox, sagas, two-phase commit, ordering, retries, backoff, jitter, dead letters, batch vs stream, backpressure and scheduling.',
    'Crash a worker after the external effect. Show why the same message can return and how you avoid charging twice.'],
  ['operations', 'Reliability & safety', 'Define what healthy means and rehearse a failure before launching.',
    'SLI, SLO, SLA, error budgets, logs, metrics, traces, capacity, load shedding, rate limiting, timeouts, circuit breakers, resilience, redundancy, restore drills, RTO and RPO, blue-green and canary deployment, privacy, access control and audit logs.',
    'Plan a rollback. Show which signal catches a slow dependency and which user actions still work.'],
  ['systems', 'High-level design cases', 'Start with one service and one store. Add infrastructure only when a requirement exposes a bottleneck.',
    'Short links, paste sharing, feeds, chat, presence, notifications, file sync, streaming video, rate limiting, web crawling, typeahead, geospatial search, rides, analytics, top K, payments, collaborative editing and job scheduling.',
    'Do a 45-minute mock. State assumptions, sketch the critical path, quantify the bottleneck, then introduce a failure.'],
  ['ml', 'ML systems & projects', 'Treat machine learning as an optional follow-on. Start with a baseline that needs no training.',
    'Features, labels, training and inference, regression, classification, ranking, evaluation, leakage, bias, drift, embeddings, nearest neighbors, recommendation, feature stores, training pipelines, model deployment, experiments, tokenization, attention and retrieval.',
    'Build a tiny recommender with a popularity baseline and a time-based test split. Compare relevance, latency and cold starts.']
].map(([id,title,subtitle,scope,drill])=>({id,title,subtitle,scope,drill}));
