import {scenario as S,blue,green,red,ink,grey,fmt} from './drawing.js';

const pale='#e6edf6',mint='#dcf4ed',peach='#ffede4';
export const systemviews={
traffic:S('Requests in 10 s',[10000,100,1000000],({rect,text,move,line},n,i,f,perWorker=120)=>{
  const workers=f?9:4,rate=n/10,capacity=workers*perWorker,done=Math.min(n,capacity*10);
  text(180,18,!i?fmt(rate)+' arrivals/s':workers+' workers · '+fmt(capacity)+'/s');
  text(180,38,i===4?'Average · '+fmt(done)+' replies / 10 s':'Each bar shows totals so far',grey,12);
  for(let j=1;j<=10;j++){
    const x=17+(j-1)*33,arrivals=Math.floor(n*j/10),h=100*arrivals/n,ok=100*Math.min(arrivals,capacity*j)/n;
    rect(x,143-h,25,h,pale,'none',2);
    if(!i||i===1&&j>1)continue;
    move(rect(x,143-ok,25,ok,green,'none',2),0,5);
    if(h>ok)move(rect(x,143-h,25,h-ok,red,'none',2),0,-4);
  }
  line(14,145,343,145);
  text(30,162,'1 s',grey,12);text(327,162,'10 s',grey,12);
  text(180,184,!i?'Even arrivals over 10 seconds':'Green completed · orange waiting',ink,12);
  const first=Math.floor(rate),bandwidth=done<1000?fmt(done)+' kB/s':fmt(done/1000)+' MB/s';
  return [fmt(n)+' arrive evenly. The queue starts empty.',fmt(Math.min(first,capacity))+' finish in second one. '+fmt(Math.max(0,first-capacity))+' wait.',fmt(n-done)+' pending after 10 s at four workers.',fmt(n-done)+' pending after 10 s at nine workers.',bandwidth+' on average at 10 kB per reply, excluding overhead.'][i];
}),
stampede:S('Readers per key',[1000,100,10],({dots,card,wire,text},n,i,f,rate=100)=>{
  const queries=f?1:n,count=Math.min(n,10);
  const work=q=>q<rate?fmt(1000*q/rate)+' ms':fmt(q/rate)+' s';
  text(180,18,fmt(n)+' concurrent '+(n===1?'reader':'readers')+(n>10?' · grouped':'') ,grey,13);
  dots(42,count,count,i===4?green:blue);
  if(i)for(let j=0;j<count;j++){
    const x=22+(j+.5)*316/count,y=f?180:x;
    if(i===4)wire(y,101,x,55,green);
    else wire(x,55,y,101,f?green:i===2?red:blue);
  }
  card(180,130,['Cache','Misses','Database queries','Shared fetch','Cache refilled'][i],!i?'Expired':i===4?fmt(n)+' replies':fmt(queries),f?green:i===2?red:blue,309);
  text(180,183,!i?'One chart at noon':i===1?'One fetch per caller':i===2?work(n)+' of work':i===3?fmt(n-1)+' waiting':'Wake all waiters',ink,13);
  return ['All callers miss the same entry.', 'A separate query starts on each miss.', 'The database can process '+fmt(rate)+' queries/s.', 'One process shares a pending result for this key.', 'One fetch took '+work(1)+' of modeled database work.'][i];
}),
batches:S('Maximum batch size',[100,10,500],({text,bar,cells},n,i,f,rows=1000)=>{
  const size=f?n:1,calls=Math.ceil(rows/size),setup=5*calls,scale=Math.max(1000,5*rows);
  const ids=Array.from({length:Math.min(5,rows)},(_,k)=>'#'+(k===4?rows:k+1));
  if(rows>5)ids[3]='…';
  text(180,20,[fmt(rows)+' readings enter the log','Send one reading per call',setup>1000?'Writer falls behind':'Check remaining time','Batch up to '+n+' rows','Commit before checkpoint'][i]);
  if(!i)cells(59,ids,()=>true);
  else cells(59,Array.from({length:Math.min(5,calls)},(_,k)=>'×'+Math.min(size,rows-k*size)),k=>!k||i===4,f?green:i===2?red:blue);
  text(180,99,!i?'Each reading gets an ID':(calls>5?'Sample · ':'')+fmt(calls)+' total calls/s',grey,13);
  bar(128,'Setup',i?setup:0,scale,!i?'–':fmt(setup)+' ms',setup>=1000?red:green);
  bar(166,'Time budget',1000,scale,'1,000 ms',blue);
  return ['Assume '+fmt(rows)+' readings arrive every second.', 'Each call spends 5 ms in setup alone.', 'At most 200 calls fit per second even before writing.', 'Flush partial groups at the deadline. Setup saves '+fmt(5*rows-setup)+' ms.',setup>=1000?'Setup alone leaves no time to write. Increase the batch size or capacity.':'Budget '+(1000-setup)+' ms for writes. Checkpoint only after commit.'][i];
}),
ring:S('Key position',[50,20,85,60],({circle,text,line,move,card,cells,wire},k,i,f,insert=60)=>{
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
  const nodes=i===4?[10,40,insert,80]:[10,40,80],owner=nodes.find(x=>x>=k)??10;
  circle(104,98,68,'#fff',grey);
  for(const p of nodes){circle(...coords(p,68),9,p===owner?green:grey);const [x,y]=coords(p,87);text(x,y+4,p,ink,13);}
  const [x,y]=coords(k,49);
  line(104,98,x,y,blue);move(circle(x,y,6,blue));
  card(277,76,'Key '+k,'Node '+owner,green,141);
  text(277,136,i===4?'Insert node '+insert:'Walk clockwise',grey,13);
  return i===3?'Choose the first node at or after '+k+', wrapping at 100.':owner===insert?'This key moved from 80 to '+insert+'.':'Only (40, '+insert+'] moves. This key stays on '+owner+'.';
}),
observability:S('Connection wait (ms)',[800,20,160],({rect,text,move},n,i,f,sql=60)=>{
  const total=n+sql+40,largest=Math.max(n,sql,20);
  const longest=[n===largest?'Pool':null,sql===largest?'SQL':null,largest===20?'request setup and reply':null].filter(Boolean).join(' + ');
  text(180,18,['One slow request','Inspect database timing','Unlinked logs','Trace ID 47','Largest child span'][i]);
  for(const [j,label,start,len] of [[0,'Request',0,total],[1,'Pool',20,n],[2,'SQL',20+n,sql],[3,'Reply',20+n+sql,20]]){
    const y=43+j*35;
    text(39,y+4,label,ink,12);
    if(j&&!f&&(!i||j!==2)){text(193,y+4,i===2?'No shared ID':'Unmeasured',grey,12);continue;}
    const c=i===4&&j&&len===largest?red:j?green:blue;
    move(rect(79+start/total*209,y-8,len/total*209,16,c,'none',3),-9,0);
    text(323,y+4,len+' ms',ink,12);
  }
  text(180,186,f?'20 ms before pool checkout':'A total can hide several waits',grey,12);
  return ['Measure elapsed time, then identify the spans.',fmt(total-sql)+' ms remain unexplained by SQL.', 'Timestamps alone cannot reliably link these calls.', 'The trace reveals '+n+' ms waiting for a connection.','Longest · '+longest+' ('+largest+' ms per span).'][i];
}),
budget:S('Monthly failures',[700,1000,1300],({gauge,card,text},n,i,f)=>{
  const left=1000-n;
  gauge(92,94,60,i>=2?n:0,1000,i>=2?n/10+'%':'0%',n>=1000?red:blue);
  text(92,180,'Budget used',grey,12);
  card(262,58,!i?'Eligible':'Target',!i?'1,000,000':'99.9%',blue,145);
  card(262,133,['Observed','Allowed','Failures','Rollout',left<0?'Over by':'Remaining'][i],['Requests','1,000',fmt(n),left>0?'Canary':'Pause',fmt(Math.abs(left))][i],i<2?grey:left>0?green:red,145);
  return ['Count one million eligible requests this month.', '0.1% of one million permits 1,000 failures.',fmt(n)+' failures consume '+n/10+'% of the budget.',left>0?'Limit exposure and compare both versions.':'Pause risky changes until reliability recovers.',left<0?'The reliability goal was missed.':left===0?'At the limit. One more failure would exceed it.':'Track burn rate with '+left+' failures left.'][i];
}),
overload:S('Retries per request',[2,0,4],({bar,card},n,i,f,original=100)=>{
  const offered=i>=2?original*(n+1):original,admitted=f?Math.min(offered,120):offered,scale=Math.max(120,original*(n+1));
  bar(28,'Original',original,scale,original+'/s');
  bar(70,'Offered',offered,scale,offered+'/s',offered>120?red:blue);
  bar(112,'Passed',admitted,scale,admitted+'/s',f?green:blue);
  card(180,164,['Capacity · 120/s','Dependency times out','Retry burst','Gate at 120/s','Bound retries and probe'][i],'',i===1||admitted>120?red:f?green:blue,260);
  return ['One call per original request.', 'A timeout can trigger up to '+n+' retries.', 'Worst case · '+offered+' attempts/s for sustained failures.', (offered-admitted)+' calls/s deferred or rejected by this gate.', 'A gate bounds load. Success still depends on recovery.'][i];
}),
restore:S('Backup age (min)',[60,15,120],({line,circle,text,wire,card},n,i,f,logs=1440)=>{
  const x=298-Math.max(24,247*n/Math.max(120,n)),covered=logs>=n;
  line(27,55,337,55);circle(x,55,7,green);circle(300,55,7,red);
  text(Math.min(235,x),28,'−'+n+' min',green,13);text(314,28,'Delete',red,13);
  wire(f?x:300,63,180,115,f?green:red);
  if(i===4)wire(x,55,294,55,covered?green:red,!covered);
  card(180,143,['Primary','Replicate change','Live replica','Isolated backup','Verify replay'][i],['Deleted','Apply delete','Deleted too','Restore copy',covered?'Stop before noon':'Log gap'][i],f&&(i!==4||covered)?green:red,197);
  return ['The deletion happens at noon.', 'A replica copies valid changes including mistakes.', 'Failover would still return missing records.', 'Without logs, up to '+n+' minutes of changes are missing.',covered?'Replay '+n+' minutes of retained history up to the delete.':'A '+(n-logs)+' min gap prevents continuous replay from this backup.'][i];
}),
'short-links':S('Visits to /abc',[1000,10,1],({card,wire,bar,text},n,i,f,span=1000000)=>{
  const visits=!i?0:i===1?1:n,hits=f?n-Math.ceil(n/span):0;
  card(58,33,'/abc');card(180,33,f?'Cache':'API','',f?green:grey);card(302,33,'Store');
  wire(107,33,131,33);wire(229,33,253,33);
  text(180,74,['Create mapping','First redirect','Same key every time','One cold lookup','Check expiry on hits'][i],grey,13);
  bar(111,'Hits',hits,n,hits,green);bar(156,'Lookups',visits-hits,n,visits-hits,f?green:red);
  return ['Store a unique code and its expiry.', 'Look up the code and return a redirect.',fmt(n)+' visits require '+fmt(n)+' uncached reads.', 'Every '+span+' visits require one fill. '+fmt(hits)+' requests use the cached mapping.', 'Expired or disabled mappings must stop redirecting.'][i];
}),
feed:S('Followers',[1000000,100,10000],({text,wire,card,dots,cells},n,i,f,cutoff=10000)=>{
  const pull=n>cutoff,count=Math.min(10,n);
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
    if(i===2||f&&!pull)for(let j=0;j<count;j++)wire(180,66,22+(j+.5)*316/count,116,f?green:pull?red:blue);
    if(f&&pull){
      wire(180,66,180,110,green);
      card(180,129,'Merge on demand','',green,175);
      text(180,175,'One reader asks for the latest post',grey,13);
    }else{
      dots(131,!i?0:count,count,f?green:i===2&&pull?red:blue);
      text(180,175,n>10?fmt(n)+' followers in ten groups':'Each dot represents one follower',grey,13);
    }
  }
  return ['Store the content once with a stable ID.', 'Read cost follows authors followed by this reader.',fmt(n)+' inbox writes can arrive in one burst.',pull?'Above '+fmt(cutoff)+', merge celebrity posts on read.':'At or below '+fmt(cutoff)+', queue '+fmt(n)+' inbox updates.', 'Use a stable order and check current visibility.'][i];
}),
chat:S('Last received',[41,39,42],({cells,text,wire},n,i,f,latest=42)=>{
  const nums=[latest-3,latest-2,latest-1,latest],missing=latest-n;
  text(180,19,['Send message '+latest,'Attempt live delivery','Socket disconnected','Store before confirming','Resume after '+n][i]);
  cells(47,nums,j=>nums[j]>n,blue);
  if(i===1||i===2||i===4)for(let j=0;j<4;j++)if(nums[j]>n)wire(57+j*82,64,57+j*82,122,f?green:i===2?red:blue,i===2);
  if(i===3)text(180,98,'History · last four shown',green,13);
  cells(143,nums.map(v=>v<=n||i===4?v:'–'),j=>nums[j]>n,i===4?green:i===2?red:grey);
  text(180,186,i===4?'Receiver after sync':'Receiver before sync',grey,13);
  return ['The phone has saved through '+n+'. Last four messages shown.', 'A socket can carry updates while connected.',missing?'A socket alone leaves '+missing+' missing.':'No gap for this phone.', 'The server retains a numbered history.', 'Fetch '+missing+' missing and deduplicate live overlap.'][i];
}),
video:S('Network (Mb/s)',[3,1,10],({bar,cells,text},n,i,f,seconds=4)=>{
  const scale=Math.max(n,10),q=i===4?(n>=8?8:n>=2?2:1):8;
  bar(29,'Network',n,scale,n+' Mb/s');
  bar(70,'Video',!i?0:q,scale,!i?'–':q+' Mb/s',q>n?red:green);
  if(f)cells(121,['1 Mb/s','2 Mb/s','8 Mb/s'],i===3?()=>true:[1,2,8].indexOf(q),i===3?blue:green);
  else cells(121,!i?['Source file']:['8 Mb/s only'],0,i===2&&q>n?red:blue);
  text(180,174,seconds+' s · '+['Original stored','One encoding',q>n?'Buffer drains':'Rate fits','Aligned variants','Selected next segment'][i],ink,13);
  return ['Schedule background encoding.', seconds+' s at 8 Mb/s requires '+seconds*8+' megabits.', 'Transfer takes '+fmt(8000*seconds/n)+' ms for '+seconds+' s of video.', 'Let the phone choose a smaller segment.',fmt(1000*seconds*q/n)+' ms to transfer '+seconds+' s. '+(q===n?'No margin for overhead.':'Assumes steady bandwidth.')][i];
}),
sync:S('Disconnect after MB',[16,8,12],({rect,move,text,bar},n,i,f,size=8)=>{
  const kept=f?Math.floor(n/size)*size:0,resend=24-kept;
  text(180,20,['Upload ID 6 · 24 MB','One upload in flight','Connection lost','Keep verified parts','Publish complete file'][i]);
  for(let k=0;k<24;k+=size){
    const x=18+k*13.5,part=Math.min(size,24-k),w=part*13.5-3;
    const loaded=!i?0:i===4?part:Math.max(0,Math.min(part,n-k));
    rect(x,38,w,31,pale,'none',4);
    if(loaded)move(rect(x,38,w*loaded/part,31,i===2||i===3&&loaded<part?peach:f?mint:'#ccdefe','none',4),-9,0);
    if(w>=60)text(x+w/2,59,loaded+'/'+part+' MB',ink,12);
  }
  text(180,89,'Chunk limit · '+size+' MB',grey,12);
  bar(115,'Resend',i>=2?resend:0,24,i>=2?resend+' MB':'–',red);
  const total=!i?0:i===1?n:n+resend;
  bar(158,i<2||i===4?'Sent':'Projected',total,48,total+' MB',blue);
  return ['Each band shows one part of the file.',n+' MB reached the server before the drop.', 'Without resume, resend all 24 MB.', 'Keep '+kept+' MB. Retry incomplete chunks.', 'Verify every part, then publish one version.'][i];
}),
nearby:S('Radius in metres',[500,20,950],({rect,line,circle,text,move},n,i,f,distance=30)=>{
  const r=n*.15,near=n>=distance,far=n>=900;
  text(180,18,['Search '+n+' m','Only cell B','Missed cell A','Cover the radius','Filter and rank'][i]);
  rect(13,31,334,115,'#fff');rect(178,31,169,115,i===1||i===2?'#eaf2ff':'#fff','none');
  if(!i||f)rect(180-r,79,2*r,29,mint,green,2);
  line(178,31,178,146,grey,true);
  text(60,50,'Cell A',grey,12);text(298,50,'Cell B',grey,12);
  line(36,94,329,94,grey);
  for(const [x,y,name,c] of [[180-.15*distance,62,distance+' m',f&&near?green:i===2&&near?red:grey],[315,124,'900 m',f&&!far?grey:i===1?blue:f?green:grey]]){
    line(x,y,x,94,c);move(circle(x,y,5,c));text(x-31,y+4,name,c,12);
  }
  circle(180,94,4,blue);text(201,125,'You',blue,12);
  text(180,178,i===4?near?'Offer · '+distance+' m':'No match':'Distances along one road',i===4?green:grey,13);
  return ['Use a one-dimensional road for this example.', 'A shared cell includes the courier 900 m away.', near?'The closest courier is across the boundary.':'Neither candidate is within range.', (Number(near)+Number(far))+' couriers qualify after distance filtering.', near?'The closest eligible courier is '+distance+' m away.':'Increase the radius or wait for updates.'][i];
}),
jobs:S('Report minutes',[8,1,15],({line,text,rect,move,card},n,i,f,timeout=30)=>{
  const runtime=n*60,slow=runtime>timeout,scale=Math.max(runtime,timeout);
  const x=33+294*timeout/scale,w=294*runtime/scale;
  text(180,18,'Browser deadline · '+timeout+' s');
  rect(33,51,w,20,pale,'none');
  if(i)move(rect(33,51,i===4?w:Math.min(w,x-33),20,f?green:blue,'none'),-10,0);
  line(x,37,x,89,slow?red:green,true);text(180,102,n+' min of work',grey,12);
  card(180,144,['Report','Open request',slow?'Request lost':'Request complete','Status URL','Job 47'][i],['Job 47','Working',slow?'Timed out':'On time','Accepted','Published'][i],f?green:i===2&&slow?red:blue,175);
  return ['Identify the job and its owner.', 'The browser waits up to '+timeout+' seconds.',slow?runtime-timeout+' seconds remain at timeout.':'Work fits the modeled deadline without overhead.', 'A worker leases the job. Poll its status independently.', 'Accept results only from the current lease holder.'][i];
}),
collab:S('Move rectangle to x',[40,15,60],({rect,text,move,line},n,i,f)=>{
  const left=40+3.5*n;
  text(180,19,['A changes the color','B moves the original','B replaces the snapshot','Apply only changed fields','Both editors synchronized'][i]);
  for(const [row,editor] of ['A','B'].entries()){
    const y=38+row*59,moved=i>=2||row===1&&i===1;
    const col=f||row===0&&i<2?blue:grey;
    text(20,y+22,editor);line(40,y+39,332,y+39,pale);
    if(moved)rect(75,y,47,34,'none',grey,4);
    move(rect(moved?left:75,y,47,34,col,'none',4),moved?75-left:0,0);
  }
  text(180,169,!i?'Color edit · x = 10':'Position edit · x = '+n,i===2?red:f?green:blue,14);
  return ['Both started gray at x = 10.', 'Only B wants to move the object.', 'The move survives but A loses blue.', 'Merge color and position from separate edits.', 'Both clients see blue at x = '+n+'.'][i];
}),
cdc:S('Last indexed version',[8,7,9],({card,wire,cells,text},n,i,f,latest=9)=>{
  const behind=n<latest;
  card(70,40,'Primary','v'+latest,blue,123);card(290,40,'Search','v'+(i===4?latest:n),i===4||!behind?green:i===2?red:grey,123);
  if(i===1||i===2)wire(131,40,228,40,i===2&&behind?red:blue,i===2&&behind);
  if(f)wire(70,66,70,103,blue);
  cells(120,[latest-2,latest-1,latest].map(v=>'v'+v),j=>f?j+latest-2>n:j===2,f?green:blue);
  if(i===4&&behind)wire(271,103,288,67,green);
  text(180,179,['Last three changes','Try direct indexing','Index unavailable','Resume after v'+n,'Checkpoint v'+latest][i],ink,13);
  return ['The catalog commits version '+latest+'.', 'A second write must reach search independently.',behind?latest-n+' updates are missing from search.':'Index already current. A repeated update is unnecessary.', 'Replay all newer versions. Only the latest three are shown.', 'Apply '+(latest-n)+' changes. Reject stale events.'][i];
}),
windows:S('Delivery delay (s)',[6,1,2],({line,text,circle,rect,wire},n,i,f,allow=10)=>{
  const end=134+48*Math.min(n/2,1)+Math.min(146,Math.max(0,n-2)*146/58);
  const late=n>=2,expired=n>allow+2;
  const arrival=late?'10:00:'+String(n-2).padStart(2,'0'):'09:59:'+(58+n);
  rect(15,41,166,93,'#e9f2ff','none');rect(181,41,164,93,peach,'none');
  text(93,24,'09:59');text(266,24,'10:00');line(182,33,182,143,grey,true);
  circle(134,73,6,blue);text(82,77,'Click',blue,13);
  if(i)wire(134,73,end,101,blue);
  if(i>=2&&!(expired&&f))circle(f?134:end,126,6,f||!late?green:red);
  if(expired&&f)text(89,118,'Closed',red,13);
  text(180,170,['Event at 09:59:58','Arrives '+n+' s later','Count on arrival','Allow '+allow+' s past minute end',expired?'Queue a correction':'Publish 09:59 once'][i],ink,14);
  return ['Group clicks by their occurrence minute.', 'Delivery reaches '+arrival+'.',late?'Arrival time puts this in the wrong bucket.':'Both timestamps land in the same minute.', 'Accept corrections through '+allow+' seconds after 10:00.', expired?'Too late for the online window. Reconcile separately.':'Replace the minute total. Ignore duplicate click IDs.'][i];
}),
'top-k':S('C plays per region',[9,4,6],({bar,text},n,i,f,fav=10)=>{
  const omitted=i===2&&n<=fav,dropOthers=i===2&&!omitted;
  const c=omitted?0:i===0?n:2*n,win=2*n>fav,scale=Math.max(2*n,fav);
  const outcome=win?'C wins worldwide':2*n===fav?'Three-way tie':'A and B tie for first';
  text(180,20,['Region A','Both regions · raw counts','Local winners sent','Sum each song first',outcome][i]);
  bar(58,'Song A',dropOthers?0:fav,scale,dropOthers?'Omitted':fav);
  bar(103,'Song B',i&&!dropOthers?fav:0,scale,!i?'–':dropOthers?'Omitted':fav);
  bar(149,'Song C',c,scale,omitted?'Omitted':c,omitted?red:f?green:grey);
  text(180,186,i===2?(omitted?'Only A and B visible':'Only C visible'):'C · '+(i?'2 × ':'')+n+' plays',grey,12);
  const local=n>fav?'C leads locally.':n===fav?'Break local ties alphabetically.':'The local favorite leads by '+(fav-n)+'.';
  return [local,'Each region reports one local winner.',dropOthers?'C also wins both local comparisons.':win?'The local summaries miss the real winner.':2*n===fav?'The summaries hide a third global tie.':'The summaries keep both winners.', 'C has '+2*n+' worldwide plays.', 'Merge candidates after aggregating each ID.'][i];
}),
suggest:S('Late response',['ca','cat','c'],({card,wire,text,cells},n,i,f,query='cat')=>{
  const stale=n!==query,letters=Array.from(query||' ');
  if(i===3){
    text(180,21,'Follow the prefix tree');
    cells(58,letters,()=>true,green);
    wire(344-164/letters.length,76,180,118,green);
    card(180,136,'Top five for '+query,'',green,185);
  }else{
    for(const [j,q] of [query,n].entries()){
      if(!i&&!j)continue;
      const y=38+j*74,arrived=!j||i>=2,discard=j&&f;
      card(61,y,(j?'v1 · ':'v2 · ')+q,'',blue,96);
      if(arrived)wire(111,y,214,y,j&&!f?red:green,discard);
      card(281,y,!arrived?'Waiting':discard?'Discard':'Show '+q,'',!arrived?grey:j&&!f?red:green,128);
    }
  }
  text(180,181,'Current input · '+(!i?n:query),ink,13);
  return ['Begin a request for '+n+'.', 'Newer results for '+query+' arrive first.', stale?'A stale reply replaces results for '+query+'.':'The old request has identical text but may carry older results.', 'Precompute common prefixes to shorten scans.', 'Drop version 1 even if the same text was typed twice.'][i];
})
};
