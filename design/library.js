import {workshops} from './workshops.js';
import {sections} from './course.js';
import {foundations} from './foundations.js';
import {infrastructure} from './infrastructure.js';
import {systems} from './systems.js';

import {deeper} from './deeper.js';
import {advanced} from './advanced.js';
import {terms} from './terms.js';
import {objectUnits} from './objects.js';
import {architectureUnits} from './architecture.js';

const books = {...foundations,...infrastructure,...systems};
const catalog = sections.map(section=>({...section,lessons:books[section.id],terms:terms[section.id]}));
catalog.push(...objectUnits,...architectureUnits,...deeper,...advanced,...workshops);

function track(id,title,description,placeholder,order) {
  const chapters=order.split(' ').map((key,i)=>({
    ...catalog.find(c=>c.id===key),week:i+1,track:id
  }));
  const lessons=chapters.flatMap(section=>section.lessons.map((lesson,index)=>({...lesson,section,index})));
  return {id,title,description,placeholder,chapters,lessons};
}

export const tracks={
  lld:track('lld','Low-Level Design','Build one working program. Start with Python objects, trace how they cooperate, then test your design against new requirements and competing threads.','Try “lock”, “strategy” or “elevator”','objects principles patterns creation wrappers behavior craft boundaries threads quality lld casebook workshop'),
  hld:track('hld','High-Level Design','Follow a request across machines. Measure traffic, choose storage, then replay a failure and decide how to recover. Finish with complete designs and optional AI systems.','Try “cache”, “quorum” or “chat”','basics network transport interfaces sql engines storage distributed coordination events scale resilience operations evolution systems services dataflow ml agents')
};
export const chapters=Object.values(tracks).flatMap(t=>t.chapters);
export const lessons=Object.values(tracks).flatMap(t=>t.lessons);
export const byId = new Map(lessons.map(lesson=>[lesson.id,lesson]));

// Optional further study. No third-party resources are loaded until a link is opened.
export const resources = [
  ['Interview walkthroughs',[
    ['Hello Interview · LLD','https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery','Practice moving from requirements to objects and behavior.'],
    ['Hello Interview · HLD','https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery','Rehearse a complete answer, then use your account for deeper case practice.'],
    ['System Design Primer','https://github.com/donnemartin/system-design-primer#index-of-system-design-topics','Review component tradeoffs. Draw a solution before opening a worked example.'],
    ['AlgoMaster · Low-level design','https://algomaster.io/learn/low-level-design/course-introduction','Compare classes, design principles and patterns.'],
    ['AlgoMaster · System design','https://algomaster.io/learn/system-design/course-introduction','Use the topic index to find gaps in a mock interview.'],
    ['NeetCode · Design prompts','https://neetcode.io/practice/system-design','Try a design on your own before reading any suggested solution.'],
    ['Hello Interview · System Design Course','https://www.hellointerview.com/learn/courses/system-design','Optional guided practice in your own account.'],
    ['Hello Interview · Concurrency','https://www.hellointerview.com/learn/low-level-design/concurrency/intro','Compare a shared counter, a queue and a resource pool.'],
    ['NeetCode · Course catalog','https://neetcode.io/courses','Look up the current beginner and interview tracks.'],
    ['Pillow Academy · Long-form review','https://www.youtube.com/watch?v=NXeZgUuAXvI','Optional listening from your reading list. No course exercises depend on the video.']
  ]],
  ['Object design & diagrams',[
    ['Python · Classes','https://docs.python.org/3/tutorial/classes.html','Experiment with instance state, inheritance and method lookup.'],
    ['Architecture Patterns with Python','https://www.cosmicpython.com/book/preface.html','Study a domain model, repository and transaction boundary together.'],
    ['Design pattern catalog','https://refactoring.guru/design-patterns/catalog','Choose a pattern only after identifying the change it handles.'],
    ['C4 architecture diagrams','https://c4model.com/','Zoom from a system context into services and their components.'],
    ['Excalidraw','https://excalidraw.com/','Draw a request path and number each arrow in execution order.'],
    ['Interactive coding challenges','https://github.com/donnemartin/interactive-coding-challenges','Practice Python implementation and test cases alongside design exercises.'],
    ['NeetCode · LLD practice','https://neetcode.io/practice/low-level-design','An additional practice link. The course catalog is an alternative if the route changes.']
  ]],
  ['Networking, storage & operations',[
    ['MDN · HTTP','https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview','Follow messages between clients, proxies and servers.'],
    ['Stanford CS144','https://cs144.github.io/','Trace a byte through the network stack.'],
    ['CMU 15-445','https://15445.courses.cs.cmu.edu/','Study pages, indexes, query execution and recovery.'],
    ['PostgreSQL · Isolation','https://www.postgresql.org/docs/current/transaction-iso.html','Investigate which writes a transaction can see.'],
    ['PostgreSQL · Locking','https://www.postgresql.org/docs/current/explicit-locking.html','Study blocked writers and deadlocks.'],
    ['NeetCode · Database practice','https://neetcode.io/practice/databases','An additional practice link for database exercises.'],
    ['MIT 6.5840','https://pdos.csail.mit.edu/6.5840/','Work through failures, replication and distributed services.'],
    ['Raft paper','https://raft.github.io/raft.pdf','Draw election terms and log entries before studying membership changes.'],
    ['Azure architecture patterns','https://learn.microsoft.com/en-us/azure/architecture/patterns/','Compare backpressure, circuit breakers and compensating actions.'],
    ['AWS Builders’ Library','https://aws.amazon.com/builders-library/','Review concrete reliability decisions after designing your own system.'],
    ['Google SRE books','https://sre.google/books/','Define a service objective and write an incident response plan.'],
    ['OpenTelemetry · Traces','https://opentelemetry.io/docs/concepts/signals/traces/','Identify the slow operation in a single request.']
  ]],
  ['Books, talks and software design labs',[
    ['MIT · Python objects (video)','https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/resources/lecture-8-object-oriented-programming/','Draw two instances and predict whether an edit is shared.'],
    ['MIT · Software construction','https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/pages/readings/','Write down an invariant and look for a way a caller could bypass it.'],
    ['PyCon · Design patterns in Python','https://www.youtube.com/watch?v=o1FZ_Bd4DSM','Compare a class-based approach with a function for the same policy.'],
    ['Alistair Cockburn · Hexagonal architecture','https://alistair.cockburn.us/hexagonal-architecture','Identify the boundary between application logic and delivery mechanisms.'],
    ['Architecture Patterns with Python · Unit of work','https://www.cosmicpython.com/book/chapter_06_uow','Choose which changes must be committed as a group.'],
    ['Fowler · Refactoring exercises','https://martinfowler.com/articles/2024-refactoring-code-samples.html','Add a characterization test before extracting shared logic.'],
    ['Hypothesis · Stateful tests','https://hypothesis.readthedocs.io/en/latest/stateful.html','Look for a short series of edits that breaks an invariant.'],
    ['Python · Task cancellation','https://docs.python.org/3/library/asyncio-task.html#task-cancellation','Find which resources must be released on cancellation.']
  ]],
  ['Distributed systems books and lectures',[
    ['van Steen and Tanenbaum · Distributed Systems','https://www.distributed-systems.net/index.php/books/ds4/','Review naming, coordination, replication and fault tolerance.'],
    ['Designing Data-Intensive Applications','https://dataintensive.net/','Book companion. Compare replication and partitioning after your first architecture sketch.'],
    ['Cambridge · Distributed systems videos','https://www.youtube.com/playlist?list=PLeKd45zvjcDFUEv_ohr_HdUFe97RItdiB','Practice ordering messages with skewed physical clocks.'],
    ['Cambridge · Notes and exercises','https://www.cl.cam.ac.uk/teaching/2021/ConcDisSys/dist-sys-notes.pdf','Work through the clock, consensus and replication examples.'],
    ['USENIX · Zanzibar talk and paper','https://www.usenix.org/conference/atc19/presentation/pang','Trace permission changes and stale authorization decisions.']
  ]],
  ['Production cases and engineering blogs',[
    ['Martin Fowler · Monolith first','https://martinfowler.com/bliki/MonolithFirst.html','Defend the first service boundary you would extract.'],
    ['Martin Fowler · Circuit breaker','https://martinfowler.com/bliki/CircuitBreaker.html','Draw the transition from repeated failures to one recovery probe.'],
    ['Stripe · Online migrations','https://stripe.com/blog/online-migrations','Plan a safe backfill while writes continue.'],
    ['Stripe · Idempotency','https://stripe.com/blog/idempotency','Explain a retry after a successful write loses its reply.'],
    ['Meta · Cache consistency','https://engineering.fb.com/2022/06/08/core-infra/cache-made-consistent/','Show a late cache fill arriving after invalidation.'],
    ['AWS · Queue backlogs','https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/','Calculate the time to drain a burst when normal work resumes.'],
    ['AWS · Timeouts, retries and jitter','https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/','Count how retries multiply across layers.'],
    ['Google SRE · Canary releases','https://sre.google/workbook/canarying-releases/','Compare errors in candidate and control groups separately.']
  ]],
  ['Storage, networking and coordination',[
    ['PostgreSQL · WAL','https://www.postgresql.org/docs/current/wal-intro.html','Trace a commit before the data page reaches disk.'],
    ['PostgreSQL · Composite indexes','https://www.postgresql.org/docs/current/indexes-multicolumn.html','Explain which predicates constrain an index scan.'],
    ['RocksDB · Compaction','https://github.com/facebook/rocksdb/wiki/Compaction','Compare the costs of merging files and looking up keys.'],
    ['TCP · RFC 9293','https://www.rfc-editor.org/rfc/rfc9293.html','Explain why applications need a message format.'],
    ['Google SRE · Load balancing','https://sre.google/sre-book/load-balancing-datacenter/','Compare routing strategies when servers have different capacities.'],
    ['Kafka · Design','https://kafka.apache.org/41/design/design/','Trace events across partitions and consumers.'],
    ['Kubernetes · Autoscaling','https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/','Review stabilization windows and scaling policies.'],
    ['Kleppmann · Fencing tokens','https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html','Trace a paused writer after its lease has expired.']
  ]],
  ['Machine learning extension',[
    ['Hello Interview · ML design','https://www.hellointerview.com/learn/ml-system-design/in-a-hurry/introduction','Compare model objectives, offline metrics and deployment decisions.'],
    ['Hello Interview · Agentic systems','https://www.hellointerview.com/learn/agentic-system-design/in-a-hurry/introduction','Review tool choice, permissions and evaluation.'],
    ['Google ML Crash Course','https://developers.google.com/machine-learning/crash-course','Learn classification, metrics and model evaluation first.'],
    ['Full Stack Deep Learning','https://fullstackdeeplearning.com/course/2022/','Plan the data, training, deployment and monitoring pipeline.'],
    ['NeetCode · Machine learning','https://neetcode.io/practice/machine-learning','Practice individual ML problems.'],
    ['NeetCode · Build a GPT','https://neetcode.io/practice/machine-learning/project','Optional implementation project after the ML fundamentals.']
  ]]
];

// Match readings by name so changing the order of the library stays safe.
const readingLists={
  creation:['Design pattern catalog','Python · Classes'],
  wrappers:['Design pattern catalog','PyCon · Design patterns in Python'],
  behavior:['PyCon · Design patterns in Python','Design pattern catalog'],
  casebook:['Hypothesis · Stateful tests','NeetCode · LLD practice'],
  transport:['TCP · RFC 9293','Google SRE · Load balancing'],
  engines:['PostgreSQL · WAL','PostgreSQL · Composite indexes','PostgreSQL · Isolation','RocksDB · Compaction'],
  resilience:['PostgreSQL · Isolation','Kafka · Design','Kleppmann · Fencing tokens','Kubernetes · Autoscaling'],
  objects:['MIT · Python objects (video)','Python · Classes'],
  principles:['AlgoMaster · Low-level design','Design pattern catalog'],
  patterns:['PyCon · Design patterns in Python','NeetCode · LLD practice'],
  craft:['MIT · Software construction','Hypothesis · Stateful tests'],
  boundaries:['Alistair Cockburn · Hexagonal architecture','Architecture Patterns with Python · Unit of work'],
  threads:['Hello Interview · Concurrency','Python · Task cancellation'],
  quality:['Fowler · Refactoring exercises','Hypothesis · Stateful tests'],
  lld:['Hello Interview · LLD','Architecture Patterns with Python'],
  workshop:['Interactive coding challenges','AlgoMaster · Low-level design'],
  basics:['System Design Primer','Hello Interview · System Design Course'],
  network:['MDN · HTTP','Stanford CS144'],
  interfaces:['Martin Fowler · Monolith first','USENIX · Zanzibar talk and paper','Stripe · Idempotency'],
  sql:['CMU 15-445','PostgreSQL · Isolation','PostgreSQL · Locking'],
  storage:['Designing Data-Intensive Applications','Meta · Cache consistency'],
  distributed:['Cambridge · Distributed systems videos','Raft paper','MIT 6.5840'],
  coordination:['Cambridge · Notes and exercises','Martin Fowler · Circuit breaker'],
  events:['AWS · Queue backlogs','Stripe · Idempotency'],
  scale:['AWS Builders’ Library','Meta · Cache consistency'],
  operations:['OpenTelemetry · Traces','AWS · Timeouts, retries and jitter','Google SRE books'],
  evolution:['Stripe · Online migrations','Google SRE · Canary releases'],
  systems:['NeetCode · Design prompts','Hello Interview · HLD'],
  services:['Azure architecture patterns','C4 architecture diagrams'],
  dataflow:['Designing Data-Intensive Applications','van Steen and Tanenbaum · Distributed Systems'],
  ml:['Google ML Crash Course','Hello Interview · ML design'],
  agents:['Hello Interview · Agentic systems','NeetCode · Build a GPT']
};
const readings = new Map(resources.flatMap(([,links])=>links.map(row=>[row[0],row])));
export function readingList(section){
  return readingLists[section.id].map(name=>readings.get(name));
}
