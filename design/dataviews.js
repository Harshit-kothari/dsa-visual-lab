import {scenario as S,blue,green,red,ink,grey,fmt} from './drawing.js';

export const dataviews={
request:S('Send attempts',[2,1,3],({cells,card,wire,text},n,i,f,bytes=2)=>{
  const attempts=f||i===2?n:1, rows=i===0?0:i===2?n:1;
  const duplicate=rows>1;
  cells(25,Array.from({length:attempts},(_,j)=>f?'ID 41':(attempts>6?'#':'Send ')+(j+1)),j=>j===0||i>=2,f?green:blue);
  if(i===2)wire(180,79,180,42,red,true);
  else wire(180,42,180,79,f?green:blue);
  card(180,97,['Check membership','Commit row','Reply lost','Unique sender + ID','Return original row'][i],'',i===2?red:f?green:blue,196);
  text(180,138,(!i?'Message size':i===4?'Friend’s inbox':'Stored messages')+' · '+fmt((rows||1)*bytes)+' B',grey,13);
  if(rows)cells(165,Array(rows).fill(bytes===2?'Hi':'Msg'),j=>j>0||i===4,duplicate?red:green);
  return ['The phone sends one '+bytes+'-byte message before any retry.','The service has saved the message, even if the reply never arrives.',
    duplicate?'After a timeout, '+n+' independent sends can create '+rows+' rows using '+fmt(bytes*rows)+' bytes of message data.':'The row exists, but a single attempt never got confirmation.',
    'Replay all '+n+' attempts using the same sender, content and operation ID.','The friend receives one '+bytes+'-byte message after '+n+' send '+(n===1?'attempt.':'attempts.')][i];
}),
requirements:S('Slow requests per 100',[2,1,5],({circle,move,text,card,wire},n,i,f)=>{
  const pass=n<=1;
  if(i<2){
    card(71,69,'Reader','Find story',blue,122);
    wire(132,69,219,69);card(282,69,'Search',i?'Open story':'Result list',blue,125);
    if(i){wire(282,96,282,128);card(282,146,'Article','',blue,125);}
    text(105,153,i?'“Instant” = ?':'Test one action at a time',i?red:grey,13);
    return i?'A vague promise cannot tell us whether a slow page failed.':'Separate finding a story from opening the result.';
  }
  for(let j=0;j<100;j++){
    const x=18+(j%10)*16,y=19+Math.floor(j/10)*17,tail=j>=100-n;
    const d=circle(x,y,6,tail?red:green);
    if(tail||(!n&&j===99))move(d,0,-12);
  }
  card(264,48,i===2?'Mean search':'Within 300 ms',i===2?100+n*79+' ms':100-n+'%',i===2?blue:pass?green:red,144);
  card(264,120,i===2?'8 s outliers':i===3?'99% target':'Open article',i===2?n:i===3?pass?'Pass':'Fail':'Untested',i===2?n?red:green:i===4?grey:pass?green:red,144);
  text(264,175,'100 searches',grey,12);
  return i===2?(100-n)+' requests take 100 ms and '+n+' take 8 s, averaging '+(100+n*79)+' ms.':
    i===3?(pass?'Pass':'Fail')+' at 500 searches/s because '+(100-n)+' of 100 finish within 300 ms.':
      'Even with '+(100-n)+' fast searches, article loading and publication delay need separate tests.';
}),
load:S('Peak multiplier',[10,1,30],({bar,text,wire,card,dots},n,i,f)=>{
  const avg=4e6/86400,peak=avg*n;
  if(!i){
    card(82,47,'Daily visits','1 million',blue,136);wire(151,47,208,47);
    card(278,47,'Calls per visit','4',blue,136);
    dots(109,4,4,blue,70,220);
    text(180,164,'4 million requests per day',ink,16);
    return 'Multiply visits by requests per visit before estimating a rate.';
  }
  text(180,18,i===1?'4,000,000 requests ÷ 86,400 s':'Daily mean vs '+n+'× peak');
  bar(52,'Average',avg,peak,fmt(avg)+'/s');
  if(i===1){
    wire(180,67,180,102);card(180,133,'Mean request rate',fmt(avg)+'/s',blue,193);
    return 'An average of '+fmt(avg)+' requests per second hides the busiest minute.';
  }
  bar(94,'Peak',peak,peak,fmt(peak)+'/s',n===1?green:red);
  if(i===2)text(180,155,'Gap · '+fmt(peak-avg)+' requests/s',n===1?green:red);
  if(f)card(180,151,i===3?'100k writes × 2 kB':'Peak × 10 kB per reply',i===3?'200 MB/day':fmt(peak/100)+' MB/s',green,246);
  return i===2?'Allow for '+Math.ceil(peak)+' requests per second before headroom.':
    i===3?'Record size times daily writes gives storage growth before replicas and indexes.':
      'At '+fmt(peak)+'/s, replies alone need '+fmt(peak/100)+' MB/s in decimal units.';
}),
latency:S('Orders per second',[30,15,60],({card,text,wire,line,circle,move},n,i,f)=>{
  const cap=f?40:20,waiting=Math.max(0,n-cap);
  if(!i){
    card(70,55,'One order','Start',blue,120);wire(132,55,228,55);
    card(290,55,'Kiosk A','Finish',green,120);
    line(39,133,321,133);circle(39,133,5,blue);move(circle(321,133,7,green),-282,0);
    text(39,161,'0 ms',grey,13);text(316,161,'50 ms',ink,13);
    return 'An order with no queue takes 50 ms to complete.';
  }
  if(i===4){
    text(180,21,'Burst · 100 orders arrive together');
    // Two kiosks finish a pair every 50 ms. The 99th order is in pair 50.
    for(let j=0;j<50;j++){
      const x=26+6.25*j,y=140-1.9*(j+1);
      line(x,140,x,y,j===49?red:blue,false,3);
    }
    move(circle(332,45,5,red),-24,0);
    text(208,49,'p99 = 2,500 ms',red,14);
    text(180,172,'Sorted completion times',grey,13);
    return 'For a separate burst of 100, rank 99 finishes in batch 50 at 50 × 50 ms, even if '+n+'/s is the usual load.';
  }
  // One mark per order. Partial groups matter at 19, 20 and 21 orders/s.
  const orders=(y,count,c)=>{
    for(let j=0;j<60;j++){
      const d=circle(21+(j%30)*11,y+Math.floor(j/30)*10,4,j<count?c:'#e2eaf2');
      if(j===count-1)move(d,-8,0);
    }
  };
  text(180,19,'One dot = one order · '+n+'/s');
  orders(34,n,blue);
  if(f){
    for(const x of [93,267]){wire(x,56,x,76);card(x,103,'Kiosk '+(x<180?'A':'B'),'20/s',green,114);}
  }else{wire(180,56,180,76);card(180,103,'Kiosk A','20/s');}
  if(i===1)text(180,165,'1,000 ms ÷ 50 ms = 20 orders',ink,14);
  else{orders(144,waiting,red);text(180,185,waiting+' waiting after 1 s',waiting?red:green,13);}
  return i===1?'A busy kiosk can finish at most 20 orders per second.':
    cap+'/s capacity leaves '+waiting+' waiting after one second without changing the 50 ms service time.';
}),

dns:S('Cached answer age',[15,59,65],({card,wire,line,circle,text,move},n,i,f,ttl=60)=>{
  const cached=n<ttl, age=i===4?Math.max(n,ttl):n;
  const x=t=>30+300*t/Math.max(70,ttl,n);
  const target=i<2||cached&&i<4?'A':'B', fail=i===2&&cached;
  card(64,60,i===0?'DNS resolver':i===1?'Phone':i===4?'TLS verified':'Address used',target,i===4?green:blue,114);
  for(const [y,server] of [[32,'A'],[101,'B']]){
    const state=server==='B'?(i<2?'Standby':'Live'):i<2?'Live':f?'Grace period':'Retired';
    card(280,y,'Server '+server,state,state==='Retired'?red:state==='Standby'?grey:green,138);
  }
  if(i)wire(121,60,210,target==='A'?32:101,fail?red:green,fail);
  if(i<2)text(180,166,i?'TCP → TLS → HTTP/2':'shop.example → A',blue,15);
  else{
    line(30,151,330,151);line(x(ttl),141,x(ttl),162,red);
    move(circle(x(age),151,6,blue),-17,0);
    text(180,184,age+' s elapsed · TTL '+ttl+' s',grey,13);
  }
  return ['Resolve the hostname to A and cache its address for '+ttl+' seconds.','Connect to A over TCP and authenticate the hostname during TLS.',
    fail?'A has retired but remains cached for '+(ttl-n)+' more seconds.':'At '+n+' seconds the old answer has expired, so this client discovers B.',
    cached?'Keep A serving until old answers expire while new requests resolve to B.':'An expired entry already resolves to B during the transition.',
    'After '+Math.max(ttl-n,0)+' more seconds the refreshed address leads to B, where TLS must verify the original hostname.'][i];
}),
api:S('Repeated POSTs',[2,1,4],({text,cells,card,wire},n,i,f,amount=25)=>{
  const repeat=i>=2, calls=Array.from({length:repeat?n:1},(_,j)=>j);
  text(180,18,['One purchase · $'+fmt(amount),'Order committed · reply lost','Total ordered · $'+fmt(n*amount),'Scope key to caller','One order · $'+fmt(amount)][i],ink,14);
  cells(46,calls.map(()=>f?'K7':'POST'),j=>j===0||repeat,f?green:blue);
  if(i===1)wire(180,87,180,63,red,true);
  else wire(180,63,180,86);
  card(180,104,['Check amount + currency','Save order 51','Create on every POST','Store K7 with #51','Return #51'][i],'',f?green:blue,210);
  if(!i)text(180,162,'No orders created yet',grey,13);
  else if(i===3)card(180,158,'K7 → #51','',green,155);
  else cells(158,calls.map(j=>'#'+(51+(f?0:j))),j=>j>0||i===4,f?green:red);
  return ['Validate the caller and the $'+fmt(amount)+' purchase before creating an order.','The timeout leaves a real order on the server but no confirmation on the phone.',
    n===1?'Without a retry there is one unconfirmed order worth $'+fmt(amount)+'.':n+' independent creates can turn one intent into '+n+' orders worth $'+fmt(n*amount)+' in total.',
    'Enforce one stored outcome for K7 and reject different content under the same key.',
    'Order 51 is worth $'+fmt(amount)+' after '+n+' '+(n===1?'request.':'matching requests.')][i];
}),
push:S('Scoreless seconds',[10,1,60],({bar,text,card,wire,cells},n,i,f)=>{
  const calls=n*10000;
  if(!i){
    card(74,65,'Viewer','Score?',blue,123);card(286,65,'Server','0 – 0',blue,123);
    wire(136,54,223,54);wire(223,80,136,80,green);
    text(180,152,'One poll · one reply',ink,15);
    return 'One viewer can fetch the current score with a single request.';
  }
  if(!f){
    text(180,23,'10,000 viewers · '+(i===1?'one second':n+' s without a goal'));
    bar(65,'Polls',i===1?10000:calls,i===1?10000:calls,fmt(i===1?10000:calls),i===1?blue:red);
    bar(107,'New scores',0,1,'0',green);
    card(180,157,i===1?'Poll every second':'Same response · 0 – 0','',i===1?blue:red,209);
    return i===1?'One poll per viewer per second means 10,000 requests/s.':fmt(calls)+' requests repeat the score over '+n+' seconds.';
  }
  text(180,20,i===3?'A goal after '+n+' quiet seconds':'Reconnect with cursor 42');
  cells(53,['41','42','43 · Goal'],2,green);
  if(i===3)for(const x of [61,180,299]){wire(287,70,x,112,green);card(x,142,'Viewer','1 – 0',green,104);}
  else{wire(287,70,180,109,green);card(180,137,'Replay event 43','1 – 0',green,184);}
  return i===3?'One score change fans out to 10,000 streams after avoiding '+fmt(calls)+' repeated polls.':
    'After '+n+' quiet seconds, resume after event 42 or request a snapshot if event 43 is no longer retained.';
}),
edge:S('Viewers',[1000,10,1],({wire,card,bar,text},n,i,f)=>{
  const downloads=i===0||i===3?1:n, total=2*downloads,origin=f?2:total;
  text(180,17,['A public 2 MB poster','Direct downloads',n>1?'Repeated work at origin':'Only one request','First cache miss',n>1?'One miss · '+fmt(n-1)+' hits':'One miss · no hits yet'][i],i===2&&n>1?red:ink,14);
  card(60,59,'Origin',fmt(origin)+' MB');
  if(f){
    wire(109,59,132,59);card(180,59,'CDN',i===3?'Fill':'Cached',green,94);wire(228,59,251,59,green);
  }else wire(109,59,251,59,i===2&&n>1?red:blue);
  card(300,59,'Viewers',downloads);
  bar(119,'From origin',origin,total,fmt(origin)+' MB',f?green:i===2&&n>1?red:blue);
  bar(161,'To clients',total,total,fmt(total)+' MB');
  return ['The first viewer requests one public image directly from the origin.',
    fmt(n)+' downloads transfer '+fmt(2*n)+' MB from the origin.',
    n>1?'Sending the same file '+fmt(n)+' times competes with personalized requests.':'One viewer alone creates no repeated transfers.',
    'The first miss fills one shared cache via a proxy to a healthy origin.',
    'A shared cache saves '+fmt(2*n-2)+' MB at the origin while viewers still receive '+fmt(2*n)+' MB.'][i];
}),

tables:S('Ali’s orders',[0,1,2],({card,wire,text,cells,move},n,i,f,mia=1)=>{
  text(180,17,['Primary keys','Match orders by customer ID','INNER JOIN · grouped','LEFT JOIN · preserve every ID','Count non-null order IDs'][i],ink,14);
  if(!i){
    for(const [x,id,name] of [[89,7,'Mia'],[271,8,'Ali']])card(x,86,'Customer '+id,name,blue,144);
    text(180,161,'Customer IDs must be unique',grey,13);
    return 'Start with one row per customer, regardless of their orders.';
  }
  for(const [y,id,name,count] of [[63,7,'Mia',mia],[144,8,'Ali',n]]){
    const keep=count>0||f;
    card(54,y,name+' · '+id,'',blue,90);wire(100,y,128,y,blue,!count);
    const ids=Array.from({length:count},(_,j)=>'#'+(id===7?40-j:41+j));
    cells(y,count?ids:[f?'NULL':'—'],j=>count>0,blue,128,103);
    if(i===1)move(text(297,y+5,count?'Match':'No match',count?green:red,13),-14,0);
    else{
      wire(231,y,256,y,keep?green:red,!keep);
      if(!keep)move(text(306,y+5,'Missing',red,13),-15,0);
      else card(306,y,i===3?name+' kept':name+' · '+count,'',green,96);
    }
  }
  return i===1?'Look for orders whose customer key equals 7 or 8.':
    i===2?n&&mia?'Both customers appear because each has a matching order.':
      'An inner join removes '+(!n&&!mia?'both customers':!n?'Ali':'Mia')+' because there is no matching order.':
    i===3?'Keep each customer and use a null order ID for any unmatched row.':'Counting order IDs gives Mia '+mia+' and Ali '+n+' without counting a null placeholder.';
}),
index:S('Account ID',[723,650,845],({card,wire,cells,text,move,rect},n,i,f)=>{
  const branch=Math.floor(n/100)-6,groups=['600–699','700–799','800–899'];
  if(!f){
    text(180,23,'Find account '+n+' · sequential scan');
    cells(66,groups,j=>i>0&&j<=branch,j=>j===branch?green:red);
    if(!i){
      move(rect(18,111,16,33,blue,'none',4),-10,0);
      text(201,133,'Start at the first page group',grey,13);
    }else{
      const reads=(branch+1)*(i===2?1000:1);
      card(88,139,'Lookups',i===1?'1':'1,000',blue,147);
      wire(162,139,198,139);card(273,139,'Group visits',fmt(reads),i===2?red:green,147);
    }
    return !i?'Compare rows until ID '+n+' is found.':i===1?'In this ordered example the scan visits '+(branch+1)+' page groups.':
      'Repeating the scan 1,000 times visits '+fmt(1000*branch)+' unrelated groups before the matches.';
  }
  card(180,24,'Root · 700 | 800','',blue,162);
  groups.forEach((range,j)=>{
    const x=61+j*119,lit=branch===j;
    if(lit)wire(180,41,x,86,green);
    card(x,104,range,'',lit?green:grey,106);
  });
  if(i===4){wire(61+119*branch,122,180,147,green);card(180,165,'Row '+n,'',green,117);}
  else text(180,166,'Follow one child pointer',green,14);
  return i===3?'The separators route '+n+' to '+groups[branch]+'.':'Fetch ID '+n+' via its leaf and compare measured reads against the scan before paying the index write cost.';
}),
atomic:S('Transfer amount',[20,10,60],({card,wire,text,gauge,rect},n,i,f)=>{
  const debit=i>0&&i!==3,credit=i===4,a=60-(debit?n:0),b=10+(credit?n:0);
  if(i===3)rect(6,7,348,127,'#eff9f6',green,10);
  gauge(71,73,43,a,70,'A · '+a);gauge(289,73,43,b,70,'B · '+b,green);
  if(i)wire(120,73,i===1?180:239,73,i===2?red:f?green:blue,i===2);
  text(180,46,['Move '+n,'−'+n+' saved','Crash','Retry '+n,'+'+n+' saved'][i],i===2?red:ink,13);
  text(180,107,['Before','Debit only','No credit','One unit','Committed'][i],f?green:grey,12);
  card(180,162,'Total · '+(a+b),'',a+b===70?green:red,146);
  return ['Start with a total of 70.','The debit commits separately and exposes a total of '+(a+b)+'.',
    'A crash prevents the second write, losing '+n+' credits.','Replay with a single transaction so an abort leaves both starting balances intact.',
    'Commit both changes and verify '+a+' + '+b+' = 70.'][i];
}),
locks:S('Saved version',[8,7,9],({card,wire,text},n,i,f)=>{
  const stale=n!==7,current=i?n:7,blind=i===2;
  card(77,35,'Editor A',i<4?'Read v7':stale?'Reload v'+n:'Saved v8',blue,132);
  card(283,35,'Other edits',i?current-7:'None',current>7?blue:grey,132);
  if(!i||i===4)wire(147,109,77,62,blue);
  else if(blind||i===3)wire(77,62,147,109,f&&stale?red:blue,f&&stale);
  if(i===1&&stale)wire(283,62,213,109);
  const after=blind||i===4&&!stale?current+1:current;
  const label=['Load snapshot','Stored version','Blind write','Require v7',stale?'Conflict':'Success'][i];
  card(180,136,label,'v'+after,blind&&stale?red:f?green:blue,152);
  text(180,187,['Read only',stale?'A still holds v7':'No concurrent edit',stale?'Other edits erased':'No edit lost',
    'Compare + update',stale?'0 rows changed':'1 row changed'][i],blind&&stale?red:grey,12);
  return !i?'Remember the version A actually read.':i===1?'The document is now at v'+n+' while A edits v7.':
    i===2?stale?'Writing the old snapshot loses '+(n-7)+' intervening '+(n===8?'edit.':'edits.'):'This blind save happens to be safe because the version is unchanged.':
    i===3?'Replay using an atomic comparison against version 7 before writing.':
    stale?'Reload version '+n+' and offer a merge without silently replacing newer work.':'Version 7 still matches, so A can commit version 8.';
}),

models:S('Customer orders',[6,1,12],({rect,text,dots,wire,card,cells},n,i,f)=>{
  if(!i){
    card(70,59,'Customer','ID 42',blue,122);
    wire(131,59,223,59);card(287,59,'Orders',n,blue,122);
    text(180,118,'Orders linked by customer ID',grey,13);
    dots(150,n,12);
    return 'List the '+n+(n===1?' order':' orders')+' belonging to customer 42 using their shared key.';
  }
  if(i===1){
    rect(27,20,306,151,'#fff',blue);
    text(180,53,'One product document',blue,15);
    cells(98,['Size M','Color red','Cotton'],0,blue,40,280);
    text(180,148,'Read related attributes together',grey,13);
    return 'Product details fit one document when the page always needs them together.';
  }
  rect(39,12,282,f?49:153);
  text(180,43,'Customer 42');
  if(f){wire(180,61,180,86);rect(39,87,282,65,'#eef8f5',green);}
  text(180,f?111:91,f?'Orders by customer + date':'Embedded order history',grey,13);
  dots(f?134:127,n,12,f?green:red,58,244);
  if(i===4)text(180,181,'Optional search copy · rebuildable',green,13);
  return !f?'Fetching the profile also retrieves '+n+(n===1?' order':' orders')+' and the record keeps growing.':
    i===3?'Read the profile independently and fetch the '+n+(n===1?' order':' orders')+' on demand, sorted by date.':
    'For '+n+' customer '+(n===1?'order':'orders')+', add a search copy only if the queries justify keeping it fresh.';
}),
cache:S('Seconds since fill',[15,59,65],({card,wire,bar,text},n,i,f,ttl=60)=>{
  const stale=n<ttl&&i===2;
  const cache=['Miss',20,stale?20:15,'Evicted',15][i];
  card(80,52,'Stored price',i>=2?15:20,green,129);
  if(i)wire(148,52,213,52,stale?red:f?green:blue,stale);
  card(280,52,'Cache',cache,stale?red:i===0||i===3?grey:blue,129);
  const age=i<2?0:i===2?n:0;
  bar(117,'Old copy',age,ttl,i===3?'Gone':i===4?'New':age+' s',stale?red:blue);
  text(180,171,['Read the database','Set a '+ttl+'-second TTL',stale?'Wrong price · 20':'Expired · fetch 15','Invalidate after commit','Checkout verifies 15'][i],stale?red:f?green:ink,14);
  return ['The key is absent, so fetch the price from storage.','Cache 20 at second zero with a lifetime of '+ttl+' seconds.',
    stale?'The value 20 could remain stale for another '+(ttl-n)+' seconds.':'At '+n+' seconds the old copy has expired and the next read fetches 15.',
    'Replay the change and evict the old key once the new price is durable.',
    'Checking the authoritative price gives 15 even if an invalidation '+(n<ttl?'was lost before expiry.':'only arrived after expiry.')][i];
}),
blobs:S('File size in GB',[1,4,10],({wire,card,bar,cells,text},n,i,f)=>{
  card(56,39,'Client');card(180,39,'API');card(304,39,'Store');
  wire(105,39,130,39);
  if(i===1||i===2)wire(230,39,254,39,i===2?red:blue,i===2);
  if(!i){
    text(180,95,'Small metadata record',grey,13);
    cells(135,['Owner','Title','Key','Pending'],3,blue);
  }else if(!f){
    text(180,97,i===1?'Receive + forward '+n+' GB':'Late failure · retry entire file',i===2?red:blue,14);
    bar(143,'API work',2*n,Math.max(20,2*n),fmt(2*n)+' GB',i===2?red:blue);
  }else{
    wire(56,57,56,91,green);wire(56,91,304,91,green);wire(304,91,304,57,green);
    cells(125,['1','2','3',i===3?'Retry 4':'4'],j=>j<3||i===4,green);
    text(180,177,i===3?'Four parts · '+fmt(n/4)+' GB each':'All verified · ready to publish',green,14);
  }
  return ['Keep title and owner separate from the '+n+' GB file.',
    'A full proxy transfer moves '+2*n+' GB through the API across both directions.',
    'A failed monolithic upload can force the client to resend '+n+' GB.',
    'Upload directly to a scoped destination and retry only the missing '+fmt(n/4)+' GB part.',
    'Verify all four parts total '+n+' GB before exposing a ready record.'][i];
}),
search:S('Second word',['bike','car','train'],({cells,text,dots,wire,card,move},n,i,f,size=9)=>{
  const indexed=id=>id<=size;
  const ids={bike:[5,8,9],car:[2,4,6],train:[1,3,7]}[n].filter(indexed);
  const blueIds=[2,5,8].filter(indexed),matches=ids.filter(x=>blueIds.includes(x));
  if(!f){
    card(180,31,'blue AND '+n,'',blue,194);
    wire(180,49,180,74);
    const documents=Array.from({length:size},(_,j)=>j+1);
    cells(93,documents,j=>matches.includes(j+1),green);
    if(i===1)dots(137,size,9,blue);
    text(180,174,['Check '+size+' '+(size===1?'description':'descriptions'),'Second query · scan '+size+' again','A full-title key still requires a scan'][i],i===2?red:ink,13);
    return !i?'Inspect each description for “blue” and “'+n+'” together.':
      i===1?'Two full searches perform '+2*size+' checks across '+size+' indexed '+(size===1?'document.':'documents.'):
        'A title sorted as one string cannot directly locate every occurrence of “'+n+'”.';
  }
  for(const [y,word,row] of [[38,'blue',blueIds],[97,n,ids]]){
    text(51,y+5,word);cells(y,row.length?row:['∅'],j=>i===3?word==='blue'&&row.length>0:matches.includes(row[j]),i===3?blue:green,99,230);
  }
  move(text(180,161,i===3?'Build one list per word':'Matches · '+(matches.join(', ')||'none'),i===3?blue:green,15),0,-15);
  return i===3?'Of '+size+' indexed, the blue list contains '+(blueIds.length?'IDs '+blueIds.join(', '):'no IDs')+'.':
    'Intersect the lists to find '+matches.length+' of '+size+' containing both words.';
}),

shards:S('Customer ID',[5,6,7,9],({card,wire,text,line,move,circle},n,i,f)=>{
  const old=n%2,mod3=n%3,bucket=n%6;
  // Stable six-bucket routing initially agrees with modulo two.
  // Moving buckets 4 and 5 gives C a share while preserving the other owners.
  const moving=bucket>=4;
  const owner=!i?0:i===4&&moving?2:old;
  const read=i===2?mod3:owner;
  const wrong=read!==owner;
  card(180,27,'ID '+n+(f?' · bucket '+bucket:i?' mod '+(i===2?3:2):''),'',blue,165);
  const x=j=>58+j*122;
  wire(180,44,x(read),90,wrong?red:blue);
  const count=i===0?1:i===1?2:3;
  for(let j=0;j<count;j++){
    const copy=moving&&i===3&&j===2;
    card(x(j),118,'Shard '+'ABC'[j],owner===j?'Owner':copy?'Copy':j===read?'Miss':'—',owner===j?green:copy?blue:j===read?red:grey,102);
  }
  if(i===3&&moving){
    line(x(old),151,x(2),151,blue,true);
    move(circle(x(2),151,4,blue),x(old)-x(2),0);
  }
  text(180,182,['One owner for every key','Route to one of two owners',wrong?'Wrong location':'This key stayed put',
    moving?'Copy first · keep old route':'Keep the old owner','Verified route → '+'ABC'[owner]][i],wrong?red:f?green:ink,13);
  return ['Customer '+n+' starts on shard A with every other customer.','The remainder '+old+' points to shard '+'AB'[old]+'.',
    'Changing to modulo three sends this lookup to '+'ABC'[mod3]+(wrong?' before its data has moved.':' where the record still lives.'),
    'Keep six stable buckets and move only buckets 4 and 5 to C after checking their copies.',
    'Bucket '+bucket+' now routes to '+'ABC'[owner]+' without remapping unaffected buckets.'][i];
}),
replication:S('Read delay (s)',[1,3,6],({card,wire,text,line,circle,move},n,i,f,lag=3)=>{
  const elapsed=i<2?0:i===4?Math.max(n,lag):n,behind=i>0&&elapsed<lag;
  const scale=282/Math.max(n,lag,6),sync=40+lag*scale;
  const fromPrimary=i===3,answer=fromPrimary||!behind?'Jo':'Sam';
  card(76,43,'Writer',i?'Jo':'Sam',blue,128);
  card(284,43,'Replica',behind||!i?'Sam':'Jo',behind&&i===2?red:behind||!i?grey:green,128);
  if(i)wire(140,43,220,43,behind?grey:green,behind);
  if(i>=2)wire(fromPrimary?76:284,70,fromPrimary?124:236,96,answer==='Jo'?green:red);
  card(180,99,!i?'Set name to Jo':i===1?'Write acknowledged':i===4?'Both copies agree':(fromPrimary?'Writer':'Replica')+' → '+answer,'',i>=2?answer==='Jo'?green:red:blue,160);
  line(40,142,322,142);line(sync,133,sync,151,green);
  move(circle(40+scale*elapsed,142,6,blue),i>=2?-scale*elapsed:0,0);
  text(180,177,elapsed+' s elapsed · replica updates at '+lag+' s',grey,13);
  return ['Both copies start at Sam before the edit.','The primary commits Jo while the replica still has Sam.',
    'Reading the replica after '+n+' seconds shows '+answer+(behind?' because the update is still in transit.':' because the update has arrived.'),
    'Direct this read to the primary for Jo even if replication is slow.',
    'Reading again at '+elapsed+' s shows Jo on both copies '+(n<lag?'after a '+(lag-n)+' s wait.':'without any extra wait.')][i];
}),
partition:S('Regional link',['Split','Connected'],({card,wire,text,line,circle,move},n,i,f,votes=2)=>{
  // With a link, the first claimant can collect a majority across regions.
  // During a split only one side has at least two of the three voters.
  const split=n==='Split',conflict=split&&i===2,aWins=!split||votes>=2;
  const winner=aWins?'A':'B',other=aWins?'B':'A';
  const a=['Claim','Checking','Granted',aWins?'Leader':'No quorum',aWins?'Granted':'Pending'][i];
  const b=['Idle','Claim',split?'Granted':'Taken',!aWins?'Leader':split?'No quorum':'Follower',!aWins?'Granted':split?'Pending':'Taken'][i];
  text(180,17,['Request A · @sam','Two applicants · @sam',conflict?'Two owners':'One owner','Need two votes','Authoritative result'][i],conflict?red:ink,14);
  if(split)line(180,26,180,169,red,true);
  for(const [k,x,v] of [[0,72,a],[1,288,b]]){
    const c=conflict?red:i<2?blue:f&&split&&Boolean(k)===aWins?grey:green;
    card(x,86,'Region '+(k?'B':'A'),v,c,128);
    if(f){
      const count=k?3-votes:votes;
      for(let j=0;j<count;j++)move(circle(x+(j-(count-1)/2)*23,141,8,c),0,-12);
      text(x,166,count+(count===1?' vote':' votes'),c,12);
    }else if(!k||i>0){
      move(circle(x,143,12,c),0,-19);
      text(x,148,k?'B':'A','white',13);
    }
  }
  if(i>0)wire(137,86,223,86,split?red:green,split);
  text(180,185,i===4&&split?other+' may serve a labeled stale profile':split?'Regions disconnected':'Regions can coordinate',grey,12);
  return ['Only one applicant may own @sam worldwide.','Region B receives the same name request while its copy still shows free.',
    conflict?'Two isolated confirmations violate the single-owner rule.':'Connected regions coordinate and grant @sam only once.',
    split?'Only '+winner+' has a majority with '+Math.max(votes,3-votes)+' votes, so '+other+' must defer.':'The authority can combine '+votes+' votes in A with '+(3-votes)+' in B.',
    split?other+' cannot confirm the write and may still display explicitly stale profile data.':'B learns that A already granted the name.'][i];
}),
consensus:S('Online replicas',[2,1,3],({card,wire,text,dots},n,i,f,delay=30)=>{
  const timedOut=delay>100;
  const stored=!i?0:f&&!timedOut?n:1,quorum=stored>=2;
  const state=['Propose 9','Local only','Waiting',quorum?'Majority':n>1?'Deadline':'Isolated',quorum?'Applied 9':'No proof yet'][i];
  card(180,29,'Leader',state,i===4&&!quorum?red:quorum?green:blue,134);
  for(let j=1;j<=2;j++){
    const x=j===1?73:287,reachable=j<n,late=reachable&&f&&timedOut;
    if(i>=2)wire(180,56,x,90,!reachable?grey:late?red:f?green:blue,!reachable||late);
    card(x,117,'Peer '+(j===1?'B':'C'),i<2?'Pending':!reachable?'Offline':late?'Late':f?'Stored 9':delay+' ms',i>=2&&!reachable?grey:late?red:f?green:blue,127);
  }
  dots(158,stored,3,quorum?green:blue,132,96);
  text(180,188,stored+' of 3 confirmed · need 2 by 100 ms',quorum?green:i>=2?red:grey,13);
  return ['The leader proposes entry 9 in its current term.','One local copy cannot prove commitment.',
    n===3?'Both peers are reachable but neither has acknowledged entry 9 yet.':n===2?'C is unavailable, so waiting for all three would block progress.':'Both peers are offline and the leader cannot reach a majority.',
    quorum?n+' copies are confirmed after '+delay+' ms, a majority for the current-term entry.':n>1?'Peer replies take '+delay+' ms and miss the 100 ms deadline, leaving the outcome unknown.':'One copy is insufficient to commit the entry.',
    quorum?'After commitment and application the leader can confirm entry 9.':'Wait for proof of a majority before promising this write to the client.'][i];
}),
queue:S('Arrival rate / s',[50,20,90],({line,text,circle,move,bar},n,i,f)=>{
  const pending=Math.max(n-30,0)*10,drain=pending/30;
  if(i<2){
    text(180,30,i?'Work after one second':'Incoming photo jobs');
    bar(74,'Arrivals',n,90,n+' jobs');
    if(i)bar(122,'Finished',Math.min(n,30),90,Math.min(n,30)+' jobs',green);
    text(180,175,i?Math.max(n-30,0)+' waiting':'Burst lasts 10 seconds',grey,13);
    return i?'Workers finish up to 30 jobs per second.':'Predict how many of the '+n*10+' jobs will have to wait.';
  }
  const x=t=>34+t*298/Math.max(11,10+drain),y=q=>140-q*.16;
  line(34,140,337,140,grey);line(34,140,34,23,grey);
  line(34,140,x(10),y(pending),blue,false,3);
  const t=i===2?10:i===3?10+drain/2:10+drain,left=pending*(i===2?1:i===3?.5:0);
  if(f)line(x(10),y(pending),x(t),y(left),green,false,3);
  move(circle(x(t),y(left),5,left?(f?green:red):green),-12,0);
  text(180,22,fmt(left)+' jobs waiting',left?red:green);
  text(180,172,drain?fmt(t)+' seconds elapsed':['Arrivals stop at 10 s','No backlog to drain','All '+n*10+' jobs finished in 10 s'][i-2],grey,13);
  if(!drain)return ['Workers handle each arrival within the same second.','With '+(30-n)+' spare slots per second, workers need no recovery time.','The arrival rate never exceeded capacity. Try 50 jobs per second to see a backlog.'][i-2];
  return i===2?'Arrivals stop. The slope is the difference between incoming and completed work.':i===3?'The remaining queue drains at 30 jobs/s.':'The last job clears after '+fmt(drain)+' extra seconds. New arrivals would slow this recovery.';
}),
delivery:S('Copies of event 17',[2,1,4],({cells,dots,text,wire,card},n,i,f,batch=1)=>{
  const received=i<2?1:n, sent=!i?0:f?1:received;
  cells(28,Array(received).fill('17'),j=>!i||j>0,blue);
  if(i)wire(180,45,180,72,f?green:blue);
  card(180,90,!i?'Delivery pending':i===1?'Receipt sent':i===2?'Send per delivery':i===3?'Remember ID 17':'Replay saved result','',f?green:blue,205);
  dots(138,sent,Math.max(4,n),sent>1?red:green);
  text(180,177,sent+' × '+batch+' = '+sent*batch+' '+(sent*batch===1?'receipt':'receipts')+' sent',sent>1?red:green);
  return ['One logical purchase reaches the consumer.','A missing acknowledgement can trigger another delivery.',
    n>1?'The same effect ran '+n+' times and sent '+batch*(n-1)+' extra receipts.':'One delivery hides the duplicate bug.',
    'Replay with an operation ID recognized by the sender.',
    'The purchase sends '+batch+' '+(batch===1?'receipt':'receipts')+' across '+n+' '+(n===1?'delivery.':'deliveries.')][i];
}),
outbox:S('Failure point',['After commit','After publish','None'],({rect,card,wire,text,move},n,i,f,batch=1)=>{
  const lost=n==='After commit'&&!f,dup=n==='After publish';
  rect(9,14,f?221:111,109,'#fff',green);
  text(f?118:65,37,'Transaction',green,12);
  card(64,80,batch===1?'Order 9':batch+' orders','',blue,94);
  if(i)card(174,80,batch===1?'Event 9':batch+' events','',f?green:grey,92);
  if(i===1||i===2||i===4)wire(221,80,251,80,blue,i===2&&lost);
  const count=i===2?(lost?0:dup?batch*2:batch):i===4?batch:'';
  card(302,80,i===4?'Unique':'Broker',count,i===2&&n!=='None'?red:i===4?green:blue,92);
  const note=['Orders committed','Separate publish',lost?batch+' missing':dup?batch+' possible duplicates':'Published','Orders + pending events',dup?'Replay by event ID':'Relay publishes'][i];
  move(text(180,164,note,i===2&&n!=='None'?red:f?green:blue));
  return !i?'The batch is committed. Who will notify fulfillment?':i===1?'A separate operation creates a crash window.':i===2?(lost?'No fulfillment job was created for any of the '+batch+' orders.':dup?'A restart can publish '+2*batch+' messages for '+batch+' orders.':'This attempt succeeded. Now inject a failure.'):i===3?'Commit each event alongside its order.':'The relay can resume and the consumer processes '+batch+' unique '+(batch===1?'event':'events')+' by ID.';
}),
saga:S('Payment status',['Unknown','Declined','Paid'],({card,wire,text,move},n,i,f,amount=100)=>{
  const next=n==='Unknown'?'Check key':n==='Paid'?'Confirm':'Release';
  card(180,25,'Hold · $'+fmt(amount),'',blue,164);
  if(i){wire(180,42,180,68);card(180,86,i===1?'Charge $'+fmt(amount):n,'',n==='Unknown'&&i===2?red:blue,120);}
  if(f)for(const [j,t] of ['Release','Check key','Confirm'].entries()){
    const x=60+120*j,selected=t===next;
    wire(180,103,x,137,selected?green:grey,!selected);
    card(x,155,i===4&&selected?['Released','In review','Confirmed'][j]:t,'',selected?green:grey,107);
  }
  if(!f)move(text(180,158,!i?'Save a durable checkpoint':i===1?'Wait for the reply':n==='Unknown'?'Retry risk · $'+fmt(2*amount)+' total':n==='Paid'?'Paid $'+fmt(amount):'No payment taken',i===2&&n==='Unknown'?red:grey,14),0,-12);
  return ['A hold and a payment belong to different services.','The first design expects an immediate reply.',
    n==='Unknown'?'A new charge could bill the guest twice for $'+fmt(2*amount)+' in total.':'The outcome is known in this run.',
    'Resolve the original operation. '+next+'.',
    n==='Unknown'?'Reconcile the $'+fmt(amount)+' charge by its original key before confirming.':n==='Paid'?'Record the $'+fmt(amount)+' payment and confirm the room exactly once.':'Release the room after the $'+fmt(amount)+' charge was declined.'][i];
})
};
