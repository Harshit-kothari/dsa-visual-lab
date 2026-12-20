import {nodeNames} from './shopplans.js';
import {limits,fixFor} from './shopflow.js';
export const number=n=>n.toLocaleString('en-US');
const fmt=number;
export function condition(e){
  if(!e.lost)return e.kind==='queue'&&e.extra?'Recovered':'';
  return {queue:'Waiting',optional:'Degraded',risk:'Race risk',decline:'Declined',reject:'Rejected'}[e.kind]||'';
}
export function suggestion(run,event){
  const patch=fixFor(run,event.id);
  if(!patch)return '';
  if(event.id==='commit')return 'Restore transactions';
  if(event.id==='suggest')return 'Restore suggestions';
  const action=Object.entries(patch).map(([k,v])=>limits[k][0]+' to '+fmt(v)).join(' and ');
  return 'Set '+action;
}
export function explanation(run,e,s){
  const n=fmt(e.incoming),lost=fmt(e.lost),ok=fmt(e.ok);
  const rate=e.t&&e.peak===undefined?e.incoming:e.peak;
  const tail=e.lost?' At capacity, '+lost+' cannot proceed.':'';
  switch(e.id){
    case 'browser':return 'Each visit opens one product page. '+(run.d.burst?'Everyone arrives in second one. The next nine seconds allow queued labels to drain.':'Ten one-second batches spread arrivals as evenly as possible.');
    case 'api':return fmt(run.d.web)+' API instances admit up to '+fmt(e.cap)+' visits/s. Peak demand is '+fmt(rate)+'/s.'+tail;
    case 'cache':return 'Cache hits bypass storage ('+fmt(e.extra)+'). Catalog lookups needed · '+fmt(e.incoming-e.extra)+'. Both paths rejoin before shopping.';
    case 'catalog':return 'The database receives '+n+' lookup'+(e.incoming===1?'':'s')+'. It serves up to '+fmt(e.cap)+' each second. '+(e.lost?'Timeouts before seeing a product · '+lost+'.':'The read demand fits.');
    case 'images':return 'Each photo miss needs '+s.small+' KB. The link allows '+fmt(e.cap)+' complete photos/s. '+lost+' photos are missing. Page text and checkout remain available.';
    case 'suggest':return lost+' pages skip recommendations. '+fmt(e.extra)+' failed probes reached the dependency. Other calls during the outage use a fallback without waiting.';
    case 'cart':return (e.incoming===1?'One visitor starts a cart':n+' visitors start carts')+' with '+s.qty+' notebook'+(s.qty===1?'':'s')+'. The other successful visits end after browsing.';
    case 'quote':return 'Discount the books first and then add delivery. Each quote is $'+(s.due/100).toFixed(2)+'.';
    case 'race':return lost+' concurrent approvals could be promises the shop cannot keep. We reconcile physical stock next. Stage 7 prevents these promises with a conditional update.';
    case 'inventory':return 'Units per cart · '+s.qty+'. Complete carts held · '+ok+'. Sold out · '+lost+'. Only paid orders consume stock permanently.';
    case 'store':return 'Each reservation needs one order write. The database can handle '+fmt(e.cap)+' writes/s.'+tail+' Release any hold that fails.';
    case 'commit':return e.lost?'A simulated crash before commit rolls back '+lost+' transactions. Their stock is released and the provider is never called.':'The order and stock changes commit together. Unpaid orders remain pending until a payment result.';
    case 'provider':return 'One authorization per distinct order using '+s.method+'. The gateway accepts '+fmt(e.cap)+'/s. '+lost+' unpaid orders release their holds. '+(run.stage<6?'These are prototype authorizations.':'A receipt requires a successful authorization.');
    case 'response':return 'Successful browsing visits · '+fmt(e.incoming-e.extra)+'. '+(run.stage<4?'Checkout starts at stage 4.':(run.stage<6?'Prototype payments':'Paid receipts')+' · '+fmt(e.extra)+'.')+' The shopper does not wait for background processing. Rejections and stock declines are counted separately.';
    case 'history':return 'Order IDs rotate across the history shards. Updates written · '+ok+'. Events to replay from the order records · '+lost+'. Payment stays valid.';
    case 'queue':return 'Each paid order adds one label job. '+(e.peak===undefined?'Jobs already waiting at the start of this second · '+fmt(e.extra)+'.':'A durable queue keeps unfinished jobs for the next second.');
    case 'workers':return 'The worker pool completes up to '+fmt(e.cap)+' jobs/s. Labels finished · '+ok+'. Still waiting · '+lost+'. '+(e.peak!==undefined?'Largest end-of-second backlog · '+fmt(e.extra)+'.':'This bucket includes work carried over.');
  }
}
export function loadSummary(run){
  const {total:t,issues}=run;
  const first=issues[0];
  if(!first)return 'All modeled demand fits. Increase visits or switch to a burst.';
  if(first.kind==='queue')return 'Labels queue in second '+first.first+' · '+fmt(first.extra)+' at peak, '+fmt(t.waiting)+' still waiting after 10 s.';
  return nodeNames[first.id]+' · '+condition(first).toLowerCase()+' in second '+first.first+'. '+fmt(first.lost)+' affected across the run.';
}
