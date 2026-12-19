import { controls as inputControls, ranges } from './inputs.js';
import { models, renderModel } from './models.js';
import { phases } from './course.js';
import { illustrations, drawIllustration } from './scenes.js';

export function el(tag, cls='', text='') {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  node.textContent=text;
  return node;
}
const svg=(tag,attrs={})=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,String(v));
  return node;
};
const icons={
  person:'M17 7a5 5 0 1 0-10 0 5 5 0 0 0 10 0M3 22v-2q0-6 9-6t9 6v2',
  data:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 1 0 18 0V6M3 12a9 3 0 1 0 18 0',
  cloud:'M7 19h11a5 5 0 1 0 0-10A7 7 0 0 0 4 11a4 4 0 0 0 3 8Z',
  screen:'M3 3h18v14H3zM12 17v4M7 21h10M7 8l3 2-3 2M13 12h4',
  file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h6',
  stack:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M10 18h4',
  service:'M3 3h18v7H3zM3 14h18v7H3zM6 6.5h2M6 17.5h2',
  graph:'M3 3v18h18M6 16l5-6 4 3 6-9'
};
function glyph(kind) {
  const icon=svg('svg',{viewBox:'0 0 24 24',width:23,height:23,fill:'none',stroke:'currentColor','stroke-width':1.65,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'});
  icon.append(svg('path',{d:icons[kind]}));
  return icon;
}
function symbol(name,i) {
  for(const [regex,type] of [
    [/phone/i,'phone'],[/buyer|visitor|creator|customer|viewer|sender|reader|editor|writer|shopper|rider|^jo$|^lee$|^sam$/i,'person'],
    [/store|database|table|cache|replica|primary|shard|ledger|catalog|history|account|backup|row|log/i,'data'],
    [/receipt|order|document|result|reply|messages|posts/i,'file'],
    [/measure|budget|trace|review|analytics|test/i,'graph'],[/dns|edge|network|cdn|region/i,'cloud'],
    [/browser|client|app|checkout|kiosk/i,'screen'],[/queue|model|index|features/i,'stack']
  ]) if(regex.test(name))return type;
  return ['screen','service','stack','file'][i];
}
function flow(host,lesson,index,animate) {
  const frame=lesson.steps[index], base=el('div','sequence'), heads=el('div','participants');
  base.setAttribute('role','img');
  base.setAttribute('aria-label',lesson.steps.slice(0,index+1).map(s=>lesson.nodes[s.from]+' to '+lesson.nodes[s.to]+', '+s.label).join('. '));
  lesson.nodes.forEach((name,i)=>{
    const actor=el('div','actor'+(frame.from===i||frame.to===i?' lit':''));
    actor.append(glyph(symbol(name,i)),el('strong','',name));
    heads.append(actor);
    const rail=el('i','rail');
    rail.style.left=(12.5+25*i)+'%';
    base.append(rail);
  });
  host.replaceChildren(base);base.append(heads);
  const width=Math.max(240,base.clientWidth);
  lesson.steps.slice(0,index+1).forEach((s,k)=>{
    const row=el('div','arrow-row '+(k===index?'now ':'')+(k===2?'fault':k>=3?'solved':''));
    const x=i=>width*(.125+.25*i), a=x(s.from), b=x(s.to), local=a===b;
    const dir=local?(s.from>1?-1:1):Math.sign(b-a);
    const canvas=svg('svg',{width:'100%',height:48,viewBox:'0 0 '+width+' 48','aria-hidden':'true'});
    const route=local?'M'+a+' 27h'+dir*32+'v14H'+a:'M'+a+' 34H'+b;
    const path=svg('path',{d:route,fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linejoin':'round',pathLength:1});
    const y=local?41:34,sign=local?-dir:dir;
    canvas.append(path,svg('circle',{cx:a,cy:local?27:y,r:3,fill:'currentColor'}),svg('path',{d:'M'+(b-7*sign)+' '+(y-5)+'L'+b+' '+y+'L'+(b-7*sign)+' '+(y+5),stroke:'currentColor','stroke-width':2,fill:'none'}));
    const caption=el('span','arrow-label',s.label);
    row.append(canvas,caption);base.append(row);
    const half=caption.offsetWidth/2+3;
    caption.style.left=Math.max(half,Math.min(width-half,(a+b)/2+(local?dir*20:0)))+'px';
    if(k===index&&animate){
      path.animate([{strokeDasharray:'1',strokeDashoffset:'1'},{strokeDasharray:'1',strokeDashoffset:'0'}],{duration:580,easing:'ease-out'});
      const bead=svg('circle',{r:5,fill:'currentColor'});
      bead.style.offsetPath='path("'+route+'")';
      canvas.append(bead);
      bead.animate([{offsetDistance:'0%',opacity:0},{opacity:1,offset:.15},{offsetDistance:'100%',opacity:0}],{duration:760,easing:'ease-in-out',fill:'forwards'});
    }
  });
}
// Playback changes only the cursor. Back, scrub, restart and replay all use
// the same state, so a previous timer or animation cannot change a new lesson.
export function player(host,model,onStep) {
  const steps=model.steps;
  const card=el('div','player'), scene=el('div','scene'), side=el('div','explain');
  const count=el('div','kicker'), title=el('h2'), story=el('p'), caption=el('div','route-name');
  side.setAttribute('aria-live','polite');side.append(count,title,story,caption);
  const controls=el('div','controls'), strip=el('div','step-list'), scrub=el('input');
  scrub.type='range';scrub.min='0';scrub.max=steps.length-1;scrub.setAttribute('aria-label','Step');
  const speed=el('select');speed.setAttribute('aria-label','Seconds per step');
  for(const rate of [3,5,8,12])speed.add(new Option(rate+' s',rate,false,rate===5));
  const previous=el('button','transport','←'), play=el('button','solid','▶ Play'), next=el('button','transport','→');
  previous.setAttribute('aria-label','Previous step');next.setAttribute('aria-label','Next step');
  const position=el('small','counter');
  controls.append(previous,play,next,scrub,position,speed);card.append(scene,side,controls);
  const spec=models[model.id];
  const top=el('div','diagram-mode'),modes=el('div','segment');
  let view='Explore';
  const [,,extraName,,,initial]=ranges[model.id];
  const labels=['Explore','Sequence'];
  if(Object.hasOwn(illustrations,model.id))labels.push('Illustration');
  for(const name of labels){
    const button=el('button','',name);
    button.onclick=()=>{view=name;paint();};
    modes.append(button);
  }
  const compare=el('button','compare-button','Compare designs');
  const pair=el('div','design-pair');
  compare.setAttribute('aria-expanded','false');
  pair.hidden=true;
  compare.onclick=()=>{
    pause();pair.hidden=!pair.hidden;
    compare.textContent=pair.hidden?'Compare designs':'Close comparison';
    compare.setAttribute('aria-expanded',String(!pair.hidden));
    if(!pair.hidden){compareRuns();pair.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});}
  };
  const inputs=inputControls(model.id,spec,el,value=>{
    current=value;context.open=false;pause();paint();
  });
  let current=inputs.initial;
  top.append(modes,compare);
  let compared;
  function compareRuns(){
    compared=current;
    pair.replaceChildren();
    for(const step of [2,4]){
      const col=el('section'),graphic=el('div');
      const message=renderModel(graphic,model,step,current,!reduced.matches,true);
      col.append(el('strong','',step===2?'03 · First design':'05 · After the change'),graphic,el('p','',message));
      pair.append(col);
    }
  }
  const art=el('div','art'),result=el('div','live-result'),context=el('details','example-context');
  result.setAttribute('aria-live','polite');
  const original=el('strong'),example=el('p');
  context.append(el('summary','','Original walkthrough · '+spec.choices[0]+(extraName?' / '+initial:'')),original,example);
  context.ontoggle=()=>{if(context.open)pause();};
  side.append(context);
  host.replaceChildren(top,inputs.editor,card,strip,pair);
  let index=0,timer=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const paint=(motion=true)=>{
    const s=steps[index], animate=motion&&!reduced.matches;
    const phase=phases[index];
    count.textContent='0'+(index+1)+'  /  '+phase;
    side.className='explain'+(index===2?' fault':index>=3?' solved':'');
    caption.textContent=model.nodes[s.from]+(s.from===s.to?' · local change':' → '+model.nodes[s.to]);
    for(const button of modes.children)button.setAttribute('aria-pressed',button.textContent===view);
    const custom=current.value!==spec.choices[0]||current.extra!==initial;
    inputs.editor.hidden=compare.hidden=view!=='Explore';
    if(view!=='Explore'){pair.hidden=true;compare.textContent='Compare designs';compare.setAttribute('aria-expanded','false');}
    else if(!pair.hidden&&compared!==current)compareRuns();
    const changed=view==='Explore'&&custom;
    if(custom&&!changed)count.textContent+=' · Original example';
    context.hidden=!changed;
    caption.hidden=changed;
    result.hidden=changed;
    if(changed){
      original.textContent=s.label;
      example.textContent=s.text;
      title.textContent=spec.control+' · '+current.value+(extraName?' / '+extraName+' · '+current.extra:'');
    }else{
      context.open=false;
      title.textContent=s.label;
      story.textContent=s.text;
    }
    scene.classList.toggle('exploring',view==='Explore');
    if(view==='Explore'){
      if(scene.firstChild!==art)scene.replaceChildren(art,result);
      const message=renderModel(art,model,index,changed?current:0,animate);
      if(changed)story.textContent=message;
      else result.replaceChildren(el('strong','',index===0?'Starting point':index<3?'First design':'Improved design'),el('span','',message));
      result.dataset.phase=index===2?'limit':index>=3?'fixed':'base';
      if(animate)art.animate([{opacity:.65},{opacity:1}],{duration:250});
      if(animate&&!changed)result.animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:280});
    }else if(view==='Illustration')drawIllustration(scene,model,index,animate);
    else flow(scene,model,index,animate);
    onStep?.(index,animate,changed);
    scrub.value=index;position.textContent=(index+1)+' / '+steps.length;
    previous.disabled=index===0;next.disabled=index===steps.length-1;
    [...strip.children].forEach((btn,i)=>{if(i===index)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');});
    if(animate)side.animate([{opacity:.45,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:240});
    if(index===steps.length-1) pause();
  };
  function pause(){
    clearInterval(timer);timer=null;
    play.textContent=index===steps.length-1?'↻ Replay':'▶ Play';
  }
  // Keep the controls and the drawing together when the learner jumps
  // between phases. Never reposition the page during automatic playback.
  function framePlayer(){
    const area=host.getBoundingClientRect();
    if(area.top>=-8&&card.getBoundingClientRect().bottom<=innerHeight)return;
    const target=area.height<=innerHeight-16?host:card;
    if(target.offsetHeight<=innerHeight)target.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  }
  function move(i,frame=true){
    index=Math.min(steps.length-1,Math.max(0,i));pause();paint();
    if(frame)framePlayer();
  }
  function start(){
    if(index===steps.length-1)move(0,false);
    framePlayer();
    play.textContent='Ⅱ Pause';
    timer=setInterval(()=>{index++;paint();},Number(speed.value)*1000);
  }
  steps.forEach((s,i)=>{
    const btn=el('button','jump');
    btn.setAttribute('aria-label','Step '+(i+1)+' · '+(phases[i]));
    btn.append(el('small','',String(i+1).padStart(2,'0')),el('span','',phases[i]));
    btn.onclick=()=>move(i);strip.append(btn);
  });
  previous.onclick=()=>move(index-1);next.onclick=()=>move(index+1);
  play.onclick=()=>timer?pause():start();
  speed.onchange=()=>{if(timer){pause();start();}};
  scrub.oninput=()=>move(Number(scrub.value),false);
  scrub.onchange=framePlayer;
  let width=0;
  const observer=new ResizeObserver(()=>{if(width!==scene.clientWidth){width=scene.clientWidth;paint(false);}});
  observer.observe(scene);
  const visibility=()=>{if(document.hidden)pause();};
  document.addEventListener('visibilitychange',visibility);
  paint(false);
  return ()=>{pause();observer.disconnect();document.removeEventListener('visibilitychange',visibility);};
}
