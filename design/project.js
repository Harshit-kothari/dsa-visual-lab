import {el} from './player.js';
import {studio,currentLoad} from './shopstudio.js';
import {canvas} from './canvas.js';
import {byId} from './library.js';
import {stages,defaults,calculate,fields,valid,concepts,checkout} from './shop.js';
import {cover,drawShop,drawCheckout} from './shopart.js';
import {tasks,checks,pythonProject,expressionIndex} from './shopcode.js';

const key='design-store-v1';
const config={...defaults}, drafts={}, solved=new Set();
let last='',temporary=false;
try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  for(const k of Object.keys(fields))if(valid(k,saved?.config?.[k]))config[k]=saved.config[k];
  for(const [i,stage] of stages.entries()){
    const text=saved?.drafts?.[stage.id];
    if(typeof text==='string')drafts[stage.id]=text.slice(0,200);
    if(saved?.solved?.includes(stage.id)&&expressionIndex(tasks[i],drafts[stage.id]||'')===tasks[i].correct)solved.add(stage.id);
  }
  last=saved?.last;
}catch{temporary=true;}
function persist(){
  try{localStorage.setItem(key,JSON.stringify({config,drafts,solved:[...solved],last}));}
  catch{temporary=true;}
  if(temporary)document.getElementById('local').textContent='Storage unavailable. Project changes last for this session.';
}
function link(label,hash,cls=''){
  const a=el('a',cls,label);a.href='#'+hash;return a;
}
function btn(label,fn,cls='light'){
  const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
}
const number=i=>String(i+1).padStart(2,'0');
const where=i=>'shop-'+stages[i].id;
const titles=['Model the shop','Protect checkout','Scale the service'];
const bands=['LLD · Objects and pricing','LLD → HLD · Correctness','HLD · Traffic and recovery'];
function progress(){
  const p=el('progress');p.max=stages.length;p.value=solved.size;p.setAttribute('aria-label','Python exercises passed');
  const box=el('div','shop-progress');box.append(p,el('span','',solved.size+' / 12 checks passed'));return box;
}
function map(host){
  const head=el('div','shop-hero'),art=el('div','shop-cover'),side=el('div');
  cover(art);
  const pending=stages.findIndex(s=>s.id===last&&!solved.has(s.id));
  const start=pending>=0?pending:stages.findIndex(s=>!solved.has(s.id));
  side.append(el('div','kicker','Projects   /   E-commerce   /   01'),el('h1','','Build an online store'),
    el('p','','Take Paper & Pine from one notebook to a flash sale. Follow the money, break checkout and write the Python behind each fix.'),
    link(start<0?'Review your launch →':last?'Continue · Stage '+number(start)+' →':'Start building →',start<0?'shop-launch':where(start),'solid'),progress());
  head.append(side,art);
  const grid=el('div','shop-path');
  for(let j=0;j<3;j++){
    const col=el('section');
    col.append(el('small','kicker',bands[j]),el('h2','',titles[j]));
    stages.slice(j*4,j*4+4).forEach((s,k)=>{
      const i=j*4+k,a=link('',where(i)),done=solved.has(s.id);
      a.append(el('span',done?'passed':'',done?'✓':number(i)),el('strong','',s.title));
      if(done)a.setAttribute('aria-label',s.title+' · passed');
      col.append(a);
    });
    grid.append(col);
  }
  const routes=el('div','board-routes');
  routes.append(link('01 · Store diagrams →','shop-build-hld-12'),link('02 · Chat application →','shop-build-hld-chat1'),link('03 · URL shortener →','shop-build-hld-links'),link('04 · Notification delivery →','shop-build-hld-mail'));
  host.append(routes,head,link('Trace Python, diagrams & traffic →','shop-flow','project-entry'),grid,link('Launch report and Python downloads →','shop-launch','project-entry'),el('p','shop-note','Open any stage. Inputs, answers and progress stay in this browser. The store runs on simulated orders and never charges a card.'));
}
function downloads(host){
  function download(reference){
    const url=URL.createObjectURL(new Blob([pythonProject(config,drafts,reference)],{type:'text/plain;charset=utf-8'}));
    const a=el('a');a.href=url;a.download=reference?'shop_reference.py':'my_shop.py';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  const controls=el('div','shop-actions');
  controls.append(btn('Download my_shop.py',()=>download(false),'solid'),btn('Reference program',()=>download(true)));
  host.append(controls,el('p','shop-note','The download includes your inputs and all 12 exercises. Complete any … placeholders, review your edits and run python my_shop.py with Python 3.10 or newer. The reference program includes every solution.'));
}
function rehearsal(host,s){
  const panel=el('div','shop-frame'),art=el('div','shop-art'),story=el('div','shop-copy');
  const bar=el('div','shop-play'),select=el('select');
  select.setAttribute('aria-label','Checkout scenario');
  select.style.width='auto';
  for(const label of ['Saved setup','Successful checkout','Insufficient stock','Crash before commit'])select.add(new Option(label));
  let i=0;
  const change=[{},{stock:Math.max(s.stock,s.qty),fault:'None'},{stock:s.qty-1},{stock:Math.max(s.stock,s.qty),fault:'After order'}];
  let rows=checkout(s);
  const prev=btn('←',()=>{i--;draw();}),next=btn('Next →',()=>{i=(i+1)%rows.length;draw();},'solid');
  prev.setAttribute('aria-label','Previous checkout step');
  select.onchange=()=>{i=0;rows=checkout(calculate({...s,...change[select.selectedIndex]}));draw();};
  function draw(){
    const [name,result,detail]=rows[i];
    drawCheckout(art,rows,i,!matchMedia('(prefers-reduced-motion: reduce)').matches);
    prev.disabled=i===0;
    const end=i===rows.length-1;
    next.textContent=end?'Replay':'Next →';
    panel.dataset.phase=end?rows.length===6?'fixed':'fault':'base';
    story.replaceChildren(el('small','kicker','Trace checkout · '+(i+1)+' / '+rows.length),el('h2','',name+' · '+result),el('p','',detail));
  }
  bar.append(select,prev,next);story.setAttribute('aria-live','polite');
  panel.append(art,story,bar);host.append(panel,el('p','shop-note','Try another outcome above. The replay changes stock or interruption timing temporarily. The report below always uses your saved stage inputs.'));
  draw();
}
function report(host){
  const s=calculate(config);
  host.append(link('← Project map','projects'),el('h1','','Launch report'),progress());
  host.append(link('Stress test the complete store →','shop-flow','project-entry'));
  rehearsal(host,s);
  host.append(el('h2','shop-sub','Your saved setup'),
    el('p','','These estimates use your shared inputs and the corrected designs. The flash sale starts with fresh stock. The traffic and fulfillment tests run independently of the single purchase.'));
  const grid=el('div','shop-metrics');
  for(const [name,value,stage] of [
    ['Quote for '+s.qty+' copies','$'+(s.due/100).toFixed(2),2],
    ['Single checkout',s.committed?'Committed':s.reserved?'Rolled back':'Out of stock',5],
    ['Amount charged','$'+(s.committed*s.due/100).toFixed(2),3],
    ['Flash sale orders',s.sold+' / '+s.buyers,6],
    ['Catalog reads / s',s.reads.toLocaleString(),7],
    ['Labels waiting at 1 s',s.wait.toLocaleString(),8],
    ['Peak per shard / s',s.balanced.toLocaleString(),9],
    ['Failed calls',s.probes,10],
    ['Origin cost / hour','$'+(s.small*s.reads*.00018).toFixed(2),11]
  ]){
    const a=link('',where(stage));a.append(el('small','',name+' ↗'),el('strong','',value));grid.append(a);
  }
  host.append(grid,el('h2','','Before launch'));
  const issues=[
    !s.committed&&['Get a clean checkout. Choose no interruption and enough stock.',5],
    s.sold<s.buyers&&['Some shoppers cannot buy. Consider a waitlist or a stock limit.',6],
    s.reads>1200&&['Catalog demand exceeds the database limit of 1,200 reads/s.',7],
    s.wait>0&&['A backlog remains after one second. Measure the promised fulfillment time.',8]
  ].filter(Boolean);
  if(!issues.length)host.append(el('p','','The modeled checks fit these inputs. Try a cold cache and concurrent purchases before you increase traffic.'));
  for(const [text,i] of issues)host.append(link(text+' →',where(i),'shop-warning'));
  const next=stages.findIndex(s=>!solved.has(s.id));
  if(next!==-1)host.append(link('Next unfinished exercise · '+stages[next].title+' →',where(next),'project-entry'));
  host.append(el('h2','shop-sub','Your Python project'));downloads(host);
}

function exercise(host,i,update){
  const t=tasks[i],id=stages[i].id;
  const panel=el('section','shop-code'),code=el('pre'),before=el('code'),after=el('code');
  [before.textContent,after.textContent]=t.template.split('___');
  const answer=el('input');
  answer.type='text';answer.maxLength=200;answer.spellcheck=false;answer.autocomplete='off';
  answer.setAttribute('aria-label','Python expression');answer.setAttribute('autocapitalize','off');
  answer.placeholder='___';answer.value=drafts[id]||'';
  const preview=el('mark','',answer.value||'___');
  code.append(before,preview,after);
  const options=el('div','shop-options'),feedback=el('div','shop-feedback');
  feedback.setAttribute('aria-live','polite');
  function edit(){
    if(drafts[id]!==answer.value)solved.delete(id);
    drafts[id]=answer.value;preview.textContent=answer.value||'___';
    feedback.replaceChildren();persist();update();
    for(const [k,b] of [...options.children].entries())b.setAttribute('aria-pressed',String(k===expressionIndex(t,answer.value)));
  }
  for(const [option] of t.answers)options.append(btn(option,()=>{answer.value=option;edit();},''));
  const run=btn('Check answer',()=>{
    const rows=checks(i,answer.value,calculate(config));
    feedback.replaceChildren();
    if(!rows.length){
      feedback.append(el('p','','Type one of the three expressions shown or tap it. Other valid Python can be tested in your download.'));return;
    }
    const pass=rows.every(r=>r.expected===r.got);
    if(pass)solved.add(id);else solved.delete(id);
    persist();update();
    feedback.append(el('strong','',pass?'All '+rows.length+' checks match.':'A case failed. '+t.hint));
    rows.forEach((row,j)=>{
      const good=row.got===row.expected;
      feedback.append(el('div',good?'ok':'bad',(good?'✓ ':'× ')+(j===rows.length-1?'Your inputs · ':'')+row.call+' → '+row.got+(good?'':' · expected '+row.expected)));
    });
  },'solid');
  const hint=el('details');hint.append(el('summary','','Hint'),el('p','',t.hint));
  const explanation=el('details');explanation.append(el('summary','','See the solution'),el('pre','',t.template.replace('___',t.answers[t.correct][0])),el('p','',t.hint));
  const tools=el('div','shop-actions');
  tools.append(run,btn('Clear expression',()=>{answer.value='';edit();answer.focus();}));
  panel.append(el('span','kicker','Build · Python 3'),el('h2','','Write the missing expression'),el('p','',t.prompt),code,answer,
    el('p','shop-note','Type or tap a choice. Guided checks use built-in models. Download your code to run it in Python.'),options,tools,feedback,hint,explanation);
  const files=el('details');files.append(el('summary','','Download the project'));downloads(files);panel.append(files);
  host.append(panel);
  return ()=>{feedback.replaceChildren();};
}
function play(host,i){
  const stage=stages[i];
  last=stage.id;persist();
  let index=0,timer=null;
  const header=el('div','shop-top'),selector=el('select');
  selector.setAttribute('aria-label','Project stage');
  stages.forEach((s,j)=>selector.add(new Option(number(j)+' · '+s.title,where(j),false,i===j)));
  selector.onchange=()=>location.hash=selector.value;
  const badge=el('span','shop-status');
  function status(){badge.textContent=solved.has(stage.id)?'✓ Check passed':'Stage '+(i+1)+' / 12';}
  status();header.append(link('← Project map','projects'),badge,selector);
  const intro=el('details','shop-intro');
  intro.append(el('summary','','Start with the basics · '+concepts[i][0]),el('p','',concepts[i][1]));
  host.append(header,el('div','kicker','Paper & Pine   /   '+bands[Math.floor(i/4)]),el('h1','',stage.title),el('p','shop-goal',stage.goal),intro);
  const views=el('div','bp-links');
  for(const [mode,title] of [['lld','LLD classes'],['hld','HLD architecture'],['flow','Request flow'],['code','Edit & run Python']])views.append(link(title+' ↗','shop-'+mode+'-'+(i+1)));
  host.append(views);
  const form=el('div','shop-inputs'),error=el('small','shop-invalid');
  error.setAttribute('role','status');
  const inputs={};
  for(const key of stage.keys){
    const [name,lo,hi]=fields[key],label=el('label');
    const input=el(Array.isArray(lo)?'select':'input');
    if(Array.isArray(lo))lo.forEach(v=>input.add(new Option(v,v)));
    else{
      input.type='number';input.min=lo;input.max=hi;input.inputMode='numeric';
      input.title=lo+' – '+hi;
    }
    input.value=config[key];inputs[key]=input;
    input.oninput=apply;
    label.append(el('span','',name),input);form.append(label);
  }
  const tools=el('div','shop-actions');
  tools.append(btn('Try edge case',()=>preset(stage.edge)),btn('Reset stage',()=>preset(stage.keys.map(k=>defaults[k]))));
  form.append(tools,error);host.append(form);
  const frame=el('div','shop-frame'),art=el('div','shop-art'),note=el('div','shop-copy');
  const phase=el('div','kicker'),heading=el('h2'),body=el('p');
  note.setAttribute('aria-live','polite');note.append(phase,heading,body);
  const controls=el('div','shop-play'),seek=el('div','shop-steps'),speed=el('select');
  speed.setAttribute('aria-label','Seconds per step');
  for(const n of [3,6,10])speed.add(new Option(n+' s',n,false,n===6));
  const prev=btn('←',()=>jump(index-1)),next=btn('→',()=>jump(index+1)),play=btn('▶ Play',()=>timer?pause():start(),'solid');
  prev.setAttribute('aria-label','Previous step');next.setAttribute('aria-label','Next step');
  const counter=el('small');
  controls.append(prev,play,next,counter,speed);
  const phases=['Goal','First try','Failure','Improve','Verify'];
  phases.forEach((p,j)=>seek.append(btn(p,()=>jump(j),'')));
  frame.append(art,note,controls,seek);host.append(frame);
  const more=el('div','shop-rule');
  more.append(el('strong','','Design rule'),el('span','',stage.rule+' '),link(byId.get(stage.link).title+' ↗',stage.link));
  host.append(more);
  const clearChecks=exercise(host,i,status);
  const footer=el('div','shop-top');
  footer.append(link(i?'← Previous stage':'← Project map',i?where(i-1):'projects'),link(i===11?'Review launch →':'Next stage →',i===11?'shop-launch':where(i+1),'solid'));
  host.append(footer);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function pause(){clearInterval(timer);timer=null;play.textContent=index===4?'↻ Replay':'▶ Play';}
  function paint(){
    const s=calculate(config),[label,copy]=stage.trace(s)[index];
    phase.textContent=number(index)+' / '+phases[index];heading.textContent=label;body.textContent=copy;
    frame.dataset.phase=index===2?'fault':index>=3?'fixed':'base';
    counter.textContent=(index+1)+' / 5';
    drawShop(art,stage.id,s,index,!reduce.matches,label+'. '+copy);
    prev.disabled=index===0;next.disabled=index===4;
    [...seek.children].forEach((b,j)=>{if(index===j)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
    if(!reduce.matches)note.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300});
    if(index===4)pause();
  }
  function focusFrame(){
    const pos=frame.getBoundingClientRect();
    if(pos.height<innerHeight&&(pos.top<0||pos.bottom>innerHeight))frame.scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'});
  }
  function jump(n){index=Math.max(0,Math.min(4,n));pause();paint();focusFrame();}
  function start(){
    if(index===4)jump(0);
    focusFrame();play.textContent='Ⅱ Pause';
    timer=setInterval(()=>{index++;paint();},Number(speed.value)*1000);
  }
  function apply(){
    pause();
    const change={};
    for(const k of stage.keys){
      const [name,lo,hi]=fields[k];
      const value=Array.isArray(lo)?inputs[k].value:inputs[k].valueAsNumber;
      if(!valid(k,value)){
        error.textContent=name+' needs a whole number between '+lo+' and '+hi+'. Showing the last valid run.';return;
      }
      change[k]=value;
    }
    error.textContent='';Object.assign(config,change);persist();clearChecks();paint();
  }
  function preset(values){
    stage.keys.forEach((k,j)=>inputs[k].value=values[j]);index=0;apply();
  }
  const hide=()=>{if(document.hidden)pause();};
  document.addEventListener('visibilitychange',hide);
  speed.onchange=()=>{if(timer){pause();start();}};
  paint();
  return ()=>{pause();document.removeEventListener('visibilitychange',hide);};
}
export function project(host,part){
  host.replaceChildren();
  const board=/^shop-build-(lld|hld)-([1-9]|1[0-2]|links|mail|chat(?:[1-9]|1[0-2]))$/.exec(part);
  if(board)return canvas(host,board[1],Number(board[2])||board[2],calculate(config),currentLoad());
  const match=/^shop-(lld|hld|flow|code)(?:-([1-9]|1[0-2]))?$/.exec(part);
  if(match)return studio(host,match[1],Number(match[2]||12),config);
  if(part==='shop-launch')report(host);
  else{
    const i=stages.findIndex(s=>part==='shop-'+s.id);
    if(i>=0)return play(host,i);
    map(host);
  }
  return ()=>{};
}
