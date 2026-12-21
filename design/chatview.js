import {el} from './player.js';
import {chapters,chatStep} from './chat.js';
import {chatDemo} from './chatdemo.js';
import {deviceState} from './chatstate.js';

const div=(c,t)=>el('div',c,t);
const number=n=>n.toLocaleString('en-US');
function button(text,fn,cls='light'){
  const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;
}
const href=(view,n)=>'#shop-build-'+view+'-chat'+n;
function link(text,hash){
  const a=el('a','',text);a.href=hash;return a;
}

export function chatView(p,actions){
  const {n}=p;
  const intro=div('chat-intro'),steps=div('chat-path'),lesson=el('details','chat-lesson'),next=div('chat-next');
  const lld=el('p'),hld=el('p'),why=el('p'),progress=el('strong','kicker','Chat application · '+n+' / '+chapters.length);
  for(const [line,title,body] of [[lld,'LLD',p.lld],[hld,'HLD',p.hld],[why,'Failure & fix',p.failure]]){
    line.append(el('b','',title+'  '),body);
  }
  lesson.append(el('summary','','Design decisions & failure modes'),lld,hld,why);
  const focus=el('p','chat-focus');
  intro.append(progress,el('h1','',p.title),steps,el('p','bd-intro',p.goal),focus,lesson);
  const demo=(n===8||n===12)?chatDemo(n):null;
  if(demo)intro.append(demo.box);
  const devices=n>=8?deviceState(p,actions.seek):null;
  const scene=div('chat-scene'),sender=div('chat-bubble','Mira · Meet at six?'),route=div('chat-hop'),recipient=div('chat-bubble','Jo · Waiting');
  scene.append(sender,route,recipient);
  const fix=button('',()=>{},'solid'),guide=div('chat-guide');
  const history=div('chat-history'),metric=el('select'),bars=div('chat-bars'),reading=el('strong'),head=div('chat-metric');
  const metrics={delivered:'Delivered',queued:'Waiting',rejected:'Rejected',dropped:'Lost',duplicates:'Extra sends'};
  if(n>=11)Object.assign(metrics,{read:'Read position',seen:'Reported read'});
  if(n>=12)metrics.sealed='Still sealed';
  function measure(row,k){
    if(k==='read'||k==='seen')return plotted.events.find(e=>e[0]===row.second&&e[1]===k)?.[3]||0;
    if(k==='sealed')return plotted.meters[plotted.events.findIndex(e=>e[0]===row.second&&e[1]==='unlock')]?.[1]||0;
    return row[k];
  }
  metric.setAttribute('aria-label','Chart metric');
  for(const [key,title] of Object.entries(metrics))metric.append(new Option(title,key));
  head.append(metric,reading);history.append(head,bars);
  let plotted,second;
  function plot(){
    const k=metric.value,peak=Math.max(1,...plotted.rows.map(r=>measure(r,k)));
    bars.replaceChildren();
    for(const r of plotted.rows){
      const count=measure(r,k),target=plotted.events.findLastIndex(e=>e[0]===r.second);
      const cell=button('',()=>actions.seek(target),'chat-bar');
      cell.title='Second '+r.second+' · '+number(count)+' '+metrics[k].toLowerCase();
      cell.setAttribute('aria-label',cell.title);
      const height=el('i');
      height.style.height=(count?Math.max(2,40*count/peak):0)+'px';
      cell.append(height,el('span','',r.second));bars.append(cell);
    }
    mark();
  }
  function mark(){
    for(const [i,b] of [...bars.children].entries())b.setAttribute('aria-pressed',String(i+1===second));
    reading.textContent='Sec '+second+' · '+number(measure(plotted.rows[second-1],metric.value));
  }
  metric.onchange=plot;
  fix.hidden=true;
  const load=div('chat-load'),rateLabel=el('label','','Messages / 10 s'),rate=el('input'),burst=el('input'),burstLabel=el('label','','Burst');
  Object.assign(rate,{type:'number',min:1,max:1000000,inputMode:'numeric'});
  burst.type='checkbox';rateLabel.append(rate);burstLabel.prepend(burst);
  const trial=button(n===1?'Disconnect Jo':'Try failure',()=>actions.experiment({...p.defaults,...p.preset},true));
  rate.oninput=()=>actions.edit({visitors:rate.valueAsNumber});
  burst.onchange=()=>actions.edit({burst:burst.checked});
  load.append(rateLabel,burstLabel);
  const scale=el('select');scale.setAttribute('aria-label','Traffic presets');
  for(const [v,k] of [['','Load…'],[1,'1'],[100,'100'],[10000,'10k'],[1000000,'1M']])scale.append(new Option(k,v));
  scale.onchange=()=>{if(scale.value)actions.experiment({visitors:Number(scale.value)});scale.value='';};
  load.append(scale,trial);
  const draftKey='python-draft-'+p.id,editor=div('chat-edit'),text=el('textarea'),info=div('bd-note'),edit=button('Edit Python',()=>actions.mode(!manual));
  let manual=false,saved;
  try{saved=localStorage.getItem(draftKey);}catch{}
  text.setAttribute('aria-label','Chat stage '+n+' Python');text.maxLength=60000;text.wrap='off';
  text.spellcheck=false;text.autocapitalize='off';text.autocomplete='off';text.setAttribute('autocorrect','off');
  function changed(){
    saved=text.value;
    actions.clear();
    try{localStorage.setItem(draftKey,saved);info.textContent='Draft saved on this device. Run to redraw the trace.';}
    catch{info.textContent='Draft available until you leave this page.';}
  }
  text.oninput=changed;
  text.onkeydown=e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();actions.run();}
    if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();text.setRangeText('    ',text.selectionStart,text.selectionEnd,'end');changed();}
  };
  const buttons=div('bd-tools');
  buttons.append(button('Use diagram code',()=>{
    const source=actions.source();
    if(text.value!==source&&confirm('Replace this Python draft with the current diagram code?')){text.value=source;changed();}
  }),button('Run changes',()=>actions.run(),'solid'));
  editor.append(div('bd-note','Change a setting or method and rerun. Keep simulate(), ten seconds, the counters and a consistent emit sequence. This draft has its own replay. Switch back to edit diagram components.'),text,buttons,info);
  editor.hidden=true;
  function locate(line){
    if(!line)return;
    const lines=text.value.split('\n'),start=lines.slice(0,line-1).reduce((v,s)=>v+s.length+1,0);
    text.focus({preventScroll:true});text.setSelectionRange(start,start+(lines[line-1]?.length||0));
    text.scrollTop=Math.max(0,line-5)*21;text.scrollIntoView({block:'center'});
  }
  function mode(value){
    manual=value;editor.hidden=!manual;load.hidden=manual;
    edit.textContent=manual?'Edit diagram':'Edit Python';
    if(manual){
      text.value=saved??actions.source();
      info.textContent=saved!=null?'Loaded your saved draft. Use diagram code to import newer diagram changes.':'Starting with the generated diagram code.';
    }
  }
  function update(view,state,running){
    if(document.activeElement!==rate)rate.value=state.d.visitors;
    burst.checked=state.d.burst;
    steps.replaceChildren();next.replaceChildren();
    for(const c of chapters){
      const a=link(String(c.n),href(view,c.n));a.title=c.title;a.setAttribute('aria-label','Stage '+c.n+' · '+c.title);
      if(c.n===n)a.setAttribute('aria-current','step');
      steps.append(a);
    }
    if(n>1)next.append(link('← '+chapters[n-2].title,href(view,n-1)));
    if(n<chapters.length)next.append(link('Next · '+chapters[n].title+' →',href(view,n+1)));
    else next.append(link('All projects →','#projects'));
    focus.textContent=(view==='lld'?'LLD · '+p.lld:'HLD · '+p.hld);
    lld.hidden=view==='lld';hld.hidden=view==='hld';
    if(!running){
      if(devices)devices.box.hidden=true;
      fix.hidden=true;route.textContent=manual?'Python draft':'Ready to send';recipient.textContent='Jo · Waiting';
      sender.textContent='Mira · Meet at six?';scene.className='chat-scene';
    }
  }
  function show(data,index,row){
    devices?.paint(data,index);
    const [t,key,input,ok]=data.events[index],loss=input-ok;
    second=t;
    if(plotted!==data){
      if(!plotted){
        metric.value=n===12?'sealed':n===11?'seen':['dropped','rejected','duplicates','queued'].find(k=>data.rows.some(r=>r[k]))||'delivered';
      }
      plotted=data;plot();
    }else mark();
    const {tip,label,patch,caption:custom}=chatStep(p,data,index,row);
    const batch=data.rows[t-1],at=k=>data.events.findIndex(e=>e[0]===t&&e[1]===k);
    sender.textContent='Mira · '+number(batch.arrivals)+' sent';
    route.textContent=row.label;
    const arrived=at('inbox')>=0&&index>=at('inbox');
    recipient.textContent=key==='seen'?'Read #'+number(ok):arrived?number(batch.delivered)+' delivered':loss>0?number(loss)+' '+label:'In transit';
    scene.className='chat-scene '+(loss>0?'chat-fail':arrived?'chat-arrived':'chat-active');
    const caption=key==='receipt'?number(input)+' retried → '+number(ok)+' suppressed':
      key==='room'?number(input)+' messages → '+number(ok)+' jobs':number(input)+' in → '+number(ok)+' through';
    guide.textContent=(data.notes[index]?data.notes[index]+'. ':'')+tip;
    fix.hidden=true;
    if(patch){
      const [k,value]=Object.entries(patch)[0];
      const title=({dedup:'Enable deduplication',offline:'Bring Jo online',monotonic:'Keep highest read position'})[k]||p.limits[k][0]+' → '+number(value);
      if(manual)guide.textContent+=' Try '+k.toUpperCase()+' = '+(value===true?'True':value)+' in the draft.';
      else{
        fix.textContent=title+' · Rerun';fix.hidden=false;
        fix.onclick=()=>actions.experiment(patch,false,{t,key,loss});
      }
    }
    return row.label+' · '+(custom||caption)+(loss>0&&!custom?' · '+number(loss)+' '+label:'');
  }
  return {intro,scene,fix,guide,history,next,load,editor,edit,text,mode,update,show,locate,devices,dispose:()=>demo?.dispose()};
}
