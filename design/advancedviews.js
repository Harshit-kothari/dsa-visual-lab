import {scenario as S,blue,green,red,ink,grey,fmt} from './drawing.js';

const ghost='#e4ebf4',mint='#e1f6ed',peach='#ffede4',sky='#e8efff';
const range=n=>Array.from({length:n},(_,k)=>k);

export const advancedviews={
modular:S('Items in basket',[5,1,3,8],({text,rect,line,circle,move},n,i,f)=>{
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
      text(x+20,119,'20',k<elapsed?'#fff':ink,12);
    }
    line(x,132,x,138);
  }
  line(340,132,340,138);
  move(circle(20+40*elapsed,135,4,c),-20,0);
  text(36,155,'0 ms',grey,12);text(316,155,'160 ms',grey,12);
  text(180,181,i===4?(n-1)*20+' ms saved':elapsed*20+' ms of network time',c);
  return [n+' items need a price. Choose where to put the network.', 'The first remote lookup takes 20 ms.', n+' × 20 ms = '+n*20+' ms before computing prices.', 'Batching sends all '+n+' items at once.', 'One remote batch saves '+(n-1)*20+' ms in round trips.'][i];
}),
cursor:S('New articles',[1,0,2,3],({text,cells,wire},n,i,f)=>{
  const added=i>=2?n:0,rows=range(6+added).map(k=>9+added-k);
  const offset=!i?0:f?3+added:3, out=rows.slice(offset,offset+3);
  const color=id=>!i?blue:id>=7?red:f?green:blue;
  text(180,20,i?'Page one · 9, 8, 7':'Read the newest three',ink,14);
  text(180,44,i<2?'Original order':added+' new at the front',grey,12);
  cells(71,rows,k=>k>=offset&&k<offset+3,k=>color(rows[k]));
  for(const k of range(3))wire(16+328*(offset+k+.5)/rows.length,89,90+90*k,121,color(out[k]));
  cells(139,out,()=>true,k=>color(out[k]),45,270);
  text(180,182,!i?'Page one':i===4?'6 distinct articles':f?'Page two · ID < 7':'Page two · skip 3',!f&&i===2&&n?red:f?green:ink,14);
  return ['Keep ID 7 as a bookmark. Expect '+n+' new '+(n===1?'article.':'articles.'),'With no change, skipping three works.', n?n+' repeated '+(n===1?'article':'articles')+' after new rows shift the offset.':'The offset works while the list stays still.', 'Start strictly below 7, even after '+n+' insertions.', 'The original six articles appear once each.'][i];
}),
tenant:S('Second reader',['Blue','Red','Revoked'],({card,wire,text,rect,move},n,i,f)=>{
  const revoked=n==='Revoked', blueReader=n==='Blue', leak=i===2&&n!=='Red';
  const denied=f&&revoked, showOther=i>=2, returned=blueReader&&f?'Blue':'Red';
  card(72,37,'Red member','Report 7',red,124);
  card(288,37,revoked?'Ex-member':n+' member','Report 7',showOther?revoked?red:blue:grey,124);
  if(i)wire(72,64,72,93,red);
  if(showOther)wire(288,64,288,93,denied||leak?red:f?green:blue,denied);
  if(!f){
    rect(10,95,340,54,'#fff',leak?red:grey);
    text(180,114,'One key · 7',grey,13);
    move(text(180,136,!i?'Empty cache':'Red report',i?red:ink));
  }else{
    card(72,122,'Red / 7','Red report',red,124);
    card(288,122,denied?'Policy':returned+' / 7',denied?'Denied':i===3?'Allowed':returned+' report',denied?red:green,124);
    text(180,128,'│',grey,15);
  }
  text(180,179,[ 'Start with Red', 'Red fills the cache',leak?'Private report exposed':'Same member · same view', denied?'Access revoked':'Permission checked', denied?'0 bytes sent':returned+' gets its own report'][i],leak?red:f?green:ink);
  return ['Report numbers repeat across workspaces.','A report number alone omits its owner.',leak?'A cache hit bypassed the access check.':'This reader happens to match the cached owner.',denied?'Reject before reading any cached content.':'Verify current permission before loading the report.',denied?'The removed reader gets no report.':'Only authorized data reaches this reader.'][i];
}),
webhooks:S('Delivery attempts',[2,1,4],({text,wire,card,rect,move},n,i,f)=>{
  const attempts=i<2?1:n,entries=!i||i===3?0:f?1:attempts;
  const c=f?green:entries>1?red:blue;
  text(60,18,'Requests',grey,13);text(299,18,'History',grey,13);
  for(const k of range(attempts)){
    const y=95+(k-(attempts-1)/2)*32;
    move(rect(21,y-12,78,24,sky,'none',6),-10,0);
    text(60,y+5,'E7',blue,13);
    wire(100,y,136,95,k&&!f?red:blue);
  }
  card(180,95,f?'Inbox':'Receiver',f?'1 ID':'Pass all',c,86);
  for(const k of range(entries)){
    const y=95+(k-(entries-1)/2)*32;
    wire(224,95,257,y,c);
    move(rect(259,y-12,80,24,c,'none',6),-10,0);
    text(299,y+5,'Shipped','#fff',13);
  }
  if(!entries)text(299,100,i?'Pending':'Empty',grey,13);
  text(180,184,i===1?(n>1?'Response late':'Response received'):attempts+' sent · '+entries+' recorded',c);
  return ['Trace E7 across '+n+' delivery '+(n===1?'attempt.':'attempts.'),n>1?'A late reply causes the sender to retry.':'The first response arrives on time.',n>1?'The same event is applied '+n+' times.':'A single attempt hides the duplication risk.', 'Store one event per partner and ID before replying.', 'A worker commits the change once, even on replay.'][i];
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
  circle(send,64,6,blue);text(send,48,f?'Send 1':'Send 105',blue,13);
  if(i){
    move(circle(receive,131,6,c),0,-12);
    text(receive,154,f?'Receive 2':'Receive '+n,c,13);
  }
  text(180,183,!i?'Message in flight':i===3?'max(0, 1) + 1':f?'1 before 2':'Clock difference · '+(n-105)+' s',!i?grey:c);
  return ['Send must precede receipt. Will a reading of '+n+' s reflect this?', 'The second machine reads '+n+' s on receipt.',n<105?'The clocks reverse the order.':n===105?'A tie gives no order.':'This sample sorts correctly by chance.', 'Carry counter 1 and advance beyond it.', 'The counters preserve causal order despite clock skew.'][i];
}),
quorum:S('Copies online at read',[3,2,1],({text,circle,move,wire,card},n,i,f)=>{
  const required=f?2:1, enough=n>=required;
  const versions=[i?2:1,i?2:1,1],available=[n>=2,n>=3,true];
  text(180,18,i<2?'Write needs two copies':'Read needs '+required+' of three');
  const selected=f&&n===3?[1,2]:f&&n===2?[0,2]:[2];
  for(const k of range(3)){
    const x=62+118*k,up=i<2||available[k],chosen=i>=2&&selected.includes(k);
    const c=!up?grey:chosen&&k===2?red:versions[k]===2?green:blue;
    text(x,42,'Copy '+['A','B','C'][k],grey,13);
    const node=circle(x,73,22,up?'#fff':ghost,c);
    if(chosen||i===1&&k!==2)move(node,0,-7);
    text(x,78,up?'v'+versions[k]:'Off',c);
    if(chosen)wire(x,97,180+(k-1)*35,136,c);
  }
  const detail=['All start at v1','A and B confirm v2','C alone returns v1',enough?'One new copy in read':'Need one more reply',enough?'Newest result · v2':'Wait or fail the read'][i];
  card(180,155,detail,'',i<2?blue:f&&enough?green:red,235);
  return ['Write v2. Then try reading with '+n+' '+(n===1?'copy':'copies')+' online.', 'Two durable acknowledgements complete the write.', 'One reply can miss both updated copies.', enough?'2 + 2 > 3 guarantees overlap.':'One live copy cannot meet the required read count.', enough?'Compare both versions and choose 2.':'A stronger read sacrifices availability here.'][i];
}),
breaker:S('Recovery probe',['Healthy','Timeout'],({text,line,circle,wire,rect,move},n,i,f)=>{
  const success=n==='Healthy',opened=i===3||i===4&&!success;
  const c=opened?red:i===4?green:blue;
  text(180,19,['Recommendations enabled','First call times out','Third timeout','Open · ten seconds',success?'Probe passed · closed':'Probe timed out · reopened'][i],c);
  rect(14,66,90,42,sky,blue);text(59,92,'Catalog',blue,13);
  rect(256,66,90,42,opened?ghost:mint,opened?grey:green);text(301,92,'Picks',opened?grey:green,13);
  line(104,87,146,87,c);line(214,87,256,87,opened?grey:c);
  move(line(146,87,214,opened?49:87,c,false,4),0,opened?12:-7);
  circle(146,87,5,c);circle(214,87,5,opened?grey:c);
  if(opened)wire(116,88,116,126,green);
  text(180,143,opened?'Serve details only':i===4?'Restore recommendations':'Allow calls',opened||i===4?green:blue);
  text(123,177,'Timeouts',grey,13);
  const count=!i||i===4&&success?0:i===1?1:3;
  for(const k of range(3))move(circle(182+k*28,172,8,k<count?red:ghost),0,-4);
  return [success?'Test a temporary outage followed by recovery.':'Test a prolonged outage that also affects the probe.', 'An individual call waits until its deadline.', 'Three failures trigger the example threshold.', 'Skip calls until the cooldown ends.',success?'One healthy trial restores normal traffic.':'Keep the fallback and schedule another cooldown.'][i];
}),
bucket:S('Burst gap (ms)',[20,200,600,1000],({text,rect,circle,line,move},n,i,f)=>{
  const tokens=Math.min(5,n/200),pass=f?Math.floor(tokens):5;
  text(85,20,'0.99 s',ink,14);text(275,20,fmt(.99+n/1000)+' s',ink,14);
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
  text(180,181,f?fmt(tokens)+' tokens · '+pass+' whole':i===2?'10 accepted across two windows':'5 credits per window',f?green:blue,14);
  return [n+' ms between two bursts of five.', 'The second group enters a new window.', 'Both groups fit separate fixed windows.', 'Refill at five per second up to five tokens.', pass+' of the next five pass. '+(5-pass)+' must wait or retry.'][i];
}),
migration:S('Edits during copy',[1,0,2],({text,rect,line,wire,card},n,i,f)=>{
  const edits=i>=2?n:0,live=['Sky','River','Oak'][edits],v=1+edits,conflict=edits>0&&i<4;
  const oldCopy=i<2?'Empty':i===2?'Sky':i===3&&conflict?'Retry':live;
  rect(18,16,324,70,'#fff',grey);
  line(18,49,342,49,ghost);line(76,16,76,86,ghost);line(177,16,177,86,ghost);
  for(const [x,label,value] of [[47,'Row','v'+v],[126,'name',live],[259,'display_name',oldCopy]]){
    text(x,38,label,grey,13);text(x,73,value,x===259&&conflict?red:f?green:ink,15);
  }
  if(i===1)wire(126,87,167,117);
  if(i>=2)wire(214,117,259,87,conflict?red:green,conflict&&f);
  card(180,144,i===0?'Backfill':i===4?'Fresh read':'Snapshot',!i?'Waiting':i===4?live+' · v'+v:'Sky · v1',conflict?red:f?green:blue,174);
  return ['Keep name readable during '+n+' concurrent '+(n===1?'edit.':'edits.'), 'Read a snapshot of version 1.',n?'A blind copy restores an older name in the new field.':'No concurrent edit, so the snapshot remains current.',n?'The version check blocks the stale batch.':'The version check permits this copy.', 'Both fields now agree on '+live+' at version '+v+'.'][i];
}),
canary:S('New version failures',[8,0,1,12],({text,rect,move,bar},n,i,f)=>{
  const all=(9+n)/10,stop=n-1>=4;
  text(180,18,'900 stable · 100 candidate',ink);
  for(const k of range(10))move(rect(16+k*33,30,30,18,k<9?blue:!i?ghost:stop?red:green,'none',4),0,-6);
  if(i===2){
    bar(85,'Combined',all,3,fmt(all)+'%',all>=2?red:green);
    bar(126,'Alert limit',2,3,'2%',grey);
  }else{
    bar(85,'Stable',1,12,'1%',blue);
    if(i)bar(126,'Candidate',n,12,n+'%',stop?red:green);
    else text(180,126,'Waiting for candidate sample',grey,13);
  }
  text(180,175,['9 errors in 900 requests',n+' errors in 100 requests',all>=2?'Global alarm fires':'Global alarm stays quiet','Gap · '+(n-1)+' percentage points',stop?'Stop rollout':'Check latency before ramping'][i],f&&stop||i===2&&all>=2?red:ink,14);
  return ['Compare 1% in the control with '+n+' '+(n===1?'failure':'failures')+' in 100 new requests.', 'Compare rates when sample sizes differ.', (9+n)+' / 1,000 = '+fmt(all)+'% overall.', 'In this example, pause at a gap of four points or more.',stop?'Return traffic to stable and investigate.':'The error gap passes this check. Keep monitoring.'][i];
}),
failover:S('Standby lag (s)',[3,0,1,5],({text,cells,wire,card},n,i,f)=>{
  const versions=[101,102,103,104,105],have=5-n,ok=n<=1;
  text(180,17,f?'Old primary · fenced':'Primary · writes acknowledged',f?grey:blue,13);
  cells(43,versions,()=>true,f?grey:blue);
  if(i){
    versions.forEach((v,j)=>wire(48.8+65.6*j,61,48.8+65.6*j,96,j<have?green:red,j>=have));
    cells(115,versions.map((v,j)=>j<have?v:'–'),j=>j<have,green);
  }else text(180,115,'Standby copy pending',grey,13);
  const result=['One write per second','Standby through v'+(105-n),n+' writes at risk','Loss target · at most 1 s',ok?'Promote standby':'Hold writes · recover first'][i];
  card(180,166,result,'',i===2&&n||i===4&&!ok?red:f?green:blue,245);
  return ['Which writes are safe with '+n+' s of replication lag?', 'The replica trails by '+n+' s.',n?'Promoting now could drop '+n+' acknowledged '+(n===1?'write.':'writes.'):'Even a caught-up replica needs exclusive authority.', 'Confirm fencing before enabling a writer.',ok?'The copy meets the example loss target.':'The lag exceeds one second. Recover missing writes.'][i];
}),
cost:S('Edge hit rate (%)',[80,0,50,100],({text,card,line,wire,bar},n,i,f)=>{
  const fill=20*(100-n)/100,total=40+fill*2;
  const throughEdge=i>=2,delivered=i!==2;
  const route=(a,b,bytes,c)=>{
    if(bytes){line(a,57,b,57,c,false,Math.max(2,bytes/2));wire(a,57,b,57,c);}
    else line(a,57,b,57,grey,true);
    text((a+b)/2,28,bytes+' GB',c,13);
  };
  card(45,57,'Origin','',blue,76);card(315,57,'Readers','',blue,77);
  if(throughEdge){
    card(180,57,'Edge','',green,72);
    route(84,143,fill,green);
    if(delivered)route(217,276,20,blue);
    else {line(217,57,276,57,red,true);text(247,28,'?',red);}
  }else if(i)route(84,276,20,blue);
  else text(180,62,'10,000 × 2 MB',ink);
  if(i===4){
    bar(115,'Direct',60,80,'60 units',blue);
    bar(158,'With edge',total,80,total+' units',total>60?red:green);
  }else{
    bar(115,'Origin',!i?0:throughEdge?fill:20,20,!i?'–':(throughEdge?fill:20)+' GB',green);
    bar(158,'To readers',!i||!delivered?0:20,20,!i?'–':delivered?'20 GB':'Missing',delivered?blue:red);
  }
  return ['Estimate the origin traffic at a '+n+'% hit rate.', '10,000 downloads send 20 GB directly.', n+'% hits leave '+fill+' GB of origin traffic. What else moves?', 'The edge still sends all 20 GB to readers.', 'Example units per GB · direct 3, fill 2, edge delivery 2.'][i];
})
};
