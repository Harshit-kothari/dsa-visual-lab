import {el} from './player.js';
import {stages} from './shop.js';
import {starters} from './starters.js';
import {buildBoard,freshBoard,boardPrograms} from './blueprint.js';
import {executeDraft} from './shoprunner.js';

const div=(cls,text)=>el('div',cls,text);
function button(text,action,cls='light'){
  const b=el('button',cls,text);b.type='button';b.onclick=action;return b;
}
function link(text,part){
  const a=el('a','',text);a.href='#'+part;return a;
}
function choice(label,options,value,change){
  const node=el('select');node.setAttribute('aria-label',label);
  for(const [key,title] of options)node.append(new Option(title,key));
  node.value=value;node.onchange=()=>change(node.value);return node;
}
const fmt=n=>n.toLocaleString('en-US');
const losses={workers:'queued',inventory:'sold out',suggest:'fallbacks',history:'pending replay',images:'missing photos',race:'at risk'};
const hints={api:'Add API instances or spread out the burst.',catalog:'Raise origin reads or improve the cache hit rate.',inventory:'Restock inventory or reduce checkout demand.',workers:'Increase workers. Each processes 40 jobs/s.',history:'Add shards or increase per-shard throughput.',images:'Increase origin bandwidth.',suggest:'Restore the suggestion service.',race:'Move to stage 7 to make reservations atomic.',store:'Increase write capacity.',commit:'Turn off the simulated crash.',provider:'Raise payment throughput.'};
const toggles={burst:'All arrivals in second 1',crash:'Crash during commit',outage:'Suggestion outage'};
const types=[['gate','Capacity gate'],['filter','Pass-rate filter'],['mirror','Side copy']];
function summary(rows,id){
  const total=k=>rows.reduce((s,r)=>s+r[k],0);
  const counts=id==='mail'?{Delivered:total('fulfilled')}:id==='links'?{Redirected:total('browsed')}:{Browsed:total('browsed')};
  if(id>=4)counts.Paid=total('paid');
  counts.Rejected=total('rejected');
  if(id>=5)counts['Sold out']=total('declined');
  if(id>=9||id==='mail')counts.Waiting=rows.at(-1).queued;
  return counts;
}
const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
// Use measured card positions so connectors survive reflow, font and viewport changes.
function wires(layer,cards,rows,active){
  layer.replaceChildren();
  for(const r of rows){
    if(!r.after)continue;
    const a=cards[r.after],b=cards[r.id],ac=a.offsetLeft+a.offsetWidth/2,bc=b.offsetLeft+b.offsetWidth/2;
    const ay=a.offsetTop+a.offsetHeight/2,by=b.offsetTop+b.offsetHeight/2;
    const sign=ac<bc?1:-1,ax=ac+sign*a.offsetWidth/2,bx=bc-sign*b.offsetWidth/2;
    const g=svg('g'),path=svg('path'),tip=svg('path');
    let d,arrow;
    if(ay===by){
      d='M'+ax+' '+ay+' H'+bx;
      arrow='M'+bx+' '+by+' l'+(-6*sign)+' -4 v8 Z';
    }else if(ac===bc&&by-ay<2*a.offsetHeight){
      const end=b.offsetTop;
      d='M'+ac+' '+(a.offsetTop+a.offsetHeight)+' V'+end;
      arrow='M'+bc+' '+end+' l-4 -6 h8 Z';
    }else{
      const dir=ac===bc?(a.offsetLeft<30?-1:1):sign;
      const start=ac+dir*a.offsetWidth/2,end=ac===bc?bc+dir*b.offsetWidth/2:bx,mid=start+dir*12;
      d='M'+start+' '+ay+' H'+mid+' V'+by+' H'+end;
      arrow='M'+end+' '+by+' l'+(mid<end?-6:6)+' -4 v8 Z';
    }
    path.setAttribute('d',d);tip.setAttribute('d',arrow);
    g.setAttribute('class',(r.branch?'copy ':'')+(r.id===active?'travel':''));
    g.append(path,tip);layer.append(g);
  }
}
export function canvas(host,view,id,shop,traffic){
  const store=typeof id==='number',project=starters[id],key='diagram-v1-'+id;
  const initial=()=>freshBoard(id,traffic);
  let state=initial(),model,selected='api',connecting=false,undo=[],timer,stop,result,index=0,previous,latest,invalid=false;
  const build=x=>buildBoard(id,shop,x);
  let loadError='';
  try{
    const data=localStorage.getItem(key);
    if(data){const candidate=JSON.parse(data);build(candidate);state=candidate;}
  }catch{loadError='Could not load the saved diagram. Using the lesson defaults.';}
  model=build(state);
  const shell=div('board'),top=div('shop-top'),toolbar=div('bd-tools'),main=div('bd-grid'),left=div('bd-left'),right=div('bd-right');
  const tabs=div('bd-toggle'),nav=div('bd-tools'),viewport=div('bd-viewport'),grid=div('bd-map'),layer=svg('svg');
  const panel=div('bd-panel'),code=el('pre','bd-code'),full=el('pre','bd-code'),details=el('details','bd-full');
  const stats=div('bd-stats'),status=div('bd-status'),warning=div('bd-warning'),notice=div('bd-note',loadError);
  const hld=button('HLD',()=>switchView('hld')),lld=button('LLD',()=>switchView('lld'));
  const add=button('+ Add component',addNode),back=button('Undo',()=>apply(undo.pop(),false)),run=button('Run Python',launch,'solid');
  const play=button('Play',toggle),prev=button('←',()=>seek(index-1)),next=button('→',()=>seek(index+1));
  const fault=button('First issue',()=>seek(result.events.findIndex(e=>e[2]>e[3])));
  const slider=el('input'),progress=el('span'),trace=div('bd-trace'),tools=div('bd-tools');
  slider.type='range';slider.min=0;slider.setAttribute('aria-label','Request step');slider.oninput=()=>seek(+slider.value);
  prev.setAttribute('aria-label','Previous request step');next.setAttribute('aria-label','Next request step');
  warning.setAttribute('role','alert');notice.setAttribute('role','status');
  const cards={};
  top.append(link('← All projects','projects'));
  if(store){
    top.append(choice('Stage',stages.map((s,i)=>[i+1,(i+1)+' · '+s.title]),id,v=>{location.hash='shop-build-'+view+'-'+v;}),link('Store lab →','shop-'+view+'-'+id));
  }else top.append(link('Edit the store →','shop-build-hld-12'));
  tabs.append(hld,lld);
  toolbar.append(tabs,add,back,button('Reset',()=>apply(initial())),run);
  tools.append(prev,play,next,progress,fault,slider);
  trace.append(tools,status);trace.hidden=true;
  grid.append(layer);viewport.append(grid);left.append(viewport,trace);
  right.append(panel,el('strong','bd-caption','Generated Python'),code);
  main.append(left,right);
  const download=button('Download .py',()=>{
    const url=URL.createObjectURL(new Blob([model.source],{type:'text/plain'}));
    const a=el('a');a.href=url;a.download='design-'+id+'.py';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
  });
  details.append(el('summary','','Full Python program'),full);
  nav.append(download);
  if(store)nav.append(link('Python workshop →','shop-code-'+id),el('small','','Choose “Load diagram Python” there to replace a draft. Hand edits stay separate.'));
  shell.append(top,el('h1','',store?'Edit the store':project.title),
    el('p','bd-intro',store?'Run the stage, then select a step and add a component. Edit the class or capacity and run again to compare. Both views share one design.':project.goal),
    toolbar,warning,notice,stats,main,details,nav);
  const help=el('details','bd-full');
  help.append(el('summary','','How connections work'),el('p','','The solid route follows the lesson. A gate caps throughput and a filter forwards a percentage, rounded down per second. Excess is rejected. A dashed side copy receives a separate batch. Its losses do not block the original. Catalog gates see hits and fetched pages together. Checkout includes only buyers. Response includes browsers too. Workers also process earlier backlog.'),
    el('p','','The class view groups Python classes by request step. Arrows show the execution order. Select an added class, choose Connect, then tap its new input. Each output takes one inline component and any number of side copies. Disconnected classes remain in Python but receive no requests. Diagrams save locally by project and stage.'));
  shell.append(help);
  if(project){
    const quiz=el('details','bd-full');quiz.append(el('summary','','Practice · '+project.challenge),el('p','',project.answer));shell.append(quiz);
  }
  host.append(shell);
  function pause(){clearInterval(timer);timer=null;play.textContent='Play';}
  function cancel(){pause();stop?.();stop=null;run.textContent='Run Python';}
  function switchView(value){
    view=value;invalid=false;run.disabled=false;error('');
    try{history.replaceState(history.state,'','#shop-build-'+value+'-'+id);}catch{}
    if(store)top.lastChild.href='#shop-'+view+'-'+id;
    render();
  }
  function error(msg){warning.textContent=msg;}
  function apply(candidate,remember=true,typing=false){
    let next;
    try{next=build(candidate);}catch(e){error(e.message);if(typing){invalid=true;run.disabled=true;pause();}return false;}
    cancel();invalid=false;run.disabled=false;
    if(remember){undo.push(state);if(undo.length>60)undo.shift();}
    state=candidate;model=next;connecting=false;result=null;trace.hidden=true;stats.replaceChildren();
    error('');notice.textContent='Python updated · run to see the new flow.';
    try{localStorage.setItem(key,JSON.stringify(state));}catch{notice.textContent+=' Storage unavailable. Changes last only on this page.';}
    if(!model.by[selected])selected='api';
    render(typing);return true;
  }
  function change(edit,typing=false){
    const value=structuredClone(state);
    edit(value,value.extra.find(x=>x.id===selected));return apply(value,true,typing);
  }
  function select(key){
    pause();
    if(connecting){
      if(key===selected){connecting=false;notice.textContent='';render();return;}
      change((v,x)=>{x.after=key;});return;
    }
    selected=key;invalid=false;run.disabled=false;error('');
    if(result){
      const pos=result.events.findIndex(e=>e[0]===result.events[index][0]&&e[1]===model.by[key].event);
      if(pos>=0)index=pos;
    }
    render();
  }
  function addNode(){
    const target=model.by[selected],after=selected;
    const n=Array.from({length:8},(_,i)=>i+1).find(i=>!model.by['x'+i]);
    if(!n)return;
    const mirror=!target.inline||state.extra.some(x=>x.after===after&&x.type!=='mirror');
    const name=mirror?'AuditLog':'RateLimiter';
    let unique=name,i=1;
    while(model.source.includes('class '+unique+':'))unique=name+(++i);
    selected='x'+n;
    if(!change(v=>v.extra.push({id:selected,after,name:unique,type:mirror?'mirror':'gate',limit:100,replicas:1,method:mirror?'record':'admit'})))selected=after;
  }
  function render(typing=false){
    if(store)boardPrograms.set(id,model.source);
    hld.setAttribute('aria-pressed',view==='hld');lld.setAttribute('aria-pressed',view==='lld');
    back.disabled=!undo.length;add.disabled=state.extra.length>=8||connecting;
    full.textContent=model.source;
    grid.replaceChildren(layer);grid.classList.toggle('bd-uml',view==='lld');
    for(const [i,r] of model.rows.entries()){
      const b=button('',()=>select(r.id),'bd-node');
      b.style.gridRow=1+Math.floor(i/2);b.style.gridColumn=[1,2,2,1][i%4];
      cards[r.id]=b;
      const names=r.classKeys?.map(k=>state.names[k]||k);
      const title=view==='lld'&&names?.length?names.join(' · '):r.label;
      const methods=[...r.snippet.matchAll(/def (\w+)\(/g)].map(m=>m[1]+'()');
      const attributes=[...r.snippet.matchAll(/^    (\w+): (\w+)/gm)].map(m=>m[1]+': '+m[2]);
      const x=r.extra;
      const label=x?x.type==='filter'?x.limit+'% pass':(x.type==='mirror'?'Copy · ':'')+x.replicas+' × '+fmt(x.limit)+'/s':
        r.config.map(k=>toggles[k]?(state.d[k]?toggles[k]:''):model.limits[k][0].replace(' in 10 s','').replace(' (%)','')+' '+fmt(state.d[k])+(['purchase','hit'].includes(k)?'%':'')).filter(Boolean).join(' · ');
      b.append(el('small','',x&&!r.root?'Disconnected':(r.branch?'↗ ':'')+(view==='lld'&&methods.length?'class':r.id===selected&&connecting?'Choose input':String(i+1).padStart(2,'0'))),
        el('strong','',title),el('span','',view==='lld'?methods.join(' · ')||'simulate()':label||'Request step'),el('output'));
      b.classList.toggle('bd-added',!!x);grid.append(b);
      if(view==='lld'&&attributes.length)b.children[1].after(el('span','bd-attributes',attributes.join(' · ')));
    }
    paint(typing);
  }
  function inspect(r){
    const x=r.extra,fields=div('bd-fields');
    panel.replaceChildren(el('h2','',r.label),fields);
    function field(name,value,edit,range){
      const label=el('label','',name),input=el('input');
      if(range){
        input.type='number';input.inputMode='numeric';input.min=range[0];input.max=range[1];
      }else if(typeof value==='boolean'){input.type='checkbox';input.checked=value;}
      else {input.spellcheck=false;input.autocapitalize='off';}
      input.value=value;
      input.oninput=()=>{
        const val=range?input.valueAsNumber:input.type==='checkbox'?input.checked:input.value;
        change((v,node)=>edit(val,v,node),true);
      };
      label.append(input);fields.append(label);
    }
    if(x){
      field('Class name',x.name,(val,v,node)=>node.name=val);
      field('Method',x.method,(val,v,node)=>node.method=val);
      const kind=choice('Component behavior',types,x.type,value=>{
        if(!change((v,node)=>{
          node.type=value;
          if(value==='filter'){node.limit=Math.min(node.limit,100);node.replicas=1;}
        }))kind.value=x.type;
      });
      const input=choice('Connected after',[['','Disconnected'],...model.rows.filter(o=>o.id!==selected).map(o=>[o.id,'After '+o.label])],x.after,value=>{
        if(!change((v,node)=>node.after=value))input.value=x.after;
      });
      fields.append(kind,input);
      if(x.type==='filter')field('Pass rate (%)',x.limit,(val,v,node)=>node.limit=val,[0,100]);
      else{
        field('Requests / s each',x.limit,(val,v,node)=>node.limit=val,[0,1000000]);
        field('Instances',x.replicas,(val,v,node)=>node.replicas=val,[1,1000]);
      }
      const actions=div('bd-tools');
      actions.append(button(connecting?'Cancel':'Connect',()=>{
        pause();connecting=!connecting;notice.textContent=connecting?'Tap the component that should feed '+model.by[selected].label+'.':'';error('');render();
      }),button('Remove',()=>change(v=>{
        for(const c of v.extra)if(c.after===selected)c.after='';
        v.extra=v.extra.filter(o=>o.id!==selected);
      })));
      panel.append(actions,div('bd-note',!r.root?'Connect to send requests here.':x.type==='mirror'?'Side copy · excess copies drop without blocking the main route.':'Inline · requests that do not pass are rejected.'));
    }else{
      for(const k of r.config){
        const limit=model.limits[k];
        field(toggles[k]||limit[0],state.d[k],(val,v)=>v.d[k]=val,limit?.slice(1,3));
      }
      for(const k of r.classKeys)field('Class · '+k,state.names[k]||k,(val,v)=>{
        if(k===val)delete v.names[k];else v.names[k]=val;
      });
      panel.append(div('bd-note',r.inline?'Add a gate or a side copy here.':'This step accepts side copies only.'));
    }
  }
  function draw(){wires(layer,cards,model.rows,selected);}
  function paint(typing=false){
    const r=model.by[selected],b=cards[selected];
    for(const item of model.rows){
      const card=cards[item.id];
      card.setAttribute('aria-pressed',selected===item.id);
      card.classList.remove('bd-loss');card.lastChild.textContent='';
    }
    code.replaceChildren();
    if(result){
      const [t,key,incoming,ok,start,end]=result.events[index],lost=incoming-ok;
      const current=model.rows.find(o=>o.event===key);
      for(let j=index;j>=0&&result.events[j][0]===t;j--){
        const [,name,a,z]=result.events[j],node=model.rows.find(o=>o.event===name);
        if(!node)continue;
        const card=cards[node.id];card.lastChild.textContent=fmt(a)+' → '+fmt(z);card.classList.toggle('bd-loss',a>z);
      }
      progress.textContent='Sec '+t+' · '+(index+1)+' / '+result.events.length;
      prev.disabled=index===0;next.disabled=index===result.events.length-1;slider.value=index;
      const loss=losses[key]||(current.extra?.type==='mirror'?'copies dropped':'rejected');
      const hint=hints[key]||(current.extra?.type==='filter'?'Check the pass rate.':'Increase capacity or add instances.');
      status.textContent=current.label+' · '+fmt(incoming)+' in → '+fmt(ok)+' through'+(lost?' · '+fmt(lost)+' '+loss+'. '+hint:'');
      status.classList.toggle('bd-loss',lost>0);
      if(current===r){
        const steps=result.frames.slice(start,end);
        for(const f of steps){
          const line=el('span','',f[2]+'  '+result.lines[f[2]-1].trim()+'\n');
          if(f[4])line.append(el('small','','    ↳ '+f[4]+'\n'));
          code.append(line);
        }
      }
    }
    if(!code.childNodes.length)code.textContent=r.snippet;
    code.scrollTop=0;
    if(!typing)inspect(r);
    else panel.firstChild.textContent=r.label;
    draw();
    if(!typing&&!connecting&&(b.offsetTop<viewport.scrollTop||b.offsetTop+b.offsetHeight>viewport.scrollTop+viewport.clientHeight)){
      viewport.scrollTop=b.offsetTop-viewport.clientHeight/2+b.offsetHeight/2;
    }
  }
  function seek(i,auto=false){
    if(!auto)pause();
    if(!result||i<0||i>=result.events.length)return;
    invalid=false;run.disabled=false;error('');connecting=false;index=i;selected=model.rows.find(o=>o.event===result.events[i][1]).id;
    paint();
    if(index===result.events.length-1)pause();
  }
  function toggle(){
    if(timer){pause();return;}
    if(index===result.events.length-1)seek(0);
    play.textContent='Pause';timer=setInterval(()=>seek(index+1,true),1050);
  }
  function launch(){
    if(stop){cancel();notice.textContent='Run stopped.';return;}
    if(invalid)return;
    cancel();connecting=false;error('');notice.textContent='Running Python locally…';run.textContent='Stop';
    stop=executeDraft(model.source,(err,data)=>{
      cancel();notice.textContent='';
      if(err||data.error){error(err?.message||data.error[1]);return;}
      result=data;previous=latest;latest=summary(data.rows,id);
      stats.replaceChildren();
      for(const [k,value] of Object.entries(latest)){
        const cell=div(''),delta=value-previous?.[k];
        cell.append(el('small','',k),el('strong','',fmt(value)));
        if(delta)cell.append(el('small','',(delta>0?'+':'')+fmt(delta)));
        stats.append(cell);
      }
      notice.textContent='10 seconds'+(previous?' · changes vs last run':'')+' · '+data.events.length+' steps';
      trace.hidden=false;slider.max=data.events.length-1;fault.disabled=!data.events.some(e=>e[2]>e[3]);
      seek(0);
      if(viewport.getBoundingClientRect().bottom>window.innerHeight-125||viewport.getBoundingClientRect().top<0)left.scrollIntoView({block:'center'});
    });
  }
  const resize=new ResizeObserver(draw);
  resize.observe(grid);
  const hide=()=>{if(document.hidden)pause();};
  document.addEventListener('visibilitychange',hide);
  render();
  return ()=>{cancel();resize.disconnect();document.removeEventListener('visibilitychange',hide);};
}
