import {paper,blue,grey,green,red,ink,fmt} from './drawing.js';

const mint='#d6efe6', gold='#efb457',soft='#edf2fa', coral='#f8ddcf';
function book(g,x,y,w,c=green){
  g.rect(x+2,y+3,w,w*1.2,'white',ink,4);
  g.rect(x,y,w,w*1.2,c,ink,4);
  g.line(x+w*.18,y+1,x+w*.18,y+w*1.2-1,ink);
  g.rect(x+w*.32,y+w*.26,w*.53,w*.33,'#fff9e7','none',2);
  g.line(x+w*.42,y+w*.4,x+w*.74,y+w*.4,ink,false,1);
}
function box(g,x,y,w){
  g.rect(x,y,w,w*.72,'#f7cd88',ink,3);
  g.rect(x+w*.39,y,w*.22,w*.28,'#fff8da','none',1);
  g.line(x+w*.18,y+w*.53,x+w*.5,y+w*.53,ink);
}
export function drawCheckout(host,rows,i,animate){
  const g=paper(host,animate);
  g.svg.setAttribute('aria-label',rows[i].join('. '));
  const names=['Cart','Quote','Inventory','Order','Payment','Receipt'];
  const xs=[58,180,302,302,180,58];
  for(const [j,name] of names.entries()){
    const y=j<3?48:146;
    const stopped=j===rows.length-1&&rows.length<6;
    const color=j>i?grey:stopped?red:j===i?blue:green;
    g.card(xs[j],y,name,j>i?'—':rows[j][1],color,102);
    if(j===i)g.line(xs[j]-27,y+32,xs[j]+27,y+32,color,false,3);
    if(j&&j<=i){
      if(j===3)g.wire(302,76,302,118,color);
      else{
        const dir=j<3?1:-1;
        g.wire(xs[j-1]+53*dir,y,xs[j]-53*dir,y,color);
      }
    }
  }
}
export function cover(host){
  const g=paper(host,false);
  g.svg.setAttribute('aria-label','A notebook shop, a packing station and a parcel ready to ship');
  g.circle(180,95,91,'#d7ebdf');
  g.rect(50,61,160,102,'#fffef6',ink,5);
  g.rect(66,90,66,73,mint,ink,3);g.rect(145,95,49,53,soft,ink,2);
  g.line(100,91,100,161,ink);g.circle(109,128,3,ink);
  for(let j=0;j<8;j++)g.rect(42+j*22,41,22,37,j%2?'#fff5db':'#247767',ink,7);
  g.rect(40,36,180,11,'#275647',ink,4);
  book(g,151,112,20,blue);book(g,174,116,15,gold);
  g.line(29,164,329,164,ink,false,2);
  box(g,229,110,73);book(g,203,116,36,blue);box(g,277,133,42);
  g.wire(229,63,278,63,green);g.wire(278,65,278,100,green);
  for(let j=0;j<3;j++)g.circle(237+j*16,49,3,gold);
}
const money=n=>'$'+(n/100).toFixed(2);
export function drawShop(host,id,s,i,animate,title){
  const g=paper(host,animate),fix=i>=3;
  g.svg.setAttribute('aria-label',title);
  const {text,rect,line,circle,card,bar,wire,move}=g;
  let tone=i===2?red:fix?green:blue;
  function badge(label){
    rect(39,159,282,30,fix?mint:i===2?coral:soft,'none',15);
    move(text(180,179,label,tone,13),0,5);
  }
  switch(id){
    case 'catalog':{
      book(g,32,24,87,blue);
      line(113,60,158,37,grey);circle(158,37,4,gold);
      card(243,46,'Tag · N1',money(s.price),ink,147);
      if(i)wire(242,73,242,88,tone);
      card(242,117,fix?'Integer cents':'Stored amount',!i?'?':fix?s.price+'¢':money(100*s.dollars),tone,147);
      badge(['Blue notebook','Truncate cents',s.cents+'¢ lost','100 × dollars + cents',money(s.price)+' per copy'][i]);break;
    }
    case 'cart':{
      text(82,24,'Cart · N1',ink);text(276,24,'Add '+s.more,blue);
      const n=!i?s.first:fix?s.qty:s.more;
      for(let j=0;j<Math.min(9,n);j++)book(g,25+j*13,65-j*2,32,j<s.first&&fix?green:blue);
      line(16,75,38,132,ink);line(38,132,160,132,ink);line(160,132,175,75,ink);
      circle(58,143,6,ink);circle(137,143,6,ink);
      if(i)wire(248,81,184,81,tone);
      book(g,255,45,50,blue);
      badge([s.first+' in cart','Replace with '+s.more,s.first+' overwritten',s.first+' + '+s.more+' = '+s.qty,s.qty+' copies · '+money(s.subtotal)][i]);break;
    }
    case 'discount':{
      const base=s.subtotal+s.shipping;
      const wrong=Math.floor(base*(100-s.discount)/100);
      rect(26,10,195,139,'white','#becdd9',6);
      for(const [j,[name,v]] of [['Goods',s.subtotal],['Delivery',s.shipping],['Total',!i?base:fix?s.due:wrong]].entries()){
        text(74,39+j*42,name,grey,13);text(163,39+j*42,money(v),j===2?tone:ink,14);
      }
      line(40,101,205,101,grey,true);
      card(293,fix?38:83,'Coupon','−'+s.discount+'%',tone,105);
      if(i)wire(239,fix?38:83,220,fix?38:83,tone);
      badge(['Quote before discount','Discount both charges',money(s.due-wrong)+' too little','Exclude delivery',money(s.due)+' due'][i]);break;
    }
    case 'payment':{
      card(65,76,s.method,money(s.due),blue,112);
      const n=i?s.attempts:1;
      for(let j=0;j<n;j++){
        const y=76+(j-(n-1)/2)*17;
        wire(126,76,216,y,fix&&j?grey:tone,fix&&j>0);
        text(258,y+4,fix?'C1':'C'+(j+1),ink,12);
        if(!fix||!j)move(circle(310,y,7,gold),-50,0);
      }
      badge(['One payment intent',s.attempts+' requests',money(s.due*n)+' recorded','Replay C1',money(s.due)+' recorded'][i]);break;
    }
    case 'stock':{
      const left=!i?s.stock:s.stock-(fix?s.reserved:s.qty);
      for(let j=0;j<Math.min(10,s.stock);j++)book(g,19+j*32,34,27,j<left?green:fix?blue:gold);
      line(12,72,346,72,ink,false,3);
      text(180,91,'Shelf sample · up to 10 shown',grey,11);
      card(84,123,'Available',left, left<0?red:green,130);
      card(275,123,'Held',!i?0:fix?s.reserved:s.qty,tone,130);
      badge(['Request '+s.qty,'Unchecked subtraction',left<0?'Negative inventory':'Fits this time','Check before writing',s.reserved?'Ready to order':'Reject the whole cart'][i]);break;
    }
    case 'commit':{
      const debit=fix?s.committed*s.qty:i?s.reserved:0;
      const order=fix?s.committed:Number(i>=2&&s.fault!=='After stock'&&s.reserved>0);
      if(fix)rect(12,7,336,138,mint,green,14);
      text(180,30,fix?'One transaction':'Independent writes',tone);
      card(83,83,'Stock',s.stock-debit,blue,120);card(277,83,'Orders',order,tone,120);
      if(i)wire(146,83,214,83,tone,i===2&&s.fault==='After stock');
      badge(['Initial state','Inventory written',s.fault==='None'?'No interruption':'Crash · '+s.fault,'Commit or roll back',s.committed?'Both writes committed':'No changes persisted'][i]);break;
    }
    case 'race':{
      for(let j=0;j<Math.min(s.buyers,6);j++){
        const y=76+(j-(Math.min(s.buyers,6)-1)/2)*23;
        circle(35,y,9,fix&&j>=s.sold?grey:blue);text(35,y+4,j+1,'white',10);
        if(i)wire(46,y,162,76,fix&&j>=s.sold?grey:tone,fix&&j>=s.sold);
      }
      card(244,76,'Stock',s.stock,ink,148);
      text(180,150,'First six carts shown',grey,11);
      badge([s.buyers+' competing carts','Same stock snapshot',(s.reserved?s.buyers:0)+' approved','Recheck before each write',s.sold+' accepted · '+(s.buyers-s.sold)+' refused'][i]);break;
    }
    case 'cache':{
      card(63,77,'Pages / s',fmt(s.visits),blue,113);
      if(fix){card(234,35,'Cache hits',fmt(s.visits-s.reads),green,142);wire(120,68,160,35,green);}
      if(i)wire(120,89,160,115,tone);
      card(234,116,'Database',!i?'1,200/s':fmt(fix?s.reads:s.visits)+'/s',tone,142);
      badge(['One second of traffic','Every view reads storage','Limit · 1,200/s',s.hit+'% served by cache',fmt(Math.max(0,s.reads-1200))+' excess reads / s'][i]);break;
    }
    case 'queue':{
      const waiting=!i?s.burst:fix?s.wait:Math.max(0,s.burst-40);
      for(let j=0;j<Math.min(waiting,9);j++)box(g,16+(j%3)*41,17+Math.floor(j/3)*37,36);
      if(i)wire(143,76,196,76,tone);
      card(270,76,'Workers',fix?s.workers:1,blue,132);
      text(180,148,'First 9 parcels in queue',grey,11);
      badge([fmt(s.burst)+' orders','25 ms per label',fmt(waiting)+' late','Hand off durable jobs',fmt(waiting)+' waiting after 1 s'][i]);break;
    }
    case 'shards':{
      const cold=s.visits-s.popular;
      const w=320/s.nodes;
      for(let j=0;j<s.nodes;j++){
        const v=fix?Math.floor(s.visits/s.nodes)+(j<s.visits%s.nodes?1:0):Math.floor(cold/s.nodes)+(j<cold%s.nodes?1:0)+(j?0:s.popular);
        const h=i?100*v/Math.max(s.peak,1):1;
        move(rect(22+j*w,122-h,w-4,h,j===0?tone:'#9ab6dd','none',3),0,10);
        text(20+j*w+w/2,140,j+1,grey,10);
      }
      badge([s.nodes+' shards',fmt(s.popular)+' hot events','Peak · '+fmt(s.peak),'Spread by order ID','Peak · '+fmt(s.balanced)][i]);break;
    }
    case 'outage':{
      text(180,26,'Recommendations offline · '+s.outage+' s',ink,13);
      const total=Math.min(15,s.outage);
      for(let j=0;j<total;j++){
        const x=180+(j-(total-1)/2)*21;
        for(let k=0;k<(!i?1:fix?1:s.retry+1);k++)move(circle(x,118-k*8,3.4,fix&&j%5?grey:red),0,6);
      }
      text(180,142,'First 15 s · red dots are failed calls',grey,11);
      badge(['Optional service',s.retry+' retries per request',s.calls+' calls failed','Probe once every 5 s',s.probes+' calls · '+(s.calls-s.probes)+' avoided'][i]);break;
    }
    case 'cost':{
      const total=s.size*s.visits;
      text(180,25,'Origin bandwidth · KB / second',ink,14);
      const compact=n=>n>=1000000000?fmt(n/1000000000)+'B':n>=1000000?fmt(n/1000000)+'M':fmt(n);
      bar(64,'Before',total,total,compact(total),blue);
      if(fix)bar(111,'After',s.reads*s.small,total,compact(s.reads*s.small),green);
      badge([s.size+' KB per photo',fmt(s.visits)+' views per second','Full price at origin',s.small+' KB per optimized photo',fmt(total-s.reads*s.small)+' KB/s saved'][i]);break;
    }
  }
}
