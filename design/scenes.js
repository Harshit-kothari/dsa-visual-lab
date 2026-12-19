// Domain views share the sequence player's cursor and reduced-motion setting.
const ink='#253d5b',muted='#5d728e',blue='#3457b6',green='#157664',orange='#b75021';
const paper='#fff',line='#d2deec',sky='#e8efff',mint='#e0f6ec',peach='#ffead9';

function canvas(host,animate,description){
  function append(parent,name,values){
    const n=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(values))n.setAttribute(key,String(value));
    parent.append(n);return n;
  }
  const root=append(host,'svg',{viewBox:'0 0 360 260',role:'img','aria-label':description,class:'illustration'});
  const shape=(tag,attrs)=>append(root,tag,attrs);
  const box=(x,y,width,height,fill=paper,stroke=line,rx=10)=>shape('rect',{x,y,width,height,rx,fill,stroke,'stroke-width':1.3});
  const dot=(cx,cy,r,fill,stroke='none')=>shape('circle',{cx,cy,r,fill,stroke,'stroke-width':2});
  const label=(x,y,text,color=ink,size=14,weight=600)=>{
    const n=shape('text',{x,y,fill:color,'font-size':size,'font-weight':weight,'text-anchor':'middle'});
    n.textContent=text;return n;
  };
  const path=(d,color=line,dash=false,width=2)=>shape('path',{d,stroke:color,fill:'none','stroke-width':width,'stroke-dasharray':dash?'5 5':'none','stroke-linecap':'round'});
  const move=(n,dx,dy)=>{
    if(animate)n.animate([{transform:'translate('+dx+'px,'+dy+'px)',opacity:.12},{transform:'translate(0,0)',opacity:1}],{duration:700,easing:'cubic-bezier(.22,.68,.35,1)'});
  };
  const send=(x,y,x2,y2,c=blue)=>{
    path('M'+x+' '+y+'L'+x2+' '+y2,c,true);
    const bead=dot(x2,y2,4.5,c);
    move(bead,x-x2,y-y2);
  };
  return {box,dot,label,path,move,send};
}

function playlists({box,label,path,dot,move},i){
  const shared=i<3, song=i===1||i===2||i===4;
  label(180,19,'Playlist',ink,17);
  label(180,39,shared?'songs belongs to the class':'self.songs belongs to each object',muted,13,500);
  for(const k of [0,1]){
    const x=94+172*k, dest=shared?180:x;
    box(x-73,58,146,61,k&&i===2?peach:paper);
    label(x,82,k?'Evening':'Morning');
    label(x,104,'songs  →  list '+(shared?'A':k?'B':'A'),k&&i===2?orange:green,13);
    path('M'+x+' 119 V134 Q'+x+' 142 '+(x+dest)/2+' 151 L'+dest+' 169',k&&i===2?orange:green);
    dot(dest,169,4,k&&i===2?orange:green);
  }
  for(const x of shared?[180]:[94,266]){
    const filled=song&&x!==266;
    box(x-73,172,146,57,filled?mint:paper,filled?green:line);
    label(x,192,x===266?'List B':'List A',muted,12);
    const content=label(x,215,filled?'♫  Sunrise':'[  ]',filled?green:ink,15);
    if(filled)move(content,0,-15);
  }
  label(180,251,shared?'Two objects · one list':'Two objects · two lists',shared&&i===2?orange:green,13);
}
function chat({box,label,path,dot,send},i){
  const lost=i===2,done=i===4;
  label(180,22,['Send once','Wait for a reply','The response is lost','Replay with the same ID','Read from durable storage'][i],lost?orange:ink,15);
  box(8,62,90,125,paper,ink,14);box(15,74,76,95,sky,'none',7);
  path('M43 179h20',ink);
  box(27,89,54,29,blue,'none');label(54,109,'Hi',paper);
  label(53,144,lost?'Timeout':done?'Saved':i===3?'ID 41':'Sending',lost?orange:blue,12);
  box(143,92,74,59,paper,blue);
  label(180,116,'Chat',blue);label(180,135,'API',muted,13);
  box(263,58,89,130,paper,line);label(307,79,'Messages',ink,13);
  if(i>0){box(269,93,77,32,mint,'none',6);label(307,114,i>=3?'41  ·  Hi':'Hi',green,14);}
  label(307,157,i===0?'0 rows':'1 row',muted,13);
  path('M98 121 H143 M217 121 H263',line);
  if(i===0||i===3)send(98,121,143,121);
  if(i===1)send(217,121,263,121,green);
  if(lost){send(143,121,121,121,orange);label(112,128,'×',orange,23);}
  if(done){path('M307 188 V224 H218',green,true);box(102,205,156,39,mint,green);label(180,230,'Friend sees “Hi”',green);send(307,189,307,224,green);}
  else {dot(27,226,5,lost?orange:blue);label(189,231,['Waiting for storage','Stored before reply','Stored ≠ acknowledged','Same sender + same ID'][i],lost?orange:blue,14);}
}
function map({box,path,label,dot,move},i){
  const expanded=i===0||i>=3;
  box(22,14,316,199,paper,line,8);
  for(let y=26;y<206;y+=19)path('M27 '+y+'H333','#ebeff6',false,1);
  for(let x=34;x<330;x+=19)path('M'+x+' 20V207','#ebeff6',false,1);
  box(181,16,155,195,'#e8f0ff99','none',6);
  path('M181 17V211',muted,true);
  if(expanded)dot(183,115,75,'#cff4e455',green).setAttribute('stroke-dasharray','5 3');
  label(94,42,'Cell A',muted,12);label(260,42,'Cell B',blue,12);
  path('M183 115L207 77',blue);dot(183,115,4,blue);label(219,70,'You',blue,13);
  path('M178.5 115L134 144',expanded?green:orange);
  const close=dot(178.5,115,4,expanded?green:orange);
  if(i===3||i===4)move(close,-23,0);
  label(104,154,'30 m',expanded?green:orange);
  dot(318,115,5,i>=3?orange:blue);label(303,142,'900 m',ink,12);
  label(180,240,['Search within 500 m','One cell searched','The closest courier is missing','Check both cells and distance','Only the 30 m courier qualifies'][i],i===2?orange:green,14);
}
function lift({box,label,path,dot,move},i){
  const floor=[2,2,4,4,1][i],y=f=>218-(f-1)*26;
  box(34,12,108,230,paper,line,8);
  for(let f=1;f<=8;f++){
    label(18,y(f)+4,f,muted,12);
    path('M37 '+(y(f)+12)+'H140',line,false,1);
    if([1,4,8].includes(f))dot(156,y(f),5,blue);
  }
  const car=box(55,y(floor)-11,67,22,i===2?peach:mint,i===2?orange:green,4);
  move(car,0,y([2,2,2,2,8][i])-y(floor));
  label(253,51,i<3?'By arrival':'By direction',muted,14);
  const order=i<3?[8,4,1]:[4,8,1];
  order.forEach((f,k)=>{
    box(198,67+45*k,110,34,k===0?sky:paper,line,7);
    label(253,89+45*k,'Stop '+(k+1)+'   ·   '+f);
  });
  label(252,228,['Start at 2','Target 8','Pass 4','Stop at 4','End at 1'][i],i===2?orange:green,13);
}
function ranking({box,label,move},i){
  const values=[[10,0,0],[10,10,0],[10,10,0],[10,10,18],[10,10,18]][i];
  label(180,25,i<3?'Reports from local winners':'Counts grouped by song',ink,16);
  for(const k of [0,1,2]){
    const x=75+k*105,v=values[k],c=v===18?green:v?blue:muted;
    box(x-30,60,60,138,'#f2f5fa',line,6);
    if(v){const bar=box(x-30,198-v*7,60,v*7,c,'none',6);move(bar,0,8);label(x,220,'Song '+['A','B','C'][k],c);}
    else label(x,220,'Song '+['A','B','C'][k],muted);
    label(x,48,v||'?',c);
  }
  label(180,249,['A wins one region','B wins the other','C was never sent','C has 9 + 9 plays','C wins worldwide'][i],i===2?orange:green,14);
}

export const illustrations={identity:playlists,request:chat,nearby:map,elevator:lift,'top-k':ranking};
export function drawIllustration(host,lesson,i,animate){
  host.replaceChildren();
  illustrations[lesson.id](canvas(host,animate,lesson.steps[i].label+' – '+lesson.steps[i].text),i);
}
