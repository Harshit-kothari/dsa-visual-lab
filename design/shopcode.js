import {stages,calculate,fields} from './shop.js';

// The browser compares answers to reviewed expressions. Each option has a
// fixed arithmetic model verified against the exported Python in CI.
function task(prompt,template,answers,correct,args,tests,call,hint){
  return {prompt,template,answers,correct,args,tests,call,hint};
}
export const tasks=[
task('Complete the product constructor. Store the price as an integer number of cents.',
`class Product:
    def __init__(self, sku, dollars, cents):
        self.sku = sku
        self.price = ___`,
[['dollars + cents',(a,b)=>a+b],['dollars * 100 + cents',(a,b)=>a*100+b],['dollars * 100',a=>a*100]],1,
s=>[s.dollars,s.cents],[[1,5,105],[0,99,99],[8,0,800]],'Product("N1", @).price','One dollar contributes 100 cents. Keep the extra cents too.'),
task('Fill in the new quantity. The same key may already exist.',
`class Cart:
    def __init__(self):
        self.lines = {}

    def add(self, sku, count):
        old = self.lines.get(sku, 0)
        self.lines[sku] = ___
        return self.lines[sku]


def add_twice(first, more):
    cart = Cart()
    cart.add("N1", first)
    return cart.add("N1", more)`,
// Multiplication starts with an empty dictionary, so both updates yield zero.
[['old + count',(a,b)=>a+b],['count',(a,b)=>b],['old * count',()=>0]],0,
s=>[s.first,s.more],[[2,3,5],[0,4,4],[1,1,2]],'add_twice(@)','The dictionary returns zero when the product has no line. Add to that previous value.'),
task('Return the final bill in cents. Floor the discounted goods before adding delivery.',
`def quote(goods, percent, delivery):
    keep = 100 - percent
    return ___`,
[['(goods + delivery) * keep // 100',(a,b,c)=>Math.floor((a+c)*(100-b)/100)],['goods * keep // 100',(a,b)=>Math.floor(a*(100-b)/100)],['goods * keep // 100 + delivery',(a,b,c)=>Math.floor(a*(100-b)/100)+c]],2,
s=>[s.subtotal,s.discount,s.shipping],[[500,20,50,450],[199,50,10,109],[800,100,50,50]],'quote(@)','Use // to round down. Delivery is outside the discount.'),
task('Select the key that stays the same across repeated attempts at one provider.',
`def ledger(provider, amount, attempts):
    records = {}
    checkout = "C1"
    for attempt in range(attempts):
        key = ___
        records.setdefault(key, amount)
    return sum(records.values())`,
[['(provider, attempt)',(_,n,a)=>n*a],['(provider, checkout)',(_,n)=>n],['(checkout, attempt)',(_,n,a)=>n*a]],1,
s=>[s.method,s.due,s.attempts],[['Card',350,3,350],['Wallet',900,1,900],['Wallet',1,8,1]],'ledger(@)','The intent stays fixed when the attempt number changes. This dictionary models a provider with one checkout.'),
task('Return the whole requested quantity or zero. Partial orders are forbidden.',
`def reserve(stock, need):
    return ___`,
[['min(stock, need)',Math.min],['need if stock > need else 0',(a,b)=>a>b?b:0],['need if stock >= need else 0',(a,b)=>a>=b?b:0]],2,
s=>[s.stock,s.qty],[[2,3,0],[3,3,3],[7,2,2]],'reserve(@)','Equal stock is enough. A partial quantity must return zero.'),
task('Model a transaction with a staged copy. Which stock should survive an interruption before commit?',
`def persist(stock, need, fault):
    held = reserve(stock, need)
    staged = stock - held
    if fault != "None":
        return ___
    return staged`,
[['stock', (a,b,c)=>c==='None'&&a>=b?a-b:a],['staged',(a,b)=>a>=b?a-b:a],['stock + held',(a,b,c)=>a>=b?a+(c==='None'?-b:b):a]],0,
s=>[s.stock,s.qty,s.fault],[[7,3,'After stock',7],[7,3,'After order',7],[7,3,'None',4]],'persist(@)','An interruption discards staged writes. An actual database would also roll back the order row.'),
task('Compute the number of complete orders a serialized inventory guard can accept.',
`def winners(stock, need, buyers):
    return ___`,
[['stock // need',(a,b)=>Math.floor(a/b)],['min(buyers, stock // need)',(a,b,c)=>Math.min(c,Math.floor(a/b))],['buyers if stock >= need else 0',(a,b,c)=>a>=b?c:0]],1,
s=>[s.stock,s.qty,s.buyers],[[8,3,4,2],[20,3,2,2],[0,2,4,0]],'winners(@)','Floor-divide by units per cart and cap at the number of shoppers. This predicts a serialized outcome.'),
task('Subtract the whole requests served by the cache to count reads at the origin.',
`def origin(views, hit):
    cached = views * hit // 100
    return ___`,
[['cached',(a,b)=>Math.floor(a*b/100)],['views',a=>a],['views - cached',(a,b)=>a-Math.floor(a*b/100)]],2,
s=>[s.visits,s.hit],[[7,50,4],[300,100,0],[1000,0,1000]],'origin(@)','Requests served plus misses must equal arrivals.'),
task('Return the remaining labels after one second. A queue length cannot be negative.',
`def backlog(orders, workers):
    capacity = 40 * workers
    return ___`,
[['max(0, orders - capacity)',(a,b)=>Math.max(0,a-40*b)],['orders - capacity',(a,b)=>a-40*b],['min(orders, capacity)',(a,b)=>Math.min(a,40*b)]],0,
s=>[s.burst,s.workers],[[10,1,0],[90,2,10],[120,3,0]],'backlog(@)','Subtract capacity, then clamp the result at zero.'),
task('Find the maximum events assigned to one shard under round-robin routing.',
`def peak(events, shards):
    return ___`,
[['events // shards',(a,b)=>Math.floor(a/b)],['(events + shards - 1) // shards',(a,b)=>Math.ceil(a/b)],['events % shards',(a,b)=>a%b]],1,
s=>[s.visits,s.nodes],[[10,3,4],[1,4,1],[40,4,10]],'peak(@)','If the division has a remainder, one shard receives an extra event.'),
task('Count one failed call at time zero, then one every five seconds strictly before recovery.',
`def probes(seconds):
    return ___`,
[['seconds // 5',a=>Math.floor(a/5)],['1 + seconds // 5',a=>1+Math.floor(a/5)],['(seconds + 4) // 5',a=>Math.ceil(a/5)]],2,
s=>[s.outage],[[1,1],[5,1],[6,2],[20,4]],'probes(@)','For five seconds the only failed call is at zero. For six seconds include time five.'),
task('Compute outgoing KB per second. Each missed photo must be rounded up before multiplying.',
`def egress(misses, kb, reduction):
    scaled = kb * (100 - reduction)
    return ___`,
[['misses * ((scaled + 99) // 100)',(a,b,c)=>a*Math.ceil(b*(100-c)/100)],['misses * kb',(a,b)=>a*b],['misses * scaled // 100',(a,b,c)=>Math.floor(a*b*(100-c)/100)]],0,
s=>[s.reads,s.size,s.reduction],[[3,5,50,9],[0,500,60,0],[10,100,30,700]],'egress(@)','Use ceiling division on the size of each photo. A half KB rounds up in this model.')
];
function literal(v){return JSON.stringify(v);}
export function expressionIndex(task,answer){
  const clean=s=>s.trim().replace(/\s+/g,' ');
  return task.answers.findIndex(([value])=>clean(value)===clean(answer));
}
export function checks(index,answer,scenario){
  const t=tasks[index],k=expressionIndex(t,answer);
  if(k<0)return [];
  const args=t.args(scenario);
  return [...t.tests,[...args,t.answers[t.correct][1](...args)]].map(row=>{
    const inputs=row.slice(0,-1),expected=row.at(-1),got=t.answers[k][1](...inputs);
    return {call:t.call.replace('@',inputs.map(literal).join(', ')),got,expected};
  });
}
export function pythonProject(inputs,drafts={},reference=false){
  const s=calculate(inputs);
  const parts=['"""Paper & Pine | Offline teaching model. Run with Python 3.10+.\nReview your edits before running. No network, payment or database calls.\n"""'];
  const tests=[];
  tasks.forEach((t,i)=>{
    const answer=reference?t.answers[t.correct][0]:drafts[stages[i].id]?.trim()||'...';
    parts.push('# '+(i+1)+'. '+stages[i].title+'\n'+t.template.replace('___',()=>answer));
    for(const row of t.tests)tests.push('    assert '+t.call.replace('@',row.slice(0,-1).map(literal).join(', '))+' == '+literal(row.at(-1))+', "Stage '+(i+1)+'"');
  });
  parts.push('def test_shop():\n'+tests.join('\n'));
  const entries=Object.keys(fields).map(k=>'    '+literal(k)+': '+literal(s[k])+',').join('\n');
  parts.push(`SCENARIO = {
${entries}
}


def launch(s):
    product = Product("N1", s["dollars"], s["cents"])
    count = add_twice(s["first"], s["more"])
    due = quote(product.price * count, s["discount"], s["shipping"])
    stock = s["stock"]
    left = persist(stock, count, s["fault"])
    charged = ledger(s["method"], due, s["attempts"]) if left < stock else 0
    misses = origin(s["visits"], s["hit"])
    return {
        "unit_cents": product.price, "copies": count, "quote_cents": due,
        "stock_after_checkout": left, "charged_cents": charged,
        # Independent flash sale, starting with the original inventory.
        "flash_sale_orders": winners(stock, count, s["buyers"]),
        "origin_reads_per_s": misses,
        "queued_at_one_second": backlog(s["burst"], s["workers"]),
        "balanced_peak": peak(s["visits"], s["nodes"]),
        "failed_probes": probes(s["outage"]),
        "origin_KB_per_s": egress(misses, s["size"], s["reduction"]),
    }


if __name__ == "__main__":
    test_shop()
    print("All checks passed")
    for key, value in launch(SCENARIO).items():
        print(key, value)`);
  return parts.join('\n\n\n')+'\n';
}
