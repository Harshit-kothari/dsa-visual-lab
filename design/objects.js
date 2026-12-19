import {lesson as L} from './course.js';

// Keep additional chapters together with their definitions and exercises.
export const objectUnits = [
  {
    id:'patterns',title:'Creating and connecting objects',
    subtitle:'Separate setup, behavior and history. Decide which parts need to change independently.',
    scope:'Builder, Prototype, Singleton, Facade, Proxy, Composite, Command, undo, ownership and dependency injection.',
    drill:'Sketch an editor. Copy a document, change its tags and undo the change. Prove that the original remains unchanged.',
    terms:[
      ['Builder','Collect options in stages, then validate the completed configuration before returning an object.'],
      ['Prototype','Create a new object from an existing one. Specify which nested objects are shared and which must be copied.'],
      ['Facade','A narrow entry point coordinates several collaborators. It can keep callers independent of internal ordering.'],
      ['Singleton','A class restricts its instances to one within a scope. Global state complicates isolation in tests and multiple processes can still have different copies.'],
      ['Command','Represent an action as data with behavior. Supporting undo requires retaining enough information to reverse a particular change.']
    ],
    lessons:[
      L('builder','Build a valid export','A report can be exported as CSV or PDF. Only a PDF supports a page size. When should the program catch a bad combination?', 'Editor|Options|Builder|Export',[
        ['01','Choose CSV','Start with a file format. The user can set options in any order before pressing Export.'],
        ['13','Set size A4','The first draft hands a half-configured object to the exporter after each edit.'],
        ['33','Invalid CSV layout','Another component reads the settings between edits. It starts generating a CSV with page breaks.'],
        ['12','Validate at build','Accumulate the options in a builder. At build time reject incompatible pairs and return an immutable snapshot.'],
        ['23','CSV without pages','Clear the page size and build again. Verify a later edit affects only the next export. For few options a validated constructor is enough.']
      ],'Why check again at build time?', 'A format chosen later can invalidate an earlier setting. Validation must cover the final combination.'),
      L('prototype','Copy a drawing safely','Duplicate a diagram and rename a layer in the copy. Which pieces are allowed to stay shared?', 'Canvas|Template|Clone|Layers',[
        ['01','Choose template','A prototype is an existing object used to initialize a new one. This one has a title and an editable list of layer names.'],
        ['12','Copy outer object','A shallow copy produces a new container. The layer list inside it still points to the original list.'],
        ['23','Rename leaks','Editing index zero changes what the template displays. Checking just the title missed the shared reference.'],
        ['12','Copy owned values','Give the clone a fresh list. Copy nested mutable objects too when the clone should own them. Immutable names can be shared.'],
        ['13','Original intact','Rename a layer, add one, then remove one in the copy. Assert both content and identity of the original list.']
      ],'Should a document copy duplicate its database connection?', 'Usually no. Inject infrastructure separately and copy the editable domain state according to explicit ownership rules.'),
      L('facade','One button to publish','A writer wants a single Publish action. Bundling every decision inside that button makes a second client hard to build.', 'Writer|Publisher|Validator|Store',[
        ['01','Publish draft','Specify the external contract. A valid draft becomes visible and an invalid one stays private.'],
        ['03','Write from screen','The first screen checks validity itself before saving. A separate import tool writes directly to storage.'],
        ['33','Blank title visible','Two clients now disagree on required fields. Changing every client becomes part of every policy update.'],
        ['12','Verify in one place','Place a facade between clients and the individual services. Delegate validation and let the facade coordinate the sequence.'],
        ['13','Commit valid draft','Both clients call publish. Test that an invalid draft never reaches the store. Enforce critical constraints in storage too.']
      ],'Where would an authorization proxy fit?', 'Wrap the same publish interface, check the actor and forward permitted calls. The facade still coordinates publication.'),
      L('undo','Undo is a design decision','An editor deletes a word. Recover the exact previous text even when the word appeared twice.', 'Editor|Command|Document|History',[
        ['01','Delete second red','Start with “red red”. A command describes an edit against a particular document version.'],
        ['12','Remove at index 4','The first draft stores only the verb delete. The current text becomes “red ” with a trailing space.'],
        ['30','Undo lacks data','The history has neither the removed characters nor their location. Searching the new document cannot recover them.'],
        ['13','Save inverse edit','Record the offset, removed characters and expected version when the command succeeds. Put it on a last-in, first-out stack.'],
        ['32','Reinsert at 4','Pop the latest command and apply its inverse. Verify repeated words and an empty history. Concurrent editing also requires version checks or transformation.']
      ],'What changes after undo followed by a new edit?', 'A linear editor discards the old redo branch. An editor with branching history must retain the alternative versions explicitly.')
    ]
  },
  {
    id:'threads',title:'Concurrency and coordination',
    subtitle:'Interleave two operations. Locate the first impossible result and protect only the work that needs coordination.',
    scope:'Threads, read-modify-write, critical sections, mutexes, deadlock, lock ordering, blocking queues, bounded buffers, resource pooling, semaphores and cancellation.',
    drill:'Trace three producers and a slow consumer. Bound the queue, add a timeout and identify where a worker must release its permit after failure.',
    terms:[
      ['Race condition','The outcome depends on timing between operations that access shared state. Reorder two steps and compare the possible final values.'],
      ['Mutex','A mutual exclusion lock lets one thread enter a critical section at a time. Every participant must use the same lock for the protected resource.'],
      ['Deadlock','A cycle of tasks each waiting for a resource held by another task prevents the entire cycle from moving.'],
      ['Blocking queue','A consumer can sleep until an item arrives. With a size limit, producers can also wait or fail when the buffer is full.'],
      ['Semaphore','A counter controls access to a limited number of concurrent operations. A permit is returned even if the operation fails.']
    ],
    lessons:[
      L('counter','Two increments, one result','Two workers each add one to a shared count of zero. Select their execution order below and predict the final count.', 'Worker A|Count|Worker B|Lock',[
        ['01','Read 0','An increment has a read, an addition and a write. A reads zero and computes a local result of one.'],
        ['21','B also reads 0','Switch tasks before A saves. B also computes one. Both local calculations are correct.'],
        ['01','1 overwrites 1','A writes one, then B writes its own one. Two successful operations increased the total only once.'],
        ['03','Lock the whole change','Replay from zero. A takes the shared lock before reading and holds it through the write. B cannot read until A releases it.'],
        ['21','B reads 1, writes 2','B acquires the lock and sees the new value. Check that the final count equals completed increments. A process-local lock cannot coordinate separate servers.']
      ],'Would locking just the write fix this?', 'No. Both local results can already equal one before either worker enters the write lock.'),
      L('lock-order','A cycle that never finishes','Two transfers need accounts A and B in opposite directions. Draw what each task owns before waiting.', 'Task 1|Lock A|Lock B|Task 2',[
        ['01','Take A','The first transfer owns A and needs B to update both balances together.'],
        ['32','Take B','The other transfer starts at B and holds that lock before requesting A.'],
        ['02','A waits for B','Task 1 waits for B while task 2 waits for A. Neither can reach its release step. A faster CPU cannot break this cycle.'],
        ['01','Always A first','Give accounts a stable order. On replay both tasks acquire the lower ID first, regardless of transfer direction. Handle equal IDs separately.'],
        ['32','Finish in turn','Task 1 takes both, transfers and releases. Task 2 can now take A then B. Verify total funds are unchanged and both return.']
      ],'Is one well-ordered method enough?', 'Every path taking the same locks must follow a compatible order. Even a rarely used maintenance task can complete a cycle.'),
      L('mailbox','A producer outruns a worker','An importer hands photos to a thumbnail worker. Design the handoff so work can wait without filling memory.', 'Importer|Buffer|Worker|Preview',[
        ['01','Queue two photos','The buffer holds pending work. An importer produces six photos per second while the worker finishes four.'],
        ['12','Take next photo','A first-in, first-out queue decouples the tasks. The worker waits when no item exists.'],
        ['01','120 waiting in 60 s','At these sustained rates the backlog grows by two items per second. An unlimited queue hides overload in memory.'],
        ['11','Bound to eight','When eight items are waiting, block briefly or return a clear retry signal. Budget space for work already in progress too.'],
        ['23','Drain and resume','Slow input to three per second. The backlog now falls by one per second. Test shutdown with a full queue and with an idle worker.']
      ],'Does a size limit increase throughput?', 'No. It bounds waiting work and pushes pressure upstream. Sustained demand still needs processing capacity or admission control.'),
      L('permits','Share a pool of connections','Ten report jobs need a database that can serve three at once. Follow the lifetime of a permit.', 'Jobs|Permits|Database|Cleanup',[
        ['02','Start ten reports','Each job needs a connection for a short query. Opening one per job would exceed the agreed limit of three.'],
        ['01','Grant three permits','Use a semaphore initialized to three. Three jobs proceed and the others wait with a deadline.'],
        ['23','One query fails','A job exits early without returning its permit. Capacity drops to two even after the database recovers.'],
        ['31','Return in finally','Use a context manager around the protected work. Release on success and on error. A connection pool also manages actual reusable connections.'],
        ['12','Three active again','Inject a failure, wait for cleanup, then start more jobs. Observe at most three active queries and eventual recovery of all permits.']
      ],'Does three permits mean three requests per second?', 'No. It limits simultaneous work. Three slots with 100 ms queries could ideally finish about 30 queries per second.')
    ]
  },
  {
    id:'craft',title:'From requirements to tested code',
    subtitle:'Turn a written prompt into an object diagram, a public method and tests that can catch mistakes.',
    scope:'Use cases, class relationships, multiplicity, dependency direction, state diagrams, repositories, test doubles, unit tests, contract tests and time.',
    drill:'Write a lending service with a fake clock and a repository. Test returning twice and returning exactly at the deadline. Draw the object and call diagrams.',
    terms:[
      ['Multiplicity','A label such as 0..* tells how many related instances are allowed. A customer may have zero or more orders.'],
      ['Aggregate','A group of objects changed through one root to keep related rules consistent. Define which changes must succeed together.'],
      ['Repository','An interface for loading and saving domain objects. Keeping it narrow makes storage details replaceable.'],
      ['Test double','A controlled stand-in for another component. A fake repository can keep records in memory during a test.'],
      ['Boundary test','Test values immediately below, at and above a cutoff to distinguish strict comparisons from inclusive ones.']
    ],
    lessons:[
      L('uml','Read a class diagram','One author can publish many articles. A draft may have no tags. Represent both facts in code.', 'Author|Article|Tags|Reader',[
        ['01','One to many','Write 1 beside Author and 0..* beside Article. Each article has one author. An author may have no articles.'],
        ['12','One tag field','A first model gives an article one required tag. That is easy to draw but adds a rule nobody requested.'],
        ['31','Two tags requested','A reader needs both science and history. A string field forces ambiguous separators and makes exact filtering harder.'],
        ['12','Set of tags','An article can refer to many tags and a tag can describe many articles. Model the relationship with a set to prevent duplicates.'],
        ['13','Read empty and tagged','Create a draft with zero tags and another with two. Delete the second and verify the author and shared tags still exist.']
      ],'Does an arrow in a class diagram mean a method ran?', 'A class diagram describes structure. A sequence diagram describes the order of calls for a concrete scenario.'),
      L('lifecycle','Trace a parcel lifecycle','A parcel starts packed, ships once and may then be delivered. Decide what to do when a scan arrives early.', 'Scanner|Parcel|Rule|History',[
        ['01','Scan packed parcel','List valid states and the events that can cause a transition. An event can be rejected without changing state.'],
        ['11','Set delivered flag','Booleans for shipped and delivered give four combinations, including delivered without ever shipping.'],
        ['13','Impossible history','An early scan sets delivered while shipped remains false. Another component tries to dispatch the same parcel.'],
        ['12','Guard transitions','Use one state and an explicit table of allowed next states. Reject packed to delivered or send it for reconciliation.'],
        ['13','Ship then deliver','Apply two valid transitions, then repeat delivery. Verify that repeating a scan cannot append a second delivery record.']
      ],'When are two flags reasonable?', 'Use separate flags when the properties are genuinely independent and every combination has a valid meaning.'),
      L('fake','Test without a live database','A lending service looks up a book. Make the missing-book test fast and reproducible.', 'Test|Loan service|Repository|Database',[
        ['01','Borrow code 8','Define the failure result for a missing book before choosing SQL or an in-memory map.'],
        ['13','Use live connection','A test calls a shared database. It passes when the database happens to contain no row for code 8.'],
        ['31','Another test adds 8','The same test now succeeds in borrowing the book. Execution order changed the result.'],
        ['12','Inject repository','Require only find(code). In the unit test pass an empty fake. A database adapter implements the same operation in production.'],
        ['01','Test both contracts','Repeat the missing and present cases against both adapters. Reserve real database tests for constraints, transactions and query behavior.']
      ],'What can the fake hide?', 'Different uniqueness rules, isolation behavior or serialization can make a real repository behave differently. Run integration tests too.'),
      L('clock','Test the exact expiry instant','A code expires at 12:00. Write a test that cannot become flaky around the deadline.', 'Caller|Pass|Clock|Decision',[
        ['01','Redeem a code','Define validity as now strictly earlier than expiry. The instant of expiry is already invalid.'],
        ['12','Read real time','One test sleeps for a second before calling redeem. The operating system may resume it later than expected.'],
        ['13','Sometimes late','Tests become slow and unreliable. A passing run says little about the instant exactly on the boundary.'],
        ['12','Inject a clock','Pass a function that returns the current time. In tests supply fixed instants in the same units and time zone as the expiry.'],
        ['13','Check 59, 60, 61','With expiry at second 60, accept at 59 and reject at 60 and 61. Check that a failed redemption makes no state change.']
      ],'When would a monotonic clock help?', 'Use one to measure elapsed time within a running process. Absolute expiry dates shared across systems need an agreed wall-clock representation.')
    ]
  },
  {
    id:'workshop',title:'Object design interviews',
    subtitle:'Implement a working slice. Change one requirement during the exercise and show which tests protect your design.',
    scope:'Game board, file tree, logging service, inventory, rate limiter, lockers, chess, library lending, caches and an interview checklist.',
    drill:'Use 40 minutes. Spend 5 on scope, 7 on objects and rules, 6 on APIs, 15 coding a working path and 7 testing a change. Repeat with a different case.',
    terms:[
      ['Composite','Represent a tree of containers and leaves through a common operation. A folder can sum the sizes of its children.'],
      ['Observer','Subscribers react to a change through a notification. Define what happens when one subscriber fails.'],
      ['Threshold crossing','A change from one side of a limit to the other is an event. Repeated samples on the same side need no new alert.'],
      ['Strategy','An interchangeable behavior selected for one task. Separate the choice of a policy from executing it.'],
      ['Complexity budget','State how much work one operation may do. For a large board, checking only lines through the last move can avoid scanning every cell.']
    ],
    lessons:[
      L('four','Drop a piece into a column','Model a four-in-a-row game. Keep board rules independent of turn order and presentation.', 'Player|Game|Board|Win check',[
        ['01','Drop into column 2','The game verifies the player and passes the column to the board. Gravity decides the row.'],
        ['12','Append a piece','Represent a column as a stack. Put the new token just above its highest occupied cell.'],
        ['21','Full column','The first version switches turns before checking space. A failed move now costs the player a turn.'],
        ['12','Validate first','Reject an invalid index or a full column with no mutation. Return the exact coordinates of a successful move.'],
        ['23','Check four axes','Count contiguous matching pieces in both directions on each axis through that cell. Stop on a win, otherwise handle a draw before advancing the turn.']
      ],'Why only check lines through the last token?', 'Assuming play stops on a win and previous cells were unchanged, every new winning line must include the new token.'),
      L('filesystem','A folder with a folder inside','Compute the total size of a directory. Decide how to represent zero, one or many levels of nesting.', 'Explorer|Folder|Subfolder|File',[
        ['01','Inspect root','Root has one 3 kB file and a subfolder with a 4 kB file. Expect a total of 7 kB.'],
        ['13','Count direct files','A flat loop sees the first file and returns 3 kB. It ignores objects that are not files.'],
        ['12','Nesting grows','Adding a second loop covers one extra level only. The next nested folder fails again.'],
        ['12','Delegate size()','A file returns its own bytes. A folder sums size() across all immediate children. Empty folders contribute zero.'],
        ['23','4 + 3 = 7 kB','The recursive call returns 4 and the parent adds 3. If links can form cycles, define whether to follow them and track visited identities.']
      ],'When can recursion itself break?', 'Very deep trees can exhaust the call stack. An explicit stack can perform the same traversal iteratively.'),
      L('logger','Design a logging pipeline','Output a warning to a console and a file with different formatting. Keep private fields out of both.', 'Caller|Logger|Console|File',[
        ['01','Warn once','The caller supplies severity and structured fields. Decide which fields are permitted before constructing the record.'],
        ['12','Print directly','The original logger prints a string to the console. The file channel later grows a second copy of that formatting code.'],
        ['13','Second path leaks','A field removed by the console formatter still reaches the file. The two paths disagree on a shared rule.'],
        ['11','Allow fields once','Create an approved record before dispatch. Give each output a formatter and a write method. Define behavior for a failed output.'],
        ['13','Inspect both outputs','Send a fake private field and verify neither output contains it. A slow sink may need a bounded queue and a clear drop policy.']
      ],'Why test a failing sink?', 'If output one raises an exception, output two might never run. Choose explicitly whether to isolate failures or reject the call.'),
      L('inventory','Alert once when stock runs low','An item has six units. Send one warning as it falls below five and rearm the warning after restocking.', 'Clerk|Stock|Policy|Notifier',[
        ['01','Remove two','The quantity changes from six to four. Reject negative resulting stock before publishing any change.'],
        ['12','Check quantity < 5','A first draft sends a warning whenever the new quantity is low. The first warning is useful.'],
        ['23','Four becomes three','Another change sends the same warning again even though stock never recovered.'],
        ['12','Compare old and new','Emit an event only when the previous quantity was at least five and the new quantity is below five. Serialize conflicting updates.'],
        ['23','Restock then cross','Restock to seven, then remove three. This is a fresh crossing. Verify the entire sequence produced exactly two logical alerts.']
      ],'Can one logical warning still reach a phone twice?', 'Yes. Delivery can retry independently. Use a stable event identifier so a receiving service can suppress duplicate deliveries.')
    ]
  }
];
