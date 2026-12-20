import {el} from './player.js';
import {storeProgram,eventForClass} from './shopprogram.js';
import {inspectLocals,traceSecond} from './shopwatch.js';
import {nodeNames} from './shopplans.js';
import {number,condition} from './shopdiagnosis.js';

function btn(label,action){
  const b=el('button','py-button',label);
  b.type='button';b.onclick=action;return b;
}
function download(program,n){
  const url=URL.createObjectURL(new Blob([program.source],{type:'text/plain;charset=utf-8'}));
  const a=el('a');a.href=url;a.download='store_stage_'+n+'.py';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function syntax(code){
  const span=el('span','py-src');
  for(const word of code.split(/(#.*$|"[^"]*"|\b(?:class|def|from|import|if|else|in|for|return|and|or|not|True|False|None|self|\d+)\b)/g)){
    if(!word)continue;
    if(/^(#|"|\d)/.test(word))span.append(el('span',word[0]==='#'?'py-comment':'py-literal',word));
    else if(/^[a-zA-Z]+$/.test(word))span.append(el('span','py-key',word));
    else span.append(document.createTextNode(word));
  }
  return span;
}
function listing(program,indices,action,indent=0){
  const code=el('div','py-list');
  for(const [offset,i] of indices.entries()){
    const line=action?btn('',()=>action(offset)):el('div');
    line.className='py-line';line.dataset.line=i;
    line.append(el('span','py-num',String(i+1)),syntax(program.lines[i].slice(indent)||' '));
    code.append(line);
  }
  return code;
}
function openSource(host,program,n,active,pause){
  pause();
  const dialog=el('dialog','py-dialog'),header=el('div','py-head');
  dialog.setAttribute('aria-label','Stage '+n+' Python program');
  header.append(el('strong','','Stage '+n+' · Python 3.10+'),btn('Save .py',()=>download(program,n)),btn('Close',()=>dialog.close()));
  const list=listing(program,program.lines.map((_,i)=>i));
  for(const i of active)list.children[i].classList.add('py-selected');
  dialog.append(header,el('p','py-help','Run python store_stage_'+n+'.py locally. One loop iteration models one second. Each cart and payment batch represents identical orders.'),list);
  host.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.showModal();
  list.scrollTop=Math.max(0,list.children[active[0]].offsetTop-list.clientHeight/3);
}
function diffRows(oldLines,newLines){
  const rows=[];
  for(const line of oldLines)if(!newLines.includes(line))rows.push(['−',line.trimStart()]);
  for(const line of newLines)if(!oldLines.includes(line))rows.push(['+',line.trimStart()]);
  return rows;
}
function patch(rows){
  const box=el('div','py-patch');
  for(const [symbol,code] of rows)box.append(el('code',symbol==='+'?'py-add':'py-remove',symbol+' '+code));
  return box;
}
function changes(run,s,program){
  const prior=storeProgram({...run,stage:run.stage-1},s),diff=el('details','py-diff');
  const rows=[];
  for(const section of ['settings','blocks','calls']){
    const keys=new Set([...Object.keys(prior[section]),...Object.keys(program[section])]);
    for(const k of keys){
      const get=p=>[p[section][k]??[]].flat().map(i=>p.lines[i]);
      const delta=diffRows(get(prior),get(program));
      if(!delta.length)continue;
      if(section!=='settings')rows.push(el('strong','',nodeNames[k]||k));
      rows.push(patch(delta));
    }
  }
  diff.append(el('summary','','Changes since stage '+(run.stage-1)),...rows);
  return diff;
}
const valueText=x=>x===null?'None':typeof x==='boolean'?(x?'True':'False'):JSON.stringify(x);
export function codePane(program,run,s,key,pause,live=null){
  const n=run.stage,id=eventForClass[key]||key;
  const isClass=!!program.blocks[key],indices=isClass?program.blocks[key]:program.calls[id];
  const box=el('div','py-box'),head=el('div','py-head'),meta=el('strong','','Python · '+(isClass?key:nodeNames[id]));
  const t=live?traceSecond(run,live.event,live.second):0;
  const locals=live?inspectLocals(run,s,t,id):[];
  const list=listing(program,indices,live?.seek,isClass?0:8);
  const watch=el('div','py-watch');
  let current=0;
  head.append(meta,btn('Full code',()=>openSource(box,program,n,live?[indices[current]]:indices,pause)),btn('Save .py',()=>download(program,n)));
  const edit=el('a','py-open','Edit & run this stage →');
  edit.href='#shop-code-'+n;
  box.append(head,list,edit);
  if(live){
    const active=run.ticks[t-1].events.find(e=>e.id===id);
    const hint=active.incoming?'Tap a line to inspect it.':'No arrivals here. Only batch bookkeeping runs.';
    box.append(watch,el('p','py-help','Second '+t+' · '+(live.second?'Selected second':'Sample from the 10 s run')+' · '+hint));
  }else{
    if(n>1){
      const diff=changes(run,s,program);
      diff.ontoggle=()=>{if(diff.open)pause();};
      box.append(diff);
    }
  }
  function mark(i){
    current=i;
    for(const [index,line] of [...list.children].entries()){
      line.classList.toggle('py-selected',index===i);
      line.setAttribute('aria-pressed',String(index===i));
    }
    const local=locals[i];
    const name=local.key.replace('.N1.', '["N1"].');
    watch.replaceChildren(el('span','','L'+(indices[i]+1)),el('code','',name+' = '+valueText(local.value)));
  }
  return {box,mark,length:indices.length};
}

export function fixReport(oldRun,run,id,program,s){
  const after=run.by[id],before=oldRun.by[id],old=storeProgram(oldRun,s);
  const box=el('div','py-report'),rows=[];
  for(const [key,i] of Object.entries(program.settings)){
    const prior=old.settings[key];
    if(prior!==undefined&&old.lines[prior]!==program.lines[i])rows.push(...diffRows([old.lines[prior]],[program.lines[i]]));
  }
  if(oldRun.stage!==run.stage){
    const prev=id==='race'?'inventory':id;
    const oldCode=old.calls[prev].map(i=>old.lines[i]);
    const newCode=(id==='catalog'?[...program.calls.cache,...program.calls.catalog]:program.calls[prev]).map(i=>program.lines[i]);
    rows.push(...diffRows(oldCode,newCode));
  }
  const label=before.kind==='queue'?'Peak queue':condition(before);
  const count=e=>before.kind==='queue'?e.extra:e?.lost||0;
  const summary=el('div','py-pair');
  summary.append(el('span','',label),el('del','',number(count(before))),el('strong','','→ '+number(count(after))));
  const impact=run.total.rejected-oldRun.total.rejected;
  box.append(el('strong','',nodeNames[id]+' · same '+number(run.d.visitors)+' visits'),patch(rows),summary,
    el('p','py-help',oldRun.stage!==run.stage?'Stage '+oldRun.stage+' → '+run.stage+' also applies all intervening design changes.':
      impact===0?(run.issues.length?'Total rejections unchanged. Check the remaining constraints.':'All demand now fits for these inputs.'):number(Math.abs(impact))+(impact<0?' fewer':' more')+' total rejections across the run.'));
  return box;
}
