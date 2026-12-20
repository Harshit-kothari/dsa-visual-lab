// Ten one-second buckets. Counts are aggregate requests, never synthetic users in memory.
// A capacity limit rejects excess synchronous work. Only durable labels can wait.
export const limits={
  visitors:['Visits in 10 s',1,1000000,10000],
  purchase:['Checkout share (%)',0,100,20],
  web:['API instances',1,1000,2],
  reads:['Origin reads / s',1,1000000,1200],
  hit:['Cache hits (%)',0,100,90],
  stock:['Stock units',0,18000000,100000],
  writes:['Order writes / s',1,1000000,300],
  pay:['Provider calls / s',1,1000000,200],
  workers:['Label workers',1,25000,3],
  nodes:['History shards',1,10000,4],
  shardRate:['Writes / shard / s',1,1000000,100],
  network:['Origin MB / s',1,5000000,500]
};
export const trafficDefaults=Object.fromEntries(Object.entries(limits).map(([k,v])=>[k,v[3]]));
export function demand(raw){
  const config={...trafficDefaults,burst:false,crash:false,outage:false,...raw};
  for(const [key,[name,min,max]] of Object.entries(limits)){
    if(!Number.isInteger(config[key])||config[key]<min||config[key]>max)throw Error(name+' must be an integer between '+min+' and '+max+'.');
  }
  for(const k of ['burst','crash','outage'])if(typeof config[k]!=='boolean')throw Error('Invalid setting '+k);
  return config;
}
export function simulate(stage,shop,input){
  const d=demand(input);
  if(!Number.isInteger(stage)||stage<1||stage>12)throw Error('Select stage 1 to 12.');
  const ticks=[],events=[],by={};
  let stock=d.stock,waiting=0,priorViews=0,priorHits=0,lastProbe=-5;
  for(let t=1;t<=10;t++){
    const arrivals=d.burst?(t===1?d.visitors:0):Math.ceil(d.visitors*t/10)-Math.ceil(d.visitors*(t-1)/10);
    const row={second:t,arrivals,rejected:0,paid:0,browsed:0,fulfilled:0,queued:0,declined:0,events:[]};
    const log=(id,incoming,ok,cap=null,kind='pass',extra=0)=>{
      const lost=incoming-ok;
      if(kind==='reject')row.rejected+=lost;
      if(kind==='decline')row.declined+=lost;
      const item={id,incoming,ok,lost,cap,kind,extra,t};
      row.events.push(item);
      if(!by[id]){
        by[id]={...item,incoming:0,ok:0,lost:0,extra:0,peak:0,first:0,worst:0};
        events.push(by[id]);
      }
      const e=by[id];
      e.incoming+=incoming;e.ok+=ok;e.lost+=lost;e.extra+=extra;
      e.peak=Math.max(e.peak,incoming);
      if(lost&&!e.first)e.first=t;
      e.worst=Math.max(e.worst,lost);
      return ok;
    };
    const gate=(id,n,cap)=>log(id,n,Math.min(n,cap),cap,'reject');
    log('browser',arrivals,arrivals);
    // The image transfer is an independent resource budget, outside the order path.
    const admitted=gate('api',arrivals,1000*d.web);
    const hits=stage>=8?Math.floor((priorHits+admitted)*d.hit/100)-Math.floor(priorHits*d.hit/100):0;
    priorHits+=admitted;
    if(stage>=8)log('cache',admitted,admitted,null,'pass',hits);
    const pages=hits+gate('catalog',admitted-hits,d.reads);
    if(stage>=12){
      const imageMisses=pages-hits;
      log('images',imageMisses,Math.min(imageMisses,Math.floor(d.network*1000/shop.small)),Math.floor(d.network*1000/shop.small),'optional');
    }
    if(stage>=11){
      const off=d.outage&&t<=shop.outage;
      const probe=off&&pages&&t-lastProbe>=5?1:0;
      if(probe)lastProbe=t;
      log('suggest',pages,off?0:pages,null,'optional',probe);
    }
    const intents=stage<2?0:Math.floor((priorViews+pages)*d.purchase/100)-Math.floor(priorViews*d.purchase/100);
    priorViews+=pages;
    if(stage>=2)log('cart',intents,intents);
    if(stage>=3)log('quote',intents,intents);
    let orders=intents;
    if(stage>=5){
      const available=Math.floor(stock/shop.qty);
      if(stage<7){
        const conflicts=available>0?Math.max(0,orders-available):0;
        log('race',orders,orders-conflicts,null,'risk');
      }
      orders=log('inventory',orders,Math.min(available,orders),available,'decline');
    }
    if(stage>=6){
      orders=gate('store',orders,d.writes);
      orders=log('commit',orders,d.crash?0:orders,null,'reject');
    }
    if(stage>=4){
      // One unique authorization per order, without retry amplification.
      orders=gate('provider',orders,d.pay);
      if(stage>=5)stock-=orders*shop.qty; // release unpaid reservations
      row.paid=orders;
    }
    row.browsed=stage>=4?pages-intents:pages;
    const returned=row.browsed+row.paid;
    log('response',returned,returned,null,'pass',row.paid);
    if(stage>=4){
      if(stage>=10){
        const capacity=d.nodes*d.shardRate;
        log('history',orders,Math.min(orders,capacity),capacity,'optional');
      }
      if(stage>=9){
        const ready=waiting+orders,done=Math.min(ready,40*d.workers);
        log('queue',orders,orders,null,'pass',waiting);
        log('workers',ready,done,40*d.workers,'queue');
        waiting=ready-done;row.queued=waiting;row.fulfilled=done;
      }
    }
    row.stock=stock;
    ticks.push(row);
  }
  const sum=k=>ticks.reduce((v,r)=>v+r[k],0);
  const total={paid:sum('paid'),browsed:sum('browsed'),rejected:sum('rejected'),declined:sum('declined'),fulfilled:sum('fulfilled'),waiting,stock};
  if(by.workers){
    // Pending work carries over between buckets, so summing it would double count jobs.
    Object.assign(by.workers,{incoming:total.paid,lost:waiting,extra:Math.max(...ticks.map(r=>r.queued))});
  }
  const issues=events.filter(e=>e.lost||e.kind==='queue'&&e.extra);
  return {stage,d,events,ticks,total,by,issues,units:shop.qty,photoKB:shop.small};
}
export function fixFor(run,id){
  const {d,by}=run;
  const e=by[id];
  if(!e)return null;
  switch(id){
    case 'api':return {web:Math.ceil(e.peak/1000)};
    case 'catalog':return {reads:e.peak};
    case 'images':return {network:Math.ceil(e.peak*run.photoKB/1000)};
    case 'race':return {stock:by.cart.incoming*run.units};
    case 'inventory':return {stock:run.by.cart.incoming*run.units};
    case 'store':return {writes:e.peak};
    case 'commit':return {crash:false};
    case 'provider':return {pay:e.peak};
    case 'workers':return {workers:Math.ceil(by.queue.peak/40)};
    case 'history':return {nodes:Math.min(10000,Math.ceil(e.peak/d.shardRate)),shardRate:Math.max(d.shardRate,Math.ceil(e.peak/10000))};
    case 'suggest':return {outage:false};
    default:return null;
  }
}
