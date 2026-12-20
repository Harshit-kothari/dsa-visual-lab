// Assemble a standalone Python model and an index into that exact source.
// Only validated numbers, booleans and the shop's fixed provider enum vary.
import {stages} from './shop.js';

export const eventForClass={
  Catalog:'catalog',Product:'catalog',Cart:'cart',CartLine:'cart',Quote:'quote',Coupon:'quote',
  Checkout:'provider',PaymentPort:'provider',Inventory:'inventory',StockGuard:'inventory',
  UnitOfWork:'commit',Order:'store',ProductCache:'cache',Outbox:'queue',LabelWorker:'workers',
  HistoryWriter:'history',ShardRouter:'history',PageBuilder:'suggest',Breaker:'suggest',
  SuggestionClient:'suggest',PhotoPolicy:'images',Photo:'images'
};
const parameters={
  visitors:[1,'VISITS'],burst:[1,'BURST'],web:[1,'WEB'],reads:[1,'READS'],purchase:[2,'BUY_PERCENT'],
  pay:[4,'PAY_LIMIT'],stock:[5,'STOCK'],writes:[6,'WRITES'],crash:[6,'CRASH'],hit:[8,'HIT_PERCENT'],
  workers:[9,'WORKERS'],nodes:[10,'SHARDS'],shardRate:[10,'SHARD_RATE'],outage:[11,'OUTAGE'],network:[12,'MB_PER_SEC']
};
export function storeProgram(run,s){
  const {stage:n,d}=run;
  const lines=[],blocks={},calls={},settings={};
  function add(text){
    const start=lines.length;
    lines.push(...text.split('\n'));
    return lines.slice(start).map((_,i)=>start+i);
  }
  function model(name,text){
    add('\n');
    blocks[name]=add(text);
  }
  // The replay follows straight-line statements inside the per-second loop.
  // Keep the final event recorder outside the learner's highlighted block.
  function call(id,values,text){
    add('');
    calls[id]=add(text.split('\n').map(line=>'        '+line).join('\n'));
    add('        emit("'+id+'", '+values+')');
  }
  add('"""Paper & Pine · stage '+n+' · '+stages[n-1].title+'\nBatch simulation, Python 3.10+. No network calls or real payments.\nEach loop models one second. Counts represent distinct visits or jobs.\n"""\nfrom dataclasses import dataclass, field\n');
  for(const [k,[at,key]] of Object.entries(parameters)){
    if(n<at)continue;
    const v=d[k];
    settings[k]=add(key+' = '+(v===true?'True':v===false?'False':v))[0];
  }
  if(n>=11)add('OUTAGE_SECONDS = '+s.outage);
  model('Product',`@dataclass
class Product:
    price: int

    def priceCents(self):
        return self.price`);
  model('Catalog',`@dataclass
class Catalog:
    items: dict

    def find(self, sku):
        return self.items[sku]`);
  if(n>=2){
    model('CartLine',`@dataclass
class CartLine:
    product: Product
    count: int = 0

    def subtotal(self):
        return self.product.priceCents() * self.count`);
    model('Cart',`@dataclass
class Cart:
    catalog: Catalog
    lines: dict = field(default_factory=dict)

    def add(self, sku, qty):
        if sku not in self.lines:
            item = self.catalog.find(sku)
            self.lines[sku] = CartLine(item)
        self.lines[sku].count += qty`);
  }
  if(n>=3){
    model('Coupon',`@dataclass
class Coupon:
    percent: int

    def apply(self, cents):
        return cents * (100 - self.percent) // 100`);
    model('Quote',`@dataclass
class Quote:
    coupon: Coupon
    delivery: int
    due: int = 0

    def total(self, cart):
        goods = sum(line.subtotal() for line in cart.lines.values())
        self.due = self.coupon.apply(goods) + self.delivery
        return self.due`);
  }
  if(n>=4){
    model('PaymentPort',`@dataclass
class PaymentPort:
    provider: str
    ledger: dict = field(default_factory=dict)

    def charge(self, intent, cents):
        key = (self.provider, intent)
        return self.ledger.setdefault(key, cents)`);
    model('Checkout',`@dataclass
class Checkout:
    intent: str
    port: PaymentPort

    def submit(self, amount, count):
        # One stable ID for this batch of authorizations.
        if not count:
            return 0
        return self.port.charge(self.intent, amount * count)`);
  }
  if(n>=7)model('StockGuard',`@dataclass
class StockGuard:
    sku: str

    def debitIfEnough(self, inventory, qty, buyers):
        # Serialized outcome of a conditional stock update.
        won = min(buyers, inventory.units // qty)
        inventory.units -= won * qty
        return won`);
  if(n>=5)model('Inventory',`@dataclass
class Inventory:
    units: int

`+(n>=7?`    def tryHold(self, qty, buyers):
        guard = StockGuard("N1")
        return guard.debitIfEnough(self, qty, buyers)`:`    def hold(self, qty, buyers):
        # Reconcile promises against physical stock.
        held = min(buyers, self.units // qty)
        self.units -= held * qty
        return held`)+`

    def release(self, qty, unpaid):
        self.units += qty * unpaid`);
  if(n>=6){
    model('Order',`@dataclass
class Order:
    count: int
    status: str = "pending"
    paid: int = 0

    def markPaid(self, count):
        self.paid = count
        self.status = "paid" if count == self.count else "partial" if count else "unpaid"`);
    model('UnitOfWork',`@dataclass
class UnitOfWork:
    pending: list

    def commit(self, crash):
        if crash:
            self.pending.clear()
        return sum(order.count for order in self.pending)`);
  }
  if(n>=8)model('ProductCache',`@dataclass
class ProductCache:
    hit_percent: int
    seen: int = 0

    def get(self, sku, views):
        # Round on cumulative views, even for tiny batches.
        before = self.seen * self.hit_percent // 100
        self.seen += views
        return self.seen * self.hit_percent // 100 - before`);
  if(n>=9){
    model('Outbox',`@dataclass
class Outbox:
    orderID: str

    def publish(self, order):
        return order.paid`);
    model('LabelWorker',`@dataclass
class LabelWorker:
    seen: set = field(default_factory=set)

    def printOnce(self, batch_id, count):
        if batch_id in self.seen:
            return 0
        self.seen.add(batch_id)
        return count`);
  }
  if(n>=10){
    model('ShardRouter',`@dataclass
class ShardRouter:
    count: int

    def pick(self, orderID):
        return orderID % self.count`);
    model('HistoryWriter',`@dataclass
class HistoryWriter:
    shards: int

    def append(self, count, rate):
        # Complete rounds plus one tail, no per-order loop.
        router = ShardRouter(self.shards)
        rounds = count // self.shards
        tail = router.pick(count)
        return min(rounds, rate) * self.shards + (tail if rounds < rate else 0)`);
  }
  if(n>=11){
    model('Breaker',`@dataclass
class Breaker:
    nextProbe: int = 1

    def allow(self, now, down, pages):
        trial = down and pages > 0 and now >= self.nextProbe
        if trial:
            self.nextProbe = now + 5
        return int(trial)`);
    model('SuggestionClient',`class SuggestionClient:
    optional = True

    def related(self, sku, views):
        return views`);
    model('PageBuilder',`@dataclass
class PageBuilder:
    sku: str
    client: SuggestionClient

    def render(self, pages, down):
        if down:
            return 0  # fallback, keep the product
        return self.client.related(self.sku, pages)`);
  }
  if(n>=12){
    model('PhotoPolicy',`@dataclass
class PhotoPolicy:
    reduction: int

    def resize(self, kb):
        return (kb * (100 - self.reduction) + 99) // 100`);
    model('Photo',`@dataclass
class Photo:
    sizeKB: int

    def variant(self, policy):
        return policy.resize(self.sizeKB)`);
  }
  add(`

def simulate():
    trace = []
    catalog = Catalog({"N1": Product(`+s.price+`)})
    paid = waiting = done = 0`);
  if(n>=2)add('    seen = 0');
  if(n>=4)add('    port = PaymentPort('+JSON.stringify(s.method)+')');
  if(n>=5)add('    inventory = Inventory(STOCK)');
  if(n>=8)add('    cache = ProductCache(HIT_PERCENT)');
  if(n>=9)add('    printer = LabelWorker()');
  if(n>=11)add('    breaker = Breaker()\n    page = PageBuilder("N1", SuggestionClient())');
  add(`    for t in range(1, 11):
        events = {}

        def emit(name, incoming, ok, via=None):
            # Optional via names the upstream checkpoint on the live map.
            events[name] = [incoming, ok]`);
  call('browser','visits, visits',`start = ((t - 1) * VISITS + 9) // 10
end = (t * VISITS + 9) // 10
spike = VISITS if t == 1 else 0
visits = spike if BURST else end - start`);
  call('api','visits, admitted',`capacity = WEB * 1000
admitted = min(visits, capacity)
rejected = visits - admitted`);
  if(n>=8)call('cache','admitted, admitted',`hits = cache.get("N1", admitted)
misses = admitted - hits`);
  call('catalog','misses, fetched',(n<8?'misses = admitted\n':'')+`fetched = min(misses, READS)
rejected += misses - fetched
pages = `+(n>=8?'hits + fetched':'fetched')+'\nproduct = catalog.find("N1") if pages else None');
  if(n>=12)call('images','fetched, photos',`policy = PhotoPolicy(`+s.reduction+`)
kb = Photo(`+s.size+`).variant(policy)
budget = MB_PER_SEC * 1000
photos = min(fetched, budget // kb)`);
  if(n>=11)call('suggest','pages, shown',`down = OUTAGE and t <= OUTAGE_SECONDS
probe = breaker.allow(t, down, pages)
shown = page.render(pages, down)`);
  if(n>=2)call('cart','buyers, buyers',`prior = seen * BUY_PERCENT // 100
seen += pages
buyers = seen * BUY_PERCENT // 100 - prior
cart = Cart(catalog)
cart.add("N1", `+s.first+`)
cart.add("N1", `+s.more+`)
qty = cart.lines["N1"].count`);
  if(n>=3)call('quote','buyers, buyers',`coupon = Coupon(`+s.discount+`)
quote = Quote(coupon, `+s.shipping+`)
due = quote.total(cart)`);
  if(n>=5&&n<7)call('race','buyers, buyers - risk',`available = inventory.units // qty
excess = max(0, buyers - available)
risk = excess if available else 0`);
  if(n>=5)call('inventory','buyers, held','held = inventory.'+(n>=7?'tryHold':'hold')+'(qty, buyers)\nsold_out = buyers - held');
  if(n>=6){
    call('store','held, written',`written = min(held, WRITES)
rejected += held - written
order = Order(written)`);
    call('commit','written, committed',`txn = UnitOfWork([order])
committed = txn.commit(CRASH)
rejected += written - committed`);
  }
  if(n>=4){
    const source=n>=6?'committed':n===5?'held':'buyers';
    call('provider',source+', paid',`paid = min(`+source+`, PAY_LIMIT)
rejected += `+source+` - paid
checkout = Checkout(str(t), port)
charged = checkout.submit(due, paid)`+(n>=6?'\norder.markPaid(paid)':'')+(n>=5?'\ninventory.release(qty, held - paid)':''));
  }
  call('response','success, success','browsed = pages'+(n>=4?' - buyers':'')+'\nsuccess = browsed + paid');
  if(n>=10)call('history','paid, indexed',`history = HistoryWriter(SHARDS)
indexed = history.append(paid, SHARD_RATE)
to_replay = paid - indexed`);
  if(n>=9){
    call('queue','jobs, jobs',`outbox = Outbox(checkout.intent)
jobs = outbox.publish(order)
ready = waiting + jobs`);
    call('workers','ready, done',`capacity = WORKERS * 40
batch = min(ready, capacity)
done = printer.printOnce(t, batch)
waiting = ready - done`);
  }
  add(`
        trace.append(dict(second=t, arrivals=visits, events=events,
                          paid=paid, rejected=rejected, browsed=browsed,
                          fulfilled=done, queued=waiting,`);
  add(n>=5?'                          declined=sold_out, stock=inventory.units))':'                          declined=0))');
  add(`    return trace


if __name__ == "__main__":
    for row in simulate():
        print(row["second"], row["events"])
        print("Paid", row["paid"], "Rejected", row["rejected"], "Waiting", row["queued"])
`);
  return {lines,blocks,calls,settings,source:lines.join('\n')};
}
