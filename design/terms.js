// Topic, short explanation and a concrete question or example for recall.
export const terms = {
 basics: [
  ['Functional requirement','An action the product supports. A reader can search for an article by title.'],
  ['Quality requirement','A measurable constraint on an action. For instance, 99% of searches must finish in 300 ms at 500 requests per second.'],
  ['Invariant','A rule every valid state must satisfy. A wallet balance must never drop below zero. Check after every operation.'],
  ['Process and thread','A process has an address space. Threads in one process normally share that memory, which lets two threads reach the same mutable object.'],
  ['State and persistence','State is what the system remembers. Persistence keeps a value across a restart. Which messages would disappear if a server crashed?'],
  ['Latency and throughput','Latency measures one operation’s elapsed time. Throughput measures completed work per unit time. A bus can carry more people per hour without arriving any sooner.'],
  ['Concurrency and parallelism','Concurrent operations overlap in time. Parallel work actually runs at the same instant. A single worker can interleave two requests while waiting for storage.'],
  ['Percentile','A p95 of 300 ms means at least 95% of observations were at or below 300 ms under a nearest-rank definition. Check the observation window and sample size.'],
  ['Little’s law','In a stable system, average work in flight equals throughput times average time in the system. At 50 requests/s and 0.2 seconds that is 10 requests on average.']
 ],
 objects: [
  ['Object and class','A class defines behavior and construction. Two objects of that class can have different state. Each playlist needs its own list of songs.'],
  ['Constructor and method','In Python, __init__ initializes a newly created instance. A method such as playlist.add(song) performs an operation with that instance as self.'],
  ['Entity and value object','An entity keeps its identity as its fields change. A value object is defined by its contents. An order has an ID, while two USD 5.00 amounts can compare equal.'],
  ['Immutability','An immutable value cannot be altered after creation. Adding a fee produces a new amount, preserving the price recorded on an earlier receipt.'],
  ['Encapsulation and abstraction','Encapsulation protects state behind operations. Abstraction hides unnecessary implementation details. A wallet can expose debit without exposing its internal ledger.'],
  ['Inheritance and composition','A subtype should honor the promises of its base type. Composition gives an object collaborators. A taxi uses a pricing rule rather than being a pricing rule.'],
  ['Polymorphism','Different implementations respond to the same operation. A checkout can use either a card or voucher without inspecting the specific payment type.'],
  ['Protocol and abstract base class','A Python Protocol describes operations a type can support structurally. An abstract base class can require implementations and share behavior through inheritance. Neither proves the business semantics.'],
  ['UML','A class diagram shows types and relationships. A sequence diagram shows messages ordered from top to bottom. On a state diagram, a labeled arrow describes an event that permits a transition.']
 ],
 principles: [
  ['Cohesion and coupling','Cohesion asks whether related behavior lives together. Coupling asks how much one part must know about another. A receipt formatter should not know how a card is authorized.'],
  ['Single responsibility','Group code around one reason to change. Tax law and confirmation email styling have different owners.'],
  ['Open/closed','Make expected changes by adding a new behavior behind a stable boundary. Add a new shipping quote policy without changing the basket.'],
  ['Liskov substitution','Every implementation should preserve the promises its callers rely on. A successful debit must debit the full amount for every payment type.'],
  ['Interface segregation','Clients should depend only on operations they need. A read-only account screen should not require transfer privileges.'],
  ['Dependency inversion and injection','High-level policy depends on a small contract. Injection supplies its implementation from outside, such as passing a clock into expiry logic.'],
  ['DRY, KISS and YAGNI','Keep one source for each rule, choose a straightforward design, and defer speculative features. Two similar-looking lines may still represent unrelated rules.'],
  ['Factory and Builder','A factory chooses or constructs an implementation. A builder assembles a more complex value in steps and validates it before release.'],
  ['Adapter, Facade and Proxy','An adapter translates an interface. A facade simplifies several services. A proxy stands in for another object to control access or defer work.'],
  ['Decorator and Composite','A decorator wraps one object to add behavior. A composite lets callers treat a group and an individual uniformly, as with folders and files.'],
  ['Strategy, State and Command','A strategy chooses how to compute. State changes the permitted behavior over a lifecycle. A command captures an action so it can be queued or logged.'],
  ['Observer and Iterator','Observers receive notifications when something changes. An iterator provides one item at a time without exposing how the collection stores it.'],
  ['Singleton','A shared instance can centralize access inside one process. It also hides dependencies and does not make a resource unique across machines.']
 ],
 lld: [
  ['Domain model','Represent the business itself before introducing storage or HTTP. A cart knows its items, quantities and prices. The web handler only translates requests.'],
  ['Finite state machine','List the allowed states and valid transitions. A returned product cannot be shipped again without a new order. Test invalid transitions too.'],
  ['Repository','A boundary for loading and saving domain objects. An in-memory version can support fast tests while database tests verify actual persistence.'],
  ['Error contract','Specify what clients receive on rejection, timeout or unknown outcome. A rejected payment and an unanswered payment need different retry behavior.'],
  ['Mutex and critical section','A mutex admits one participant at a time. Protect the complete decision and state change. A process-local mutex does not coordinate separate servers.'],
  ['Deadlock and starvation','In deadlock, participants wait on each other forever. With starvation, other operations progress while one keeps losing access. Try a consistent lock order and a fairness rule.'],
  ['Unit and integration tests','A unit test exercises a rule in isolation, often with a substitute dependency. An integration test checks real boundaries such as uniqueness under competing transactions.']
 ],
 network: [
  ['IP, ports and DNS','An IP address directs traffic to a host or network endpoint. A port selects a service endpoint. DNS provides records that help clients find addresses by name.'],
  ['TCP, TLS and HTTP','TCP provides an ordered byte stream. TLS protects the exchange and usually authenticates the server. HTTP defines requests and responses. HTTP/3 uses QUIC instead of TCP.'],
  ['REST, GraphQL and RPC','REST commonly exposes resources over HTTP. GraphQL lets a client specify fields. RPC exposes operations like SendMessage. gRPC is one framework for typed remote calls.'],
  ['Pagination and versioning','A cursor marks where to resume a stable ordering. Include a tie-breaker such as ID. Preserve old clients by making compatible changes or introducing a new API version.'],
  ['Polling, SSE and WebSockets','Polling asks repeatedly. Server-sent events deliver a server-to-client stream. WebSockets provide a two-way connection. All three need a plan for missed updates.'],
  ['Webhook','A server calls a registered endpoint when an event occurs. Validate the sender and use event IDs to handle legitimate retries.'],
  ['Gateway and reverse proxy','A reverse proxy forwards client requests to backends. An API gateway may also enforce policies such as quotas and access checks.'],
  ['Load balancer and CDN','A load balancer distributes requests. A content delivery network places reusable content near readers. Compare their effects on total origin traffic.']
 ],
 sql: [
  ['Primary and foreign keys','A primary key identifies a row. A foreign key points to a permitted row in another or the same table. A sender and a request ID can form a composite key.'],
  ['Normalization','Store a fact once where it belongs. Denormalization copies a fact for a read path and creates a duty to keep that copy sufficiently fresh.'],
  ['Index and query plan','An index is an extra access path with maintenance costs. A plan describes how the database will get the result. Check estimated and observed rows before changing the schema.'],
  ['Composite index','An ordered index on customer and date helps find dates for one customer. A query filtering only date may need a different access path.'],
  ['ACID','Atomicity keeps a transaction together. Consistency preserves declared rules with correct transaction logic. Isolation defines interactions between transactions. Durability protects committed data under the specified failure model.'],
  ['MVCC and isolation','Multiversion concurrency control lets readers use snapshots of row versions. Snapshot rules vary across isolation levels and engines. A snapshot does not reserve what it shows.'],
  ['Optimistic and pessimistic control','Optimistic updates verify a version when saving. Pessimistic approaches reserve access before competing changes. Compare waiting against the cost of a conflict and retry.'],
  ['Migration','Change a schema safely by first adding a compatible field, backfilling existing records, switching readers, then retiring the old representation after verification.']
 ],
 storage: [
  ['Key-value and document stores','Key-value lookup retrieves one value by an exact key. Document stores organize nested records and can support queries over indexed fields.'],
  ['Wide-column, graph and time-series','Wide-column storage groups ordered records under a partition key. Graph stores emphasize relationships. Time-series systems optimize time ranges, retention and aggregation.'],
  ['Block, file and object storage','Blocks are addressable chunks. File systems expose paths and directories. Object stores use keys and metadata for blobs such as video segments.'],
  ['OLTP and OLAP','Transaction processing handles short operational updates. Analytical processing scans and aggregates many records. Keep expensive reports from starving checkout.'],
  ['Data lake and warehouse','A lake holds datasets in varied formats. A warehouse organizes analytical data for consistent queries. Both require trustworthy definitions and access rules.'],
  ['LSM tree','A log-structured merge tree batches writes in memory and flushes sorted runs to storage. Later compaction combines them, trading background work for write efficiency.'],
  ['TTL, eviction and invalidation','A time to live bounds how long an entry is kept without refresh. Eviction frees space. Invalidation removes a copy known to be stale.'],
  ['Inverted index','Each term points to the documents containing it. Intersect two lists to answer an AND query. Store positions to support phrases.']
 ],
 distributed: [
  ['Vertical and horizontal scaling','Vertical scaling adds resources to a machine. Horizontal scaling adds machines. A single shared lock can still limit either approach.'],
  ['Partitioning and replication','Partitioning divides responsibility across owners. Replication copies the same data. A system can partition by customer and then replicate each partition.'],
  ['Consistent hashing','Place keys and nodes on a shared ring of hash values. Assign each key to the next owner. Adding a node changes a subset of assignments. It does not automatically balance traffic.'],
  ['Consistency models','Linearizable operations behave as if each took effect once between invocation and response in real-time order. Eventual consistency permits divergence while updates propagate and requires convergence under its assumptions.'],
  ['Partition and CAP','During a network split, an isolated side cannot guarantee both a linearizable result and an available response to every request. Decide the rule per operation.'],
  ['Clock and ordering','Wall clocks can disagree. A logical counter can help order causally related events. Equal or different physical times alone do not prove which event caused another.'],
  ['Quorum and consensus','A quorum is a sufficient set of participants for a protocol decision. Consensus coordinates agreement despite failures. A majority without the protocol’s ordering and election rules is insufficient.'],
  ['Failover and fencing','Failover assigns a new active owner. A fencing token that increases with ownership changes lets storage reject delayed writes from an older owner.']
 ],
 events: [
  ['Queue, log and publish/subscribe','A queue typically assigns work to one consumer. A retained log supports replay from an offset. Publish/subscribe delivers a copy to each interested subscription.'],
  ['Partition and offset','A stream partition has its own sequence of records. An offset marks a position within it. Partitioning by order ID can keep one order’s events together.'],
  ['Delivery guarantees','At-most-once can lose messages. At-least-once permits duplicates. An exactly-once claim needs a precisely defined boundary, especially for external effects.'],
  ['Idempotency','Repeating the same operation has the same intended effect. Record a stable operation key with the result for as long as retries are permitted.'],
  ['Backoff, jitter and dead letters','Backoff increases the pause before another attempt. Jitter varies the delay across callers. A dead-letter queue isolates work that repeatedly fails for investigation.'],
  ['Backpressure','When consumers cannot keep up, slow or limit producers. Buffering alone cannot fix a permanent shortage of processing capacity.'],
  ['Outbox and saga','An outbox commits a message record with the business change. A saga coordinates several local transactions and defines recovery for partial completion.'],
  ['Two-phase commit','Participants first prepare to commit. A coordinator then chooses commit or abort. A prepared participant may have to wait for a decision after a failure.'],
  ['Batch and stream','A batch processes a bounded dataset. A stream processes arriving events over time. Decide how late records affect already published totals.']
 ],
 operations: [
  ['SLI, SLO and SLA','An indicator measures service behavior. An objective sets a target over a window. An agreement describes commitments and consequences.'],
  ['Metrics, logs and traces','Metrics summarize counts and distributions. Logs record events. A trace connects timed operations across one request.'],
  ['Authentication and authorization','Authentication establishes who is acting. Authorization checks whether that actor can access this specific object. A valid login does not entitle a user to another person’s receipt.'],
  ['Privacy and auditing','Collect the least data needed. Keep an access-controlled record of important changes. A useful trace usually needs an operation ID, not the full payment details.'],
  ['Deadline and circuit breaker','A deadline limits how long work can take. A circuit breaker temporarily blocks calls to a failing dependency and probes for recovery.'],
  ['Load shedding','Decline lower-priority work before overload collapses the whole service. A sale can pause recommendations while preserving checkout.'],
  ['Recovery point and time','RPO specifies tolerated data loss in time. RTO specifies how quickly service must return. A backup is useful only if it can be restored in time.'],
  ['Canary and blue-green','A canary exposes a small share of users to a change first. Blue-green keeps two deployable environments and switches traffic. Rollback still needs compatible data.']
 ],
 systems: [
  ['Read and write paths','Draw every hop needed to save a change. Draw the separate path used to read it. Mark where stale copies or partial updates can appear.'],
  ['Fan-out','One operation starts many downstream operations. A single feed write can create a copy for each follower. Measure the busiest author as well as the average.'],
  ['Cursor and watermark','A cursor resumes a page of results. A stream watermark estimates event-time progress so an aggregation can close a window while handling late events by policy.'],
  ['Geospatial index','Group nearby coordinates into searchable regions. For a ride search, check neighboring regions and verify distances before ranking drivers.'],
  ['Top K and heavy hitters','Top K returns the highest ranked items. At scale, sketches can estimate frequent items under bounded memory if approximate answers are acceptable.'],
  ['Concurrent editing','Operations can arrive in different orders. Operational transformation adjusts edits relative to other edits. CRDTs use defined merge rules to converge under their delivery assumptions.']
 ],
 ml: [
  ['Feature, label and leakage','Features are inputs available when predicting. Labels are target outcomes. Leakage occurs when training uses information that should be unavailable at prediction time.'],
  ['Training and inference','Training fits parameters from data. Inference applies the learned function to new inputs. Monitor feature definitions across both paths.'],
  ['Regression, classification and ranking','Regression estimates a value. Classification estimates a class or class probability. Ranking orders candidates for a user or query.'],
  ['Precision and recall','Precision asks what fraction of predicted positives were correct. Recall asks what fraction of real positives were found. Both depend on the threshold.'],
  ['Embedding and retrieval','An embedding represents an item as numbers. Nearest-neighbor search retrieves similar vectors under a chosen distance measure. Similarity alone does not guarantee relevance.'],
  ['Drift and bias','Drift means the input distribution or its relationship to the outcome changes. Evaluate errors by relevant groups and time windows so aggregate quality does not hide uneven performance.'],
  ['Tokenization and attention','Tokenization converts text into units a model can process. Attention combines information across positions according to learned relevance scores.'],
  ['Feature store and experiment','A feature store helps serve consistent inputs during training and prediction. A controlled experiment compares outcomes between groups while tracking cost and guardrail metrics.']
 ]
};
