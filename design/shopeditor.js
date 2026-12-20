import {el} from './player.js';
import {boardPrograms} from './blueprint.js';
import {number} from './shopdiagnosis.js';
import {remedies} from './shopwatch.js';
import {executeDraft} from './shoprunner.js';
import {summarize,errorHelp,repair,restoreLine,componentName} from './shopresults.js';
import {liveRuns,runtimeModel,liveDiagram} from './shoplive.js';

const div=(c,t)=>el('div',c,t);
function btn(title,fn,c='light'){
  const b=el('button',c,title);b.type='button';b.onclick=fn;return b;
}
function select(label){
  const field=el('select');field.setAttribute('aria-label',label);return field;
}
function option(field,title,key){
  const item=el('option','',title);item.value=key;field.append(item);
}
const experiments=[
  ['Throttle reads','READS = 20'],['Fill every cart','BUY_PERCENT = 100'],
  ['Remove the discount','coupon = Coupon(0)'],['Limit payments','PAY_LIMIT = 5'],
  ['Run out of stock','STOCK = 1'],['Crash on commit','CRASH = True'],
  ['Compete for stock','STOCK = 10'],['Bypass the cache','HIT_PERCENT = 0'],
  ['Slow down printing','WORKERS = 1'],['Overload history','SHARD_RATE = 1'],
  ['Lose suggestions','OUTAGE = True'],['Overload photos','MB_PER_SEC = 1']
];
const saved=new Map();
function totals(panel,report,run,previous){
  const grid=div('ed-stats');
  for(const [key,name,stage] of [['visits','Visits',1],['browsed','Browsed',1],['rejected','Rejected',1],['due','Quote ¢',3],['paid','Paid',4],['declined','Sold out',5],['waiting','Waiting',9]]){
    if(run.stage<stage||report.stats[key]===undefined)continue;
    const after=report.stats[key],before=(previous||report.reference)[key];
    const cell=div('');cell.append(el('span','',name),el('strong','',number(after)));
    if(before!==undefined&&before!==after)cell.append(el('small','',(after>before?'+':'−')+number(Math.abs(after-before))));
    grid.append(cell);
  }
  panel.append(grid,div('ed-caption',previous?'Changes vs your previous run':'Changes vs the original stage with the current traffic settings'));
}

export function editor(host,program,run,s,view='code',openEditor){
  const n=run.stage,key='paper-pine-code-v1-'+n;
  let stop=null,timer=null,last=null,backup=null,paused=null;
  const intro=div('ed-intro'),grid=div('ed-grid'),left=div('ed-left'),right=div('ed-right');
  const bar=div('ed-bar'),code=el('textarea','ed-code'),gutter=el('pre','ed-gutter'),surface=div('ed-surface');
  const controls=div('ed-actions'),info=div('ed-caption'),status=div('ed-status'),jump=select('Jump to Python code');
  const wide=view!=='code';
  if(wide){left.hidden=true;grid.classList.add('live-wide');}
  const runButton=btn('Run Python',launch,'solid'),cancel=btn('Stop',()=>{abort();status.textContent='Stopped. Your edits are saved for this session.';});
  const undo=btn('Undo replacement',()=>{const old=backup;backup=null;replace(old,false);});
  const focus=btn('Find in editor',()=>locate(1));
  const [example,replacement]=experiments[n-1];
  let initial=saved.get(key);
  try{initial??=localStorage.getItem(key);}catch{}
  const prior=liveRuns.get(n);
  code.value=prior?.report.source??initial??program.source;
  code.wrap='off';code.spellcheck=false;code.autocapitalize='off';code.autocomplete='off';
  code.setAttribute('autocorrect','off');code.setAttribute('aria-label','Stage '+n+' Python source');
  code.maxLength=60000;
  code.onkeydown=e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();launch();}
    if(e.key==='Tab'&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&code.selectionStart===code.selectionEnd){
      e.preventDefault();code.setRangeText('    ',code.selectionStart,code.selectionEnd,'end');changed();
    }
    if(e.key==='Escape')runButton.focus();
  };
  code.onscroll=()=>{gutter.scrollTop=code.scrollTop;};
  function locate(line){
    pause();
    if(wide){
      const snapshot=liveRuns.get(n);
      if(snapshot)snapshot.focusLine=line;
      openEditor();return;
    }
    const lines=code.value.split('\n');
    const i=Math.max(0,Math.min(line-1,lines.length-1));
    const pos=lines.slice(0,i).reduce((v,l)=>v+l.length+1,0);
    code.focus({preventScroll:true});code.setSelectionRange(pos,pos+lines[i].length);
    code.scrollTop=Math.max(0,(i-4)*22);code.scrollLeft=0;
    surface.scrollIntoView({block:'center'});
  }
  function update(){
    const lines=code.value.split('\n');
    gutter.textContent=lines.map((_,i)=>i+1).join('\n');
    gutter.scrollTop=code.scrollTop;
    jump.replaceChildren();option(jump,'Jump to…','');
    option(jump,'Settings',1);
    for(const [i,line] of lines.entries()){
      const hit=/^(?:class |def )([a-zA-Z_]+)|^ +emit\("([a-z]+)"/.exec(line);
      if(hit)option(jump,(i+1)+' · '+(hit[1]||componentName(hit[2])),i+1);
    }
    info.textContent=code.value===program.source?'Original stage · follows Request flow settings':'Personal draft · settings come from this code';
    undo.hidden=backup===null;
  }
  function pause(){
    clearInterval(timer);timer=null;
    if(paused)paused.textContent='Play';
  }
  function abort(){
    pause();stop?.();stop=null;runButton.disabled=false;cancel.hidden=true;
  }
  function changed(){
    abort();right.replaceChildren();
    liveRuns.delete(n);
    saved.set(key,code.value);update();
    status.textContent='Edited · run again to refresh the trace.';
    try{
      if(code.value===program.source){localStorage.removeItem(key);saved.delete(key);}
      else localStorage.setItem(key,code.value);
    }catch{status.textContent+=' Storage unavailable. Draft kept in this tab.';}
  }
  function replace(source,remember=true){
    if(remember)backup=code.value;
    code.value=source;changed();
  }
  function launch(){
    abort();
    const source=code.value;
    runButton.disabled=true;cancel.hidden=false;
    status.textContent='Running Python locally…';
    right.replaceChildren();
    if(wide)right.append(div('ed-caption',status.textContent));
    stop=executeDraft(source,(err,result)=>{
      abort();
      if(err){status.textContent=err.message;right.replaceChildren(div('ed-fault',err.message));return;}
      const report=summarize(result,run,s);
      report.source=source;
      const fault=result.error|| (report.problem?[report.problem.line,report.problem.msg]:null);
      const snapshot={result,report,fault,previous:last,model:runtimeModel(result,report),map:view==='lld'?'lld':'hld'};
      liveRuns.set(n,snapshot);
      present(snapshot);
      right.scrollIntoView({block:'start'});
    });
  }
  function present(snapshot){
      const {result,report,fault,previous}=snapshot,source=report.source;
      last=previous;
      right.replaceChildren();
      if(fault){
        const [line,msg]=fault;
        const error=div('ed-fault');
        error.append(el('strong','',line?'Stopped at line '+line:'Run stopped'),el('p','',msg));
        if(line>0&&line<=result.lines.length){
          error.append(el('code','',result.lines[line-1]),btn('Edit line '+line,()=>locate(line)));
        }
        error.append(el('p','',errorHelp(msg)));
        const lineFix=restoreLine(source,last?.source||program.source,line)||restoreLine(source,program.source,line);
        if(lineFix){
          error.append(el('strong','','Try this line'),el('code','',lineFix.text),
            btn('Restore line & run',()=>{replace(lineFix.source);launch();}));
        }else if(source!==program.source)error.append(btn('Restore original & run',()=>{replace(program.source);launch();}));
        right.append(error);status.textContent='Check the error below.';
      }else{
        status.textContent='Completed · '+result.events.length+' checkpoints in 10 simulated seconds.';
        totals(right,report,run,last?.stats);
      }
      if(result.output){
        const output=el('details','ed-console');
        output.append(el('summary','','Console output'),el('pre','',result.output));right.append(output);
      }
      if(report.items.length)replay(result,report,source,last,fault,snapshot);
      else if(!fault)right.append(div('ed-fault','No request events. Restore the emit calls to visualize the request path.'));
      else right.append(div('ed-caption','No request reached a checkpoint. Fix the code and run again to build the diagrams.'));
      if(!fault)last=report;
  }
  jump.onchange=()=>{if(jump.value)locate(+jump.value);jump.value='';};
  code.oninput=changed;
  const save=btn('Save .py',()=>{
    const url=URL.createObjectURL(new Blob([code.value],{type:'text/plain;charset=utf-8'}));
    const a=el('a');a.download='store_stage_'+n+'.py';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  });
  intro.append(el('strong','','Python workshop'),el('span','','Stage '+n+' · CPython 3.14'));
  bar.append(jump,save);
  const experiment=btn(example,()=>{
    const prefix=replacement.split(' = ')[0]+' = ';
    const lines=code.value.split('\n'),at=lines.findIndex(l=>l.trimStart().startsWith(prefix));
    if(at<0){status.textContent='Restore the original setting to try this example.';return;}
    lines[at]=lines[at].slice(0,lines[at].indexOf(prefix))+replacement;
    replace(lines.join('\n'));locate(at+1);
  });
  controls.append(runButton,cancel,experiment,btn('Reset to stage',()=>replace(program.source)),undo);
  const diagram=boardPrograms.get(n);
  if(diagram)controls.append(btn('Load diagram Python',()=>{
    if(code.value===diagram)return;
    if(code.value!==program.source&&!confirm('Replace this stage’s Python draft with the diagram code? Undo replacement is available until you leave this editor.'))return;
    replace(diagram);
  }));
  cancel.hidden=true;status.setAttribute('role','status');
  const help=el('details','ed-help');
  help.append(el('summary','','How to edit and run'),el('p','','Change settings, methods or request logic. Press Ctrl + Enter to run. Escape leaves the editor. Keep simulate(), its ten seconds, the emit helper and the returned counters. The runner calls simulate() once. Use print inside it for console output.'),
    el('p','','LLD reads top-level classes and follows their calls. HLD draws the checkpoints reached each second. Add emit("audit", paid, paid, via="provider") after payment for a new branch. Without via, the map uses standard store branches or execution order.'),
    el('p','','Runs stay on this device in a disposable Python worker. The runtime has a read-only library, no network or file access to your device, a 64 MiB memory ceiling, a 12-second deadline and a 4,500-event trace limit. Drafts are saved per stage in this browser. Reset loads the latest traffic settings. Only run code you understand.'));
  surface.append(gutter,code);
  left.append(intro,info,bar,surface,controls,status,help);
  update();
  right.append(el('h2','','Trace your changes'),el('p','','Start with Run Python. Then try “'+example+'” and run again. Compare how many requests make it through each step.'),
    div('ed-tip','Run Python to update the class and architecture diagrams. Select a node to inspect its code or replay a failure.'));
  grid.append(left,right);host.append(grid);
  if(prior){
    present(prior);
    if(prior.focusLine&&!wide){const line=prior.focusLine;delete prior.focusLine;locate(line);}
  }

  function replay(result,report,source,previous,fault,snapshot){
    const {items,issues}=report;
    const marked=items.find(o=>o.lost>0&&o.lost!==o.base.lost);
    const changedStep=items.find(o=>o.input!==o.base.incoming||o.ok!==o.base.ok);
    const altered=items.find(o=>previous&&previous.items.some(p=>p.id===o.id&&p.t===o.t&&(p.ok!==o.ok||p.input!==o.input)));
    const priceChange=report.stats.due!==(previous?.stats.due??report.reference.due)&&items.find(o=>o.id==='quote');
    const start=fault?items.find(o=>o.invalid)||items.at(-1):altered||priceChange||marked||changedStep||issues[0]||items[0];
    let index=snapshot.index??items.indexOf(start),at=snapshot.at??(start.halt?Math.max(0,start.end-start.start-1):0),byLine=snapshot.byLine??!!start.halt;
    const tools=div('ed-actions'),scrub=el('input'),scene=div('ed-scene'),strip=div('ed-strip');
    const seconds=select('Replay second'),steps=select('Replay component'),selectors=div('ed-select');
    for(const t of new Set(items.map(o=>o.t)))option(seconds,'Second '+t,t);
    const prev=btn('←',()=>advance(-1)),next=btn('→',()=>advance(1));
    prev.setAttribute('aria-label','Previous trace step');next.setAttribute('aria-label','Next trace step');
    const mode=btn(byLine?'By line':'By request',()=>{pause();byLine=!byLine;mode.textContent=byLine?'By line':'By request';paint();});
    const play=btn('Play',()=>{
      if(timer){pause();return;}
      if(next.disabled){index=0;at=0;paint();}
      play.textContent='Pause';
      timer=setInterval(()=>{if(next.disabled)pause();else advance(1,true);},byLine?900:1650);
    },'solid');
    paused=play;
    const choose=(i,offset=0,lineMode=byLine)=>{
      pause();index=i;at=offset;byLine=lineMode;
      mode.textContent=byLine?'By line':'By request';paint();
    };
    seconds.onchange=()=>{
      const bucket=items.filter(o=>o.t===+seconds.value);
      choose(items.indexOf(bucket.find(o=>o.id===items[index].id)||bucket[0]));
    };
    steps.onchange=()=>choose(+steps.value);
    scrub.type='range';scrub.min=0;scrub.max=items.length-1;scrub.setAttribute('aria-label','Seek request');scrub.oninput=()=>choose(+scrub.value);
    tools.append(btn('Start',()=>choose(0)),prev,play,next,mode);
    selectors.append(seconds,steps);
    for(const item of issues)strip.append(btn(componentName(item.id)+' · '+item.t+'s',()=>choose(items.indexOf(item))));
    if(issues.length)right.append(div('ed-caption','Inspect a bottleneck or degraded step'),strip);
    if(fault)right.append(div('ed-caption','The trace includes completed checkpoints and the detected fault.'));
    const slot=div('live-slot'),mapBar=div('live-tools');
    let graph;
    function show(kind){
      snapshot.map=kind;
      graph=liveDiagram(snapshot.model,snapshot,kind,choose,locate);
      slot.replaceChildren(mapBar,graph.box);
      for(const b of mapBar.children)b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
    }
    for(const [kind,title] of [['hld','HLD flow'],['lld','LLD calls']]){
      const b=btn(title,()=>{show(kind);paint();});b.dataset.kind=kind;mapBar.append(b);
    }
    mapBar.hidden=view==='lld'||view==='hld';
    right.append(selectors,tools,scrub,slot,scene);
    show(view==='lld'?'lld':view==='hld'?'hld':snapshot.map);
    function advance(direction,auto=false){
      if(!auto)pause();
      const o=items[index];
      if(byLine&&at+direction>=0&&at+direction<o.end-o.start)at+=direction;
      else{
        index+=direction;
        at=byLine&&direction<0?Math.max(0,items[index].end-items[index].start-1):0;
      }
      paint();
    }
    function paint(){
      const o=items[index],frames=result.frames.slice(o.start,o.end);
      Object.assign(snapshot,{index,at,byLine});
      graph.paint(index,at,byLine);
      seconds.value=o.t;steps.replaceChildren();
      items.forEach((entry,i)=>{
        if(entry.t!==o.t)return;
        option(steps,componentName(entry.id),i);
      });
      steps.value=index;scrub.value=index;
      prev.disabled=index===0&&(!byLine||at===0);
      next.disabled=index===items.length-1&&(!byLine||at>=frames.length-1);
      const head=div('ed-caption','Checkpoint '+(index+1)+' of '+items.length+' · second '+o.t);
      const split=div('ed-split'),good=el('i');
      good.style.width=(o.input?100*Math.max(0,Math.min(1,o.ok/o.input)):0)+'%';split.append(good);
      if(!o.input)split.hidden=true;
      const baseline=previous?.items.find(p=>p.id===o.id&&p.t===o.t);
      const delta=div('ed-caption',!baseline&&o.base.added?'New checkpoint · '+number(o.ok)+' through':(baseline?'Prior run':'Stage original')+' · '+number(baseline?.ok??o.base.ok)+' through → '+number(o.ok)+' now');
      const title=el('strong','',o.lost<0?'More output than input':o.lost?number(o.lost)+' '+o.label:o.input?'All passed':'No incoming work');
      scene.replaceChildren(head);
      if(o.halt||o.invalid)scene.append(div('ed-fault',o.halt||o.invalid));
      else scene.append(split,title,delta);
      const frame=frames[at];
      if(frame){
        const [, ,line,fn,value]=frame;
        const box=div('py-box'),codeHead=div('py-head');
        codeHead.append(el('strong','',(frame[5]?frame[5]+'.':'')+fn+'() · '+(at+1)+' / '+frames.length));
        focus.onclick=()=>{pause();locate(line);};
        focus.className='py-button';codeHead.append(focus);
        const listing=div('py-list');
        const first=Math.max(0,at-30);
        frames.slice(first,at+31).forEach((f,offset)=>{
          const i=first+offset;
          const row=btn('',()=>{pause();at=i;byLine=true;mode.textContent='By line';paint();},'py-line'+(i===at?' py-selected':''));
          row.append(el('span','py-num',String(f[2])),el('span','py-src',(result.lines[f[2]-1]||'').trimStart()));
          row.setAttribute('aria-pressed',String(i===at));listing.append(row);
        });
        const watch=div('py-watch');
        watch.append(el('span','','L'+line),el('code','',value||'Step into the next statement'));
        box.append(codeHead,listing,watch);scene.append(box);
        listing.scrollTop=Math.max(0,listing.children[at-first].offsetTop-listing.clientHeight/2);
      }
      if(o.lost>0&&Object.hasOwn(remedies,o.id)){
        const aid=div('ed-tip',remedies[o.id]),fix=repair(source,report,o.id);
        aid.prepend(el('strong','','Original design rule · '));
        if(fix){
          if(o.id==='api'||o.id==='workers')aid.append(el('p','','Estimate based on measured capacity. Rerun to check whether it scales linearly.'));
          aid.append(el('code','',fix.before+' → '+fix.after),btn('Apply & run',()=>{replace(fix.source);launch();}));
        }
        scene.append(aid);
      }
    }
    paint();
  }
  document.addEventListener('visibilitychange',pause);
  return ()=>{abort();document.removeEventListener('visibilitychange',pause);};
}
