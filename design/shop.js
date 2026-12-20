// One shop, one editable scenario. Amounts are integer cents, rates are per second.
export const fields={
  dollars:['Whole dollars',0,99,12], cents:['Extra cents',0,99,75],
  first:['In cart',0,9,1], more:['Add copies',1,9,2],
  discount:['Coupon (%)',0,100,20], shipping:['Delivery (¢)',0,2000,300],
  attempts:['Payment attempts',1,8,3], method:['Provider',['Card','Wallet'],null,'Card'],
  stock:['Books in stock',0,200,5], buyers:['Concurrent carts',1,100,4],
  fault:['Checkout interruption',['After stock','After order','None'],null,'After stock'],
  visits:['Page views / s',1,1000000,10000], hit:['Cache hits (%)',0,100,90],
  workers:['Workers',1,100,3], burst:['Orders in burst',1,100000,400],
  nodes:['Database shards',1,16,4], hot:['Popular item (%)',0,100,70],
  outage:['Outage (s)',1,120,20], retry:['Retries per call',0,10,3],
  size:['Photo size (KB)',1,5000,250], reduction:['Size reduction (%)',0,95,60]
};
export const defaults=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v[3]]));
export function valid(k,value){
  const [,lo,hi]=fields[k];
  return Array.isArray(lo)?lo.includes(value):Number.isInteger(value)&&value>=lo&&value<=hi;
}
export function calculate(input){
  const s={...defaults,...input};
  for(const key of Object.keys(fields))if(!valid(key,s[key]))throw new Error('Check '+fields[key][0]);
  const price=s.dollars*100+s.cents,qty=s.first+s.more,subtotal=price*qty;
  const net=Math.floor(subtotal*(100-s.discount)/100),due=net+s.shipping;
  const reserved=s.stock>=qty?qty:0;
  const committed=s.fault==='None'&&reserved>0?1:0;
  const sold=Math.min(s.buyers,Math.floor(s.stock/qty));
  const reads=s.visits-Math.floor(s.visits*s.hit/100);
  const wait=Math.max(0,s.burst-s.workers*40);
  const popular=Math.floor(s.visits*s.hot/100);
  const peak=popular+Math.ceil((s.visits-popular)/s.nodes);
  const balanced=Math.ceil(s.visits/s.nodes);
  const calls=s.outage*(1+s.retry),probes=Math.ceil(s.outage/5);
  const small=Math.ceil(s.size*(100-s.reduction)/100);
  return {...s,price,qty,subtotal,net,due,reserved,committed,sold,reads,wait,popular,peak,balanced,calls,probes,small};
}
const cash=v=>'$'+(v/100).toFixed(2);
export const concepts=[
  ['Class and object','A class describes a kind of thing. An object is one instance with its own values. Product holds a stock keeping unit (SKU), the item code, and a price. Here N1 identifies the notebook.'],
  ['Encapsulation','A cart owns a dictionary of item codes and quantities. Callers ask the cart to add an item. This gives one method responsibility for preserving the existing contents.'],
  ['Pricing policy','A policy is a replaceable rule. Keeping the coupon calculation outside the cart lets the shop change a promotion without changing how items are added.'],
  ['Idempotency','A repeated request with the same intent has the same effect as one request. A provider adapter presents the same operation even if two providers use different message formats.'],
  ['Invariant','An invariant is a rule that must hold after each completed operation. A stock count can reach zero but cannot go below it. A guard checks the rule before changing the count.'],
  ['Atomicity','A database transaction groups writes. Commit makes all of them durable together. Rollback discards the changes. This guarantee ends at the database boundary.'],
  ['Concurrency','Concurrent operations overlap in time. A decision based on a value read earlier may already be stale. Checking and changing the value together prevents this race.'],
  ['Cache','A cache keeps a reusable copy close to readers. A hit uses that copy. A miss goes back to the authoritative source, called the origin. A higher hit rate reduces reads there.'],
  ['Queue and worker','A queue holds unfinished jobs. Workers take jobs and process them independently of the web request. Backlog means the number still waiting to finish.'],
  ['Partition key','The partition key determines which machine owns a record. A popular key can overload one machine even if the others are idle. We use sequential order IDs to explore the effect.'],
  ['Circuit breaker','A closed circuit allows calls. An open circuit skips them temporarily. A half-open circuit tries a small probe to learn whether the service has recovered.'],
  ['Egress','Egress is data leaving a service. An edge cache near visitors serves repeated requests without fetching the photo from the origin again. Here KB and GB are decimal units.']
];
export function checkout(s){
  const rows=[
    ['Cart',s.qty+' × '+cash(s.price),'Look up N1 and multiply the saved unit price by the quantity.'],
    ['Quote',cash(s.due),cash(s.net)+' in goods plus '+cash(s.shipping)+' in delivery.'],
    ['Inventory',s.reserved?s.reserved+' held':'Declined',s.reserved?'Stage the inventory change without publishing it yet.':'The cart exceeds available stock. Stop before saving an order or requesting payment.']
  ];
  if(!s.reserved)return rows;
  rows.push(['Order',s.committed?'Committed':'Rolled back',s.committed?'The order and inventory are durable. Now send the payment intent.':'Interruption · '+s.fault+'. Both writes roll back. All '+s.stock+' units remain available.']);
  if(!s.committed)return rows;
  rows.push(['Payment',s.method+' · C1','Reuse one provider key for '+s.attempts+' attempts. The provider records '+cash(s.due)+' once.'],
    ['Receipt',cash(s.due)+' paid','Stock left · '+(s.stock-s.qty)+'. Publish a fulfillment event after payment confirmation.']);
  return rows;
}
const num=v=>v.toLocaleString('en-US');
const stage=(id,title,goal,keys,edge,link,rule,trace)=>({id,title,goal,keys:keys.split(' '),edge,link,rule,trace});
export const stages=[
stage('catalog','Price a notebook','Build a Product object for a blue notebook. Its price must survive a trip from the price tag to the checkout.','dollars cents',[0,99],'value-key','Store the smallest currency unit as an integer. Format it for display only at the boundary.',s=>[
 ['Read the tag',`The tag shows ${cash(s.price)}. A product groups the item code N1 with the amount it costs. What number should the cart store?`],
 ['Keep whole dollars',`The first catalog saves just ${s.dollars} dollars. At checkout this becomes ${s.dollars*100} cents.`],
 ['Compare the receipt',s.cents?`The customer pays ${cash(s.cents)} too little for each notebook. A whole-dollar field lost the fractional part.`:'The total happens to match. Try a 99-cent notebook to expose the lost digits.'],
 ['Choose one unit',`There are 100 cents per dollar. Convert once when building the product. Calculate ${s.dollars} × 100 + ${s.cents}.`],
 ['Pass the price to the cart',`N1 now carries ${s.price} cents. Divide by 100 only to print ${cash(s.price)}. A free product has a valid price of zero.`]
]),
stage('cart','Add the same item twice','Give each shopper a cart. Adding a product twice should combine quantities while keeping one line per product.','first more',[0,4],'encapsulation','Use a product ID as the key. Keeping a cart per session also prevents one shopper from changing another cart.',s=>[
 ['Look up N1',`Starting quantity · ${s.first}. Price · ${cash(s.price)} per notebook. The shopper taps Add for ${s.more} more.`],
 ['Assign a quantity',`The simplest setter writes ${s.more} into the N1 slot. A setter replaces a value.`],
 ['Check the missing books',s.first?`The original ${s.first} disappear. The bill is short by ${cash(s.first*s.price)}. Adding and replacing need different operations.`:'An empty cart hides the overwrite bug. Start with a nonzero quantity.'],
 ['Accumulate by item',`Read the existing quantity or use zero for a new key. Write ${s.first} + ${s.more} = ${s.qty} back into the same slot.`],
 ['Calculate the subtotal',`${s.qty} × ${cash(s.price)} = ${cash(s.subtotal)}. Keep this subtotal separate from coupons and shipping.`]
]),
stage('discount','Apply a coupon','Introduce a pricing policy. A coupon discounts merchandise only. Round the discounted merchandise down to whole cents.','discount shipping',[100,500],'decorator','Changing wrapper order changes the price. Write the rounding and delivery rules into your tests.',s=>{
 const wrong=Math.floor((s.subtotal+s.shipping)*(100-s.discount)/100);
 return [
 ['Separate the charges',`Books cost ${cash(s.subtotal)}. Delivery costs ${cash(s.shipping)}. Which amount is eligible for ${s.discount}% off?`],
 ['Combine everything',`Add shipping first and the coupon sees ${cash(s.subtotal+s.shipping)}. It reduces both amounts.`],
 ['Measure the leak',`The first bill is ${cash(wrong)}. The difference is ${cash(s.due-wrong)}. ${wrong===s.due?'Try a full discount and paid delivery.':'The shop has discounted delivery by mistake.'}`],
 ['Discount goods first',`Multiply ${s.subtotal} cents by ${100-s.discount} and floor-divide by 100. The goods now cost ${cash(s.net)}.`],
 ['Close the quote',`Add the entire ${cash(s.shipping)} delivery charge. The amount due is ${cash(s.due)}. Keep the original cart unchanged.`]
 ];}),
stage('payment','Retry a payment safely','Choose a payment provider and simulate a lost response. Repeating the same checkout must never create another charge.','method attempts',['Wallet',1],'api','One checkout ID identifies one intent. A fresh purchase gets a fresh ID. Real providers must durably enforce uniqueness and validate matching amounts.',s=>[
 ['Select the adapter',`Card and Wallet expose the same charge operation. Route this ${cash(s.due)} quote to ${s.method}. This is a dry run before stock and order checks.`],
 ['Lose the reply',`Assume every attempt reaches the provider. The first design generates a different payment ID for each of ${s.attempts} attempts.`],
 ['Audit the charges',`The provider records ${s.attempts} charges totaling ${cash(s.due*s.attempts)}. ${s.attempts===1?'Repeat the call to expose the bug.':'A timeout says nothing about whether a charge succeeded.'}`],
 ['Reuse checkout C1',`Send C1 on every attempt. The provider stores the result on the first request and returns it on the next ${s.attempts-1}.`],
 ['Reconcile the ledger',`One intent, one recorded amount of ${cash(s.due)}. Keep the provider fixed across retries. Switching providers could charge twice.`]
]),
stage('stock','Reserve a complete cart','Protect the inventory rule in one object. Fulfill the entire cart or leave stock unchanged.','stock more',[0,2],'contracts','A local guard protects one operation. Multiple workers still need database coordination.',s=>[
 ['Count physical copies',`The shelf has ${s.stock} notebooks. One order needs ${s.qty}, including ${s.first} already in the cart.`],
 ['Subtract immediately',`Subtract ${s.qty} before deciding whether the order fits. The tentative count is ${s.stock-s.qty}.`],
 ['Inspect the invariant',s.reserved?'This order fits. Try empty stock to see why a guard is necessary.':`Stock would fall below zero by ${s.qty-s.stock}. You cannot ship those books.`],
 ['Guard the transition',`Accept only if available ≥ requested. Here ${s.stock} ≥ ${s.qty} is ${Boolean(s.reserved)}. Reserve ${s.reserved}.`],
 ['Check conservation',`${s.stock-s.reserved} available + ${s.reserved} held = ${s.stock}. ${s.reserved?'An order may proceed.':'Decline before charging.'}`]
]),
stage('commit','Save stock and order together','Persist the reservation and the order in one database. Trigger an interruption between writes.','fault stock',['None',30],'atomic','A database transaction protects local writes. Charge only after a successful reservation and release it if payment fails.',s=>[
 ['Open checkout',`The request needs ${s.qty} units. ${s.reserved?'Enough stock is available.':'Out of stock. Increase stock to test interruption.'} The fault setting is “${s.fault}”.`],
 ['Save one write at a time',`A standalone inventory write leaves ${s.stock-s.reserved} units. The order record would be saved in a second write.`],
 ['Simulate the interruption',!s.reserved?'The guard prevents both writes.':s.fault==='After stock'?`${s.reserved} units went missing without an order. A restart cannot infer the buyer from a count.`:s.fault==='After order'?'Both writes persisted, but a missing response can cause a duplicate retry.':'Both writes succeeded. Try stopping after the stock update.'],
 ['Begin a transaction','Stage both writes under one unique order ID. In this model both interruption points occur before COMMIT. A crash discards uncommitted writes.'],
 ['Recover and inspect',`Orders committed · ${s.committed}. Stock left · ${s.stock-s.committed*s.qty}. ${s.committed?'Now initiate payment with C1.':'No charge is requested.'}`]
]),
stage('race','Handle competing checkouts','Run simultaneous carts against the same initial stock. Assume no crash here to isolate the concurrency problem.','buyers stock',[2,1],'locks','An atomic conditional update must check and decrement in the same transaction. Retry conflicts and create orders only for successful updates.',s=>[
 ['Start a flash sale',`${s.buyers} shoppers each want ${s.qty} notebooks. They all see ${s.stock} available. Predict how many orders can ship.`],
 ['Read before writing',`Each transaction checks its own snapshot. ${s.reserved?s.buyers:0} would individually approve checkout.`],
 ['Count promises',s.reserved&&s.buyers>s.sold?`The shop promises ${s.buyers*s.qty} units with only ${s.stock} in stock. Separate transactions can observe the same old count.`:'No oversell on this input. Set stock equal to one cart and add a second buyer.'],
 ['Serialize the decision',`Make the database decrement conditional on enough remaining units. Each winner consumes ${s.qty} before the next decision.`],
 ['Reconcile the sale',`Accepted · ${s.sold}. Rejected · ${s.buyers-s.sold}. Remaining stock · ${s.stock-s.sold*s.qty}. Each accepted order needs its own payment ID.`]
]),
stage('cache','Survive a traffic spike','Serve the product page through a cache. The catalog database can answer 1,200 reads each second.','visits hit',[1000000,99],'stampede','Cache public product data with a freshness policy. Recheck price and stock during checkout. Collapse simultaneous misses for the same key.',s=>[
 ['Set the read load',`${num(s.visits)} visitors each open one page during a second. Assume one read per page and a warm cache after the fix.`],
 ['Query on every view',`Every view hits the database. Even adding web servers leaves ${num(s.visits)} database reads per second.`],
 ['Find the bottleneck',`${num(Math.max(0,s.visits-1200))} reads exceed capacity per second. Excess work waits or is rejected.`],
 ['Intercept repeat reads',`A ${s.hit}% hit rate serves ${num(s.visits-s.reads)} whole requests directly. Round hits down. Forward only misses.`],
 ['Check the remaining load',`${num(s.reads)} origin reads/s. ${s.reads>1200?'Still overloaded by '+num(s.reads-1200)+'/s. Add read capacity or improve the hit rate.':'The average fits. Test a cold cache by setting hits to zero.'}`]
]),
stage('queue','Ship orders in the background','Move fulfillment off the checkout path. Process one burst of committed orders with workers that each finish 40 jobs per second.','burst workers',[120,3],'outbox','Save an outbox event with each order, relay it to a queue and deduplicate by order ID. Queuing absorbs bursts but cannot fix sustained overload.',s=>[
 ['Receive a burst',`${num(s.burst)} paid orders need a packing label. Assume equal jobs and no more arrivals during this run.`],
 ['Print inline',`One synchronous printer takes 25 ms per label. The last response waits ${num(s.burst*25)} ms.`],
 ['Check the one-second goal',`${num(Math.max(0,s.burst-40))} shoppers wait longer than a second. Retrying a timeout could print duplicate labels.`],
 ['Acknowledge durable work',`Record pending fulfillment with the order. Return a pending status. ${s.workers} independent workers can finish ${s.workers*40} labels/s.`],
 ['Inspect the backlog',`${num(s.wait)} pending at one second. All jobs finish within ${Math.ceil(s.burst/(40*s.workers))} whole seconds. Confirm shipment only after processing.`]
]),
stage('shards','Split the order history','Spread a separate order-history workload across databases. See why a popular item makes one partition hotter.','visits hot nodes',[1000000,90,8],'shards','Choose a key that matches the query. Spreading by order ID balances writes but makes per-item reporting more expensive.',s=>[
 ['Estimate demand',`Model one history event per visit. ${num(s.visits)} events/s flow into ${s.nodes} shards. Each shard is an independent storage partition.`],
 ['Group by product',`${num(s.popular)} events concern N1. They all go to one shard. Assume remaining events spread evenly, with any first extra event on that same shard.`],
 ['Measure peak load',`The busiest shard gets ${num(s.peak)} events/s. Adding shards cannot split one product key.`],
 ['Route by order ID',`For consecutive order IDs use ID modulo ${s.nodes}. Consecutive IDs rotate through partitions. Real IDs may need a stable hash.`],
 ['Compare peaks',`The busiest shard now gets ${num(s.balanced)}/s. Peak load falls by ${num(s.peak-s.balanced)}/s. This assumes one event per sequential order ID.`]
]),
stage('outage','Keep checkout responsive','Isolate an optional recommendation service. Count dependency calls while the service is down.','outage retry',[1,0],'breaker','A breaker protects optional work. A payment timeout needs reconciliation and must never be treated as success.',s=>[
 ['Trace the dependency',`One checkout starts each second during a ${s.outage}-second outage. Each requests suggested stationery. Calls fail immediately in this model.`],
 ['Retry every request',`Each original call triggers up to ${s.retry} additional attempts. All fail during the outage.`],
 ['Count amplification',`${s.outage} × ${1+s.retry} = ${s.calls} failed calls. None helps checkout complete.`],
 ['Open a circuit breaker','After one failure, skip suggestions for five seconds. Probe once at seconds 5, 10 and so on. Reopen on failure.'],
 ['Check the fallback',`${s.probes} calls reach the failing service. ${s.calls-s.probes} are avoided. All checkouts can proceed without recommendations.`]
]),
stage('cost','Budget the launch','Estimate origin bandwidth for the launch. Each visitor requests one photo. Reuse your catalog traffic and cache hit assumptions.','size reduction visits hit',[500,70,10000,90],'cost','Measure photo quality and conversion before choosing compression. This estimate covers origin egress only. Edge delivery, compute and storage have separate costs.',s=>[
 ['Choose an image',`Each of ${num(s.visits)} page views per second needs a ${num(s.size)} KB image. Use decimal units where 1 GB is 1,000,000 KB.`],
 ['Serve every file',`Without a cache or compression, the origin sends ${num(s.size*s.visits)} KB each second.`],
 ['Project the cost',`At an illustrative $0.05 per GB, an hour at that rate costs $${(s.size*s.visits*.00018).toFixed(2)}. This is a teaching rate.`],
 ['Resize and cache',`Reduce photo bytes by ${s.reduction}% and round up to ${s.small} KB. Only ${num(s.reads)} misses/s need the origin.`],
 ['Review the launch',`The origin now sends ${num(s.small*s.reads)} KB/s, costing $${(s.small*s.reads*.00018).toFixed(2)} per hour. Check that the backend can also handle ${num(s.reads)} reads/s.`]
])
];
