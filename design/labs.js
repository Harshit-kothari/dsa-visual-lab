import {el} from './player.js';

const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
const noMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

export function workload(users, workers, rate, payload, burst) {
  for(const [n,limit] of [[users,1e6],[workers,1e4],[rate,1e5],[payload,1e6]]){
    if(!Number.isSafeInteger(n)||n<1||n>limit)throw RangeError('Outside simulation range');
  }
  let arrived=0,done=0;
  return Array.from({length:11},(_,t)=>{
    arrived=burst?(t?users:0):Math.floor(users*t/10);
    done=Math.min(arrived,done+workers*rate);
    return {t,arrived,done,waiting:arrived-done,bytes:done*payload};
  });
}

export function increments(order) {
  const route=order==='overlap'?['A','B','A','B']:['A','A','B','B'];
  const local={A:null,B:null},frames=[];
  let count=0;
  frames.push({count,...local,action:'Start both workers with a shared count of zero.'});
  for(const actor of route){
    let action;
    if(local[actor]===null){
      local[actor]=count+1;
      action=actor+' reads '+count+' and computes '+local[actor]+'.';
      if(order==='lock'&&actor==='A')action+=' B waits on the lock.';
    }else{
      count=local[actor];
      action=actor+' writes '+count+'.'+(order==='lock'?' Release the lock.':'');
    }
    frames.push({count,...local,action});
  }
  return frames;
}

function group(host,title){
  const panel=el('section','lab'),head=el('div','between');
  head.append(el('h2','',title));panel.append(head);host.append(panel);
  return panel;
}
function metric(label,value){
  const cell=el('div','value');
  cell.append(el('small','',label),el('strong','',String(value)));
  return cell;
}
function select(label,options){
  const field=el('label','',label),input=el('select');
  for(const [text,value] of options)input.add(new Option(text,value));
  field.append(input);return {field,input};
}
function timeline(panel,last,render){
  const controls=el('div','timeline'),play=el('button','solid','▶ Run'),scrub=el('input'),label=el('small');
  scrub.type='range';scrub.min=0;scrub.max=last;scrub.setAttribute('aria-label','Experiment step');
  controls.append(play,scrub,label);panel.append(controls);
  let tick,at=0;
  function stop(){clearInterval(tick);tick=null;play.textContent=at===last?'↻ Replay':'▶ Run';}
  function paint(n){
    at=n;scrub.value=n;label.textContent=n+' / '+last;render(n);
    if(at===last)stop();
  }
  scrub.oninput=()=>{stop();paint(+scrub.value);};
  play.onclick=()=>{
    if(tick)return stop();
    if(at===last)paint(0);
    play.textContent='Ⅱ Pause';
    tick=setInterval(()=>paint(at+1),last===4?1250:650);
  };
  const reset=()=>{paint(0);stop();};
  reset();
  const visibility=()=>{if(document.hidden)stop();};
  document.addEventListener('visibilitychange',visibility);
  return {reset,finish(){stop();document.removeEventListener('visibilitychange',visibility);}};
}

function race(host){
  const panel=group(host,'Try a different execution order');
  const policy=select('Schedule',[['Overlap reads','overlap'],['One at a time','serial'],['Protect both operations with a lock','lock']]);
  const stats=el('div','values'),note=el('p');
  panel.append(policy.field,stats,note);
  const clock=timeline(panel,4,n=>{
    const frame=increments(policy.input.value)[n];
    stats.replaceChildren(metric('A computed',frame.A??'–'),metric('Shared count',frame.count),metric('B computed',frame.B??'–'));
    const failed=n===4&&frame.count!==2;
    stats.classList.toggle('warning',failed);
    note.textContent=frame.action+(n===4?(failed?' One increment was lost.':' Both increments survived.'):'');
  });
  policy.input.onchange=clock.reset;
  panel.append(el('small','','This model splits each increment into a read and a write. Compare all three schedules before opening Python.'));
  return {stop:clock.finish};
}

function capacity(host){
  const panel=group(host,'Try a ten-second traffic window');
  const fields=el('form','fields'),inputs=[];
  const defaults=[['Requests',10000,1e6],['Workers',4,1e4],['Per worker / s',120,1e5],['Bytes per reply',10000,1e6]];
  for(const [name,value,max] of defaults){
    const label=el('label','',name),input=el('input');
    input.type='number';input.inputMode='numeric';input.min=1;input.max=max;input.value=value;input.required=true;
    label.append(input);fields.append(label);inputs.push(input);
  }
  const arrival=select('Arrival pattern',[['Spread over 10 seconds','steady'],['All at once','burst']]);
  const presets=el('div','presets'),chart=el('div','queue-chart'),bars=[],summary=el('div','values'),note=el('p');
  for(let i=0;i<10;i++){
    const column=el('div','column'),done=el('i','done'),pending=el('i','waiting');
    column.append(pending,done);chart.append(column);bars.push([done,pending]);
  }
  panel.append(fields,presets,arrival.field,chart,el('small','','Each bar is one second. Green shows completed requests. Orange shows the queue.'),summary,note);
  let frames;
  function render(n){
    if(!frames)return;
    const total=+inputs[0].value;
    bars.forEach(([done,pending],i)=>{
      const f=frames[i+1];
      done.style.height=(i<n?100*f.done/total:0)+'%';
      pending.style.height=(i<n?100*f.waiting/total:0)+'%';
      done.parentElement.title=(i+1)+' s · '+fmt(f.done)+' complete, '+fmt(f.waiting)+' waiting';
    });
    const f=frames[n];
    summary.replaceChildren(metric('Complete',fmt(f.done)),metric('Queued',fmt(f.waiting)),metric('Sent',fmt(f.bytes/1e6)+' MB'));
    const rate=inputs[1].value*inputs[2].value;
    note.textContent=n+' s · '+fmt(f.arrived)+' arrived. Capacity is '+fmt(rate)+'/s.'+(n===10?' With no new arrivals the queue needs '+Math.ceil(f.waiting/rate)+' more whole seconds.':'');
  }
  const clock=timeline(panel,10,render);
  function reset(){
    frames=fields.checkValidity()?workload(...inputs.map(i=>+i.value),arrival.input.value==='burst'):null;
    panel.querySelectorAll('.timeline button,.timeline input').forEach(c=>c.disabled=!frames);
    if(!frames){
      note.textContent='Enter whole numbers in the allowed range.';
      summary.replaceChildren();
      for(const pair of bars)for(const bar of pair)bar.style.height='0%';
    }
    clock.reset();
  }
  for(const users of [1,100,10000,1000000]){
    const button=el('button','light',fmt(users));
    button.onclick=()=>{inputs[0].value=users;reset();};
    presets.append(button);
  }
  fields.onsubmit=e=>e.preventDefault();fields.oninput=arrival.input.onchange=reset;
  reset();
  panel.append(el('small','','Estimates only. Arrivals enter at the start of each second. Independent workers drain an unlimited queue. No retries, drops or protocol overhead.'));
  return {stop:clock.finish};
}

// The row at each cursor is an immutable snapshot. Rewinding and resizing
// reproduce the same scene without executing user-provided code.
export const snapshots={
  identity:['Playlist memory',['Morning','List objects','Evening'],[
    ['[]','1 shared','[]'],['Sunrise','1 shared','Sunrise'],['Sunrise','1 shared','Sunrise'],['[]','2 separate','[]'],['Sunrise','2 separate','[]']]],
  request:['Message state',['Phone','Saved rows','Friend'],[
    ['Sending',0,'Offline'],['Waiting',1,'Offline'],['Timed out',1,'Offline'],['Retry #41','1 unique','Syncing'],['Saved',1,'Hi']]],
  encapsulation:['Wallet state',['Charge','Balance','Outcome'],[
    [40,30,'Pending'],[40,30,'Unchecked'],[40,'−10','Invalid'],[40,30,'Rejected'],[0,30,'Unchanged']]],
  vending:['Credit and change',['Credit','Drink','Refund'],[
    [5,'Ready',0],[0,'Moving',0],[0,'Jammed',0],[5,'Reserved',0],[0,'Released',5]]],
  expenses:['Shares in cents',['Jo','Lee','Sam'],[
    ['Paid 1000',0,0],[333,333,333],[333,333,333],[334,333,333],['+666','−333','−333']]],
  'lock-order':['Who owns each lock?',['Lock A','State','Lock B'],[
    ['Task 1','Running','Free'],['Task 1','Waiting','Task 2'],['Task 1','Deadlock','Task 2'],['Task 1','Retry in order','Task 1'],['Free','Finished','Free']]],
  'top-k':['Known global totals',['Song A','Song B','Song C'],[
    [10,'?','?'],[10,10,'?'],[10,10,'Missing'],[10,10,'9 + 9'],[10,10,'18 · winner']]],
  sync:['File parts',['Part 1','Part 2','Part 3'],[
    ['Empty','Empty','Empty'],['Sending','Next','Next'],['Lost','Lost','Missing'],['Verified','Verified','Sending'],['Ready','Ready','Ready']]],
  collab:['Rectangle properties',['Color','Position','State'],[
    ['Blue',10,'A local'],['Gray',40,'B local'],['Gray',40,'Lost edit'],['Blue',40,'Merged'],['Blue',40,'Synced']]],
  nearby:['Who qualifies?',['Across cell','Radius','Inside cell'],[
    ['30 m','500 m','900 m'],['Unseen','500 m','900 m'],['Missed','500 m','Too far'],['30 m','500 m','900 m'],['Offer','500 m','Reject']]],
  consensus:['Replication of entry 9',['Leader','Peer B','Peer C'],[
    ['Proposed','Waiting','Waiting'],['Stored','Waiting','Waiting'],['Stored','Waiting','Offline'],['Stored','Stored','Offline'],['Committed','Stored','Offline']]],
  ring:['Follow the key owners',['Key 20','Rule','Key 50'],[
    ['?','Modulo 3','?'],['Index 2','Modulo 3','Index 2'],['Index 0','Modulo 4','Index 2'],['Node 40','Ring','Node 80'],['Node 40','Ring + 60','Node 60']]]
};
export function experiment(host,id){
  host.replaceChildren();
  host.hidden=false;
  if(id==='counter')return race(host);
  if(id==='traffic')return capacity(host);
  const spec=snapshots[id];
  if(!spec){host.hidden=true;return;}
  const [title,names,rows]=spec;
  const panel=group(host,title),values=el('div','values');
  panel.append(values);
  let last=-1;
  return {step(index,animate){
    values.classList.toggle('warning',index===2);
    const row=rows[index];
    values.replaceChildren(...row.map((v,i)=>metric(names[i],v)));
    if(animate&&!noMotion())for(let i=0;i<3;i++){
      if(rows[last]?.[i]!==row[i])values.children[i].animate([{transform:'translateY(6px)',opacity:.45},{transform:'none',opacity:1}],{duration:350,easing:'ease-out'});
    }
    last=index;
  }};
}
