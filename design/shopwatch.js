// Reconstruct the locals after each highlighted Python statement, even on
// backward seeks. The tests compare them with CPython line-trace snapshots.
export function inspectLocals(run,s,t,id){
  const r=run.ticks[t-1],d=run.d;
  const by=Object.fromEntries(r.events.map(e=>[e.id,e]));
  const e=by[id],before=run.ticks.slice(0,t-1);
  const visits=r.arrivals,admitted=by.api.ok,pages=by.catalog.ok+(by.cache?.extra||0);
  const rejected=by.api.lost+by.catalog.lost;
  const seen=before.reduce((v,row)=>v+row.arrivals-row.events.find(x=>x.id==='api').lost-row.events.find(x=>x.id==='catalog').lost,0);
  const price=s.price,qty=s.qty,orders=by.cart?.ok;
  const oldStock=t>1?before.at(-1).stock:d.stock;
  const val=(key,value)=>({key,value});
  switch(id){
    case 'browser':return [val('start',Math.ceil((t-1)*d.visitors/10)),val('end',Math.ceil(t*d.visitors/10)),val('spike',t===1?d.visitors:0),val('visits',visits)];
    case 'api':return [val('capacity',e.cap),val('admitted',admitted),val('rejected',e.lost)];
    case 'cache':return [val('hits',e.extra),val('misses',admitted-e.extra)];
    case 'catalog':return [...(by.cache?[]:[val('misses',admitted)]),val('fetched',e.ok),val('rejected',rejected),val('pages',pages),pages?val('product.price',price):val('product',null)];
    case 'images':return [val('policy.reduction',s.reduction),val('kb',s.small),val('budget',d.network*1000),val('photos',e.ok)];
    case 'suggest':return [val('down',d.outage&&t<=s.outage),val('probe',e.extra),val('shown',e.ok)];
    case 'cart':return [val('prior',Math.floor(seen*d.purchase/100)),val('seen',seen+pages),val('buyers',orders),val('cart.lines',{}),val('cart.lines.N1.count',s.first),val('cart.lines.N1.count',qty),val('qty',qty)];
    case 'quote':return [val('coupon.percent',s.discount),val('quote.delivery',s.shipping),val('due',s.due)];
    case 'race':return [val('available',by.inventory.cap),val('excess',by.inventory.lost),val('risk',e.lost)];
    case 'inventory':return [val('held',e.ok),val('sold_out',e.lost)];
    case 'store':return [val('written',e.ok),val('rejected',rejected+e.lost),val('order.count',e.ok)];
    case 'commit':return [val('order.count',e.incoming),val('committed',e.ok),val('rejected',rejected+by.store.lost+e.lost)];
    case 'provider':return [val('paid',r.paid),val('rejected',r.rejected),val('checkout.intent',String(t)),val('charged',s.due*r.paid),...(by.store?[val('order.paid',r.paid)]:[]),...(by.inventory?[val('inventory.units',oldStock-qty*r.paid)]:[])];
    case 'response':return [val('browsed',r.browsed),val('success',e.ok)];
    case 'history':return [val('history.shards',d.nodes),val('indexed',e.ok),val('to_replay',e.lost)];
    case 'queue':return [val('outbox.orderID',String(t)),val('jobs',r.paid),val('ready',by.workers.incoming)];
    case 'workers':return [val('capacity',e.cap),val('batch',e.ok),val('done',e.ok),val('waiting',r.queued)];
  }
}

export function traceSecond(run,event,second){
  if(second)return second;
  if(event.first)return event.first;
  return run.ticks.find(t=>t.events.some(e=>e.id===event.id&&e.incoming>0))?.second||1;
}

export const remedies={
  api:'Each instance admits 1,000 visits per second. Round peak visits up to whole instances. Check the database next.',
  catalog:'The catalog only sees cache misses. Size read capacity for the highest one-second miss count. A warm cache can reduce this demand.',
  images:'Multiply peak misses by the resized photo size, then round up to MB/s. Smaller photos also cut transfer costs.',
  suggest:'The breaker limits failed probes. Repairing the optional dependency restores recommendations. Checkout already works without them.',
  race:'Replace the separate read and hold with one conditional decrement. It prevents double promises. It cannot create extra stock.',
  inventory:'Replenish enough units for complete carts. Faster servers cannot resolve a stock shortage.',
  store:'Size write throughput for peak reservations. More successful writes will reach payment.',
  commit:'Recover the database before retrying rolled-back transactions. Extra write capacity alone cannot repair a crash.',
  provider:'Raise the authorization quota to match committed demand. Keep each payment intent stable across retries.',
  history:'Distribute sequential IDs over enough shards to fit peak writes. Rebuild missed history entries from paid orders.',
  workers:'Each worker prints 40 labels per second. Round peak new jobs up to whole workers to prevent a queue. A short backlog may be cheaper than extra workers.'
};
