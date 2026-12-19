import {scenario as S,blue,green,red,ink,grey,fmt} from './drawing.js';

export const deeperviews={
  'value-key':S('New nickname',['Noor','Nia','Mia'],({rect,text,line,wire,move,circle},n,i,f)=>{
    const name=i<2?'Nia':n;
    const key=f?'17':name;
    const taken=name==='Mia'&&!f;
    const miss=!f&&name==='Noor';
    const second=i===4?n:'Mia';
    const tone=taken||miss?red:f?green:blue;
    text(180,20,f?'Directory keyed by member ID':'Directory keyed by nickname',ink,14);
    rect(8,48,117,90,'#fff',blue);
    circle(32,70,8,blue);
    rect(19,81,26,9,blue,'none',4);
    text(83,78,'ID 17',blue);
    move(text(66,119,name,ink,18),0,-8);
    rect(196,35,155,115,'#fff','#c7d4e3');
    text(238,54,'Key',grey,12);
    text(313,54,'Points',grey,12);
    line(197,61,350,61,'#dce4ef');
    for(const [row,k,p] of [[0,f?'17':'Nia',40],[1,f?'18':'Mia',0]]){
      const y=82+row*43;
      if(key===k)rect(200,y-17,147,34,tone===red?'#fff0e6':'#e9f5f4','none',5);
      text(238,y+5,k,key===k?tone:grey);
      text(313,y+5,p,key===k?tone:grey);
    }
    if(i)wire(125,93,195,miss?104:taken?125:82,tone,miss);
    text(180,179,i===0?'Starting balance · 40':i===1?'Requested name · '+n:i===3?'Use stable ID 17':f?'17 = '+name+'    ·    18 = '+second:miss?'No record for Noor':taken?'Mia belongs to member 18':'Lookup found 40 points',tone,13);
    return i<2?'Nia starts with 40 points under member ID 17.':miss?'The name changed but the directory still uses Nia.':taken?'The lookup shows someone else’s zero balance.':f?'Member 17 keeps 40 points even when names match.':'Keeping the name unchanged hides the lookup bug.';
  }),

  'defensive-copy':S('Cart quantity after approval',[0,1,4,2],({text,rect,move,line,wire},n,i,f)=>{
    const qty=i<2?2:n, billed=f?2:qty;
    const drift=billed!==2,c=drift?red:f?green:blue;
    text(76,27,'Live cart',blue);
    line(12,49,23,49,ink);line(23,49,36,117,ink);line(36,117,130,117,ink);
    line(130,117,141,65,ink);line(27,65,141,65,ink);
    for(let j=0;j<4;j++){
      const active=j<qty;
      const pen=rect(43+23*j,75,13,32,active?blue:'#e1e8f0','none',4);
      if(active)move(pen,0,-20);
    }
    text(84,142,qty+' × 300¢',ink);
    wire(148,90,203,90,c,f);
    rect(208,13,140,149,'#fff',c,4);
    text(278,37,'Invoice',ink);
    line(218,47,338,47,grey,true);
    text(278,69,billed+' pens',c,14);
    text(278,91,'300¢ each',grey,13);
    line(218,105,338,105,grey,true);
    move(text(278,137,fmt(billed*300)+'¢',c,21),0,-9);
    text(180,186,i===0?'Approve 2, then set quantity to '+n:i===2?'Check quantity · '+billed+' billed':i===3?'Copy quantity and price':f?'Immutable invoice lines':'One shared line dictionary',c,13);
    return i<2?'The approved total is 600¢. Predict the bill after changing the quantity to '+n+'.':drift?'The receipt changed by '+fmt((n-2)*300)+'¢ without approval.':f?'The invoice keeps its own two pens and 600¢ total.':'No change in quantity. Try zero to expose the shared line.';
  }),

  ports:S('CLI input in grams',[2000,1000,3000],({card,text,wire,rect,move},n,i,f)=>{
    const kg=n/1000,rate=i===4?150:125;
    const bad=i===2;
    text(180,20,'Rate · '+rate+'¢ per started kilogram',ink,13);
    for(const [row,client,input,raw] of [[0,'Web',kg+' kg',kg],[1,'CLI',fmt(n)+' g',n]]){
      const y=64+row*76;
      const pending=row===1&&i===0,danger=row===1&&bad;
      const c=pending?grey:danger?red:f?green:blue;
      card(53,y,client,input,pending?grey:blue,89);
      if(!pending)wire(98,y,131,y,c);
      rect(133,y-20,91,40,'#fff',c);
      text(178,y+5,pending?'–':f?fmt(n)+' g':fmt(raw)+' kg',c,13);
      const priced=!pending&&(!row||i>=2);
      if(priced)wire(224,y,254,y,c);
      move(text(303,y+5,priced?fmt((f?kg:raw)*rate)+'¢':'…',c,14),-8,0);
    }
    text(180,188,f?'Both adapters send grams':'The service assumes kilograms',f?green:grey,13);
    return i===0?'The browser expects '+fmt(kg*rate)+'¢ for this parcel.':i===1?'The CLI passes '+fmt(n)+' into a function expecting kg.':bad?'A thousandfold overcharge hides inside a valid number.':'Both clients now pay '+fmt(kg*rate)+'¢ at '+rate+'¢ per kg.';
  }),

  'unit-work':S('Dispatch quantity',[2,1,3,4],({text,rect,line,move,wire,card},n,i,f)=>{
    const short=n>3,fail=!short&&i===2,rollback=!short&&i===3;
    const shipped=!short&&i===4?n:0,remaining=3-(!short&&(i===1||fail)?n:shipped);
    const c=fail||short?red:f?green:blue;
    text(80,23,'Available stock',ink,13);
    text(285,23,'Dispatch log',ink,13);
    text(180,45,short?['Order','Check','Reject','Recheck','Verify'][i]+' · '+n:'Ship '+n,c,13);
    for(let j=0;j<3;j++){
      const x=15+j*45,live=j<remaining;
      const box=rect(x,60,39,42,live?'#e6efff':'#f2f5f9',live?blue:'#d7e1ec',3);
      if(live)move(box,rollback&&j>=3-n?55:0,rollback?0:-6);
      if(live){line(x+19,61,x+19,75,blue);line(x+7,90,x+17,90,blue);}
    }
    line(12,107,148,107,ink,false,3);
    text(80,132,remaining+' left',fail?red:ink);
    if(!short&&i>0){
      if(rollback)wire(213,82,150,82,green);
      else wire(150,82,213,82,fail?red:c,fail);
    }
    rect(219,41,132,96,'#fff',c,5);
    line(228,67,343,67,grey,true);
    text(285,59,shipped?'1 record':'0 records',grey,12);
    move(text(285,99,short?'Rejected':shipped?n+' shipped':fail?'Failed':rollback?'Rolled back':'Empty',c,14),0,-6);
    card(180,169,'Accounted for · '+(remaining+shipped)+' / 3','',remaining+shipped===3?green:red,214);
    return short?'Four units exceed stock. Reject the whole operation.':!i?'Start with three units and an empty log.':i===1?'Stock changed before the dispatch was recorded.':fail?'The log failed. '+n+' units are unaccounted for.':rollback?'Rollback restores all three units before retrying.':'One committed dispatch. Stock plus dispatched units equals three.';
  }),

  refactor:S('Order in cents',[5000,4999,5001],({text,rect,line,circle,move,card},n,i,f)=>{
    const x=180+(n-5000)*121,cart=n>=5000?0:500,invoice=(f?n>=5000:n>5000)?0:500;
    const mismatch=cart!==invoice;
    text(180,18,'Shipping cutoff · 5,000¢',ink,14);
    line(34,52,326,52,'#d5dfe9',false,5);
    line(180,52,326,52,green,false,5);
    for(let j=0;j<3;j++){
      const p=59+121*j;
      line(p,42,p,62,grey);
      text(p,80,fmt(4999+j)+'¢',p===x?blue:grey,13);
    }
    move(circle(x,52,9,blue,'#fff'),0,-20);
    card(82,125,'Cart ≥',cart+'¢',blue,130);
    card(278,125,f?'Invoice ≥':'Invoice >',!i?'–':invoice+'¢',!i?grey:mismatch?red:green,130);
    text(180,134,!i?'?':mismatch?'≠':'=',mismatch&&i?red:green,24);
    text(180,179,i===4?'Compare at 4,999, 5,000 and 5,001':f?'One fee policy':i===2?(mismatch?'Mismatch at the boundary':'No difference away from cutoff'):'Separate fee comparisons',f?green:mismatch&&i===2?red:grey,13);
    return !i?'The expected shipping fee here is '+cart+'¢.':mismatch?'The strict invoice cutoff adds an unexpected 500¢.':f?'Both screens use the shared rule and charge '+cart+'¢.':'Both screens agree here. Try the exact cutoff.';
  }),

  'rule-chain':S('Edit request',['Outsider','Guest','Locked','Member'],({text,circle,line,wire,move,rect},n,i,f)=>{
    const denied=['Guest','Outsider','Locked'].indexOf(n);
    const bypass=n==='Outsider'&&!f;
    const stop=denied<0||bypass?3:denied;
    const last=Math.min(stop,i<2?i:3);
    const saved=last===3;
    const names=['Sign in','Member','Editable','Save'];
    text(180,16,['Identity','Membership','Original chain','Short circuit','Verify'][i]+' · '+n,grey,13);
    for(let j=0;j<4;j++){
      const x=40+93*j,bad=j===denied||j===3&&bypass,c=j>last?grey:bad?red:j===3?green:blue;
      if(j<3){
        if(j<last)wire(x+24,84,x+69,84,j===denied?red:blue);
        else line(x+24,84,x+69,84,grey,true);
      }
      text(x,40,names[j],ink,13);
      circle(x,84,23,j>last?'#eff3f8':'#fff',c);
      move(text(x,91,j>last?'·':bad&&j<3?'×':j===3?'1':'✓',c,21),0,-8);
      text(x,131,j>last?'Skipped':bad&&j<3?'Deny':j===3?'Write':'Pass',c,12);
    }
    const c=saved&&bypass?red:green;
    rect(59,149,242,35,'#fff',c,6);
    text(180,172,'Document writes · '+Number(saved),c,14);
    return i===0?'Check identity before testing membership.':i===1&&denied===1?'A warning alone leaves the write path open.':saved&&bypass?'The missing return lets an outsider save.':saved?'Every required check passed. Save once.':denied>=0&&last===denied?'Stop at '+names[denied]+'. The document stays unchanged.':'Continue to the next required check.';
  }),

  'state-tests':S('After undo',['Add C','Add D','No edit'],({card,text,wire,line,rect,move},n,i,f)=>{
    const edited=n!=='No edit',next=edited?'A'+n.at(-1):'A';
    const branch=edited&&i>=2,stale=branch&&!f,pruned=branch&&f;
    const afterRedo=i===2||i===4;
    const current=i===0?'AB':i===1?'A':afterRedo&&!pruned?'AB':next;
    text(180,19,'After undo · '+n,ink,14);
    card(59,95,'After undo','A',blue,88);
    if(pruned)line(103,88,163,56,grey,true);
    else wire(103,88,163,56,stale?red:blue);
    card(213,55,pruned?'Discarded':'Old branch','AB',pruned?grey:stale?red:blue,100);
    if(pruned)line(185,69,241,69,red,false,2);
    if(branch){
      wire(103,100,163,137,green);
      card(213,138,'New edit',next,green,100);
    }
    if(current==='AB')wire(263,55,307,88,stale?red:blue);
    if(current===next&&branch)wire(263,138,307,117,green);
    const c=stale?red:f?green:blue;
    rect(292,88,60,29,'#fff',c,5);
    move(text(322,108,current,c,16),0,6);
    text(322,135,'Text',grey,12);
    text(180,188,['Type A and B','Undo B',n+' → redo',edited?'Clear redo after a fresh edit':'Keep redo without a new edit','Redo → '+current][i],c,13);
    return i===0?'AB is visible. Undo returns to A.':i===1?'AB is available for redo.':!edited?'Without a new edit, redo can still restore AB.':stale?'Redo replaces '+next+' with the stale AB branch.':i===3?'A fresh edit clears the old redo entry.':'Redo does nothing. '+next+' stays visible.';
  }),

  'cancel-task':S('Cancel preview',['After chunk 1','Before start','After publish'],({text,rect,circle,line,move,wire},n,i,f)=>{
    const early=n==='Before start',late=n==='After publish';
    const progress=early||i===0?0:i===1||i===3?1:late?2:1;
    const draft=f&&i===3?progress:0;
    const live=f?(late&&i===4?2:0):progress;
    function picture(x,state,old){
      rect(x,48,136,91,'#fff',old?grey:state===2?green:blue,6);
      if(old){
        rect(x+5,53,126,81,'#e9eef4','none',3);
        text(x+68,100,'Old image',grey,14);
        return;
      }
      if(!state){text(x+68,100,'Empty',grey,14);return;}
      move(rect(x+5,53,126,38,'#cde6ff','none',3),0,-10);
      circle(x+103,70,11,'#e99c40');
      if(state===2){
        move(rect(x+5,96,126,38,'#ccebdc','none',3),0,10);
        line(x+12,127,x+75,104,green,false,5);
        line(x+75,104,x+124,127,green,false,5);
      }else text(x+68,120,'Missing half',red,13);
    }
    text(79,28,'Private draft',ink,14);text(281,28,'Published',ink,14);
    picture(11,draft,false);picture(213,live,!live);
    if(f&&live===2)wire(148,93,212,93,green);
    else if(f&&draft)line(148,93,212,93,grey,true);
    else if(!f&&progress)wire(148,93,212,93,live===1?red:green);
    const c=live===1?red:f||live===2?green:grey;
    const stopped=['Cancel before work','Check cancellation first','No partial writes','Skip draft creation','Original preview preserved'];
    if(early){
      if(i>0)wire(148,93,212,93,grey,true);
      if(i===4)line(222,143,340,143,green,false,3);
    }
    text(180,172,early?stopped[i]:!i?'Cancel · '+n:i===1?'Write the first chunk':draft?'Awaiting chunk 2':live===2?(f?'Complete draft published':'Both chunks written directly'):live===1?'Partial image on display':'Draft cleared · old image kept',c,13);
    return early?'No task started. The old preview is untouched.':!i?'Readers must always see a complete image.':draft?'Only the private draft contains partial data.':live===2?'Canceling after publication keeps the complete new image.':live===1?'Readers can already see a half-written preview.':'Cancellation clears the draft and preserves the last complete preview.';
  })
};
