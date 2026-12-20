import {el} from './player.js';
import {stages,calculate} from './shop.js';
import {evolution,classes,architecture,nodeNames} from './shopplans.js';
import {limits,demand,simulate,fixFor} from './shopflow.js';
import {number,condition,explanation,suggestion,loadSummary} from './shopdiagnosis.js';

const div=(cls,text)=>el('div',cls,text);
const button=(text,fn,cls='light')=>{
  const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;
};
function link(text,id){
  const a=el('a','',text);a.href='#'+id;return a;
}
const settings={purchase:2,web:1,reads:1,hit:8,stock:5,writes:6,pay:4,workers:9,nodes:10,shardRate:10,network:12};
const origins={
  browser:'Visits',api:'Browser',cache:'Shop API',images:'Edge misses',suggest:'Shop API',
  cart:'Product pages',quote:'Cart',race:'Inventory',store:'Stock holds',commit:'Order DB',
  history:'Paid orders',queue:'Outbox',workers:'Label queue',response:'Shop API'
};
function source(id,n){
  if(id==='catalog')return n>=8?'Cache misses':'Shop API';
  if(id==='inventory')return n>=7?'Pricing':'Stock checks';
  if(id==='provider')return n>=6?'Transaction':n>=5?'Inventory':'Pricing';
  return origins[id];
}
function tone(e){
  return condition(e)&&condition(e)!=='Recovered'?(e.kind==='reject'?'bp-red':'bp-gold'):'';
}
function diagram(rows,n,events,inspect){
  const graph=div('bp-graph'),nodes=new Map();
  function box(item){
    if(!item)return div('');
    const e=events?.find(o=>o.id===item.id);
    const b=button('',()=>inspect(item),'bp-node '+(item.born===n?'bp-new ':'')+(e?tone(e):''));
    b.append(el('strong','',item.name),el('span','',item.attribute));
    if(item.method)b.append(el('code','',item.method));
    if(e)b.append(el('span','bp-count',number(e.incoming)+' in'+(condition(e)?' · '+condition(e):'')));
    nodes.set(item.id||item.name,b);
    return b;
  }
  for(const {left,right,rel,down,side} of rows){
    if(down||side){
      const paths=div('bp-row');
      for(const [text,target] of [[down,left],[null,null],[side,right]]){
        const connector=div(text?'bp-vertical':'');
        if(text&&target?.id)connector.dataset.to=target.id;
        if(text)connector.append(el('span','',text));
        paths.append(connector);
      }
      graph.append(paths);
    }
    const row=div('bp-row'),across=div('');
    if(rel&&left&&right){
      across.className='bp-across';
      if(right.id)across.dataset.to=right.id;
      across.append(el('span','',rel));
    }
    row.append(box(left),across,box(right));graph.append(row);
  }
  return {graph,nodes};
}
function scoreboard(n,totals){
  const strip=div('bp-score');
  for(const [label,key,at] of [['Browsed','browsed',1],[n<6?'Test paid':'Paid','paid',4],['Rejected','rejected',1],['Sold out','declined',5],['Labels done','fulfilled',9],['Waiting','waiting',9]]){
    if(n<at)continue;
    const cell=div(totals[key]&&key==='rejected'?'bp-red':totals[key]&&['waiting','declined'].includes(key)?'bp-gold':'');
    cell.append(el('strong','',number(totals[key])),el('span','',label));strip.append(cell);
  }
  return strip;
}
let scenario=demand();
export function studio(host,mode,n,config){
  const s=calculate(config);
  let run,timer,step=0,second=0,undo,expanded=false;
  const shell=div('bp'),top=div('shop-top'),lesson=link('',''),tabs=div('bp-tabs'),steps=div('bp-steps');
  const select=el('select');select.setAttribute('aria-label','Store stage');
  stages.forEach((stage,i)=>{
    const option=el('option','',String(i+1).padStart(2,'0')+' · '+stage.title);
    option.value=i+1;select.append(option);
  });
  select.onchange=()=>change(mode,+select.value);
  const prev=button('←',()=>change(mode,n-1)),next=button('→',()=>change(mode,n+1));
  prev.setAttribute('aria-label','Previous stage');next.setAttribute('aria-label','Next stage');
  top.append(link('← Project map','projects'),lesson);
  for(const [key,title] of [['lld','LLD classes'],['hld','HLD architecture'],['flow','Request flow']]){
    const b=button(title,()=>change(key,n),'');b.dataset.mode=key;tabs.append(b);
  }
  const body=div('bp-body');
  steps.append(prev,select,next);
  shell.append(top,el('h1','','Store design lab'),tabs,steps,body);host.append(shell);
  function pause(){
    clearInterval(timer);timer=null;
    for(const b of shell.querySelectorAll('[data-play]'))b.textContent=b.dataset.play;
  }
  function change(view,stage,auto=false){
    if(!auto)pause();
    mode=view;n=stage;step=second=0;undo=null;
    try{history.replaceState(history.state,'','#shop-'+mode+'-'+n);}catch{}
    render();
  }
  function render(){
    select.value=n;prev.disabled=n===1;next.disabled=n===12;
    lesson.href='#shop-'+stages[n-1].id;lesson.textContent='Stage '+n+' lesson & Python →';
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    body.replaceChildren();
    run=simulate(n,s,scenario);
    if(mode==='flow')traffic();
    else overview();
  }
  function overview(){
    const lld=mode==='lld',rows=lld?classes(n,s):architecture(run);
    const added=rows.flatMap(r=>[r.left,r.right]).filter(a=>a?.born===n);
    const grid=div('bp-grid'),aside=div('bp-info'),detail=div('bp-detail');
    const play=button(timer?'Pause':'Play evolution',()=>{
      if(timer){pause();return;}
      if(n===12)change(mode,1);
      timer=setInterval(()=>{
        change(mode,n+1,true);
        if(n===12)pause();
      },5500);
      body.querySelector('[data-play]').textContent='Pause';
    },'solid');
    play.dataset.play='Play evolution';
    const [title,objects,system]=evolution[n-1];
    const {graph,nodes}=diagram(rows,n,lld?null:run.events,item=>{
      pause();inspect(item);
      if(detail.getBoundingClientRect().bottom<0)detail.scrollIntoView({block:'center'});
    });
    function inspect(item){
      for(const [key,b] of nodes)b.setAttribute('aria-pressed',String(key===(item.id||item.name)));
      detail.replaceChildren(el('strong','',item.name+' · stage '+item.born),el('p','',item.detail));
      if(item.id){
        const e=run.by[item.id];
        detail.append(el('p','',number(e.incoming)+' in · '+number(e.ok)+' through · '+(condition(e)||'OK')),
          button('Replay this step →',()=>{
            change('flow',n);seekById(item.id);
            body.querySelector('.bp-info').scrollIntoView({block:'center'});
          }));
      }
    }
    const head=div('bp-head');
    head.append(el('div','kicker','Stage '+n+' / 12'),play);
    const focus=div('bp-focus');
    for(const item of added){
      const chip=button(item.name,()=>{pause();inspect(item);},'');
      chip.append(el('small','',item.method||item.attribute));focus.append(chip);
    }
    aside.append(head,el('h2','',title),el('p','',lld?objects:system),
      div('bp-changes','New or changed this stage'),focus,detail,
      el('p','bp-muted',lld?'Select a class to inspect it. Read each box as name, field and method. ◆ means ownership, 0..* means zero or more. This is a proposed object model for the Python exercises.':
      'Select a component to trace it. Counts cover '+number(scenario.visitors)+' visits in 10 seconds. Boxes show responsibilities that can share one process. Side calls return to the main path.'));
    inspect(added[0]);
    grid.append(aside,graph);body.append(grid);
  }
  let seekById;
  function traffic(){
    const inputs=div('bp-inputs'),result=div('bp-result'),error=div('bp-error');
    const fields={},slider=el('input'),quick=div('bp-quick'),more=el('details'),options=div('bp-options');
    const burst=button('All at once',()=>edit({burst:true})),steady=button('Steady',()=>edit({burst:false}));
    slider.type='range';slider.min=0;slider.max=6;slider.step=0.01;slider.setAttribute('aria-label','Visits on logarithmic scale');
    slider.oninput=()=>edit({visitors:Math.round(10**Number(slider.value))});
    function field(k){
      const [name,min,max]=limits[k],label=el('label','',name),input=el('input');
      Object.assign(input,{type:'number',inputMode:'numeric',min,max,value:scenario[k]});
      input.oninput=()=>{
        pause();
        const bad=Object.values(fields).find(f=>!f.checkValidity());
        error.textContent=bad?'Enter a whole number between '+bad.min+' and '+bad.max+'. Showing last valid results.':'';
        if(!bad)edit(Object.fromEntries(Object.entries(fields).map(([key,f])=>[key,f.valueAsNumber])),true);
      };
      input.required=true;fields[k]=input;label.append(input);return label;
    }
    const controls=div('bp-controls'),presets=div('bp-presets');
    for(const [label,v] of [['1',1],['100',100],['10k',10000],['1M',1000000]]){
      const b=button(label,()=>edit({visitors:v}));b.dataset.load=v;quick.append(b);
    }
    presets.append(slider,quick);
    controls.append(field('visitors'),presets,steady,burst);
    for(const [key,at] of Object.entries(settings))if(n>=at)options.append(field(key));
    const faults={};
    for(const [key,at,title] of [['crash',6,'Crash before commit'],['outage',11,'Suggestions down for '+s.outage+' s']]){
      if(n<at)continue;
      const b=button(title,()=>edit({[key]:!scenario[key]}));faults[key]=b;options.append(b);
    }
    options.append(button('Reset traffic',()=>edit(demand())));
    more.open=expanded;more.ontoggle=()=>{if(more.isConnected)expanded=more.open;};
    more.append(el('summary','','Capacity & faults'),options);
    const actions=div('bp-actions');
    if(n>=2)actions.append(button('Follow 1 buyer',()=>edit({visitors:1,purchase:100,burst:false})));
    actions.append(more);
    error.setAttribute('role','alert');inputs.append(controls,actions,error);
    const note=el('details','bp-note');
    note.append(el('summary','','How this simulation works'),
      el('p','','Ten one-second buckets, with no network traffic or real payments. Each API instance handles 1,000 visits/s. Rates are illustrative. Overflow is rejected immediately on the synchronous path. Only label jobs carry over. History misses need separate replay. Optional failures may overlap with successful orders.'),
      el('p','','Checkout share rounds down across successful pages. Set it to 100% to follow a single buyer. Before stage 4 all successful visits count as browsing. Stages 5–6 flag potential double promises but reconcile real stock before payment. Unpaid orders release holds.'),
      el('p','','This experiment has its own traffic, stock and capacity settings. It uses the lesson’s '+s.qty+' books per cart, $'+(s.due/100).toFixed(2)+' quote, '+s.method+' adapter, outage duration and '+s.small+' KB photos. Photo misses follow catalog misses. No retries or latency distributions are modeled.'));
    body.append(inputs,result,note);
    function edit(patch,typing=false,restore=false){
      pause();
      undo=restore?null:{scenario,total:run.total};
      scenario=demand({...scenario,...patch});run=simulate(n,s,scenario);
      second=0;step=run.issues.length?run.events.indexOf(run.issues[0]):0;
      sync(typing);
    }
    function sync(typing=false){
      if(!typing){
        error.textContent='';
        for(const [key,f] of Object.entries(fields))f.value=scenario[key];
      }
      slider.value=Math.log10(scenario.visitors);
      for(const b of quick.children)b.setAttribute('aria-pressed',String(+b.dataset.load===scenario.visitors));
      for(const [k,b] of Object.entries({...faults,burst,steady}))b.setAttribute('aria-pressed',String(k==='steady'?!scenario.burst:scenario[k]));
      summary();
    }
    function summary(){
      const first=run.issues[0];
      const banner=button((first?'First issue · ':'')+loadSummary(run),()=>{
        if(first){second=first.first;step=run.events.indexOf(first);summary();}
      },'bp-banner '+(first?tone(first):''));
      banner.disabled=!first;
      const totals=scoreboard(n,run.total),timeline=div('bp-time'),chart=div('bp-bars');
      const all=button('All',()=>{second=0;summary();});
      all.setAttribute('aria-pressed',String(!second));chart.append(all);
      const max=Math.max(1,...run.ticks.map(r=>r.queued));
      for(const r of run.ticks){
        const b=button(String(r.second),()=>{second=r.second;summary();},'');
        b.setAttribute('aria-label','Second '+r.second+', '+r.arrivals+(r.arrivals===1?' visit, ':' visits, ')+r.rejected+' rejected, '+r.queued+' labels waiting');
        b.setAttribute('aria-pressed',String(r.second===second));
        const bar=div(r.rejected?'bp-red':r.queued?'bp-gold':'');
        bar.style.height=(r.queued?Math.ceil(22*r.queued/max):r.arrivals?5:1)+'px';
        b.prepend(bar);chart.append(b);
      }
      const r=run.ticks[second-1];
      timeline.append(chart,div('bp-muted',r?'Second '+second+' · '+number(r.arrivals)+' visits · '+number(r.rejected)+' rejected · '+number(r.paid)+' paid · '+number(r.queued)+' waiting':
        '10 s totals · Pick a second to inspect it. Red marks rejections.'+(n>=9?' Bar height tracks waiting labels.':'')));
      const compare=div('bp-compare');
      if(undo){
        const old=undo.total;
        compare.append(el('span','','Before · '+number(old.rejected)+' rejected'+(n>=4?' / '+number(old.paid)+' paid':'')+(n>=9?' / '+number(old.waiting)+' waiting':'')),
          button('Undo',()=>edit(undo.scenario,false,true)));
      }
      result.replaceChildren(totals,compare,banner,timeline);
      trace();
    }
    function trace(){
      pause();
      const events=second?run.ticks[second-1].events:run.events;
      const grid=div('bp-grid'),aside=div('bp-info'),card=div('bp-card'),transport=div('bp-transport');
      const {graph,nodes}=diagram(architecture(run),n,events,item=>{
        seekById(item.id);
        if(aside.getBoundingClientRect().bottom<0)aside.scrollIntoView({block:'start'});
      });
      const back=button('←',()=>seek(step-1)),forward=button('→',()=>seek(step+1));
      back.setAttribute('aria-label','Previous request step');forward.setAttribute('aria-label','Next request step');
      const play=button('Play flow',()=>{
        if(timer){pause();return;}
        if(step===events.length-1)step=0;
        play.textContent='Pause';paint();
        timer=setInterval(()=>{step++;paint();if(step===events.length-1)pause();},2800);
      },'solid');
      play.dataset.play='Play flow';
      const seekBar=el('input');Object.assign(seekBar,{type:'range',min:1,max:events.length});
      seekBar.setAttribute('aria-label','Request step');seekBar.oninput=()=>seek(+seekBar.value-1);
      transport.append(button('Restart',()=>seek(0)),back,play,forward);
      aside.append(transport,seekBar,card);
      grid.append(aside,graph);result.append(grid);
      seekById=id=>seek(events.findIndex(e=>e.id===id));
      function seek(i){pause();step=i;paint();}
      function paint(){
        const e=events[step],status=condition(e);
        back.disabled=step===0;forward.disabled=step===events.length-1;seekBar.value=step+1;
        for(const [id,b] of nodes)b.setAttribute('aria-pressed',String(id===e.id));
        for(const line of graph.querySelectorAll('[data-to]')){
          line.classList.toggle('bp-active',line.dataset.to===e.id&&e.incoming>0);
        }
        const path=div('bp-path '+tone(e)),route=div('bp-route',number(e.incoming));
        if(e.incoming)route.append(el('i'));
        path.append(el('strong','',source(e.id,n)),route,el('strong','',nodeNames[e.id]));
        const verdict=div('bp-verdict '+tone(e),number(e.ok)+' through'+(e.lost?' · '+number(e.lost)+' '+status.toLowerCase():status?' · '+status:''));
        const header=div('kicker',(second?'Second '+second:'All 10 seconds')+' / Step '+(step+1)+' of '+events.length);
        card.replaceChildren(header,path,verdict,el('p','',explanation(run,e,s)));
        if(e.lost){
          const outcomes={reject:'Error returned',decline:'Sold out',queue:'Carry over',risk:'Recheck stock',optional:'Fallback'};
          const split=div('bp-split '+tone(e)),bar=div('');
          bar.style.width=(100*e.ok/e.incoming)+'%';
          split.append(bar);
          verdict.after(split,div('bp-loss','↳ '+outcomes[e.kind]+' · '+number(e.lost)+' of '+number(e.incoming)));
        }
        if(e.lost||status==='Recovered'){
          if(e.id==='race')card.append(button('Try atomic stock at stage 7',()=>change('flow',7)));
          else card.append(button(suggestion(run,e),()=>edit(fixFor(run,e.id)),'light bp-fix'));
        }
        if(run.issues.length){
          const links=div('bp-issues');
          for(const issue of run.issues)links.append(button(nodeNames[issue.id]+' · '+issue.first+'s',()=>{
            second=issue.first;step=run.events.indexOf(issue);summary();
          },'light '+tone(issue)));
          card.append(links);
        }
      }
      paint();
    }
    sync();
  }
  render();
  document.addEventListener('visibilitychange',pause);
  return ()=>{pause();document.removeEventListener('visibilitychange',pause);};
}
