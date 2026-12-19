import {extraPractice} from './workshops.js';
import {challenges} from './practice.js';
import {exercises} from './exercises.js';
import {el} from './player.js';
import {models} from './models.js';

export const problems={...extraPractice,...challenges,...exercises};
const key='design-practice-v1';
let saved={};
try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
export const solved=new Set(Array.isArray(saved.solved)?saved.solved.filter(k=>Object.hasOwn(problems,k)):[]);
export const drafts=Object.create(null);
for(const id of Object.keys(problems))if(typeof saved.drafts?.[id]==='string')drafts[id]=saved.drafts[id];
function persist(label){
  try{localStorage.setItem(key,JSON.stringify({solved:[...solved],drafts}));label.textContent='Saved in this browser';}
  catch{label.textContent='Storage unavailable. Kept for this session.';}
}
function reveal(name,copy){
  const card=el('details');
  card.append(el('summary','',name),el('p','',copy));
  return card;
}
export function breakdown(item,host){
  const spec=models[item.id],object=item.section.track==='lld';
  const [start,first,limit,edit,verify]=item.steps;
  const actor=s=>item.nodes[s.from];
  host.replaceChildren();
  for(const [title,copy,detail] of [
    ['Define success',start.text],
    [object?'Assign responsibilities':'Trace the data','Sketch '+item.nodes.join(', ')+'. Give each '+(object?'object a rule it owns.':'participant a job and name the data it stores.')+' Use Sequence to check the actual order of calls.'],
    ['Build the simplest version',first.text],
    ['Find a counterexample','Set “'+spec.control+'” to '+spec.choices[0]+', then try '+spec.choices[1]+'. Predict what happens at '+actor(limit)+'.',limit.text],
    ['Change one decision','Decide what '+actor(edit)+' must do differently. What extra work does this introduce?',edit.text],
    ['Verify the result','Replay both inputs. Explain how you would check the outcome without looking at this diagram.',verify.text]
  ]){
    const li=el('li');li.append(el('strong','',title),el('p','',copy));
    if(detail)li.append(reveal('Compare your reasoning',detail));
    host.append(li);
  }
}
export function practiceCard(item,host,standalone,course,onChange){
  const id=item.id,[prompt,hint,solution]=problems[id],status=el('small');
  const input=el('textarea'),mark=el('button','light');
  input.value=drafts[id]||'';
  input.rows=standalone?6:4;input.maxLength=6000;
  input.setAttribute('aria-label','Your solution');
  input.placeholder=course.id==='lld'?'What should always hold? Which object owns that rule? Sketch a failing test and your fix.':'Trace one request. Where could it fail? Estimate the load, propose a fix and name a check.';
  status.textContent=input.value?'Draft saved in this browser':'Notes stay in this browser';
  input.oninput=()=>{
    if(input.value)drafts[id]=input.value;else delete drafts[id];
    persist(status);
  };
  const state=()=>{
    const done=solved.has(id);
    mark.textContent=done?'✓ Solved':'Mark solved';
    mark.setAttribute('aria-pressed',done);
  };
  state();
  mark.onclick=()=>{
    if(solved.has(id))solved.delete(id);else solved.add(id);
    state();persist(status);onChange();
  };
  const tools=el('div','between'),actions=el('div','between');
  tools.append(mark,status);
  const all=el('a','','All '+course.id.toUpperCase()+' problems');all.href='#practice-'+course.id;
  const practice=el('a','advance',standalone?'Study the example →':'Practice on its own →');
  practice.href='#'+(standalone?'':'try-')+id;
  actions.append(all,practice);
  host.replaceChildren(el('div','kicker','Practice · new situation'),el('h2','',prompt),input,reveal('Give me a hint',hint),reveal('See the worked check',solution),tools,actions);
  if(standalone){
    const next=course.lessons[course.lessons.indexOf(item)+1];
    if(next){
      const a=el('a','next-practice','Next problem · '+next.title+' →');
      a.href='#try-'+next.id;host.append(a);
    }
  }
}
