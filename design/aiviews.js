import {scenario as S,blue,green,red,ink,grey,fmt} from './drawing.js';

// The controls change illustrative datasets. No model calls or document access.
export const aiviews = {
  baseline:S('Spam per 1,000',[10,20,50],({text,rect,move},n,i,f,target=80)=>{
    // Round to whole messages, then report the measured recall.
    const hits=f?Math.round(n*target/100):0, falseAlarms=f?2:0;
    const misses=n-hits, correct=1000-n-falseAlarms, accuracy=(correct+hits)/10;
    text(180,18,!i?'1,000 labeled messages':f?'Candidate filter':'Always predict good',ink,15);
    text(164,45,'Flagged',grey,13);
    text(287,45,'Passed',grey,13);
    const row=(y,name,flagged,passed,spam)=>{
      text(51,y+5,name,ink,13);
      [flagged,passed].forEach((v,k)=>{
        const x=164+123*k, error=spam===Boolean(k);
        const color=i<2?blue:error?red:green;
        rect(x-57,y-19,114,38,'#fff',!i?grey:color);
        move(text(x,y+6,i?v:'?',color,17),f?(k?-12:12):0,-5);
      });
    };
    row(73,'Spam · '+n,hits,misses,true);
    row(118,'Good · '+(1000-n),falseAlarms,correct,false);
    const precision=f?fmt(100*hits/(hits+falseAlarms))+'%':'–';
    text(180,171,!i?'Actual classes on the left':i===1?fmt(accuracy)+'% accurate':i===2?misses+' missed · 0% recall':
      i===3?'Precision '+precision+' · recall '+fmt(hits*100/n)+'%':misses+' missed · '+falseAlarms+' false alarms',i===2?red:f?green:blue);
    if(!i)return 'Only '+n+' messages belong to the class we want to catch.';
    if(i===1)return 'The rule earns '+fmt(accuracy)+'% accuracy without inspecting any content.';
    if(i===2)return 'All '+n+' spam messages reach the inbox.';
    return i===3?hits+' of '+(hits+falseAlarms)+' flags are correct for '+precision+' precision after rounding hits to whole messages.':
      'Review the cost of '+misses+' missed messages and '+falseAlarms+' false alarms before choosing a threshold.';
  }),

  leakage:S('Feature',['Refund','Late record','Quote'],({line,text,rect,circle,move,wire},n,i,f,delay=0)=>{
    // Prediction and ordinary record arrivals occur at midnight of the named day.
    const [event,base]=n==='Refund'?[72,72]:n==='Late record'?[0,48]:[24,24];
    const available=base+delay,late=available>24,days=['Sun','Mon','Tue','Wed','Thu','Fri'];
    const x=h=>32+h*296/120,cut=x(24);
    const when=h=>days[Math.floor(h/24)]+' '+String(h%24).padStart(2,'0')+':00';
    const color=!i?blue:f?green:late?red:blue;
    rect(9,42,cut-9,90,'#e0f6ed','none');
    rect(cut,42,351-cut,90,'#fdf0e6','none');
    line(cut,33,cut,136,red,true);
    text(47,22,'Known',green,13);
    text(222,22,'After Monday 00:00',red,13);
    line(25,79,334,79,grey);
    days.forEach((d,k)=>{circle(x(k*24),79,3,grey);text(x(k*24),121,d,ink,12);});
    if(i&&available-event>=6)wire(x(event),79,x(available),79,blue);
    circle(x(event),79,6,blue);
    text(x(event),60,'Event',ink,12);
    if(i)move(circle(x(available),79,7,color,'white'),x(event)-x(available),-7);
    if(i)text(Math.max(47,Math.min(313,x(available))),101,when(available),color,12);
    const status=['Predict on Monday','Used for training',late?'Missing in production':'Available in production',
      late?'Exclude this feature':'Keep this feature','Match training and serving'][i];
    move(text(180,168,status,color,15));
    if(!i)return 'A '+n.toLowerCase()+' occurs at '+when(event)+'. Check when it becomes available.';
    if(!late)return 'The quote was available at the prediction cutoff and can be used.';
    return f?'Exclude the '+n.toLowerCase()+' because it first became available at '+when(available)+'.':
      'The training row uses a '+n.toLowerCase()+' unavailable until '+when(available)+', after the prediction.';
  }),

  recommend:S('Library size',[1000000,5000,25000],({line,text,circle,move,rect},n,i,f,limit=200)=>{
    const shortlist=Math.min(n,limit),scored=!i?0:f?shortlist:n, ms=scored/100, late=ms>100;
    const c=late?red:f?green:blue;
    const title=['Popularity baseline','Rank the entire library',late?'Over the scoring budget':'Fits the scoring budget','Retrieve, then rank','Verify the shortlist'][i];
    text(180,18,title,c,15);
    const layers=[
      [42,11,fmt(n)+' videos'],
      [85,f?Math.max(3,11*shortlist/n):11,scored?fmt(scored)+' scored':'No model'],
      [128,3,'Show five']
    ];
    layers.forEach(([y,r,label],j)=>{
      const w=r*8;
      if(j){
        const [prevY,prevR]=layers[j-1];
        for(const side of [-1,1])line(108+side*prevR*8,prevY+10,108+side*w,y-10,'#a4b5ca');
      }
      rect(108-w,y-11,2*w,22,j===0?'#e3ebff':j===2?'#def3ed':'#eef2f7','none',6);
      const count=j===2?5:Math.min(n,Math.round(r));
      for(let k=0;k<count;k++){
        const dot=circle(108-w+(2*k+1)*w/count,y,j===2?3:4,j===0?blue:j===2?green:c);
        if(j>0)move(dot,0,-20);
      }
      text(278,y+4,label,j===1?c:ink,12);
    });
    text(180,174,!i?'No viewing history needed':fmt(ms)+' ms scoring · 100 ms goal',c,14);
    if(!i)return 'Start with a catalog of '+fmt(n)+' videos. Recommend the five most popular to a new user.';
    if(!f)return 'At 10 μs per score, '+fmt(n)+' titles take '+fmt(ms)+' ms and '+(late?'exceed':'fit')+' the scoring budget.';
    return i===3?'Ranking '+fmt(shortlist)+' candidates skips '+fmt(n-shortlist)+' scores, excluding retrieval time.':
      'Verify the top five against held-out views after narrowing '+fmt(n)+' titles to '+fmt(shortlist)+' candidates.';
  }),

  retrieval:S('Current policy',['Public','Restricted','Missing'],({rect,text,line,move,wire},n,i,f,age=20)=>{
    const publicCopy=n==='Public', missing=n==='Missing', supported=f&&publicCopy;
    const document=(x,version,tag,c)=>{
      rect(x,11,123,74,'#fff',c);
      text(x+61,31,version,c,13);
      line(x+19,42,x+103,42,'#c9d4e5',false,3);
      line(x+19,51,x+82,51,'#c9d4e5',false,3);
      text(x+61,73,tag,c,12);
    };
    document(14,'Old · v1','Retired',f?grey:blue);
    document(223,missing?'No v2':'Current · v2',n,publicCopy?green:grey);
    if(i&&!f)wire(76,86,137,126,i===2?red:blue);
    if(f)wire(284,86,223,126,supported?green:red,!supported);
    const state=!i?'Question':!f?i===1?'From memory':'Stale claim':supported?i===3?'Source v2':'Cite v2':i===3?(missing?'Source missing':'Access denied'):'Abstain';
    const color=i===2?red:f?green:blue;
    rect(68,128,224,53,'#fff',color);
    text(180,147,state,color,13);
    move(text(180,168,!i?'Purchase · '+age+' days old':!f?'30 days · '+(age<=30?'eligible':'late'):supported?'14 days · '+(age<=14?'eligible':'late'):'No usable evidence',ink,15),f?15:-15,-7);
    if(!i)return publicCopy?'The policy is public, so look for the latest approved version.':missing?'Without a current document the answer cannot be verified.':'Check access before retrieving the restricted policy.';
    if(!f)return 'A 30-day claim from memory relies on a retired version of the policy.';
    if(supported)return 'Under the public v2 policy, a '+age+'-day-old purchase '+(age<=14?'fits':'exceeds')+' the 14-day limit.';
    return missing?'No current document exists, so the assistant should abstain.':'A restricted document must stay out of the prompt, so the assistant should abstain.';
  }),

  context:S('Chapter with answer',[30,16,2],({rect,move,text,line},n,i,f,budget=6)=>{
    const first=f?Math.min(31-budget,Math.floor((n-1)/budget)*budget+1):1;
    const found=n>=first&&n<first+budget,slots=budget+2;
    text(180,15,'30 chapters · 1,000 tokens each',ink,13);
    for(let k=1;k<=30;k++){
      const x=26+22*((k-1)%15),y=k<=15?34:59;
      const loaded=i>=2&&k>=first&&k<first+budget;
      const color=k===n?(found&&i>=2?green:blue):loaded?'#d5e2fc':'#e9eef4';
      const block=rect(x-10,y-10,20,20,color,k===n?ink:'none',4);
      if(k===n)move(block,0,-8);
      text(x,y+4,k,k===n?'white':ink,11);
    }
    line(14,81,346,81,'#dee6f2');
    text(180,102,i===1?'30,000 requested · '+fmt(budget*1000)+' available':fmt(slots*1000)+'-token context window',i===1?red:ink,13);
    for(let k=0;k<slots;k++){
      const x=16+328*(k+.5)/slots, reserved=k===0||k===slots-1,number=first+k-1;
      const label=reserved?(slots>8?(k?'R':'Q'):(k?'Reply':'Ask')):i<2?(i?'!':'–'):number;
      const selected=!reserved&&i>=2&&n===number;
      const color=reserved?blue:i===1?red:selected?green:grey;
      const w=328/slots-3,slot=rect(x-w/2,113,w,32,selected?green:'white',color,5);
      if(selected)move(slot,0,-32);
      text(x,133,label,selected?'white':color,12);
    }
    text(180,175,!i?'Reserve question and reply':i===1?'Over budget':i===4?'Check the source in chapter '+n:i===3?'Retrieve around chapter '+n:found?'Chapter '+n+' included':'Chapter '+n+' missing',
      !i?blue:i===1||!found?red:green,14);
    if(i<2)return !i?'Reserve 1,000 tokens each for question and reply. Locate chapter '+n+'.':
      'The guide exceeds the evidence budget by '+fmt(30000-1000*budget)+' tokens.';
    if(i===2)return 'Keeping the first '+budget+' chapters '+(found?'retains':'loses')+' the evidence in chapter '+n+'.';
    return 'Retrieving chapters '+first+'–'+(first+budget-1)+' fits the budget and includes chapter '+n+' for verification.';
  }),

  'agent-loop':S('Lookup succeeds',['Never','On second try','On first try'],({rect,wire,move,text,circle,line},n,i,f,limit=2)=>{
    const success=n==='Never'?Infinity:n==='On second try'?2:1;
    const attempts=Math.min(success,[0,1,4,limit,limit][i]);
    const resolved=attempts===success,c=resolved||f?green:i===2?red:blue;
    const count=f?Math.max(limit,4):4,spacing=330/count;
    text(180,17,['A request for order status','First lookup',resolved?'Stop on success':'Unbounded retries','Controller · limit '+limit,'Report only what is known'][i],ink,14);
    line(15+spacing/2,71,345-spacing/2,71,'#c6d1e4',true);
    for(let k=1;k<=count;k++){
      const x=15+(k-.5)*spacing,ran=k<=attempts,done=k===success;
      const color=ran?(done?green:red):grey;
      if(ran&&k>1)wire(x-spacing+18,71,x-18,71,color);
      const node=circle(x,71,16,ran?color:'#fff',color);
      if(ran)move(node,-16,0);
      text(x,76,k,ran?'white':grey,15);
      text(x,108,!ran?f&&k>limit?'Blocked':'Idle':done?'Found':'Timeout',color,count>5?11:12);
    }
    if(f)line(15+spacing*limit,35,15+spacing*limit,117,green,true,2);
    const status=!i?'Start':resolved?'Status verified':i===1?'Try again':!f?'Still retrying':i===3?'Stop at limit':'Status unavailable';
    rect(53,130,254,47,'#fff',c);
    move(text(180,159,status,c,15));
    if(!i)return 'Predict how many lookups will run when the service '+(success===Infinity?'never responds.':'responds on attempt '+success+'.');
    if(resolved)return 'The lookup succeeds on attempt '+attempts+' and no further calls are needed.';
    if(!f)return attempts===1?'The first timeout returned no information, so the unbounded loop retries.':'Four failed attempts are shown and no rule prevents another retry.';
    return 'Stop after '+limit+' '+(limit===1?'timeout':'timeouts')+' and report that the current status could not be verified.';
  }),

  approval:S('New paragraphs',[1,0,3],({rect,line,text,move,wire},n,i,f,base=7)=>{
    const newer=i>0&&n>0,version=newer?base+1:base;
    const blocked=f&&newer, replaced=i===2||i===4&&!blocked;
    const lost=i===2&&newer;
    const sheet=(x,name,revision,extra,edited,color)=>{
      text(x+66,21,name,ink,13);
      rect(x,31,132,115,'white',color,7);
      text(x+66,51,'v'+revision,color,13);
      line(x+15,65,x+117,65,edited?green:grey,false,5);
      line(x+15,76,x+83,76,'#c6d1e4',false,5);
      for(let k=0;k<Math.min(3,extra);k++){
        const y=92+k*18;
        move(rect(x+12,y-4,108,9,'#deebff','none',3),0,-7);
        line(x+18,y,x+65,y,blue,false,3);
        if(extra>3&&k===2)text(x+93,y+4,'+'+(extra-2),blue,12);
      }
    };
    sheet(8,'Live document',version,newer?n:0,false,blue);
    const c=lost?red:blocked||i===4?green:blue;
    sheet(220,replaced?'After save':blocked?'Kept original':'Proposed edit',
      replaced?version+1:blocked?version:base,blocked?n:0,!blocked,c);
    if(replaced)wire(144,90,217,90,c);
    else if(i)wire(217,90,144,90,blocked?red:c,blocked);
    const status=['Preview based on v'+base,newer?'Version changed':'Version unchanged',lost?n+' lost on overwrite':'No conflict',
      blocked?'Stale version · reject':'Version matches',blocked?'Refresh and ask again':'Apply approved edit'][i];
    move(text(180,178,status,c,14));
    if(!i)return 'The author reviews version '+base+' before the document can change.';
    if(!newer)return 'No paragraphs changed, so an approved edit still matches version '+base+'.';
    if(!f)return 'Replacing the whole document from v'+base+' '+(i===1?'risks losing ':'discards ')+n+' new '+(n===1?'paragraph.':'paragraphs.');
    return 'Reject the stale edit and preserve '+n+' new '+(n===1?'paragraph':'paragraphs')+' until a fresh preview is approved.';
  }),

  evaluation:S('Unsupported replies',[14,3,23],({rect,text,line,move},n,i,f,target=95)=>{
    const candidate=98-n, rate=100*candidate/98;
    const scored=i>=2;
    const row=(y,name,replies,correct)=>{
      const label=scored?correct+' supported / '+replies:replies+' replies';
      text(66,y,name,ink,13);text(243,y,label,ink,13);
      rect(20,y+9,320,20,'#e6ecf3','none',4);
      const w=3.2*(scored?correct:replies);
      move(rect(20,y+9,w,20,scored?green:blue,'none',3),-12,0);
      if(scored)move(rect(20+w,y+9,3.2*(replies-correct),20,red,'none',2),0,-10);
    };
    text(180,16,!i?'100 shared test questions':!scored?'Count answers':'Supported · unsupported · skipped',ink,13);
    row(40,'Original',80,76);
    row(94,'Candidate',98,candidate);
    line(20,139,340,139,'#d4deea');
    const verdict=(rate>=target?'Meets ':'Below ')+target+'%';
    text(180,167,!i?'Keep inputs fixed':i===1?'18 more replies':i===2?n+' unsupported replies':
      i===3?fmt(rate)+'% support among replies':verdict+' support threshold',i===2&&n>4||f&&rate<target?red:f?green:blue,14);
    if(!i)return 'Use the same 100 held-out questions for both versions.';
    if(i===1)return 'Reply count rises from 80 to 98 without checking whether evidence supports each answer.';
    if(i===2)return 'The candidate gave '+n+' unsupported answers compared with four in the original.';
    return 'With '+candidate+' supported answers in 98 replies, the candidate '+(rate>=target?'meets':'misses')+' the '+target+'% support target.';
  })
};
