import { lesson as L } from './course.js';

export const foundations = {
  basics: [
    L('request','Where does a message go?', 'Send a message from a phone. Trace which component remembers it, what the reply promises and what a retry could change.', 'Phone|Chat API|Message DB|Friend', [
      ['01','Send “Hi”','A client starts an operation. It sends the text and conversation ID to the chat service. An API describes which fields to send and what the reply means.'],
      ['12','Insert message','The service checks membership and saves a row. Durable storage lets a friend read it later, even when the service restarts.'],
      ['10','Reply lost','The database committed but the phone timed out. Sending the same text again as a new operation can now create two messages.'],
      ['01','Reuse request ID','Restart the example. Assign ID 41 before sending and keep it on retries. The database enforces a unique sender and ID pair and the service checks that the content matches.'],
      ['23','One message','A repeat finds the original row and returns its result. The friend syncs the conversation and sees one message. Saved, delivered and read are three separate milestones.']
    ], 'Can we just reject repeated text?', 'Someone may intentionally send “Hi” twice. Deduplicate retries by operation identity and give each new send its own ID.'),
    L('requirements','From a wish to a testable rule','Turn “make search fast” into a testable design. Separate an action from how well it must work.', 'Reader|Search|Article|Measure', [
      ['01','Find a story','Searching and reading are separate actions. Establish which of them the system needs to support.'],
      ['12','Open result','The initial design promises instant search and reading. There is no way to test what instant means.'],
      ['23','Traffic spike','A page returns in 100 ms for most people but takes 8 seconds for some. A single average hides those users.'],
      ['13','Set a target','Require 99 of every 100 searches to finish within 300 ms at 500 requests per second. Measure from the reader’s device.'],
      ['23','Test separately','Time opening the article independently. Decide how recently published content must appear and check it with a new test article.']
    ],'Does hitting the search target guarantee fast reading?', 'No. An article might depend on a different service. Time both actions under a realistic traffic mix.'),
    L('load','How big is a million visits?', 'Estimate requests per second, bytes transferred and peak capacity. Write down assumptions before multiplying.', 'Visitors|API|Storage|Network', [
      ['01','1M visits/day','Assume one million visits a day and four requests per visit. That is four million requests per day.'],
      ['11','46.3 requests/s','Divide by 86,400 seconds to get the daily average. This is a rate, distinct from the number of people online.'],
      ['01','10× peak','If a launch peaks at ten times that rate, the service must handle about 463 requests per second.'],
      ['12','100k writes/day','Suppose only 100,000 requests create 2 kB records. That adds 200 MB per day before indexes and copies.'],
      ['13','4.63 MB/s','A 10 kB response at 463 requests per second means about 4.63 MB/s outgoing. These are decimal units before protocol overhead.']
    ],'How much raw storage is needed for 30 days?', '200 MB × 30 = 6 GB. Three full copies would require 18 GB before indexes, backups and other overhead.'),
    L('latency','Latency, throughput and queues','A kiosk takes 50 ms to finish one order. What happens if 30 arrive each second?', 'Orders|Queue|Kiosk|Pickup', [
      ['02','One order','Latency is elapsed time for one order. With no wait, this order takes 50 ms.'],
      ['23','20 orders/s','A single busy kiosk handles at most 1,000 / 50 = 20 orders per second. This is its service rate.'],
      ['01','10 waiting/s','With 30 arrivals and 20 completions each second, the queue grows by about ten orders per second. Waiting adds latency.'],
      ['12','Add a kiosk','Two independent kiosks can process 40 per second if each still takes 50 ms and no shared resource limits them.'],
      ['23','Check the tail','Sort end-to-end durations. For 100 measured orders, the 99th fastest duration gives the nearest-rank p99. Check it during a burst.']
    ],'Will a second kiosk halve the time to make one order?', 'The work still takes 50 ms per order. Extra capacity can shrink the wait before work begins.')
  ],
  objects: [
    L('identity','Classes, objects and identity','A class describes how to build an object. Make two playlists, add a song to one and predict what the other will contain.', 'Listener|Playlist|Morning|Evening', [
      ['01','Create two playlists','Think of a class as a recipe. Calling Playlist() twice creates two objects. Each object needs its own list of songs.'],
      ['12','Append “Sunrise”','Start with songs = [] in the class body. Morning finds this list through its class and appends a track to it.'],
      ['13','Evening hears it too','Evening has no list of its own. Both names lead to the same mutable list. Changing its contents affects both objects.'],
      ['12','Initialize self.songs','Build the list in __init__ instead. Python calls it on each new instance. The name self refers to that specific instance.'],
      ['13','Evening is empty','Make two fresh playlists with the new class. Add Sunrise to Morning again. Check that Evening is empty and the lists have distinct identities.']
    ],'What could both playlists share safely?', 'An immutable constant such as the maximum title length. Per-playlist song collections belong to the instances.'),
    L('encapsulation','Protect a rule inside an object','A wallet starts with 30 credits. Decide where to enforce that a debit cannot overdraw it.', 'Cart|Wallet|Balance|History', [
      ['01','Pay 40','The cart wants to pay 40 credits. The wallet owns the rule that balances cannot go below zero.'],
      ['02','Subtract 40','Writing the balance directly gives every client the power to bypass the rule.'],
      ['22','Balance = −10','A second caller forgot to check funds. The object now represents an impossible state.'],
      ['01','debit(40)','Expose a method that validates a positive amount and enough funds before changing private state. It rejects this request.'],
      ['13','No debit recorded','Check that the balance remains 30 and no debit entry exists. Shared persistent balances also need a transaction.']
    ],'Why validate the amount as well as available funds?', 'Subtracting a negative amount would create money. Reject zero or negative debits at the same boundary.'),
    L('composition','Inheritance or composition?', 'An electric taxi needs a fare policy and a charging policy. Separate what it is from what it uses.', 'Trip|Taxi|Fare rule|Battery', [
      ['01','Start a ride','A taxi provides the behavior expected of a vehicle. A fare rule calculates a price for a ride.'],
      ['11','NightElectricTaxi','One subclass bundles the time of day and the battery type together.'],
      ['11','Two axes grow','Three fares and four power sources could require twelve subclasses, even when their behaviors are independent.'],
      ['12','Delegate price','Give the taxi a fare policy. Let that object calculate the price without knowing how the battery works.'],
      ['13','Swap power source','A second battery can power the same taxi without changing a single fare test. Use inheritance only where the base contract still holds.']
    ],'Which UML relationship represents using a replaceable policy?', 'An association to a policy interface. Reserve a filled composition diamond for exclusive ownership with a dependent lifetime.'),
    L('contracts','Interfaces and substitutability','Let a checkout use different payment implementations through a small Python Protocol, a description of required behavior.', 'Checkout|Contract|Card|Voucher', [
      ['01','pay(500)','Define 500 as cents and require a clear success or decline. The checkout only needs this one operation.'],
      ['12','Card approves','The card implementation returns a receipt on success and a decline when the bank refuses.'],
      ['13','Voucher lies','A voucher returns success after paying only 300 cents. Matching the method signature alone did not protect the contract.'],
      ['13','Reject shortfall','Require full payment or an explicit decline. A partial-payment product needs a different result type and flow.'],
      ['01','Same tests','Run the same success and insufficient-funds cases against both implementations. Swapping one for the other must preserve the promised behavior.']
    ],'Which principle did the old voucher violate?', 'Liskov substitution. A caller relying on successful payment of the full amount could no longer rely on that promise.')
  ],
  principles: [
    L('solid','SOLID through a receipt change','A receipt must now support text messages. Use the change to test the boundaries of your design.', 'Checkout|Receipt|Sender|SMS', [
      ['01','Finish an order','Payment and receipt delivery have different reasons to change. Separate these responsibilities first.'],
      ['03','Call SMS directly','The checkout now constructs an SMS client and knows its credentials and retry behavior.'],
      ['03','Add email too','Every channel change edits payment code. A huge sender interface also forces channels to implement unsupported features.'],
      ['12','Inject send()','Depend on a narrow sender contract and pass an implementation in. This combines dependency inversion with interface segregation.'],
      ['23','New sender fits','Extend with an SMS sender without changing checkout. Verify the new sender respects the same success and failure guarantees. These are open/closed and substitution in action.']
    ],'Where does single responsibility appear?', 'Payment, formatting and transport can change independently. Give each one owner and test the boundaries between them.'),
    L('strategy','Strategy and Factory','Weekend and weekday prices differ. Choose a pricing rule once and keep its calculation easy to test.', 'Rental|Factory|Weekday|Weekend', [
      ['01','Quote 2 bikes','A pricing strategy is an interchangeable calculation. A factory selects or constructs the right strategy.'],
      ['02','2 × 10 = 20','The first version assumes the weekday price of 10 per bike everywhere.'],
      ['03','Saturday costs 24','A weekend checkout now charges 24 after the basket quoted 20. Different screens repeated the rule.'],
      ['13','Choose weekend','Move date selection to a factory and pass the chosen strategy to both screens. A weekend rule prices each bike at 12.'],
      ['30','Both quote 24','Test Saturday and Monday using the same two bikes. Keep the selected pricing version with a quote if prices can change.']
    ],'Do two rates always require a class hierarchy?', 'No. A table or a function can be enough. Strategies earn their complexity when behavior varies independently.'),
    L('adapter','Adapter and Decorator','Two delivery providers expose different interfaces. Introduce a common operation and measure it without rewriting either provider.', 'Shop|Timing layer|Adapter|Provider', [
      ['03','Ship 2 kilograms','Your shop measures packages in kilograms. The new provider accepts integer grams.'],
      ['03','Pass 2 directly','Both sides accept a number. A request can succeed while quoting the wrong weight.'],
      ['30','Quote for 2 grams','The carrier undercharges because a unit crossed the boundary without conversion.'],
      ['23','Convert to 2000 g','An adapter translates the call into the provider’s expected units. Test rounding rules for fractional weights.'],
      ['12','Measure the call','A decorator wraps the same shop-facing operation to record duration while preserving the returned quote and any error.']
    ],'How does the adapter differ from the decorator?', 'The adapter translates contracts. The timing decorator keeps the same contract and adds behavior around it.'),
    L('observer','State and Observer','An order moves from pending to paid. Several consumers care about the transition, but only one owner should decide whether it is legal.', 'Payment|Order|Email|Analytics', [
      ['01','Payment accepted','Define legal transitions. A pending order may become paid while a canceled order must follow a separate recovery path.'],
      ['12','Send immediately','The original method sends confirmation on every payment callback.'],
      ['12','Same callback twice','A provider retry causes two emails even though one purchase occurred.'],
      ['01','Change once','Use a state guard so only the first valid transition creates a paid event. Observers subscribe to that event instead of the raw callback.'],
      ['13','Count once','Analytics and email consume the same event independently. Durable dispatch and deduplication are needed if delivery can retry.']
    ],'What if an observer crashes after the change?', 'An in-memory notification may be lost. Store the event alongside the state change and retry delivery with a stable event ID.')
  ],
  lld: [
    L('parking','Parking lot with two gates','Two cars compete for the last compact spot. Walk from a class sketch to a thread-safe allocation.', 'East gate|West gate|Allocator|Spot 7', [
      ['02','Compact requested','A gate supplies vehicle size. A central allocator chooses a suitable spot and returns a ticket.'],
      ['23','Read available','East sees spot 7 free and starts preparing a ticket.'],
      ['12','West also enters','West checks before East has finished. Both callers could receive spot 7.'],
      ['23','Claim under lock','In one process, protect selection and reservation with the same lock. Release it before printing tickets or calling other services.'],
      ['21','West waits','West must find another spot or report full. Test with simultaneous requests. Separate servers need shared enforcement.']
    ],'Does locking only ticket printing solve the race?', 'No. The decision about which spot to claim has already happened. Protect the read and change together.'),
    L('vending','Vending machine states','Sell exactly one drink and return correct change. Think in transitions before writing methods.', 'Customer|Credit|Motor|Stock', [
      ['01','Insert 5','An idle machine becomes funded. The customer selects a drink priced at 3.'],
      ['12','Dispense','A first version spends the credit before checking the dispenser result.'],
      ['21','Motor jammed','The motor reports no delivery. Without a recovery state the machine has lost the payment.'],
      ['13','Reserve one item','Reserve inventory and move to dispensing. Keep the credit pending until a sensor confirms delivery.'],
      ['10','Refund 5 on failure','On confirmed failure release inventory and return all 5. On confirmed success finalize the sale and give 2 change. Investigate uncertain delivery.']
    ],'What should a second button press do while dispensing?', 'Reject or defer it until the current attempt finishes. Two commands must never spend the same credit.'),
    L('elevator','Elevator scheduling','A car is moving up from floor 2. Requests arrive for 8, then 4, then 1. Reduce unnecessary travel without starving callers.', 'Buttons|Scheduler|Car|Doors', [
      ['01','8, 4, 1','Buttons submit requests. A scheduling policy chooses stops while a controller enforces safe movement.'],
      ['12','First in, first out','Serving 8 first passes 4 and returns to it later. This policy is simple to explain.'],
      ['22','Pass floor 4','The rider at 4 waits through an avoidable trip. Arrival order ignores direction.'],
      ['12','4 → 8 → 1','For these destination stops, serve floors ahead in order then reverse direction. Keep separate queues for the two directions.'],
      ['23','Stop before opening','Door control remains independent of scheduling. Test reversal and bound long waits when new requests keep arriving.']
    ],'What assumption made the route valid?', 'The example uses destination stops. Hall calls include direction and may require a different service policy.'),
    L('expenses','Splitting expenses exactly','Three friends split a 10.00 bill paid by Jo. Keep the ledger balanced down to the last cent.', 'Jo|Splitter|Lee|Sam', [
      ['01','1000 cents','Represent money as integer minor units with a currency and record who paid.'],
      ['12','333 cents each','Integer division gives each of the three people a share of 333 cents.'],
      ['11','1 cent missing','Three shares sum to 999. The share total must equal the original expense.'],
      ['10','Jo takes 334','Assign the remainder using an agreed stable order. Jo takes 334 and the other two take 333 each.'],
      ['31','Balances sum to 0','Jo is owed 666. Lee and Sam each owe 333. Recompute the balances after reversing the expense.']
    ],'Why specify the remainder rule?', 'Two devices must reconstruct exactly the same shares. An arbitrary iteration order could charge a different person.')
  ]
};
