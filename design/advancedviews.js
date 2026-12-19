import {scenario as S,blue,green,red,ink,grey,fmt} from './drawing.js';

const ghost='#e4ebf4',mint='#e1f6ed',peach='#ffede4',sky='#e8efff';
const range=n=>Array.from({length:n},(_,k)=>k);

export const advancedviews={
modular:S('Items in basket',[5,1,3,8],({text,rect,line,circle,move},n,i,f,rtt=20)=>{
  const calls=f?1:n, elapsed=!i?0:i===1?1:calls, c=f?green:i===2&&n>1?red:blue;
  text(180,18,['Basket awaiting prices','First item priced','Entire basket priced','One quote for the basket','All items use one version'][i],ink,14);
  const start=180-17*n;
  if(f)rect(start-5,26,34*n+10,38,mint,green);
  for(const k of range(n)){
    const x=start+k*34+3,priced=f||k<elapsed;
    move(rect(x,31,28,28,priced?c:'#fff',priced?c:grey,5),0,-5);
    text(x+14,50,k+1,priced?'#fff':ink,13);
  }
  text(180,88,!i?'No calls yet':f?'One round trip · one version':'Sequential round trips',grey,13);
  line(20,135,340,135);
  for(const k of range(8)){
    const x=20+k*40;
    if(k<calls){
      rect(x+1,102,38,25,ghost,'none',4);
      if(k<elapsed)move(rect(x+1,102,38,25,c,'none',4),-10,0);
      text(x+20,119,rtt,k<elapsed?'#fff':ink,12);
    }
    line(x,132,x,138);
  }
  line(340,132,340,138);
  move(circle(20+40*elapsed,135,4,c),-20,0);
  text(36,155,'0 ms',grey,12);text(316,155,8*rtt+' ms',grey,12);
  text(180,181,i===4?(n-1)*rtt+' ms saved':elapsed*rtt+' ms of network time',c);
  return ['Price '+n+' '+(n===1?'item':'items')+' and choose where to put the network.', 'The first remote lookup takes '+rtt+' ms.', n+' × '+rtt+' ms = '+n*rtt+' ms before computing prices.', 'Batching prices the entire basket in one request.', 'One remote batch saves '+(n-1)*rtt+' ms in round trips.'][i];
}),
cursor:S('New articles',[1,0,2,3],({text,cells,wire},n,i,f,size=3)=>{
  // Stable descending order, with the first page frozen before new arrivals.
  const top=Math.max(9,2*size),bookmark=top-size+1,added=i>=2?n:0;
  const rows=range(2*size+added).map(k=>top+added-k);
  const offset=!i?0:f?size+added:size, out=rows.slice(offset,offset+size);
  const repeated=out.filter(id=>id>=bookmark&&id<=top).length;
  const fresh=out.filter(id=>id>top).length;
  const color=id=>!i?blue:id>=bookmark?red:f?green:blue;
  text(180,20,i?'Page one · '+range(size).map(k=>top-k).join(', '):'Read the newest '+size,ink,14);
  text(180,44,i<2?'Original order':added+' new at the front',grey,12);
  cells(71,rows,k=>k>=offset&&k<offset+size,k=>color(rows[k]));
  for(const k of range(size))wire(16+328*(offset+k+.5)/rows.length,89,45+270*(k+.5)/size,121,color(out[k]));
  cells(139,out,()=>true,k=>color(out[k]),45,270);
  text(180,182,!i?'Page one':i===4?2*size+' distinct articles':f?'Page two · ID < '+bookmark:'Page two · skip '+size,!f&&i===2&&n?red:f?green:ink,14);
  return ['Keep ID '+bookmark+' as a bookmark. Expect '+n+' new '+(n===1?'article.':'articles.'),
    'With no change, skipping '+size+' works.',
    n?'The offset brings in '+repeated+' repeats and '+fresh+' new arrivals, displacing '+(fresh+repeated)+' expected results.':'The offset works while the list stays still.',
    'Start strictly below '+bookmark+', even after '+n+' insertions.',
    'The original '+2*size+' articles appear once each.'][i];
}),
tenant:S('Second reader',['Blue','Red','Revoked'],({card,wire,text,rect,move},n,i,f,kb=256)=>{
  const revoked=n==='Revoked', blueReader=n==='Blue', leak=i===2&&n!=='Red';
  const denied=f&&revoked, showOther=i>=2, returned=blueReader&&f?'Blue':'Red';
  card(72,37,'Red member','Report 7',red,124);
  card(288,37,revoked?'Ex-member':n+' member','Report 7',showOther?revoked?red:blue:grey,124);
  if(i)wire(72,64,72,93,red);
  if(showOther)wire(288,64,288,93,denied||leak?red:f?green:blue,denied);
  if(!f){
    rect(10,95,340,54,'#fff',leak?red:grey);
    text(180,114,'One key · 7',grey,13);
    move(text(180,136,!i?'Empty cache':'Red report · '+fmt(kb)+' kB',i?red:ink));
  }else{
    card(72,122,'Red / 7','Red report',red,124);
    card(288,122,denied?'Policy':returned+' / 7',denied?'Denied':i===3?'Allowed':returned+' report',denied?red:green,124);
    text(180,128,'│',grey,15);
  }
  text(180,179,[ 'Start with Red', 'Red fills the cache',leak?fmt(kb)+' kB exposed':'Same member · same view', denied?'Access revoked':'Permission checked', denied?'0 bytes sent':returned+' receives '+fmt(kb)+' kB'][i],leak?red:f?green:ink);
  return ['Report numbers repeat across workspaces.','A report number alone omits its owner.',leak?'A cache hit bypassed the access check and exposed '+fmt(kb)+' kB.':'This reader happens to match the cached owner.',denied?'Reject before reading any cached content.':'Verify current permission before loading the report.',denied?'The removed reader cannot access the '+fmt(kb)+' kB report.':'Only the authorized '+fmt(kb)+' kB report reaches this reader.'][i];
}),
webhooks:S('Delivery attempts',[2,1,4],({text,wire,card,rect,move},n,i,f,batch=1)=>{
  const attempts=i<2?1:n,entries=!i||i===3?0:f?1:attempts;
  const c=f?green:entries>1?red:blue;
  text(60,18,'Requests',grey,13);text(299,18,'History',grey,13);
  for(const k of range(attempts)){
    const y=95+(k-(attempts-1)/2)*32;
    move(rect(21,y-12,78,24,sky,'none',6),-10,0);
    text(60,y+5,batch===1?'E7':batch+' IDs',blue,13);
    wire(100,y,136,95,k&&!f?red:blue);
  }
  card(180,95,f?'Inbox':'Receiver',f?batch+(batch===1?' ID':' IDs'):'Pass all',c,86);
  for(const k of range(entries)){
    const y=95+(k-(entries-1)/2)*32;
    wire(224,95,257,y,c);
    move(rect(259,y-12,80,24,c,'none',6),-10,0);
    text(299,y+5,batch===1?'Shipped':batch+' rows','#fff',13);
  }
  if(!entries)text(299,100,i?'Pending':'Empty',grey,13);
  text(180,184,i===1?(n>1?'Response late':'Response received'):attempts*batch+' sent · '+entries*batch+' recorded',c);
  return ['Trace '+(batch===1?'E7':batch+' events')+' across '+n+' delivery '+(n===1?'attempt.':'attempts.'),n>1?'A late reply causes the sender to retry.':'The first response arrives on time.',n>1?'Replaying the batch adds '+batch*(n-1)+' duplicate tracking entries.':'A single attempt hides the duplication risk.', 'Store one event per partner and ID before replying.', 'Exactly '+batch+' '+(batch===1?'entry remains':'entries remain')+' after processing every attempt.'][i];
}),
clocks:S('Receive clock (s)',[98,105,108],({text,line,circle,move,wire},n,i,f)=>{
  const x=v=>64+(v-98)*24, send=f?93:x(105), receive=f?268:x(n);
  const c=f?green:n<=105?red:blue;
  text(180,19,f?'Logical counters · clock reads '+n+' s':i===2?'Sorted by wall time':'Machine clocks in seconds');
  for(const [y,name] of [[64,'A'],[131,'B']]){
    text(20,y+5,name,grey);line(40,y,330,y,grey,true);
    for(const pos of f?[93,268]:[64,112,160,208,256,304])line(pos,y-4,pos,y+4,grey);
  }
  if(i)wire(send,64,receive,131,c);
  move(circle(send,64,6,blue),-18,0);text(send,48,f?'Send 1':'Send 105',blue,13);
  if(i){
    move(circle(receive,131,6,c),0,-12);
    text(receive,154,f?'Receive 2':'Receive '+n,c,13);
  }
  text(180,183,!i?'Message in flight':i===3?'max(0, 1) + 1':f?'1 before 2':'Clock difference · '+(n-105)+' s',!i?grey:c);
  return ['Send must precede receipt. Will a reading of '+n+' s reflect this?', 'The second machine reads '+n+' s on receipt.',n<105?'The clocks reverse the order.':n===105?'A tie gives no order.':'This sample sorts correctly by chance.', 'Carry counter 1 and advance beyond it.', 'The counters preserve causal order despite clock skew.'][i];
}),
quorum:S('Copies online at read',[3,2,1],({text,circle,move,wire,card},n,i,f,writes=2)=>{
  // Writers update A, then B, then C. The reader gets the oldest available
  // copies first, so a smaller read set demonstrates the worst case.
  const required=f?4-writes:1,enough=n>=required;
  const versions=range(3).map(k=>i&&k<writes?2:1);
  const available=n===3?[2,1,0]:n===2?[2,0]:[2];
  const selected=available.slice(0,required);
  const newest=Math.max(...selected.map(k=>versions[k]));
  text(180,18,i<2?'Write needs '+writes+' of three':'Read needs '+required+' of three');
  for(const k of range(3)){
    const x=62+118*k,up=i<2||available.includes(k),chosen=i>=2&&selected.includes(k);
    const c=!up?grey:chosen&&versions[k]===1?red:versions[k]===2?green:blue;
    text(x,42,'Copy '+['A','B','C'][k],grey,13);
    const node=circle(x,73,22,up?'#fff':ghost,c);
    if(!i||chosen||i===1&&k<writes)move(node,0,-7);
    text(x,78,up?'v'+versions[k]:'Off',c);
    if(chosen)wire(x,97,180+(k-1)*35,136,c);
  }
  const detail=['All start at v1', ['A confirms','A and B confirm','A, B and C confirm'][writes-1]+' v2','C alone returns v'+versions[2],
    enough?'Read overlaps write':'Missing replies · '+(required-n),enough?'Newest result · v'+newest:'Wait or fail the read'][i];
  card(180,155,detail,'',i<2?blue:!f&&newest===2||f&&enough?green:red,235);
  return ['Write v2. Then try reading with '+n+' '+(n===1?'copy':'copies')+' online.',
    'The write completes after '+writes+' durable '+(writes===1?'reply.':'replies.'),
    versions[2]===1?'One reply can miss every updated copy.':'Writing all three makes even a single read overlap this write.',
    enough?writes+' + '+required+' > 3 guarantees overlap with this completed write.':'This read requires '+required+' replies, but only '+n+' can arrive.',
    enough?'Return v2 after comparing '+required+' '+(required===1?'reply.':'replies.'):'A stronger read sacrifices availability here.'][i];
}),
breaker:S('Recovery probe',['Healthy','Timeout'],({text,line,circle,wire,rect,move},n,i,f,cooldown=10)=>{
  const success=n==='Healthy',opened=i===3||i===4&&!success;
  const c=opened?red:i===4?green:blue;
  text(180,19,['Recommendations enabled','First call times out','Third timeout','Open · '+cooldown+' seconds',success?'Probe passed · closed':'Probe timed out · reopened'][i],c);
  rect(14,66,90,42,sky,blue);text(59,92,'Catalog',blue,13);
  rect(256,66,90,42,opened?ghost:mint,opened?grey:green);text(301,92,'Picks',opened?grey:green,13);
  line(104,87,146,87,c);line(214,87,256,87,opened?grey:c);
  move(line(146,87,214,opened?49:87,c,false,4),0,opened?12:-7);
  circle(146,87,5,c);circle(214,87,5,opened?grey:c);
  if(opened)wire(116,88,116,126,green);
  text(180,143,opened?'Details only · probe at '+(i===4?2:1)*cooldown+' s':i===4?'Restore recommendations':'Allow calls',opened||i===4?green:blue);
  text(123,177,'Timeouts',grey,13);
  const count=!i||i===4&&success?0:i===1?1:3;
  for(const k of range(3))move(circle(182+k*28,172,8,k<count?red:ghost),0,-4);
  return [success?'Test a temporary outage followed by recovery.':'Test a prolonged outage that also affects the probe.', 'An individual call waits until its deadline.', 'Three failures trigger the example threshold.', 'Serve details only for '+cooldown+' seconds before testing recovery.',success?'One healthy trial restores traffic after '+cooldown+' seconds.':'Keep the fallback and test again at '+2*cooldown+' seconds after opening.'][i];
}),
bucket:S('Burst gap (ms)',[20,200,600,1000],({text,rect,circle,line,move},n,i,f)=>{
  const tokens=Math.min(5,n/200),pass=f?Math.floor(tokens):5;
  text(85,20,'0.99 s',ink,14);text(275,20,(0.99+n/1000).toFixed(3)+' s',ink,14);
  line(180,14,180,85,grey,true);
  for(const k of range(5))for(const group of [0,1]){
    const x=(group?219:29)+28*k, processed=i>0&&(group===0||i===2||i===4);
    const c=processed?group&&k>=pass?red:green:grey;
    move(circle(x,48,10,processed?c:'#fff',c),0,-9);
    if(processed)text(x,52,group&&k>=pass?'×':'✓','#fff',13);
  }
  text(85,82,i?'5 pass':'5 arrive',i?green:grey,13);
  text(275,82,!i||i===1||i===3?'5 waiting':pass+' pass',f&&pass<5?red:blue,13);
  text(180,112,!i?'Capacity · five requests':!f?'Counter resets at 1 s':'Available before second burst',ink,13);
  const balance=f?tokens:5;
  for(const k of range(5)){
    const x=52+52*k,fill=Math.max(0,Math.min(1,balance-k));
    rect(x,125,46,29,ghost,'none',4);
    if(fill)move(rect(x,154-29*fill,46,29*fill,f?green:blue,'none',3),0,6);
  }
  text(180,181,f?Number(tokens.toFixed(3))+' tokens · '+pass+' whole':i===2?'10 accepted across two windows':'5 credits per window',f?green:blue,14);
  return [n+' ms between two bursts of five.', 'The second group enters a new window.', 'Both groups fit separate fixed windows.', 'Refill '+Number(tokens.toFixed(3))+' tokens in '+n+' ms at five per second, capped at five.', pass+' of the next five pass. '+(5-pass)+' must wait or retry.'][i];
}),
migration:S('Edits during copy',[1,0,2],({text,rect,line,wire,card},n,i,f,version=1)=>{
  const edits=i>=2?n:0,live=['Sky','River','Oak'][edits],v=version+edits,conflict=edits>0&&i<4;
  const oldCopy=i<2?'Empty':i===2?'Sky':i===3&&conflict?'Retry':live;
  rect(18,16,324,70,'#fff',grey);
  line(18,49,342,49,ghost);line(76,16,76,86,ghost);line(177,16,177,86,ghost);
  for(const [x,label,value] of [[47,'Row','v'+v],[126,'name',live],[259,'display_name',oldCopy]]){
    text(x,38,label,grey,13);text(x,73,value,x===259&&conflict?red:f?green:ink,15);
  }
  if(i===1)wire(126,87,167,117);
  if(i>=2)wire(214,117,259,87,conflict?red:green,conflict&&f);
  card(180,144,i===0?'Backfill':i===4?'Fresh read':'Snapshot',!i?'Waiting':i===4?live+' · v'+v:'Sky · v'+version,conflict?red:f?green:blue,174);
  return ['Keep name readable during '+n+' concurrent '+(n===1?'edit.':'edits.'), 'Read a snapshot of version '+version+'.',n?'A blind copy restores an older name in the new field.':'No concurrent edit, so the snapshot remains current.',n?'Expected v'+version+' but found v'+v+', so skip this stale batch.':'The version check permits this copy.', 'Both fields now agree on '+live+' at version '+v+'.'][i];
}),
canary:S('New version failures',[8,0,1,12],({text,rect,move,bar},n,i,f)=>{
  const all=(9+n)/10,stop=n-1>=4,combined=Math.max(all,3),scale=Math.max(n,12);
  text(180,18,'900 stable · 100 candidate',ink);
  for(const k of range(10))move(rect(16+k*33,30,30,18,k<9?blue:!i?ghost:stop?red:green,'none',4),0,-6);
  if(i===2){
    bar(85,'Combined',all,combined,fmt(all)+'%',all>=2?red:green);
    bar(126,'Alert limit',2,combined,'2%',grey);
  }else{
    bar(85,'Stable',1,scale,'1%',blue);
    if(i)bar(126,'Candidate',n,scale,n+'%',stop?red:green);
    else text(180,126,'Waiting for candidate sample',grey,13);
  }
  text(180,175,['9 errors in 900 requests',n+' errors in 100 requests',all>=2?'Global alarm fires':'Global alarm stays quiet','Gap · '+(n-1)+' percentage points',stop?'Stop rollout':'Check latency before ramping'][i],f&&stop||i===2&&all>=2?red:ink,14);
  return ['Compare 1% in the control with '+n+' '+(n===1?'failure':'failures')+' in 100 new requests.', 'Compare rates when sample sizes differ.', (9+n)+' / 1,000 = '+fmt(all)+'% overall.', 'In this example, pause at a gap of four points or more.',stop?'Return traffic to stable and investigate.':'The error gap passes this check. Keep monitoring.'][i];
}),
failover:S('Standby lag (s)',[3,0,1,5],({text,cells,wire,card},n,i,f,limit=1)=>{
  const versions=[101,102,103,104,105],have=5-n,ok=n<=limit;
  text(180,17,f?'Old primary · fenced':'Primary · writes acknowledged',f?grey:blue,13);
  cells(43,versions,()=>true,f?grey:blue);
  if(i){
    versions.forEach((v,j)=>wire(48.8+65.6*j,61,48.8+65.6*j,96,j<have?green:red,j>=have));
    cells(115,versions.map((v,j)=>j<have?v:'–'),j=>j<have,green);
  }else text(180,115,'Standby copy pending',grey,13);
  const result=['One write per second','Standby through v'+(105-n),n+(n===1?' write':' writes')+' at risk','Loss target · at most '+limit+' s',ok?'Promote · '+n+' s ≤ '+limit+' s':'Recover · '+n+' s > '+limit+' s'][i];
  card(180,166,result,'',i===2&&n||i===4&&!ok?red:f?green:blue,245);
  return ['Which writes are safe with '+n+' s of replication lag?', 'The replica trails by '+n+' s.',n?'Promoting now could drop '+n+' acknowledged '+(n===1?'write.':'writes.'):'Even a caught-up replica needs exclusive authority.', 'Fence the old writer and check the '+limit+' s recovery point target.',ok?'The '+n+' s lag meets the '+limit+' s loss target.':'Lag exceeds the loss target by '+(n-limit)+' s. Recover missing writes.'][i];
}),
cost:S('Edge hit rate (%)',[80,0,50,100],({text,card,line,wire,bar,move},n,i,f)=>{
  const fill=20*(100-n)/100,total=40+fill*2;
  const throughEdge=i>=2,delivered=i!==2;
  const route=(a,b,bytes,c)=>{
    if(bytes){line(a,57,b,57,c,false,Math.max(2,bytes/2));wire(a,57,b,57,c);}
    else line(a,57,b,57,grey,true);
    text((a+b)/2,28,fmt(bytes)+' GB',c,13);
  };
  card(45,57,'Origin','',blue,76);card(315,57,'Readers','',blue,77);
  if(throughEdge){
    card(180,57,'Edge','',green,72);
    route(84,143,fill,green);
    if(delivered)route(217,276,20,blue);
    else {line(217,57,276,57,red,true);move(text(247,28,'?',red),-12,0);}
  }else if(i)route(84,276,20,blue);
  else move(text(180,62,'10,000 × 2 MB',ink),-12,0);
  if(i===4){
    bar(115,'Direct',60,80,'60 units',blue);
    bar(158,'With edge',total,80,fmt(total)+' units',total>60?red:green);
  }else{
    bar(115,'Origin',!i?0:throughEdge?fill:20,20,!i?'–':fmt(throughEdge?fill:20)+' GB',green);
    bar(158,'To readers',!i||!delivered?0:20,20,!i?'–':delivered?'20 GB':'Missing',delivered?blue:red);
  }
  return ['Estimate the origin traffic at a '+n+'% hit rate.', '10,000 downloads send 20 GB directly.', n+'% hits leave '+fmt(fill)+' GB of origin traffic. What else moves?', 'The edge still sends all 20 GB to readers.', 'At 2 units per GB for each edge path, '+fmt(total)+' units '+(total>60?'exceed':total===60?'match':'beat')+' the 60 direct units.'][i];
})
};
