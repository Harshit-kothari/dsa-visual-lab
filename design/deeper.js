import {lesson as L} from './course.js';

export const deeper = [
  {
    id:'boundaries',title:'Identity, ownership and transactions',
    subtitle:'Follow a value from the caller into an object, through a use case and into storage. Decide who can change it at each boundary.',
    scope:'Entity identity, value equality, dictionary keys, immutability, defensive copies, representation exposure, ports and adapters, service layer, unit of work and rollback.',
    drill:'Design a library checkout. Rename a member, mutate the original list of book IDs, then fail the loan write. Show that membership survives the rename, the accepted list stays fixed and no copy disappears on failure.',
    terms:[
      ['Identity and equality','Two records can describe the same member despite a name change. Two separate price values can compare equal when their amounts and currencies match.'],
      ['Stable key','A dictionary uses a hash and equality to locate a key. Values used for those decisions must stay stable while the key is in the dictionary.'],
      ['Representation exposure','A caller with a reference to internal mutable data can change it without going through the methods that enforce the rules.'],
      ['Defensive copy','Construct a separate representation for values your object owns. A new outer list alone may still share its mutable contents with the caller.'],
      ['Port and adapter','A port describes what the application needs or offers. An adapter translates a particular input format or outside service to that interface.'],
      ['Service layer','A service coordinates a use case. It can load objects, invoke their rules and arrange persistence without depending on screen layout.'],
      ['Unit of work','Group the changes for one operation. Commit them together on success or roll them back on failure within the same transaction.']
    ],
    lessons:[
      L('value-key','What survives a rename?','Member 17 has 40 points. Nia changes her display name to Noor. Design a lookup that keeps the points with the same person.', 'Member|Profile|Directory|Points',[
        ['01','Member 17 joins','Write down what can change. A nickname is editable. The member ID is assigned once and remains unique even if two people choose the same nickname.'],
        ['12','Index under Nia','The first directory uses the nickname as its dictionary key. Looking up Nia finds a balance of 40.'],
        ['12','Look up Noor','Changing the profile leaves the original key Nia in the directory. Looking up Noor misses. If someone else reuses Nia, a name-based lookup could even show the wrong balance.'],
        ['23','Key by member ID','Keep the editable name in the profile. Store the balance under the stable ID 17. A separate name search may return several IDs for the caller to disambiguate.'],
        ['03','17 still has 40','Rename the member and add a second Noor with a different ID. Check each balance separately. Repeat the test after saving and reloading the profile.']
      ],'Why avoid using the memory address of the profile as the permanent key?', 'A reload can create another Python object representing the same member. The stored member ID connects those two representations across instances and restarts.'),
      L('defensive-copy','Keep an approved invoice fixed','A caller submits two pens at 300 cents each. Can the caller later change an approved total of 600 cents by editing the original input?', 'Cart|Validator|Invoice|Receipt',[
        ['01','Check 2 × 300','Define the invoice rule. Quantities must be positive whole numbers, prices must be nonnegative integer cents and the accepted lines must remain unchanged.'],
        ['12','Copy the outer list','A first version copies the list of lines. Each list still points to the same editable line dictionary, so the caller and invoice share its quantity.'],
        ['02','Change quantity to 0','The caller clears its cart by editing that shared quantity. Recalculating gives zero, even though the invoice never approved the change.'],
        ['12','Own a frozen snapshot','Build a tuple of quantity and price pairs using integers. Validate those captured values and keep that snapshot. An outer tuple of editable dictionaries would still leak changes.'],
        ['23','Receipt stays at 600','Edit, remove and replace lines in the original cart. Check that the invoice total stays at 600. Also try creating a new invoice with zero quantity and confirm it is rejected.']
      ],'Would caching just the total fix the invoice?', 'The cached total could disagree with the lines printed on the receipt. Preserve the accepted lines and derive the total from that same snapshot.'),
      L('ports','One parcel quote, two interfaces','A web form sends kilograms and a command-line tool sends grams. Both should quote the same whole-kilogram billing policy.', 'Web|CLI|Quote|Rate source',[
        ['02','Web sends 2 kg','Agree on the rule first. Charge 125 cents for each started kilogram. A parcel weighing exactly 2 kg costs 250 cents.'],
        ['12','CLI sends 2000 g','The first implementation reuses a function named quote(weight). That name hides the unit. The CLI passes 2000 unchanged.'],
        ['23','Charged for 2000 kg','The original function treats the number as kilograms and returns 250,000 cents. Both callers supplied valid numbers, so a numeric type check missed the error.'],
        ['02','Normalize to grams','Make the application entry point accept integer grams. The web adapter converts kilograms, the CLI adapter passes grams and the shared service rounds up once. Inject a rate provider through a small callable interface.'],
        ['23','Swap the provider','Verify that both interfaces quote 250. Replace the provider with one charging 150 cents and verify both quote 300. Then test 2001 g, which crosses into the third billing unit.']
      ],'Which component changes when a new mobile client uses a different input format?', 'Add an adapter that translates the mobile representation to the same integer grams. If the billing rule changes, update it in the shared service and run the same cases through each adapter.'),
      L('unit-work','Ship an item without losing stock','A warehouse has three units and dispatches two. The inventory change and its local dispatch record must succeed together.', 'Picker|Stock|Dispatch log|Commit',[
        ['01','Take 2 of 3','Define the check before writing code. With no other changes, available units plus units recorded as dispatched must still equal three.'],
        ['13','Save stock first','The first version subtracts two and commits the new stock count of one. A second operation will record the dispatch.'],
        ['02','Log write fails','Stop between the two operations. The stock count is one but the dispatch log is empty. A retry now sees too little stock to complete the original request.'],
        ['12','Stage both writes','Restart with three units. Use one database transaction for the conditional stock change and the dispatch row. If either step fails, roll back the whole unit of work.'],
        ['23','Retry after rollback','After a simulated failure, check for three units and zero rows. Retry once without a fault and commit. Expect one unit and a single record for two units.']
      ],'Can a local database rollback recall a parcel already handed to a carrier?', 'No. Here the dispatch is a database record. For an external handoff, persist a pending request with the stock change and deliver it separately with a stable operation ID.')
    ]
  },
  {
    id:'quality',title:'Refactoring, testing and cancellation',
    subtitle:'Find the smallest failing example. Repair the design, preserve the behavior you need and demonstrate the fix with a test.',
    scope:'Characterization tests, Extract Function, duplication, Chain of Responsibility, short-circuit evaluation, stateful testing, model-based tests, asyncio, cancellation, cleanup and publication.',
    drill:'Design an image editor. Require permission before editing, model undo and redo, then cancel an export midway. Write three tests that prove rejected edits, stale history and partial files do not alter the published image.',
    terms:[
      ['Refactoring','Change the internal structure while keeping the agreed observable behavior stable. Correcting an existing bug is a separate change that deserves its own test.'],
      ['Characterization test','Record what an existing implementation does for a chosen input. Check with the requirements before treating that behavior as correct.'],
      ['Chain of Responsibility','Pass a request through a sequence of handlers. Each handler follows a stated rule for stopping or forwarding the request.'],
      ['Short-circuit evaluation','Stop evaluating a sequence once the answer is known. An edit request denied at the first check should never reach the writer.'],
      ['Stateful test','Exercise a series of actions and check the resulting state after each action. The order can expose failures that isolated method calls miss.'],
      ['Cancellation','A running asynchronous task receives a request to stop. It can release resources as the cancellation propagates through an await point.'],
      ['Cleanup','Release temporary state on normal completion, failure and cancellation. In Python a finally block runs as control leaves the protected block.']
    ],
    lessons:[
      L('refactor','Two screens disagree about shipping','The cart promises free shipping at 5,000 cents. The invoice adds a 500-cent fee to the same order. Find the smallest input that exposes the disagreement.', 'Customer|Cart|Invoice|Fee policy',[
        ['01','Define the cutoff','Write examples before editing code. Totals of 4,999, 5,000 and 5,001 cents should incur fees of 500, zero and zero respectively.'],
        ['12','Duplicate the rule','The cart waives the fee at or above the cutoff. The invoice copied the rule with a strict greater-than comparison. Both screens agree for most orders.'],
        ['02','5,000 exposes the bug','For exactly 5,000 cents the cart shows zero and the invoice charges 500. Save this case as a failing regression test and fix the invoice comparison first.'],
        ['13','Extract one policy','Once the tests pass, move the shared fee rule into one function. Have both screens call it. Run the unchanged tests after each small move to distinguish a refactor from a behavior change.'],
        ['23','Check all three totals','Run the same three inputs through both screens. Check each result against the written expectation. Two screens that agree could still both be wrong.']
      ],'When should two identical formulas stay separate?', 'If they express different policies that may change independently, accidental similarity is a poor reason to couple them. Here both screens display the very same shipping decision.'),
      L('rule-chain','Stop a rejected edit','A document may be edited only by a signed-in member while editing is enabled. Trace which check should stop each invalid request.', 'Sign in|Member|Editable|Save',[
        ['01','List every condition','Start with the successful path. The requester signs in, belongs to this workspace and can edit the current document. Only then may a write occur.'],
        ['12','Record a denial','A first version displays an error for a nonmember. It forgets to return, so processing continues into the next handler.'],
        ['23','A denied edit is saved','The document allows edits in general. That final check succeeds and saves the nonmember’s change. A visible warning gave no guarantee that the write stopped.'],
        ['01','Stop at first failure','Run the required checks in order at the trusted write boundary. Each failing handler terminates the request. Missing information must prevent the write. No check may save a partial edit.'],
        ['23','Count actual writes','Try a guest, a signed-in outsider, a member editing a locked document and a valid member. Only the last should write. If permissions can change concurrently, enforce the decision at commit too.']
      ],'Why test the saved document instead of checking only the error message?', 'The original bug showed the correct error and still changed the document. Check both the response and the observable side effect.'),
      L('state-tests','Find a bug across five edits','A linear editor forgets old redo history when the author starts a new branch. Use a short sequence to discover what an isolated redo test misses.', 'Author|Text|Undo|Redo',[
        ['01','Type A, then B','The visible text is AB. Before each edit store the previous text in the undo stack. A stack removes its most recently added entry first.'],
        ['23','Undo the B','Restore A and place AB on the redo stack. An immediate redo correctly restores AB, so a simple undo and redo test passes.'],
        ['31','Type C, then redo','The broken editor saves AC but leaves AB on the redo stack. Pressing redo unexpectedly replaces AC with AB. Record the exact sequence of five actions to reproduce it.'],
        ['13','Clear the stale branch','For a linear history every new edit clears the redo stack. Compare the implementation against a simple reference history with a cursor after each action.'],
        ['31','Redo keeps AC','Replay A, B, undo, C, redo. The final redo is a no-op. Test empty stacks and several consecutive undos. Varying sequences helps expose errors in how methods work together.']
      ],'Would a branching editor also have to discard AB?', 'No. It could preserve alternative histories and require the author to choose a branch. The test follows the explicit contract of a linear editor.'),
      L('cancel-task','Cancel a preview halfway through','A thumbnail worker writes two chunks. The user closes the editor after the first. Keep the previous preview intact and release unfinished work.', 'Editor|Worker|Draft|Published',[
        ['01','Start a preview','Define the desired result. Readers should see the last complete preview until its replacement is ready. A canceled job must release its temporary draft.'],
        ['13','Write the first chunk','A first version writes straight to the published preview. It then awaits the second chunk, which lets other tasks run.'],
        ['01','Cancel while waiting','The editor asks the worker to stop. Cancellation reaches the suspended task and interrupts its normal path. Readers can be left with half an image.'],
        ['12','Work in a draft','Build the replacement in private temporary storage. Release that storage in a finally block and let cancellation propagate. Publish only a complete result in one replacement operation.'],
        ['23','Check both outcomes','Pause at a known point after chunk one. Cancel, await completion and verify that the old preview remains and the draft is empty. Run again to completion and check both chunks appear together.']
      ],'Why wait for the canceled task before checking the draft?', 'Requesting cancellation does not finish cleanup immediately. Await the task so the worker can leave its protected block and release the draft before the assertion runs.')
    ]
  }
];

// Each snippet is self-contained and uses only the Python 3.10+ standard library.
export const deeperExamples = {
  'value-key':`from dataclasses import dataclass

@dataclass(frozen=True)
class MemberId:
    number: int

names = {MemberId(17): "Nia"}
points = {MemberId(17): 40}
names[MemberId(17)] = "Noor"
names[MemberId(18)] = "Noor"
points[MemberId(18)] = 0

# Reconstruct the key as if loading the profile again.
assert names[MemberId(17)] == names[MemberId(18)]
assert points[MemberId(17)] == 40
assert points[MemberId(18)] == 0`,

  'defensive-copy':`def approve(lines):
    snapshot = tuple((line["qty"], line["cents"]) for line in lines)
    for qty, price in snapshot:
        if type(qty) is not int or qty <= 0:
            raise ValueError("Invalid quantity")
        if type(price) is not int or price < 0:
            raise ValueError("Invalid price")
    return snapshot

cart = [{"qty": 2, "cents": 300}]
invoice = approve(cart)
cart[0]["qty"] = 0
assert sum(q * price for q, price in invoice) == 600
try:
    approve(cart)
except ValueError:
    pass
else:
    raise AssertionError("Accepted zero quantity")`,

  'ports':`def quote(grams, rate):
    if type(grams) is not int or grams <= 0:
        raise ValueError("Use positive whole grams")
    return ((grams + 999) // 1000) * rate()

def web(whole_kg, rate):
    return quote(whole_kg * 1000, rate)

def cli(text_grams, rate):
    return quote(int(text_grams), rate)

standard = lambda: 125
express = lambda: 150
assert web(2, standard) == cli("2000", standard) == 250
assert web(2, express) == cli("2000", express) == 300
assert cli("2001", standard) == 375`,

  'unit-work':`import sqlite3

db = sqlite3.connect(":memory:")
with db:
    db.execute("CREATE TABLE stock (qty INTEGER)")
    db.execute("CREATE TABLE dispatch (qty INTEGER)")
    db.execute("INSERT INTO stock VALUES (3)")

def ship(qty, fail=False):
    if qty <= 0:
        raise ValueError("Invalid quantity")
    with db:
        changed = db.execute(
            "UPDATE stock SET qty = qty - ? WHERE qty >= ?",
            (qty, qty))
        if changed.rowcount != 1:
            raise ValueError("Out of stock")
        if fail:
            raise RuntimeError("Simulated log failure")
        db.execute("INSERT INTO dispatch VALUES (?)", (qty,))

def state():
    return db.execute(
        "SELECT qty, (SELECT count(*) FROM dispatch) FROM stock"
    ).fetchone()

try:
    ship(2, fail=True)
except RuntimeError:
    pass
assert state() == (3, 0)
ship(2)
assert state() == (1, 1)
assert db.execute("SELECT qty FROM dispatch").fetchone() == (2,)
db.close()`,

  'refactor':`def shipping(cents):
    return 0 if cents >= 5000 else 500

def cart_fee(cents):
    return shipping(cents)

def invoice_total(cents):
    return cents + shipping(cents)

for total, fee in [(4999, 500), (5000, 0), (5001, 0)]:
    assert cart_fee(total) == fee
    assert invoice_total(total) == total + fee`,

  'rule-chain':`saved = []

def edit(request, text):
    for rule in ("signed_in", "member", "editable"):
        if request.get(rule) is not True:
            return False
    saved.append(text)
    return True

valid = dict(signed_in=True, member=True, editable=True)
for key in valid:
    blocked = {**valid, key: False}
    assert not edit(blocked, "rejected")
assert not edit({}, "incomplete")
assert saved == []
assert edit(valid, "allowed")
assert saved == ["allowed"]`,

  'state-tests':`from itertools import product

def check(actions):
    text, undo, redo = "", [], []
    history, cursor = [""], 0
    for action in actions:
        if action in ("A", "B", "C"):
            undo.append(text)
            text += action
            redo.clear()
            history = history[:cursor + 1] + [history[cursor] + action]
            cursor += 1
        elif action == "undo":
            if undo:
                redo.append(text)
                text = undo.pop()
            cursor = max(0, cursor - 1)
        elif action == "redo":
            if redo:
                undo.append(text)
                text = redo.pop()
            cursor = min(len(history) - 1, cursor + 1)
        assert text == history[cursor], actions
    return text

assert check(["A", "B", "undo", "C", "redo"]) == "AC"
for actions in product(["A", "B", "undo", "redo"], repeat=5):
    check(actions)`,

  'cancel-task':`import asyncio

async def main():
    preview = {"published": "old"}
    started, resume = asyncio.Event(), asyncio.Event()

    async def render():
        try:
            preview["draft"] = "A"
            started.set()
            await resume.wait()
            preview["draft"] += "B"
            preview["published"] = preview["draft"]
        finally:
            preview.pop("draft", None)

    task = asyncio.create_task(render())
    await started.wait()
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass
    assert task.cancelled()
    assert preview == {"published": "old"}

    resume.set()
    await render()
    assert preview == {"published": "AB"}

asyncio.run(main())`
};
