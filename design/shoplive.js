import {el} from './player.js';
import {componentName} from './shopresults.js';
import {number} from './shopdiagnosis.js';

// A run is ephemeral. Switching tabs reuses the exact execution and cursor.
// Editing invalidates the snapshot. Loading a saved draft never executes it.
export const liveRuns=new Map();

const branches={images:'browser',suggest:'api',catalog:'cache',quote:'cart',commit:'store',history:'response',queue:'response'};
// Cart receives the merged pages after cache hits and catalog misses.
const continuation={cart:['cache','catalog'],workers:['queue']};
function detail(result,item){
  const s=result.settings;
  const sample=name=>{
    for(let i=item.start;i<item.end;i++){
      const pair=result.frames[i][4].split(' = ');
      if(pair[0]===name&&pair[1])return pair[1];
    }
    return '';
  };
  const value=(key,suffix)=>s[key]===undefined?'':number(s[key])+suffix;
  switch(item.id){
    case 'browser':return s.BURST?'Burst':'Visits';
    case 'api':return [value('WEB',' instances'),sample('capacity')&&sample('capacity')+'/s'].filter(Boolean).join(' · ');
    case 'catalog':return value('READS',' reads/s');
    case 'cache':return sample('hits')&&sample('hits')+' hits';
    case 'images':return value('MB_PER_SEC',' MB/s');
    case 'suggest':return sample('down')==='True'?'Fallback':'Recommendations';
    case 'cart':return sample('qty')&&sample('qty')+' per cart';
    case 'quote':return sample('due')&&sample('due')+' cents';
    case 'inventory':return sample('held')&&sample('held')+' held';
    case 'store':return value('WRITES',' writes/s');
    case 'commit':return s.CRASH?'Crash enabled':'Commit';
    case 'provider':return value('PAY_LIMIT',' calls/s');
    case 'history':return value('SHARDS',' shards');
    case 'workers':return [value('WORKERS',' workers'),sample('capacity')&&sample('capacity')+'/s'].filter(Boolean).join(' · ');
    default:return '';
  }
}

export function runtimeModel(result,report){
  const classes=new Map(),constructors=new Map(),links=new Map(),seconds=new Map();
  for(const [name,line,end,fields,methods] of result.classes){
    classes.set(name,{name,line,end,fields:fields.map(([k,v])=>k+(v?' · '+v:'')),methods:methods.map(([k,args])=>k+'('+args+')'),hits:[]});
  }
  function connect(a,b,label,frame){
    if(a===b||!classes.has(a)||!classes.has(b))return;
    const key=a+' '+b;
    if(!links.has(key))links.set(key,{a,b,label,frames:[]});
    if(frame!==undefined)links.get(key).frames.push(frame);
  }
  for(const [a,b,label] of result.links)connect(a,b,label);
  for(const [line,name] of result.constructors){
    if(!constructors.has(line))constructors.set(line,[]);
    constructors.get(line).push(name);
  }
  const touched=result.frames.map((f,i)=>{
    const owner=f[5],caller=f[6];
    connect(caller,owner,'calls',i);
    const names=[...new Set([owner,...(constructors.get(f[2])||[])])].filter(k=>classes.has(k));
    for(const name of names)connect(owner,name,'creates',i);
    return names;
  });
  for(const [index,item] of report.items.entries()){
    const {t,id,start,end}=item;
    const frameHits=new Map();
    for(let i=start;i<end;i++)for(const name of touched[i]){
      if(!frameHits.has(name)){
        frameHits.set(name,i);
        classes.get(name).hits.push({index,at:i-start,t});
      }
    }
    if(!seconds.has(t))seconds.set(t,[]);
    const bucket=seconds.get(t),last=bucket.at(-1);
    const lookup=k=>bucket.findLast(o=>o.id===k);
    const branch=Object.hasOwn(branches,id)&&lookup(branches[id]);
    const upstream=item.via?lookup(item.via):branch||(
      Object.hasOwn(continuation,id)&&continuation[id].map(lookup).find(Boolean));
    const parent=upstream||last;
    bucket.push({...item,index,frameHits,detail:detail(result,item),
      parent:parent?.index,branch:!!branch&&parent===branch,
      unknownRoute:item.via&&!upstream});
  }
  return {classes,links:[...links.values()],seconds,touched};
}

function architectureLayout(bucket){
  const nodes=[],edges=[];
  let row=0;
  for(const item of bucket){
    const parent=nodes.find(v=>v.key===item.parent);
    let side=item.branch&&parent?.col===0&&!nodes.some(v=>v.row===parent.row&&v.col===1);
    if(item.id==='workers'&&parent?.col===1)side=true;
    const y=side&&item.id!=='workers'?parent.row:row++;
    nodes.push({key:item.index,row:y,col:side?1:0,item});
    if(parent)edges.push({a:parent.key,b:item.index,label:item.via?'via':side?'call':'next'});
  }
  return {nodes,edges};
}

function objectLayout(model){
  const remaining=new Set(model.classes.keys()),nodes=[];
  let row=0;
  for(const key of remaining){
    remaining.delete(key);
    const link=model.links.find(e=>e.a===key&&remaining.has(e.b)||e.b===key&&remaining.has(e.a));
    const other=link?(link.a===key?link.b:link.a):remaining.values().next().value;
    const pair=link?[link.a,link.b]:[key,other];
    for(const [col,name] of pair.entries()){
      if(!name)continue;
      remaining.delete(name);
      nodes.push({key:name,row,col,item:model.classes.get(name)});
    }
    row++;
  }
  return {nodes,edges:model.links};
}

const svgNS='http://www.w3.org/2000/svg';
function svg(tag,attrs={}){
  const element=document.createElementNS(svgNS,tag);
  for(const [key,value] of Object.entries(attrs))element.setAttribute(key,value);
  return element;
}
function edgePath(a,b){
  const y=n=>n.row*112+50;
  if(a.row===b.row)return a.col?'M176 '+y(a)+' H144':'M144 '+y(a)+' H176';
  if(a.col===b.col&&Math.abs(a.row-b.row)===1){
    const x=a.col?240:80,direction=b.row>a.row?1:-1;
    return 'M'+x+' '+(y(a)+direction*43)+' V'+(y(b)-direction*43);
  }
  if(a.col===b.col){
    const x=a.col?304:16,k=a.col?321:-1;
    return 'M'+x+' '+y(a)+' C'+k+' '+y(a)+' '+k+' '+y(b)+' '+x+' '+y(b);
  }
  return 'M'+(a.col?176:144)+' '+y(a)+' C160 '+y(a)+' 160 '+y(b)+' '+(b.col?176:144)+' '+y(b);
}
function issue(item){
  if(!item)return '';
  if(item.halt)return 'Stopped';
  if(item.invalid||item.lost<0)return 'Count mismatch';
  return item.lost?number(item.lost)+' '+item.label:'';
}
let sequence=0;
export function liveDiagram(model,snapshot,kind,seek,edit){
  const box=el('section','live-map'),cap=el('div','live-caption'),frame=el('div','live-scroll'),map=el('div','live-canvas');
  const inspect=el('div','live-inspect'),lld=kind==='lld';
  const marker='storeArrow'+(++sequence);
  let nodes,edges,selected=null,priorKey=null;
  frame.append(map);box.append(cap,frame,inspect);
  function layout(bucket){
    const plan=lld?objectLayout(model):architectureLayout(bucket);
    nodes=plan.nodes;edges=plan.edges.map(e=>({...e}));
    const height=Math.max(1,...nodes.map(v=>v.row+1))*112;
    map.style.height=height+'px';
    const routes=svg('svg',{viewBox:'0 0 320 '+height,preserveAspectRatio:'none','aria-hidden':'true'});
    const defs=svg('defs');
    for(const [suffix,color] of [['','#93a6ba'],['go','#007c71'],['bad','#ce4f2d']]){
      const arrow=svg('marker',{id:marker+suffix,markerWidth:6,markerHeight:6,refX:5,refY:3,orient:'auto',markerUnits:'userSpaceOnUse'});
      arrow.append(svg('path',{d:'M0 0 L6 3 L0 6 Z',fill:color}));defs.append(arrow);
    }
    routes.append(defs);map.replaceChildren(routes);
    for(const edge of edges){
      const a=nodes.find(v=>v.key===edge.a),b=nodes.find(v=>v.key===edge.b);
      if(!a||!b)continue;
      const group=svg('g',{}),line=svg('path',{d:edgePath(a,b),class:'live-link'}),title=svg('title',{});
      title.textContent=lld?a.key+' '+edge.label+' '+b.key:componentName(a.item.id)+' → '+componentName(b.item.id);
      group.append(title,line);routes.append(group);
      edge.link=line;
    }
    for(const node of nodes){
      const button=el('button','live-node');button.type='button';
      button.style.top=(node.row*112+7)+'px';button.style.left=node.col?'55%':'5%';
      node.button=button;map.append(button);
      button.onclick=()=>{
        const hit=lld?(node.item.hits.find(h=>h.t===snapshot.report.items[snapshot.index].t)||node.item.hits[0]):null;
        selected=lld?node.key:null;
        seek(lld?hit?.index??snapshot.index:node.key,hit?.at||0,lld&&!!hit);
      };
    }
    if(!nodes.length)map.append(el('p','ed-caption','No top-level classes in this program.'));
  }
  function paint(index,at,byLine,follow=true){
    const {result,report}=snapshot;
    const active=report.items[index],pos=active.start+at;
    const bucket=model.seconds.get(active.t),step=bucket.find(v=>v.index===index);
    const current=pos<active.end?result.frames[pos]:null;
    const owners=byLine&&pos<active.end?model.touched[pos]:[...step.frameHits.keys()];
    const failure=issue(step);
    const layoutKey=lld?'all':active.t;
    if(priorKey!==layoutKey){layout(bucket);priorKey=layoutKey;}
    const title=componentName(step.id);
    cap.className='live-caption'+(failure?' live-warn':'');
    cap.replaceChildren(el('strong','',title),el('span','',failure||('Second '+active.t+' · '+number(step.ok)+' through')));
    const parent=report.items[step.parent];
    const previousOwner=byLine&&current?.[6];
    const transfer=el('div','live-transfer');
    const origin=lld?(previousOwner||'simulate()'):parent?componentName(parent.id):'Visits';
    const to=lld?(owners.length?(byLine&&current?.[5]?current[5]+'.'+current[3]+'()':owners.join(' · ')):'L'+(current?.[2]||'–')+' · '+title):title;
    transfer.append(el('span','',origin),el('i'),el('strong','',to));
    if(lld||step.input||step.halt)transfer.classList.add('live-sending');
    cap.append(transfer);
    let target;
    for(const node of nodes){
      const {key,button,item}=node;
      const on=lld?owners.includes(key):key===index;
      const related=lld&&step.frameHits.has(key);
      const bad=lld?(related||on?failure:''):key<=index?issue(item):'';
      const passed=lld?item.hits.some(h=>h.t===active.t&&h.index<=index):key<=index;
      button.className='live-node'+(passed?' live-seen':'')+(bad?' live-problem':'')+(on?' live-on':'');
      button.setAttribute('aria-pressed',String(on));
      if(on&&!target)target=button;
      if(lld){
        const method=on&&current?.[5]===key?current[3]+'()':item.methods.join(' · ');
        button.replaceChildren(el('strong','',key),el('span','',item.fields.join(' · ')||'No declared fields'),el('code','',method||'Data only'));
        button.title=[key,...item.fields,...item.methods].join('\n');
      }else{
        button.replaceChildren(el('strong','',componentName(item.id)),el('span','',item.detail||'Checkpoint '+(key+1)),
          el('small','',item.halt?'No result':number(item.ok)+' / '+number(item.input)+' through'));
      }
      if(bad)button.append(el('b','',bad));
    }
    for(const e of edges){
      if(!e.link)continue;
      const on=lld?e.frames.some(i=>byLine?i===pos:i>=active.start&&i<active.end):e.b===index&&(step.input||step.halt);
      const color=on?(failure?'bad':'go'):'';
      e.link.setAttribute('class','live-link '+(on?'live-moving ':'')+color);
      e.link.setAttribute('marker-end','url(#'+marker+color+')');
    }
    if(target&&follow){
      const top=target.offsetTop;
      if(top<frame.scrollTop+6||top+92>frame.scrollTop+frame.clientHeight)
        frame.scrollTop=top-(frame.clientHeight-86)/2;
    }
    inspect.replaceChildren();
    if(lld){
      const name=selected||owners[0],obj=model.classes.get(name);selected=null;
      if(obj){
        const out=model.links.filter(e=>e.a===name).map(e=>e.label+' '+e.b);
        const open=el('button','light',name+' · L'+obj.line);open.onclick=()=>edit(obj.line);
        inspect.append(open);
        if(obj.fields.length)inspect.append(el('span','',obj.fields.join(' · ')));
        inspect.append(el('span','',obj.methods.join(' · ')||'No declared methods'));
        if(out.length)inspect.append(el('span','',out.join(' · ')));
        if(!obj.hits.length)inspect.append(el('span','','No calls recorded during requests.'));
      }else inspect.append(el('span','','This statement runs in the simulation loop. Select a class to jump to its calls.'));
    }else{
      inspect.append(el('span','',step.halt?step.halt:step.input?number(step.input)+' in, '+number(step.ok)+' through'+(failure?' · '+failure:''):'No incoming work'));
      if(step.unknownRoute)inspect.append(el('span','','No earlier '+step.via+' checkpoint. Showing execution order.'));
    }
  }
  return {box,paint};
}
