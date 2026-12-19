import {scenario as S,blue,green,red,ink,grey,fmt} from './drawing.js';

export const objectviews={
identity:S('Add to',['Morning','Evening','Both'],({card,wire,text},n,i,f)=>{
  const count=n==='Both'?2:1;
  for(const [x,name] of [[90,'Morning'],[270,'Evening']]){
    const add=n===name||count===2;
    card(x,39,name,!i?'New object':i===2?'Reads '+count:add?'Add song':'Read only',add?blue:grey,132);
    wire(x,65,f?x:180,111,f?green:i===2?red:blue);
    if(f)card(x,138,'Own list',i===4&&add?'♫ Sunrise':'Empty',green,132);
  }
  if(!f)card(180,138,'Class list',!i?'Empty':count===2?'2 tracks':'1 track',i===2?red:blue,150);
  text(180,186,!i?'Target · '+n:['','Append to shared storage','Both names resolve to one list','Allocate in __init__','Inspect each list'][i],ink,13);
  return f?'Each append stays with the receiving object.':i===2?'Both playlists see every append.':'Both objects point at the same list.';
}),
encapsulation:S('Debit in credits',[40,15,30,-5],({gauge,text,wire,card},n,i,f)=>{
  const invalid=n<=0||n>30,reject=f&&invalid,posted=i===2||i===4&&!invalid;
  const v=posted?30-n:30,c=f?green:posted&&invalid?red:blue;
  text(180,21,['Available before debit','Write without checking','New balance','Validate before writing','Check balance and history'][i],c);
  card(67,91,f?'debit()':'Requested',n,blue);
  if(i)wire(116,91,196,91,reject?red:c,reject);
  gauge(259,91,53,v,Math.max(30,v),v,c);
  text(180,177,i===4?'History · '+(reject?'empty':n+' debited'):i===3?'0 < amount ≤ 30':i===1?'Calculate 30 − ('+n+')':'Wallet balance',ink,13);
  return !i?'Start with 30 credits.':reject?'Rejected before mutation. Balance stays 30.':!posted?'If accepted, this debit leaves '+(30-n)+' credits.':'30 − ('+n+') = '+v+(n<0?' · a negative debit adds money!':v<0?' · overdrawn':' credits left');
}),
composition:S('Fare policies',[3,1,5],({rect,move,text,card,wire},n,i,f)=>{
  if(f){
    wire(115,95,219,48,green);wire(115,95,219,147,green);
    card(66,95,'Taxi','uses',blue);card(276,48,'Fare rules',n,green,114);
    card(276,147,'Battery',i===3?'Standard':'Long range',i===3?blue:green,114);
    text(92,179,'4 power options',grey,12);
    return i===3?'Choose a fare policy independently.':'Swapping the battery leaves all '+n+' fare rules unchanged.';
  }
  text(180,22,['Choose a fare and a battery','One class per combination','Four batteries for every fare'][i]);
  for(let a=0;a<n;a++)for(let b=0;b<4;b++){
    const active=i===2||i===1&&a+b===0,x=180-27*n+a*54,y=38+b*37;
    move(rect(x,y,47,29,active?[blue,green,'#9965ac',red][b]:'#edf2f8','none',5));
    text(x+23,y+19,(a+1)+'·'+(b+1),active?'white':grey,12);
  }
  return i===1?'The first subclass binds one fare to one power source.':n+' fares × 4 power sources = '+n*4+' possible subclasses.';
}),
contracts:S('Voucher credit',[300,500,700],({bar,card,text},n,i,f)=>{
  const ok=n>=500,paid=i<2?0:f&&!ok?0:Math.min(n,500);
  bar(25,'Due',500,700,'500¢');
  bar(61,'Voucher',n,700,n+'¢',ok?green:blue);
  bar(97,'Collected',i===1?500:paid,700,(i===1?500:paid)+'¢',i===2&&!ok?red:green);
  text(180,133,['Contract · full amount or decline','Control · card payment','First voucher implementation','Reject partial payment','Voucher left · '+(n-paid)+'¢'][i],grey,13);
  card(180,163,!i?'Waiting':i===1?'Card approved':ok?'Paid in full':f?'Decline':'False success','',!i?blue:ok||f||i===1?green:red,205);
  return !i?'Payment succeeds only for 500¢.':i===1?'A separate card test pays all 500¢.':ok?'The voucher covers the full amount.':f?'Decline without spending the voucher.':'A shortfall of '+(500-n)+'¢ cannot count as success.';
}),
solid:S('Delivery channels',[2,1,3],({wire,card,text},n,i,f)=>{
  card(56,82,'Checkout',!i?'Order':f?'send()':'builds',blue);
  if(f){wire(105,82,132,82);card(174,82,'Sender','',green,82);}
  for(let j=0;j<n;j++){
    const y=82+54*(j-(n-1)/2),active=i===4||i===2||i===1&&!j;
    const color=!active?grey:f?green:j?red:blue;
    if(active)wire(f?215:105,82,248,y,color);
    card(296,y,['SMS','Email','Push'][j],'',color,94);
  }
  text(180,182,['Requested channels · '+n,'Checkout constructs SMS','Direct dependencies · '+n,'Inject one interface','Same send() contract · '+n+' tested'][i],ink,13);
  return f?'The checkout depends on one operation.':!i?'Payment should finish independently of receipt delivery.':'Each concrete channel can change the checkout.';
}),
strategy:S('Bikes',[2,1,5],({card,wire,bar},n,i,f)=>{
  const a=(f?12:10)*n,b=12*n;
  card(180,30,['Saturday rental','Use weekday rate','Two competing rates','Factory · weekend × 12','Shared rate × 12'][i],'',blue,182);
  const cart=i>0&&i!==3,pay=i===2||i===4;
  if(cart||f)wire(147,48,73,75,f?green:blue);
  if(pay||f)wire(213,48,288,75,f?green:red);
  card(73,93,'Cart × '+n,'',blue,122);card(288,93,'Pay × '+n,'',blue,122);
  bar(136,'Cart',cart?a:0,b,cart?a:'–',f?green:blue);bar(173,'Checkout',pay?b:0,b,pay?b:'–',f?green:red);
  return ['Price the same rental on both screens.','The cart quotes '+a+' using a weekday price.','The weekday quote undercharges by '+(b-a)+'.','Pass one weekend rule to both screens.','Both quote '+b+' on Saturday and '+(n*10)+' on Monday.'][i];
}),
adapter:S('Weight in kg',[2,1,7],({card,wire,text,bar},n,i,f)=>{
  const grams=n*(f?1000:1),sent=i>=2;
  text(180,20,['Carrier expects grams','Forward raw number','Read the quote','Translate at the boundary','Timing decorator · result preserved'][i],ink,13);
  card(57,66,'Shop',n+' kg');if(i)wire(106,66,130,66);
  card(180,66,f?'Adapter':'Pass through',f?'× 1,000':'× 1',f?green:i?red:grey,100);
  if(sent)wire(230,66,254,66,f?green:red);
  card(303,66,'Carrier',sent?grams+' g':'–',!sent?grey:f?green:red,97);
  bar(130,'Expected',1000*n,1000*n,fmt(n*1000)+' g');bar(166,'Sent',sent?grams:0,1000*n,sent?fmt(grams)+' g':'–',f?green:red);
  return f?'Convert once. A timer can wrap this call safely.':sent?'The carrier interprets the same number as grams.':'Check the unit before passing the value.';
}),
observer:S('Payment callbacks',[2,1,4],({dots,card,wire,text},n,i,f)=>{
  const count=[0,1,n,0,1][i];
  dots(18,i<2?1:n,4);card(180,65,'Order',['Pending','Forward first','Forward all','One paid event','Paid once'][i],blue,146);
  for(const [x,name] of [[84,'Emails'],[276,'Stats events']]){
    if(count)wire(180,91,x,121,count>1?red:f?green:blue);
    card(x,148,name,count,count>1?red:count?green:grey,131);
  }
  text(180,189,f?(n-1)+' duplicate callbacks suppressed':n+' callbacks in this run',grey,12);
  return !i?'One payment can generate multiple callbacks.':i===3?'Publish one event only on the first transition to paid.':count>1?'One payment caused '+count+' notifications per listener.':'One notification reaches each listener.';
}),
builder:S('Export format',['CSV','PDF'],({card,wire,text},n,i,f)=>{
  const page=i>0&&!(i===4&&n==='CSV'),invalid=page&&n==='CSV';
  card(85,38,'Format',n);card(275,38,'Page size',page?'A4':'None');
  wire(85,64,150,102);if(page)wire(275,64,210,102);
  const label=['Draft','Editing',invalid?'Bad layout':'Layout fits',invalid?'Build rejected':'Build accepted',n+' ready'][i];
  card(180,120,label,'',invalid&&i>1?red:f?green:blue,172);
  text(180,174,['Choose the output','Expose settings while editing','Exporter reads options','Validate the complete snapshot','Return a frozen export'][i],grey,13);
  return invalid?'CSV has no pages. Clear the page size.':i===4?n+' now has a valid, independent configuration.':'The selected options are compatible so far.';
}),
prototype:S('Edit the copy',['Rename','Append','Clear'],({card,wire,cells,text},n,i,f)=>{
  const arr={Rename:['Map'],Append:['Base','Map'],Clear:['∅']}[n],leaked=i===2;
  card(85,30,'Template','',blue,132);card(275,30,!i?'New copy?':'Clone','',!i?grey:f?green:blue,132);
  wire(85,47,85,104);if(i)wire(275,47,f?275:85,104,f?green:leaked?red:blue);
  cells(121,leaked?arr:['Base'],0,leaked?red:blue,15,140);
  if(f)cells(121,i===4?arr:['Base'],0,green,205,140);
  text(180,174,['Original layers','One list shared by both',n+' changes both','Separate owned lists',n+' affects only the clone'][i],ink,13);
  return !i?'Prepare to '+n.toLowerCase()+' in a duplicate.':f?'Original still has Base. Only the clone can change its copy.':'A shallow copy shares the editable layer list.';
}),
facade:S('Client',['Importer','Website'],({card,wire,text},n,i,f)=>{
  const bypass=n==='Importer'&&!f,valid=i===4,saved=valid||bypass&&i===2;
  card(62,40,n,'',blue,115);
  card(182,100,f?'Publisher':'Validate','',!i||bypass?grey:green,105);
  card(294,155,saved?'Published':'Store','',valid?green:saved?red:grey,108);
  if(bypass&&i)wire(120,40,294,137,i===2?red:blue);
  if(!bypass&&i){
    wire(62,57,150,83);
    if(i>1)wire(234,100,294,137,valid?green:red,!valid);
  }
  text(86,158,valid?'Title = “Map”':'Title = “”',ink,14);
  text(86,180,'Writes · '+Number(saved),saved&&!valid?red:green,13);
  return !i?'Try to publish a blank draft.':valid?'A valid draft passes the facade and is stored once.':bypass?'The importer bypasses validation. A blank title can reach storage.':'The empty title is rejected before storage.';
}),
undo:S('Delete which red?',['Second','First'],({cells,text,wire,card},n,i,f)=>{
  const at=n==='Second'?4:0,original=[...'red red'].map(c=>c===' '?'·':c);
  const remaining=original.filter((c,j)=>j<at||j>=at+3);
  for(let j=0;j<7;j++)text(16+(j+.5)*328/7,19,j,grey,12);
  cells(44,original,j=>j>=at&&j<at+3,red);
  if(i)wire(180,61,180,90);
  card(180,108,['Select “red” at '+at,'History stores “delete”','Undo lacks text and offset','Save “red” at '+at,'Insert at '+at][i],'',f?green:i===2?red:blue,224);
  cells(161,!i||i===4?original:remaining,j=>i===4&&j>=at&&j<at+3,green);
  return f?'Insert at offset '+at+' to restore exactly.':!i?'The dot marks one space character.':'The verb alone loses the characters and their offset.';
}),
uml:S('Distinct tags',[2,0,1,3],({wire,card,text},n,i,f)=>{
  card(61,92,'Author','1');wire(110,92,132,92);
  card(181,92,'Article','0..*');
  text(295,20,!i?'Tags?':f?'0..*':'Exactly 1',grey,12);
  const total=!i?0:i===1?1:n;
  for(let k=0;k<total;k++){
    const y=50+51*k,c=f?green:k?red:blue;
    wire(230,92,252,y,c,!f&&k>0);
    card(302,y,i===1?'Required':['History','Science','Art'][k],'',c,94);
  }
  if(!total&&i)card(302,92,'No tags','',f?green:red,94);
  text(116,177,['One author · many articles','One mandatory field',n+' requested','Use a set of tags','Repeated tags collapse'][i],ink,13);
  return !i?'An author may have zero or more articles.':i===1?'Try storing one string per article.':f?'The set contains '+n+' distinct tags.':n===1?'One tag fits the original field.':'Exactly one required tag cannot represent this article.';
}),
lifecycle:S('Next scan',['Delivered','Shipped'],({wire,card,text},n,i,f)=>{
  const skip=n==='Delivered',done=i===4;
  const shipped=done||!skip&&i>0,delivered=done||skip&&i>0&&!f;
  card(66,42,'Packed','',!i||f&&skip&&!done?blue:grey);
  card(290,42,'Shipped','',shipped?green:grey);
  card(180,126,'Delivered','',done?green:delivered?red:grey,119);
  if(shipped)wire(115,42,240,42,green);
  if(done)wire(290,59,218,108,green);
  if(skip&&i&&!done)wire(66,59,142,108,i===1?blue:red,f);
  text(180,177,['Incoming scan · '+n,'Set one flag',delivered?'Delivered before shipping':'The scan order is valid','Guard the next transition','History · packed → shipped → delivered'][i],i===2&&delivered?red:ink,13);
  return !i?'Only a shipping scan is valid from packed.':done?'A valid replay delivers once. A repeat scan adds no event.':skip?(f?'Packed → delivered is blocked.':'Delivery was recorded before shipping.'):'Shipping is a legal transition.';
}),
fake:S('Shared database',['Book 8 exists','Empty'],({card,wire,text},n,i,f)=>{
  const exists=n==='Book 8 exists'&&i>=2;
  card(62,90,'Test','find(8)');
  card(285,43,i===4?'Real fixture':'Real store',exists?'Book 8':'Empty',i===4?green:exists&&i===2?red:grey,124);
  if(f)card(285,145,i===4?'Fake fixture':'Test fake',i===4&&exists?'Book 8':'Empty',green,124);
  if(i)wire(111,90,222,f?145:43,f?green:blue);
  if(i===4)wire(111,90,222,43,green);
  text(98,174,['Expect missing','Test passes',exists?'Unexpected book':'Still missing','Use isolated data','Check matching fixtures'][i],exists&&i===2?red:ink,13);
  return !i?'Test the missing book before trying to borrow it.':i===4?'Both test stores return '+(exists?'the same book.':'missing for code 8.'):exists&&!f?'Shared data changed the missing-book test.':'The test returns missing'+(f?' regardless of shared state.':'.');
}),
clock:S('Clock second',[60,59,61],({line,text,circle,move,card},n,i,f)=>{
  line(38,98,322,98);line(180,48,180,114,red,true);
  text(180,29,'Expires at 60 · accept earlier',red);
  for(let t=58;t<=62;t++){
    const x=180+(t-60)*63;
    text(x,124,t,grey);circle(x,98,3,grey);
    if(i===4&&t>=59&&t<=61)text(x,78,t<60?'Yes':'No',t<60?green:red,12);
  }
  const when=n+(i===2?1:0),x=180+(when-60)*63;
  if(i===2)line(x-63,98,x,98,red,false,3);
  move(circle(x,98,9,when<60?green:red),i===2?-63:0,-8);
  card(180,163,['Target · '+n+' s','Sleep until '+n+' s','Scheduler adds 1 s','Inject second '+n,'Check 59, 60 and 61'][i],'',f?green:blue,190);
  return i<2?'The test intends to check exactly '+n+' s.':'Checked at '+when+' s. '+(when<60?'Accept.':'Reject at or after expiry.');
}),
counter:S('Start count',[0,5,99],({card,wire,text},n,i,f)=>{
  const result=n+[0,0,1,1,2][i],wait=!i||i===3;
  card(65,36,'A computes',n+' + 1');
  card(295,36,wait?'Worker B':'B computes',!i?'Idle':i===3?'Blocked':(n+Number(f))+' + 1',wait?grey:blue);
  if(i<2){
    wire(150,124,65,63);
    if(i===1)wire(210,124,295,63);
  }else{
    wire(65,63,150,124,f?green:blue);
    wire(295,63,210,124,i===4?green:red,i===3);
  }
  card(180,150,'Stored count',result,i===2?red:f?green:blue,140);
  text(180,96,['Read A','Read B','Same write','Locked','In order'][i],ink,12);
  return ['A reads '+n+' before writing.','B reads the same '+n+'.','Both write '+(n+1)+'. One increment disappears.','A locks the full increment. B must wait.','B reads '+(n+1)+' and writes '+(n+2)+'.'][i];
}),
'lock-order':S('Transfers',['A→B + B→A','Both A→B'],({wire,card,text,line},n,i,f)=>{
  const opposite=n.includes('B→A'),cycle=!f&&opposite,blocked=cycle&&i===2;
  card(65,36,'Task 1',i===4?'Done':'A → B');
  card(295,36,'Task 2',i===4?'Done':opposite?'B → A':'A → B');
  card(65,141,'Lock A',i===4?'Free':'Task 1',i===4?green:blue);
  card(295,141,'Lock B',cycle&&i?'Task 2':i===3||i===2&&!cycle?'Task 1':'Free',blocked?red:i===4?green:blue);
  if(i<4)wire(65,62,65,115);
  if(cycle&&i)wire(295,62,295,115,blocked?red:blue);
  if(blocked){
    // Mark waiting requests at different positions so the arrows stay legible.
    line(114,48,245,125,red,true);
    line(246,48,115,125,red,true);
    text(139,66,'×',red,20);text(221,66,'×',red,20);
  }else if(!cycle&&i&&i<4){
    if(i>=2)wire(114,48,245,125,green);
    line(246,48,115,125,red,true);
    text(221,66,'×',red,20);
  }
  text(180,188,['Task 1 acquires A',cycle?'Task 2 acquires B':'Task 2 waits for A',blocked?'Circular wait':'No cycle · task 1 can finish','Acquire A before B','Both transfers finished'][i],blocked?red:f?green:ink,13);
  return blocked?'Each task waits for the lock the other already owns.':i===4?'Both released A and B. No locks remain held.':cycle?'Opposite acquisition orders can form a cycle.':'Both need A first. One can wait without holding B.';
}),
mailbox:S('Arrivals / second',[6,3,10],({dots,text,bar},n,i,f)=>{
  const backlog=Math.max(0,n-4)*60,capped=Math.min(8,backlog);
  const q=[2,1,backlog,capped,0][i],duration=i===4?capped:0;
  const arrivals=[2,2,60*n,60*n,60*n+3*duration][i];
  const processed=[0,1,60*Math.min(n,4),60*Math.min(n,4),60*Math.min(n,4)+4*duration][i];
  text(180,24,['First two arrivals','Worker takes one photo','60 seconds · '+n+'/s in, 4/s out','Replay · cap at eight','Drain · 3/s in, 4/s out'][i]);
  bar(58,'Arrivals',arrivals,Math.max(2,arrivals),arrivals);
  bar(95,'Processed',processed,Math.max(2,arrivals),processed,green);
  dots(138,Math.min(q,8),8,q>8?red:blue);
  text(180,178,q+' waiting'+(q>8?' · first 8 shown':f?' · '+(backlog-capped)+' deferred':''),q>8?red:green,14);
  return !i?'The first two photos enter the queue.':i===1?'The worker takes the oldest item, leaving one.':i===2?'Each second adds '+Math.max(0,n-4)+' waiting photos.':i===3?(backlog-q)+' requests must wait upstream or retry.':capped?'With retries paused the queue empties after '+duration+' seconds.':'The worker already keeps up at this arrival rate.';
}),
permits:S('Failed jobs',[1,0,3],({text,rect,circle,move,dots},n,i,f)=>{
  const active=i===1||i===4,lost=i===2?n:0;
  text(180,21,['Ten reports request access','Three active · seven waiting','First three jobs exit','Return permits in finally','Three more reports start'][i],ink,14);
  dots(51,!i?10:i===4?4:7,10,blue);
  for(let j=0;j<3;j++){
    const x=80+100*j,c=j<lost?red:active?blue:green;
    rect(x-34,85,68,60);
    move(circle(x,115,18,c),0,active?-42:15);
    text(x,120,j<lost?'×':active?'J'+(j+(i===4?4:1)):'✓','white',14);
    text(x,169,j<lost?'Lost':active?'In use':'Free',ink,13);
  }
  return !i?'Ten requests compete for three connections.':active?'Three queries run at a time. Other jobs must wait.':i===2?n+' failed jobs leak '+lost+' permits. '+(3-lost)+' remain.':'All three permits are available again, including after failures.';
}),
parking:S('Free spots',[1,2,0],({rect,text,card,wire},n,i,f)=>{
  const conflict=i===2&&n>0,west=i===2||i===4;
  for(let j=0;j<2;j++){
    const x=79+j*202,place=f?j:0;
    const active=j?west:i>0,open=n>place;
    card(x,31,j?'West gate':'East gate',!i?'Arrive':!active?i===3?'Wait':'Idle':!open?'Full':(i===1?'Read ':'Claim ')+'P'+(7+place),active?open&&!conflict?blue:red:grey,121);
    if(active&&open)wire(x,58,115+130*place,98,conflict?red:f?green:blue);
    const taken=f&&j<n&&active;
    rect(75+j*130,102,80,62,taken?'#e1f4eb':'#edf1f4');
    text(115+j*130,124,'P'+(7+j),j<n?ink:grey);
    text(115+j*130,148,j>=n?'Closed':conflict&&!j?'Clash':taken?j?'West':'East':'Free',conflict&&!j?red:taken?green:grey,13);
  }
  text(180,185,['Free spots · '+n,'East checks first','Unprotected check','East holds lock','West checks under lock'][i],f?green:ink,13);
  return !n?'No spaces. Both gates must wait.':['Two gates request compact parking.','East reads P7 before recording its claim.','Both gates claim P7 from the same snapshot.','East claims P7 before releasing the lock.',n===2?'West gets P8. Every claim is unique.':'West sees P7 taken and reports full.'][i];
}),
vending:S('Motor reports',['Jammed','Delivered','Unknown'],({card,rect,text,move},n,i,f)=>{
  const jam=n==='Jammed',ok=n==='Delivered',done=i===2||i===4,drop=ok&&done;
  rect(124,11,112,156,'#e8f0ff',blue);
  for(let x=145;x<=215;x+=35){
    if(x===180&&drop)continue;
    rect(x-9,27,18,53,x===180&&i?i===3?green:red:blue,'none',5);
  }
  text(180,101,done?n:!i?'Price 3':i===3?'Reserved':'Dispensing',ink,13);
  rect(140,112,80,36,ink,'none');
  if(drop)move(rect(169,114,21,31,green,'none',5),0,-67);
  if(done&&!ok&&!jam)text(180,136,'?','white',16);
  card(57,88,'Inserted',5);
  card(302,88,'Return',!done?'–':ok?2:f?jam?5:'Hold':0,!done?grey:ok||f?green:red);
  text(180,188,['Credit 5','Credit spent early',ok?'Drink delivered':'Payment at risk','Credit pending',ok?'Sale complete':jam?'Refund complete':'Verify delivery'][i],ink,13);
  return !i?'Wait for a selection. Five credits are available.':i===1?'Credit is spent before the sensor responds.':i===3?'Reserve inventory while keeping the credit pending.':!f&&!ok?'Charging before confirmation risks lost credit.':ok?'One drink plus 2 change.':jam?'Refund 5 on a confirmed jam.':'Keep credit pending while delivery is uncertain.';
}),
elevator:S('First destination',[8,6,9],({line,text,move,rect,circle},n,i,f)=>{
  const route=f?[2,4,n,1]:[2,n,4,1],Y=a=>173-a*16;
  for(let j=1;j<=9;j++){line(43,Y(j),333,Y(j),'#d6e3ef');text(24,Y(j)+5,j,grey,12);}
  const at=[0,1,2,1,3][i];
  for(let j=1;j<4;j++){
    const active=j<=at;
    line(77*j-22,Y(route[j-1]),77*j+55,Y(route[j]),active?f?green:blue:grey,!active,active?3:1.5);
  }
  if(i===2)circle(55+77*2/(n-2),Y(4),5,red);
  move(rect(44+77*at,Y(route[at])-10,22,20,ink,'none',4),at?-77:0,at?Y(route[at-1])-Y(route[at]):0);
  if(i===4)line(286,Y(1)-8,286,Y(1)+8,'white');
  text(180,186,'Stops   '+route.join(' → '));
  return !i?'The car starts on floor 2.':i===1?'The earliest request sends the car to floor '+n+'.':i===2?'Floor 4 waits for '+(n-2+n-4)+' floors of travel.':i===3?'Stop at floor 4 after traveling two floors.':'Finish the upward trip, reverse and stop at 1 before opening.';
}),
expenses:S('Total cents',[1000,999,1001],({card,wire,text},n,i,f)=>{
  const r=n%3,base=Math.floor(n/3),shares=[0,1,2].map(j=>base+Number(f&&j<r));
  card(180,30,(i===4?'Paid by Jo · ':'Bill · ')+n+'¢','',blue,165);
  for(let j=0;j<3;j++){
    const x=60+120*j,balance=j?-shares[j]:n-shares[j];
    if(i)wire(180,47,x,93,f?green:blue);
    card(x,122,['Jo','Lee','Sam'][j],!i?'–':i===4?(j?'':'+')+balance:shares[j],f&&j<r?green:blue);
  }
  text(180,181,['Split between three friends','First split · '+base+'¢ each','Unallocated · '+r+'¢','Shares total · '+n+'¢','Balances sum to zero'][i],i===2&&r?red:f?green:ink);
  return !i?'Work in cents to avoid fractional shares.':i===4?'Jo is owed '+(n-shares[0])+'¢. Lee and Sam owe the other side.':!r?'The bill divides exactly.':f?'Use the agreed order for the '+r+' extra cents.':'Integer division leaves '+r+' cents unassigned.';
}),
four:S('Tokens in column',[6,3,5],({rect,circle,move,text,line},n,i,f)=>{
  const legal=n<6,dropped=legal&&(i===1||i===2||i===4);
  rect(58,3,244,164,'#e5edfc','#cddef9');
  rect(132,6,30,161,!legal&&i===2?'#ffdac5':f?'#d7f3e7':'#c7d8f8','none',7);
  for(let x=0;x<7;x++)for(let y=0;y<6;y++){
    const active=x===2&&y<n;
    circle(81+33*x,151-y*26,10,active?(y%2?blue:red):'#fff');
  }
  if(dropped){
    const y=151-n*26;
    move(circle(147,y,10,green),0,-(y-11));
    if(i===4)for(const [dx,dy] of [[25,0],[0,16],[22,16],[22,-16]])line(147-dx,y-dy,147+dx,y+dy,green,false,1.8);
  }else if(!legal&&i===2)text(147,28,'×','white',16);
  text(180,189,['Choose column 2',legal?'Append piece':'No space',legal?'Turn advances':'Full · turn lost','Validate before changing turn',legal?'Check all four axes':'Rejected · keep turn'][i],!legal&&i===2?red:f?green:ink,13);
  return !i?'Count occupied cells from the bottom.':!legal?f?'A rejected drop leaves the turn unchanged.':'The early turn change penalizes a failed move.':i===3?'The column has room. Place the token before switching turns.':'The new piece lands at row '+n+' counting from zero.';
}),
filesystem:S('Nested file size (kB)',[4,8,0],({card,wire,text,line},n,i,f)=>{
  const sum=i===4?3+n:3;
  card(180,26,'Root · '+(!i?'?':i===3?'3 + ?':sum)+' kB','',blue,144);
  if(!i)line(163,44,78,78,grey);
  else wire(78,78,163,44,blue);
  if(i===4)wire(279,78,197,44,green);
  else if(i>=2)wire(197,44,279,78,f?green:red,!f);
  else line(197,44,279,78,grey);
  card(78,96,'File · 3 kB');card(279,96,i===4?'Folder · '+n:'Folder','',f?green:grey);
  if(i===4)wire(279,144,279,114,green);
  else if(i===3)wire(279,114,279,144,green);
  else line(279,114,279,144,grey,true);
  card(279,162,'File · '+n+' kB','',f?green:grey);
  text(106,161,['Inspect tree','Sum direct files','Folder skipped','Delegate size()','Both files counted'][i],i===2?red:f?green:ink,13);
  return !i?'Predict the total size of the two files.':i===4?'Add both paths for '+sum+' kB.':i===3?'The folder asks every child for its size.':'Direct files only. The nested '+n+' kB is skipped.';
}),
logger:S('Record includes',['Private field','Code only'],({card,wire,cells},n,i,f)=>{
  const sensitive=n==='Private field',leak=i===2&&sensitive;
  cells(26,['WARN','408',sensitive?f?'Removed':'Private':'–'],sensitive?2:1,leak?red:f?green:blue);
  card(180,86,['One log record','Format console','Format twice','Allow fields once','Send approved copy'][i],'',f?green:blue,162);
  const consoleSent=i===1||i===2||i===4,fileSent=i===2||i===4;
  if(consoleSent)wire(159,103,85,127,green);
  if(fileSent)wire(201,103,275,127,leak?red:green);
  card(85,154,'Console',consoleSent?'408':'–',consoleSent?green:grey,135);
  card(275,154,'File',!fileSent?'–':leak?'408 + private':'408',!fileSent?grey:leak?red:green,135);
  return !i?'One warning must reach two outputs.':i===1?'Only the console formatter has run.':leak?'The second formatter leaked a field.':i===3?'Remove unapproved fields before any formatter runs.':'Only permitted fields reach both outputs.';
}),
inventory:S('Alert below',[5,4,7],({line,text,circle,move,rect},n,i,f)=>{
  const stock=[6,4,3,7,4],through=[1,1,2,2,4][i];
  let alerts=0;
  text(180,18,!i?'Remove two units':f?'Cross below '+n:'Any quantity below '+n,ink,13);
  line(20,163-16*n,345,163-16*n,red,true);
  stock.slice(0,through+1).forEach((v,j)=>{
    const alert=i>0&&j>0&&v<n&&(!f||stock[j-1]>=n);
    if(alert)alerts++;
    const x=38+j*70,y=163-16*v;
    if(j)line(x-70,163-16*stock[j-1],x,y,blue);
    move(circle(x,y,alert?9:5,alert?red:blue),j?-70:0,j?16*(v-stock[j-1]):0);
    rect(x-9,y-25,18,15,'#fff','none',3);
    text(x,y-13,v,ink,13);
    if(j&&i)text(x,165,alert?'Alert':'Quiet',alert?red:grey,12);
  });
  return !i?'Stock goes from six to four. Should that trigger a warning?':alerts+' alerts. '+(f?'Only a new crossing below the threshold counts.':'Every low reading triggers an alert.');
})
};
