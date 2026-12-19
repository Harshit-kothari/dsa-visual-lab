import {sections} from './course.js';
import {foundations} from './foundations.js';
import {infrastructure} from './infrastructure.js';
import {systems} from './systems.js';

import {terms} from './terms.js';
import {objectUnits} from './objects.js';
import {architectureUnits} from './architecture.js';

const books = {...foundations,...infrastructure,...systems};
const catalog = sections.map(section=>({...section,lessons:books[section.id],terms:terms[section.id]}));
catalog.push(...objectUnits,...architectureUnits);

function track(id,title,description,placeholder,order) {
  const chapters=order.split(' ').map((key,i)=>({
    ...catalog.find(c=>c.id===key),week:i+1,track:id
  }));
  const lessons=chapters.flatMap(section=>section.lessons.map((lesson,index)=>({...lesson,section,index})));
  return {id,title,description,placeholder,chapters,lessons};
}

export const tracks={
  lld:track('lld','Low-Level Design','Build one working program. Start with Python objects, trace how they cooperate, then test your design against new requirements and competing threads.','Try “lock”, “strategy” or “elevator”','objects principles patterns craft threads lld workshop'),
  hld:track('hld','High-Level Design','Follow a request across machines. Measure traffic, choose storage, then replay a failure and decide how to recover. Finish with complete designs and optional AI systems.','Try “cache”, “quorum” or “chat”','basics network sql storage distributed events scale operations systems services dataflow ml agents')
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
  ['Machine learning extension',[
    ['Hello Interview · ML design','https://www.hellointerview.com/learn/ml-system-design/in-a-hurry/introduction','Compare model objectives, offline metrics and deployment decisions.'],
    ['Hello Interview · Agentic systems','https://www.hellointerview.com/learn/agentic-system-design/in-a-hurry/introduction','Review tool choice, permissions and evaluation.'],
    ['Google ML Crash Course','https://developers.google.com/machine-learning/crash-course','Learn classification, metrics and model evaluation first.'],
    ['Full Stack Deep Learning','https://fullstackdeeplearning.com/course/2022/','Plan the data, training, deployment and monitoring pipeline.'],
    ['NeetCode · Machine learning','https://neetcode.io/practice/machine-learning','Practice individual ML problems.'],
    ['NeetCode · Build a GPT','https://neetcode.io/practice/machine-learning/project','Optional implementation project after the ML fundamentals.']
  ]]
];
