import { tracks, byId, resources } from './library.js';
import { player, el } from './player.js';
import { experiment } from './labs.js';
import { examples } from './examples.js';

const $=id=>document.getElementById(id);
const key='design-lab-reviewed-v1';
let reviewed=new Set(), cleanup=()=>{}, active=null;
try {
  const saved=JSON.parse(localStorage.getItem(key)||'[]');
  if(Array.isArray(saved))reviewed=new Set(saved.filter(id=>byId.has(id)));
} catch { $('local').textContent='Review marks available this session only.'; }
function link(text,id,cls=''){
  const a=el('a',cls,text);a.href='#'+id;return a;
}
function updateReview(lesson) {
  const done=reviewed.has(lesson.id);
  $('review').textContent=done?'✓ Reviewed':'Mark reviewed';
  $('review').setAttribute('aria-pressed',done);
  const count=completed(active);
  $('progress').textContent=count+' / '+active.lessons.length;
  $('bar').max=active.lessons.length;$('bar').value=count;
  for (const a of document.querySelectorAll('[data-lesson]')) a.classList.toggle('reviewed',reviewed.has(a.dataset.lesson));
}
function drawChapters(target,current,mobile) {
  target.replaceChildren();
  for(const section of active.chapters){
    const selected=section.id===current.section.id;
    const box=el('details','chapter');box.open=selected;
    const name=el('summary');name.append(el('small','',String(section.week).padStart(2,'0')),el('span','',section.title));
    box.append(name);
    for(const lesson of section.lessons){
      const a=link(lesson.title,lesson.id);
      a.dataset.lesson=lesson.id;
      if(lesson.id===current.id)a.setAttribute('aria-current','page');
      if(mobile)a.onclick=()=>$('picker').close();
      box.append(a);
    }
    target.append(box);
  }
}
function definitions(section,query='') {
  const list=el('div','definitions');
  for(const [name,description] of section.terms){
    const term=el('details');
    term.open=Boolean(query&&[name,description].join(' ').toLowerCase().includes(query));
    term.append(el('summary','',name),el('p','',description));list.append(term);
  }
  return list;
}
function renderLesson(item) {
  $('back-map').textContent='← '+active.id.toUpperCase()+' map';
  $('back-map').href='#'+active.id;
  try {localStorage.setItem('design-last-'+active.id,item.id);}catch{ /* Browsing still works with storage disabled. */ }
  const section=item.section;
  $('topic').textContent=String(section.week).padStart(2,'0')+' / '+section.title;
  $('title').textContent=item.title;$('goal').textContent=item.goal;
  $('switch').replaceChildren(...section.lessons.map((lesson,i)=>new Option((i+1)+'. '+lesson.title,lesson.id)));
  $('switch').value=item.id;
  $('switch').onchange=()=>location.hash=$('switch').value;
  drawChapters($('chapters'),item,false);
  $('browse').onclick=()=>{
    drawChapters($('mobile-list'),item,true);updateReview(item);
    $('picker').showModal();$('mobile-list').querySelector('[aria-current]').scrollIntoView({block:'nearest'});
  };
  const snippet=examples[item.id];
  $('implementation').hidden=!snippet;
  if(snippet) {
    const card=el('details','study'),code=el('code'),pre=el('pre');
    code.textContent=snippet;
    pre.append(code);
    card.append(el('summary','','Python · inspect the working example'),el('p','muted','Run this small example with Python 3.10 or later. Change one input and try to make its assertion fail.'),pre);
    $('implementation').replaceChildren(card);
  }
  const controls=experiment($('experiment'),item.id);
  const stop=player($('player'),item,controls?.step);
  cleanup=()=>{stop();controls?.stop?.();};
  $('solution').open=false;$('question').textContent=item.question;$('answer').textContent=item.answer;
  const glossary=el('details');
  glossary.append(el('summary','','Key terms · '+section.title),definitions(section));
  $('glossary').replaceChildren(glossary);
  const next=active.lessons[active.lessons.indexOf(item)+1];
  $('next-lesson').href=next?'#'+next.id:'#'+active.id;
  $('next-lesson').textContent=next?'Next · '+next.title+' →':'Return to course map →';
  $('drill').replaceChildren(el('p','kicker','Section exercise'),el('p','',section.drill),link('Explore '+active.title+' →',active.id));
  updateReview(item);
  $('review').onclick=()=>{
    if(reviewed.has(item.id))reviewed.delete(item.id);else reviewed.add(item.id);
    try {localStorage.setItem(key,JSON.stringify([...reviewed]));} catch {$('local').textContent='Review marks available this session only.';}
    updateReview(item);
  };
}
function completed(course) {
  return course.lessons.filter(l=>reviewed.has(l.id)).length;
}
function continueLink(course){
  let last;
  try{last=localStorage.getItem('design-last-'+course.id);}catch{}
  const pending=course.lessons.find(l=>l.id===last&&!reviewed.has(l.id))||course.lessons.find(l=>!reviewed.has(l.id));
  const lesson=pending||course.lessons[0];
  return link((!pending?'Review':last||completed(course)?'Continue':'Start')+' · '+lesson.title+' →',lesson.id,'solid');
}
function overview() {
  $('path-stats').textContent=active.chapters.length+' sections · '+active.lessons.length+' animated lessons';
  $('path-name').textContent=active.title;
  $('path-blurb').textContent=active.description;
  $('path-progress').textContent=completed(active)+' of '+active.lessons.length+' reviewed';
  $('resume').replaceWith(Object.assign(continueLink(active),{id:'resume'}));
  $('filter').value='';
  $('filter').placeholder=active.placeholder;
  drawMap();
}
function drawMap() {
  const q=$('filter').value.trim().toLowerCase(),plan=$('plan');plan.replaceChildren();
  for(const section of active.chapters){
    const text=[section.title,section.subtitle,section.drill,section.scope,...section.terms.flat(),...section.lessons.flatMap(l=>[l.title,l.goal,l.question,...l.steps.map(s=>s.text)])].join(' ').toLowerCase();
    if(!text.includes(q))continue;
    const box=el('section','chapter-card'),list=el('div','topic-links');
    for(const topic of section.lessons)list.append(link((reviewed.has(topic.id)?'✓ ':'')+topic.title,topic.id));
    const info=el('details'),prompt=el('p','exercise',section.drill);
    info.append(el('summary','','Key terms and further study'),el('p','',section.scope),definitions(section,q));
    info.open=!!q&&section.terms.some(t=>t.join(' ').toLowerCase().includes(q));
    box.append(el('small','kicker','Section '+String(section.week).padStart(2,'0')+' · '+section.lessons.filter(l=>reviewed.has(l.id)).length+' / '+section.lessons.length+' reviewed'),el('h2','',section.title),el('p','',section.subtitle),list,info,prompt);
    plan.append(box);
  }
  const n=plan.children.length;
  $('results').textContent=n?n+' section'+(n===1?'':'s')+(q?' matched':' · '+active.chapters.reduce((sum,c)=>sum+c.terms.length,0)+' definitions'):'No match in this course. Try another term or switch courses above.';
}
function home() {
  $('paths').replaceChildren();
  for(const c of Object.values(tracks)){
    const card=el('section','chapter-card');
    card.append(el('small','kicker',c.lessons.length+' animated lessons'),el('h2','',c.title),el('p','',c.description),link('Open '+c.id.toUpperCase()+' course →',c.id,'advance'));
    $('paths').append(card);
  }
}
function drawResources() {
  for(const [title,links] of resources){
    const group=el('section','refs'),grid=el('div','ref-grid');group.append(el('h2','',title),grid);
    for(const [name,href,note] of links){
      const a=el('a');a.href=href;a.target='_blank';a.rel='noopener noreferrer';
      a.append(el('strong','',name+' ↗'),el('small','',note));grid.append(a);
    }
    $('references').append(group);
  }
}
$('close').onclick=()=>$('picker').close();
$('filter').oninput=drawMap;
function route(){
  cleanup();cleanup=()=>{};
  $('picker').close();
  const part=location.hash.slice(1);
  const current=byId.get(part);
  active=current?tracks[current.section.track]:Object.hasOwn(tracks,part)?tracks[part]:null;
  const view=current?'reader':active?'roadmap':part==='sources'?'sources':'home';
  for(const id of ['reader','roadmap','sources','home']) $(id).hidden=id!==view;
  document.body.dataset.track=active?.id||'';
  for(const a of document.querySelectorAll('.mast nav a,.mast .dsa')){
    if(a.hash==='#'+(active?.id||view))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  if(view==='reader')renderLesson(current);
  if(view==='roadmap')overview();
  if(view==='home')home();
  document.title=(current?.title||active?.title||$(view).querySelector('h1').textContent)+' · Design Lab';
  window.scrollTo(0,0);
}
drawResources();route();window.addEventListener('hashchange',route);

async function offline(){
  if($('portable')){$('offline').textContent='Portable offline copy';return;}
  if(location.protocol.endsWith('-extension:')){$('offline').textContent='Offline ready';return;}
  if(!isSecureContext||!('serviceWorker' in navigator))return;
  try {
    $('offline').textContent='Preparing offline copy';
    navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='OFFLINE_READY')$('offline').textContent='Offline ready';});
    const reg=await navigator.serviceWorker.register('./sw.js');
    const update=()=>{$('refresh').hidden=!(reg.waiting&&navigator.serviceWorker.controller);};
    update();reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',update));
    $('refresh').onclick=()=>{
      navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
      reg.waiting?.postMessage({type:'ACTIVATE_UPDATE'});
    };
    const ready=await navigator.serviceWorker.ready;
    ready.active?.postMessage({type:'CHECK_OFFLINE'});
  }catch{$('offline').textContent='Offline copy unavailable';}
}
offline();
