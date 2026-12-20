// The LLD is a proposed object model for the exercises. The architecture is
// logical: early boxes can share a process. Each row supplies a directed edge.
export const evolution=[
 ['Represent a product','Catalog looks up a Product by SKU. Store whole cents so adding prices never drops part of a dollar.','A browser calls the shop API. One product read goes to the catalog for every admitted visit.'],
 ['Give each cart its own lines','Cart owns a collection of CartLine objects. Each line refers to one product and tracks a quantity for this shopper.','Keep the basket in session state. Only some visitors add a book. Others leave with a product page.'],
 ['Extract a pricing rule','Quote delegates the discount to Coupon. The cart keeps its original quantity when a promotion changes.','Add pricing inside the shop process. Apply delivery after the merchandise discount. No extra deployment is required.'],
 ['Put payments behind a port','Checkout depends on a payment interface. Card and Wallet implement the same charge operation. Reuse one ID for all retries.','The gateway crosses a network boundary. In this early prototype payment is a dry run until inventory and storage exist.'],
 ['Check stock before charging','Checkout now asks Inventory to hold a whole cart. An in-memory guard protects a single operation only.','Attempt a reservation before calling the provider. Two readers can still approve the last item. The replay flags these promises before reconciliation.'],
 ['Commit stock and order together','UnitOfWork stages the Order and the inventory change. An interruption before commit discards both.','Store both writes in one database transaction. Keep remote payment outside that boundary. A transaction alone may still read stale stock.'],
 ['Protect the final unit','Inventory now uses a guarded decrement. The store must check stock and update it atomically. A losing cart receives a rejection.','Replace the separate stock read and write with a conditional update. The database decides one winner per available cart.'],
 ['Cache repeated reads','Catalog checks a ProductCache before loading the product. Expired data must never authorize a reservation.','A cache absorbs product hits. Only misses reach storage. Keep stock decisions on the authoritative write path.'],
 ['Hand work to a queue','A paid order emits an event through Outbox. LabelWorker consumes that event once per order ID.','Accept a durable fulfillment job, then serve the receipt without waiting for printing. Under load the label backlog can grow even when checkout succeeds.'],
 ['Distribute the history','HistoryWriter chooses a shard by order ID. The order store still owns the purchase and can rebuild the history view.','Deliver events to an independent history projection. Sequential IDs spread evenly in this model. Capacity here affects freshness, not payment.'],
 ['Isolate a failing dependency','PageBuilder uses an optional SuggestionClient. A breaker checks whether a probe should run and returns an empty list while open.','The storefront can answer without recommendations. Open the breaker for five seconds after a failed call to protect the checkout path.'],
 ['Move photos to the edge','Product references a Photo. PhotoPolicy selects a smaller version while preserving the original product information.','Let the browser load a resized image through an edge cache. The model uses the catalog hit rate for photos too. Missing images do not cancel orders.']
];
export const nodeNames={
 browser:'Browser',api:'Shop API',catalog:'Catalog DB',cart:'Cart',quote:'Pricing',
 inventory:'Inventory',race:'Stale check',store:'Order DB',commit:'Transaction',provider:'Payment',
 response:'Response',cache:'Cache',queue:'Label queue',workers:'Workers',history:'History',
 suggest:'Suggestions',images:'Photo origin'
};
const unit=(name,attribute,method,born,detail)=>({name,attribute,method,born,detail});
export function classes(n,s){
  const rows=[];
  const add=(left,right,rel,down,side)=>rows.push({left,right,rel,down,side});
  if(n>=12)add(unit('PhotoPolicy','reduction: int','resize(kb)',12,'Select the representation before serving an image.'),unit('Photo','sizeKB: int','variant(policy)',12,'A compressed variant uses '+s.small+' KB.'),'sizes');
  if(n>=11)add(unit('PageBuilder','sku: str','render(pages, down)',11,'Combine a cached product with optional recommendations.'),unit('Breaker','nextProbe: int','allow(now, down, pages)',11,'Admit one trial call after cooldown.'),'checks',n>=12?'↑ sizes':null);
  if(n>=8)add(unit('ProductCache','hit_percent: int','get(sku, views)',8,'Count product hits at the modeled rate. The remaining views go to storage.'),n>=11?unit('SuggestionClient','optional: bool','related(sku, views)',11,'A failure produces an empty suggestion list.'):null,'',n>=11?'↓ loads':null,n>=11?'↓ guards':null);
  add(unit('Catalog','items: dict','find(sku)',1,'Index products by unique identifier.'),unit('Product','price: int','priceCents()',1,'N1 costs '+s.price+' cents per copy.'),'lists',n>=8?'↓ miss':null);
  if(n>=2)add(unit('Cart','lines: dict','add(sku, qty)',2,'Own the lines for one shopping session.'),unit('CartLine','count: int','subtotal()',2,'Each line points to one Product. This cart has '+s.qty+' copies.'),'◆ 0..*',null,'↑ 1 product');
  if(n>=3)add(unit('Quote','due: int','total(cart)',3,'Apply the discount before adding shipping.'),unit('Coupon','percent: int','apply(cents)',3,'A replaceable rule that changes the price of goods.'),'uses','↑ reads');
  if(n>=4)add(unit('Checkout','intent: str','submit(amount, count)',4,'Coordinates a quote, payment and the available storage steps.'),unit('PaymentPort','provider: str','charge(intent, cents)',4,'The '+s.method+' adapter reuses the intent on retries.'),'calls','↑ prices');
  if(n>=5)add(unit('Inventory','units: int',n>=7?'tryHold(qty, buyers)':'hold(qty, buyers)',n>=7?7:5,n>=7?'Hold stock only if a conditional update succeeds.':'Check and then reserve. Competing callers can see stale state.'),n>=7?unit('StockGuard','sku: str','debitIfEnough(…)',7,'Use one atomic operation for both the check and the write.'):null,'uses','↓ reserves');
  if(n>=6)add(unit('UnitOfWork','pending: list','commit(crash)',6,'Commit a stock change and an order together.'),unit('Order','status: str','markPaid(count)',6,'The order begins as pending and can later be paid.'),'saves','↑ stages');
  if(n>=9)add(unit('Outbox','orderID: str','publish(order)',9,'Write the event in the same database transaction as the payment status update.'),unit('LabelWorker','seen: set','printOnce(id, count)',9,'Deduplicate redelivered events by order ID.'),'feeds','↓ emits');
  if(n>=10)add(unit('HistoryWriter','shards: int','append(count, rate)',10,'Project a paid event into a separate order history.'),unit('ShardRouter','count: int','pick(orderID)',10,'Assign consecutive IDs cyclically across storage nodes.'),'uses','↓ feeds');
  return rows;
}
export function architecture(run){
  const {stage:n,d}=run,rows=[];
  const add=(a,b,rel,down,side)=>rows.push({left:a,right:b,rel,down,side});
  function node(id,born,attribute,detail){
    return {id,name:nodeNames[id],born,attribute,detail};
  }
  const catalog=node('catalog',1,d.reads+' reads/s','Read the product by SKU. Only misses reach this database once caching is active.');
  add(node('browser',1,'GET /products','Start with one product view per visit.'),n>=12?node('images',12,d.network+' MB/s','Only edge misses fetch resized images at the origin.'):null,'miss');
  add(node('api',1,d.web+' × 1k/s','Front door. Each instance admits up to 1,000 views each second.'),n>=11?node('suggest',11,'5 s breaker','Optional product suggestions use a fallback during outages.'):null,'asks','↓ request');
  if(n>=8)add(node('cache',8,d.hit+'% hits','Cache hits return locally. Misses load the catalog and rejoin the same page path.'),catalog,'miss','↓ lookup');
  else add(catalog,null,'','↓ lookup');
  if(n>=2)add(node('cart',2,d.purchase+'% continue','Visitors who do not buy finish at their product page.'),n>=3?node('quote',3,'goods + delivery','Pricing calculates the final charge for the cart.'):null,'prices','↓ add');
  if(n>=5)add(node('inventory',n>=7?7:5,n>=7?'atomic hold':'read then hold','Check the number of whole carts that can still ship.'),n<7?node('race',5,'race risk','Concurrent snapshots may promise more units than exist.'):null,'risk','↓ reserve');
  if(n>=6)add(node('store',6,d.writes+' writes/s','Persist the reservation and order under a shared transaction.'),node('commit',6,'all or none','Commit both records before charging the customer.'),'commit','↓ stage');
  if(n>=4)add(node('provider',4,d.pay+' calls/s','Use a unique intent for each order. Release the reservation when admission fails.'),null,'','↓ authorize');
  add(node('response',1,n>=4?'page / receipt':'storefront','Return page results or a receipt. Rejections and business declines are separate outcomes.'),n>=9?node('queue',9,'durable jobs','Fulfillment only consumes paid orders. A stored outbox event permits background processing.'):null,'paid','↓ reply');
  if(n>=9)add(n>=10?node('history',10,d.nodes+' shards','Write a projection of paid orders. Busy shards can leave events for replay.'):null,node('workers',9,d.workers+' × 40/s','Workers consume queued label jobs after checkout.'),'',n>=10?'↓ project':null,'↓ print');
  return rows;
}
