import {scenario as S,blue,green,red,ink,grey,fmt} from './drawing.js';

const pale='#e6edf6',mint='#dcf4ed',peach='#ffede4';
export const systemviews={
traffic:S('Requests in 10 s',[10000,100,1000000],({rect,text,move,line},n,i,f)=>{
  const workers=f?9:4,rate=n/10,capacity=workers*120,served=Math.min(capacity,rate),wait=n-served*10;
  text(180,18,!i?fmt(rate)+' arrivals/s':workers+' workers · '+fmt(capacity)+'/s');
  text(180,38,i===4?'Reply bandwidth · '+fmt(served/100)+' MB/s':'Each bar shows totals so far',grey,12);
  for(let j=1;j<=10;j++){
    const x=17+(j-1)*33,h=10*j,ok=served/rate*h;
    rect(x,143-h,25,h,pale,'none',2);
    if(!i||i===1&&j>1)continue;
    move(rect(x,143-ok,25,ok,green,'none',2),0,5);
    if(h>ok)move(rect(x,143-h,25,h-ok,red,'none',2),0,-4);
  }
  line(14,145,343,145);
  text(30,162,'1 s',grey,12);text(327,162,'10 s',grey,12);
  text(180,184,!i?'Even arrivals over 10 seconds':'Green completed · orange waiting',ink,12);
  return [fmt(n)+' arrive evenly. The queue starts empty.',fmt(served)+' finish in second one. '+fmt(rate-served)+' wait.',fmt(wait)+' pending after 10 s at four workers.',fmt(wait)+' pending after 10 s at nine workers.',fmt(served)+' replies/s × 10 kB each, excluding overhead.'][i];
}),
stampede:S('Readers per key',[1000,100,10],({dots,card,wire,text},n,i,f)=>{
  const queries=f?1:n;
  text(180,18,'One dot represents '+n/10+' simultaneous '+(n===10?'reader':'readers'),grey,13);
  dots(42,10,10,i===4?green:blue);
  if(i)for(let j=0;j<10;j++){
    const x=38+j*31.6,y=f?180:x;
    if(i===4)wire(y,101,x,55,green);
    else wire(x,55,y,101,f?green:i===2?red:blue);
  }
  card(180,130,['Cache','Misses','Database queries','Shared fetch','Cache refilled'][i],!i?'Expired':i===4?fmt(n)+' replies':fmt(queries),f?green:i===2?red:blue,309);
  text(180,183,!i?'One chart at noon':i===1?'One fetch per caller':i===2?fmt(n/100)+' s of work':i===3?fmt(n-1)+' callers wait':'Wake all waiters',ink,13);
  return ['All callers miss the same entry.', 'A separate query starts on each miss.', 'At 100 queries/s the same work repeats '+fmt(n)+' times.', 'One process shares a pending result for this key.', 'One fetch took 0.01 s of modeled database work.'][i];
}),
batches:S('Maximum batch size',[100,10,500],({text,bar,cells},n,i,f)=>{
  const size=f?n:1,calls=1000/size;
  text(180,20,['1,000 readings enter the log','Send one reading per call','Serial writer falls behind','Pack '+n+' rows together','Commit before checkpoint'][i]);
  if(!i)cells(59,['#1','#2','#3','…','#1000'],()=>true);
  else cells(59,Array(Math.min(5,calls)).fill('×'+size),k=>!k||i===4,f?green:i===2?red:blue);
  text(180,99,!i?'Each reading gets an ID':(calls>5?'Sample · ':'')+fmt(calls)+' total calls/s',grey,13);
  bar(128,'Setup',i?calls*5:0,5000,!i?'–':fmt(calls*5)+' ms',f?green:red);
  bar(166,'Time budget',1000,5000,'1,000 ms',blue);
  return ['Assume 1,000 readings arrive every second.', 'Each call spends 5 ms in setup alone.', 'At most 200 calls fit per second even before writing.', 'Full batches save '+fmt(5000-calls*5)+' ms of setup per 1,000 rows.', 'Deduplicate on retry. Partial batches may add calls.'][i];
}),
ring:S('Key position',[50,20,85,60],({circle,text,line,move,card,cells,wire},k,i,f)=>{
  const mod=i===2?4:3,index=k%mod;
  if(!f){
    card(180,32,'Key '+k+' mod '+mod,'',blue,150);
    const xs=Array.from({length:mod},(_,j)=>j);
    if(i)wire(180,49,16+(index+.5)*328/mod,103,i===2&&index!==k%3?red:blue);
    cells(122,xs.map(x=>'Index '+x),i?index:-1,i===2&&index!==k%3?red:blue);
    text(180,170,!i?'Three servers':i===1?'First assignment':'Fourth server joins',grey);
    return ['Divide the key by three and keep the remainder.', 'Initial owner is index '+index+'.', index===k%3?'This key stays put. Other keys can move.':'Cache miss risk. Index '+k%3+' changes to '+index+'.'][i];
  }
  const coords=(x,r)=>[104+Math.sin(x*Math.PI/50)*r,98-Math.cos(x*Math.PI/50)*r];
  const nodes=i===4?[10,40,60,80]:[10,40,80],owner=nodes.find(x=>x>=k)??10;
  circle(104,98,68,'#fff',grey);
  for(const p of nodes){circle(...coords(p,68),9,p===owner?green:grey);const [x,y]=coords(p,87);text(x,y+4,p,ink,13);}
  const [x,y]=coords(k,49);
  line(104,98,x,y,blue);move(circle(x,y,6,blue));
  card(277,76,'Key '+k,'Node '+owner,green,141);
  text(277,136,i===4?'Insert node 60':'Walk clockwise',grey,13);
  return i===3?'Choose the first node at or after '+k+', wrapping at 100.':owner===60?'This key moved from 80 to 60.':'Only (40, 60] moves. This key stays on '+owner+'.';
}),
observability:S('Connection wait (ms)',[800,20,160],({rect,text,move},n,i,f)=>{
  const total=n+100;
  text(180,18,['One slow request','Inspect database timing','Unlinked logs','Trace ID 47','Largest child span'][i]);
  for(const [j,label,start,len] of [[0,'Request',0,total],[1,'Pool',20,n],[2,'SQL',20+n,60],[3,'Reply',80+n,20]]){
    const y=43+j*35;
    text(39,y+4,label,ink,12);
    if(j&&!f&&(!i||j!==2)){text(193,y+4,i===2?'No shared ID':'Unmeasured',grey,12);continue;}
    const c=i===4&&j&&len===Math.max(60,n)?red:j?green:blue;
    move(rect(79+start/total*209,y-8,len/total*209,16,c,'none',3),-9,0);
    text(323,y+4,len+' ms',ink,12);
  }
  text(180,186,f?'20 ms before pool checkout':'A total can hide several waits',grey,12);
  return ['Measure elapsed time, then identify the spans.',fmt(total-60)+' ms remain unexplained by SQL.', 'Timestamps alone cannot reliably link these calls.', 'The trace reveals '+n+' ms waiting for a connection.',(n>60?'Pool wait':'SQL')+' is longest at '+fmt(Math.max(n,60)*100/total)+'% of this trace.'][i];
}),
budget:S('Monthly failures',[700,1000,1300],({gauge,card,text},n,i,f)=>{
  const left=1000-n;
  gauge(92,94,60,i>=2?n:0,1000,i>=2?n/10+'%':'0%',n>=1000?red:blue);
  text(92,180,'Budget used',grey,12);
  card(262,58,!i?'Eligible':'Target',!i?'1,000,000':'99.9%',blue,145);
  card(262,133,['Observed','Allowed','Failures','Rollout',left<0?'Over by':'Remaining'][i],['Requests','1,000',fmt(n),left>0?'Canary':'Pause',fmt(Math.abs(left))][i],i<2?grey:left>0?green:red,145);
  return ['Count one million eligible requests this month.', '0.1% of one million permits 1,000 failures.',fmt(n)+' failures consume '+n/10+'% of the budget.',left>0?'Limit exposure and compare both versions.':'Pause risky changes until reliability recovers.',left<0?'The reliability goal was missed.':left===0?'At the limit. One more failure would exceed it.':'Track burn rate with '+left+' failures left.'][i];
}),
overload:S('Retries per request',[2,0,4],({bar,card},n,i,f)=>{
  const offered=i>=2?100*(n+1):100,admitted=f?Math.min(offered,120):offered;
  bar(28,'Original',100,500,'100/s');
  bar(70,'Offered',offered,500,offered+'/s',offered>120?red:blue);
  bar(112,'Passed',admitted,500,admitted+'/s',f?green:blue);
  card(180,164,['Capacity · 120/s','Dependency times out','Retry burst','Gate at 120/s','Bound retries and probe'][i],'',i===1||admitted>120?red:f?green:blue,260);
  return ['One call per original request.', 'A timeout can trigger up to '+n+' retries.', 'Worst case · '+offered+' attempts/s for sustained failures.', (offered-admitted)+' calls/s deferred or rejected by this gate.', 'A gate bounds load. Success still depends on recovery.'][i];
}),
restore:S('Backup age (min)',[60,15,120],({line,circle,text,wire,card},n,i,f)=>{
  const x=300-2*n;
  line(27,55,337,55);circle(x,55,7,green);circle(300,55,7,red);
  text(x-14,28,'−'+n+' min',green,13);text(314,28,'Delete',red,13);
  wire(f?x:300,63,180,115,f?green:red);
  if(i===4)wire(x,55,289,55,green);
  card(180,143,['Primary','Replicate change','Live replica','Isolated backup','Verify replay'][i],['Deleted','Apply delete','Deleted too','Restore copy','Stop before noon'][i],f?green:red,197);
  return ['The deletion happens at noon.', 'A replica copies valid changes including mistakes.', 'Failover would still return missing records.', 'Without logs, up to '+n+' minutes of changes are missing.', 'Replay '+n+' minutes of retained history up to the delete.'][i];
}),
'short-links':S('Visits to /abc',[1000,10,1],({card,wire,bar,text},n,i,f)=>{
  const visits=!i?0:i===1?1:n,hits=f?n-1:0;
  card(58,33,'/abc');card(180,33,f?'Cache':'API','',f?green:grey);card(302,33,'Store');
  wire(107,33,131,33);wire(229,33,253,33);
  text(180,74,['Create mapping','First redirect','Same key every time','One cold lookup','Check expiry on hits'][i],grey,13);
  bar(111,'Hits',hits,n,hits,green);bar(156,'Lookups',visits-hits,n,visits-hits,f?green:red);
  return ['Store a unique code and its expiry.', 'Look up the code and return a redirect.',fmt(n)+' visits require '+fmt(n)+' uncached reads.', 'Assume sequential visits before expiry. '+(n-1)+' use the cached mapping.', 'Expired or disabled mappings must stop redirecting.'][i];
}),
feed:S('Followers',[1000000,100,10000],({text,wire,card,dots,cells},n,i,f)=>{
  const pull=n>10000;
  text(180,17,fmt(n)+' followers · one new post',ink,13);
  if(i===4){
    card(88,51,'Inbox IDs','',blue,144);card(272,51,'Live IDs','',green,144);
    wire(88,68,145,96,blue);wire(272,68,215,96,green);
    cells(114,['A','B','B','C'],j=>j===2,red);
    text(180,151,'Remove duplicate B · hide deleted C',grey,12);
    text(180,181,'Visible feed · A, B',green);
  }else if(i===1){
    cells(59,['Author 1','Author 2','Author 3'],()=>true);
    for(const x of [71,180,289])wire(x,76,180,116);
    card(180,134,'Merge for one reader','',blue,195);
    text(180,184,'Three followed authors shown',grey,12);
  }else{
    card(180,49,!i?'Save one post':f&&pull?'Keep one source':'Copy post ID','',blue,172);
    if(i===2||f&&!pull)for(let j=0;j<10;j++)wire(180,66,38+j*31.6,116,f?green:pull?red:blue);
    if(f&&pull){
      wire(180,66,180,110,green);
      card(180,129,'Merge on demand','',green,175);
      text(180,175,'One reader asks for the latest post',grey,13);
    }else{
      dots(131,!i?0:10,10,f?green:i===2&&pull?red:blue);
      text(180,175,'Each dot represents '+fmt(n/10)+' followers',grey,13);
    }
  }
  return ['Store the content once with a stable ID.', 'Read cost follows authors followed by this reader.',fmt(n)+' inbox writes can arrive in one burst.',pull?'Above 10k in this model, merge celebrity posts on read.':'At or below 10k, queue '+fmt(n)+' inbox updates.', 'Use a stable order and check current visibility.'][i];
}),
chat:S('Last received',[41,39,42],({cells,text,wire},n,i,f)=>{
  const nums=[39,40,41,42],missing=42-n;
  text(180,19,['Send message 42','Attempt live delivery','Socket disconnected','Store before confirming','Resume after '+n][i]);
  cells(47,nums,j=>nums[j]>n,blue);
  if(i===1||i===2||i===4)for(let j=0;j<4;j++)if(nums[j]>n)wire(57+j*82,64,57+j*82,122,f?green:i===2?red:blue,i===2);
  if(i===3)text(180,98,'Durable history · 39 through 42',green,13);
  cells(143,nums.map(v=>v<=n||i===4?v:'–'),j=>nums[j]>n,i===4?green:i===2?red:grey);
  text(180,186,i===4?'Receiver after sync':'Receiver before sync',grey,13);
  return ['The phone has saved through '+n+'.', 'A socket can carry updates while connected.',missing?'A socket alone leaves '+missing+' missing.':'No gap for this phone.', 'The server retains a numbered history.', 'Fetch '+missing+' missing and deduplicate live overlap.'][i];
}),
video:S('Network (Mb/s)',[3,1,10],({bar,cells,text},n,i,f)=>{
  const q=i===4?(n>=8?8:n>=2?2:1):8;
  bar(29,'Network',n,10,n+' Mb/s');
  bar(70,'Video',!i?0:q,10,!i?'–':q+' Mb/s',q>n?red:green);
  if(f)cells(121,['1 Mb/s','2 Mb/s','8 Mb/s'],i===3?()=>true:[1,2,8].indexOf(q),i===3?blue:green);
  else cells(121,!i?['Source file']:['8 Mb/s only'],0,i===2&&q>n?red:blue);
  text(180,174,['Original stored','One encoding',q>n?'Buffer drains':'Rate fits','Aligned variants','Selected next segment'][i],ink,13);
  return ['Schedule background encoding.', 'Four seconds at 8 Mb/s requires 32 megabits.', 'Transfer takes '+fmt(32/n)+' seconds for four seconds of video.', 'Let the phone choose a smaller segment.',fmt(4*q/n)+' s to transfer 4 s. '+(q===n?'No margin for overhead.':'Assumes steady bandwidth.')][i];
}),
sync:S('Disconnect after MB',[16,8,12],({rect,move,text,bar},n,i,f)=>{
  const kept=f?Math.floor(n/8)*8:0, resend=24-kept;
  text(180,20,['Upload ID 6 · 24 MB','One upload in flight','Connection lost','Keep verified parts','Publish complete file'][i]);
  for(let k=0;k<3;k++){
    const x=17+k*110,loaded=!i?0:i===4?8:Math.max(0,Math.min(8,n-k*8));
    rect(x,38,105,31,pale,'none');
    if(loaded)move(rect(x,38,105*loaded/8,31,i===2||i===3&&loaded<8?peach:f?mint:'#ccdefe','none'),-9,0);
    text(x+52,59,loaded+'/8 MB',ink,13);
  }
  bar(112,'Resend',i>=2?resend:0,24,i>=2?resend+' MB':'–',red);
  const total=!i?0:i===1?n:n+resend;
  bar(157,i<2||i===4?'Sent':'Projected',total,40,total+' MB',blue);
  return ['Three bands show byte ranges of one file.',n+' MB reached the server before the drop.', 'Without resume, resend all 24 MB.', 'Keep '+kept+' MB. Retry incomplete chunks.', 'Verify every part, then publish one version.'][i];
}),
nearby:S('Radius in metres',[500,20,950],({rect,line,circle,text,move},n,i,f)=>{
  const r=n*.15,near=n>=30,far=n>=900;
  text(180,18,['Search '+n+' m','Only cell B','Missed cell A','Cover the radius','Filter and rank'][i]);
  rect(13,31,334,115,'#fff');rect(178,31,169,115,i===1||i===2?'#eaf2ff':'#fff','none');
  if(!i||f)rect(180-r,79,2*r,29,mint,green,2);
  line(178,31,178,146,grey,true);
  text(60,50,'Cell A',grey,12);text(298,50,'Cell B',grey,12);
  line(36,94,329,94,grey);
  for(const [x,y,name,c] of [[175.5,62,'30 m',f&&near?green:i===2&&near?red:grey],[315,124,'900 m',f&&!far?grey:i===1?blue:f?green:grey]]){
    line(x,y,x,94,c);move(circle(x,y,5,c));text(x-31,y+4,name,c,12);
  }
  circle(180,94,4,blue);text(201,125,'You',blue,12);
  text(180,178,i===4?near?'Offer · 30 m':'No match':'Distances along one road',i===4?green:grey,13);
  return ['Use a one-dimensional road for this example.', 'A shared cell includes the courier 900 m away.', near?'The closest courier is across the boundary.':'Neither candidate is within range.', (Number(near)+Number(far))+' couriers qualify after distance filtering.', near?'The closest eligible courier is 30 m away.':'Increase the radius or wait for updates.'][i];
}),
jobs:S('Report minutes',[8,1,15],({line,text,rect,move,card},n,i,f)=>{
  const x=33+294*.5/n;
  text(180,18,'Browser deadline · 30 s');
  rect(33,51,294,20,pale,'none');
  if(i)move(rect(33,51,i===4?294:x-33,20,f?green:blue,'none'),-10,0);
  line(x,37,x,90,red,true);text(306,95,n+' min',grey,12);
  card(180,144,['Report','Open request','Request lost','Status URL','Job 47'][i],['Job 47','Working','Timed out','Accepted','Published'][i],f?green:i===2?red:blue,175);
  return ['Identify the job and its owner.', 'One connection waits for '+n+' minutes of work.',fmt(n-.5)+' minutes remain when the browser gives up.', 'A worker leases the job. Poll its status independently.', 'Accept results only from the current lease holder.'][i];
}),
collab:S('Move rectangle to x',[40,15,60],({rect,text,move,line},n,i,f)=>{
  const left=25+4*n;
  text(180,19,['A changes the color','B moves the original','B replaces the snapshot','Apply only changed fields','Both editors synchronized'][i]);
  for(const [row,editor] of ['A','B'].entries()){
    const y=38+row*59,moved=i>=2||row===1&&i===1;
    const col=f||row===0&&i<2?blue:grey;
    text(20,y+22,editor);line(40,y+39,332,y+39,pale);
    if(moved)rect(65,y,47,34,'none',grey,4);
    move(rect(moved?left:65,y,47,34,col,'none',4),moved?65-left:0,0);
  }
  text(180,169,!i?'Color edit · x = 10':'Position edit · x = '+n,i===2?red:f?green:blue,14);
  return ['Both started gray at x = 10.', 'Only B wants to move the object.', 'The move survives but A loses blue.', 'Merge color and position from separate edits.', 'Both clients see blue at x = '+n+'.'][i];
}),
cdc:S('Last indexed version',[8,7,9],({card,wire,cells,text},n,i,f)=>{
  const behind=n<9;
  card(70,40,'Primary','v9',blue,123);card(290,40,'Search','v'+(i===4?9:n),i===4||!behind?green:i===2?red:grey,123);
  if(i===1||i===2)wire(131,40,228,40,i===2&&behind?red:blue,i===2&&behind);
  if(f)wire(70,66,70,103,blue);
  cells(120,['v7','v8','v9'],j=>f?j+7>n:j===2,f?green:blue);
  if(i===4&&behind)wire(271,103,288,67,green);
  text(180,179,['Committed change log','Try direct indexing','Index unavailable','Resume after v'+n,'Checkpoint v9'][i],ink,13);
  return ['The catalog commits version 9.', 'A second write must reach search independently.',behind?9-n+' updates are missing from search.':'Index already current. A repeated update is unnecessary.', 'Replay only newer versions from a durable log.', 'Apply '+(9-n)+' changes. Reject stale events.'][i];
}),
windows:S('Delivery delay (s)',[6,1,2],({line,text,circle,rect,wire},n,i,f)=>{
  const end=134+24*n,late=n>=2,correct=f||!late;
  rect(15,41,166,93,'#e9f2ff','none');rect(181,41,164,93,peach,'none');
  text(93,24,'09:59');text(266,24,'10:00');line(182,33,182,143,grey,true);
  circle(134,73,6,blue);text(82,77,'Click',blue,13);
  if(i)wire(134,73,end,101,blue);
  if(i>=2)circle(f?134:end,126,6,correct?green:red);
  text(180,170,['Event at 09:59:58','Arrives '+n+' s later','Count on arrival','Reassign by event time','Publish 09:59 once'][i],ink,14);
  return ['Group clicks by their occurrence minute.', 'Delivery reaches '+(late?'10:00:0'+(n-2):'09:59:59')+'.',late?'Arrival time puts this in the wrong bucket.':'Both timestamps land in the same minute.', 'Allow revisions inside the correction period.', 'Replace the minute total. Ignore duplicate click IDs.'][i];
}),
'top-k':S('C plays per region',[9,4,6],({bar,text},n,i,f)=>{
  const c=i===2?0:i===0?n:2*n,win=2*n>10;
  text(180,20,['Region A','Both regions · raw counts','Local winners sent','Sum each song first',win?'C wins worldwide':'A and B tie for first'][i]);
  bar(58,'Song A',10,20,10);
  bar(103,'Song B',i?10:0,20,i?10:'–');
  bar(149,'Song C',c,20,i===2?'Omitted':c,f?green:i===2?red:grey);
  text(180,186,i===2?'Only A and B visible':'C · '+(i?'2 × ':'')+n+' plays',grey,12);
  return ['A beats C locally by '+(10-n)+'.', 'B also beats C in its own region.',win?'The local summaries miss the real winner.':'The summaries happen to keep both winners.', 'C has '+2*n+' worldwide plays.', 'Merge candidates after aggregating each ID.'][i];
}),
suggest:S('Late response',['ca','cat','c'],({card,wire,text,cells},n,i,f)=>{
  const stale=n!=='cat';
  if(i===3){
    text(180,21,'Follow the prefix tree');
    cells(58,['c','a','t'],()=>true,green);
    wire(289,76,180,118,green);
    card(180,136,'Top five for cat','',green,164);
  }else{
    for(const [j,q] of ['cat',n].entries()){
      if(!i&&!j)continue;
      const y=38+j*74,arrived=!j||i>=2,discard=j&&f;
      card(61,y,(j?'v1 · ':'v2 · ')+q,'',blue,96);
      if(arrived)wire(111,y,214,y,j&&!f?red:green,discard);
      card(281,y,!arrived?'Waiting':discard?'Discard':'Show '+q,'',!arrived?grey:j&&!f?red:green,128);
    }
  }
  text(180,181,'Current input · '+(!i?n:'cat'),ink,13);
  return ['Begin a request for '+n+'.', 'Newer results for cat arrive first.', stale?'A stale reply replaces results for cat.':'The old request has identical text but may carry older results.', 'Precompute common prefixes to shorten scans.', 'Drop version 1 even if the same text was typed twice.'][i];
})
};
