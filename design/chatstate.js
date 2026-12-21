import {el} from './player.js';

// Only inspect completed checkpoints. Rewinding before a vote, receipt or
// key change must show the last observation, never future state.
export function deviceState(project,seek){
  const n=project.n,box=el('section','device-state'),body=el('div','device-cells'),bar=el('div','device-tools');
  const title=el('strong'),back=el('button','','←'),next=el('button','','→');
  for(const [b,desc] of [[back,'Previous'],[next,'Next']]){
    b.type='button';b.setAttribute('aria-label',desc+' second at '+project.names[project.focus]);
  }
  const jump=el('button','','Inspect '+project.names[project.focus]);jump.type='button';
  bar.append(title,back,jump,next);box.append(bar,body);box.hidden=true;
  function paint(data,index){
    const t=data.events[index][0],focus=project.focus;
    const at=s=>data.events.findIndex(e=>e[0]===s&&e[1]===focus);
    box.hidden=at(t)<0;
    if(box.hidden)return;
    back.disabled=t===1;next.disabled=t===10;
    back.onclick=()=>seek(at(t-1));next.onclick=()=>seek(at(t+1));jump.onclick=()=>seek(at(t));
    title.textContent=t+'s';
    function last(key){
      const i=data.events.findLastIndex((e,j)=>j<=index&&e[1]===key);
      if(i<0)return {v:[]};
      const [, ,input,ok]=data.events[i];
      return {input,ok,v:data.meters[i]};
    }
    function cell(label,value,state='',ratio){
      const c=el('div',state);
      c.append(el('small','',label),el('b','',value??'—'));
      if(Number.isFinite(ratio)){
        const meter=el('i');meter.style.width=Math.min(100,Math.max(0,ratio*100))+'%';c.append(meter);
      }
      body.append(c);
    }
    const flag=v=>v===undefined?'':v?'device-good':'device-bad';
    body.replaceChildren();
    if(n===8){
      const socket=last('socket'),push=last('push');
      cell('Session',socket.v[0]===undefined?'—':'#'+socket.v[0]);
      cell('Socket',socket.ok===undefined?'—':socket.ok?'OPEN':'CLOSED',flag(socket.ok));
      cell('Last push',push.ok);
      cell('Outbox',push.input===undefined?'—':push.input-push.ok);
    }else if(n===9){
      const [votes,needed,count]=last('quorum').v,positions=last('log').v;
      if(!count){cell('Replica vote','Waiting for the vote');return;}
      cell('Votes',votes+' / '+needed,flag(votes>=needed));
      for(let i=0;i<Math.min(count,7);i++)cell('Copy '+(i+1),i>=votes?'Offline':positions[i]===undefined?'Ready':'#'+positions[i],flag(i<votes));
    }else if(n===10){
      const [live,listed,remaining]=last('presence').v;
      const state=v=>v===undefined?'—':v?'Online':'Offline';
      cell('Socket',state(live),flag(live));cell('Directory',state(listed),flag(listed));
      cell('Lease left',remaining===undefined?'—':remaining+'s','',remaining/data.settings.TTL);
    }else if(n===11){
      const total=last('inbox').v[0],read=last('read').ok,seen=last('seen').ok;
      cell('Delivered',total,'',total?1:0);cell('Jo read',read,'',read/total);
      cell('Mira sees',seen,seen<read?'device-bad':'',seen/total);
    }else{
      const sender=last('seal').v[0],[device,pending]=last('unlock').v;
      const version=k=>k?'Key v'+k:'—';
      cell('Mira',version(sender));cell('Relay','Ciphertext');
      cell('Jo',version(device),device&&device!==sender?'device-bad':'');
      cell('Sealed',pending,pending?'device-bad':'');
    }
  }
  return {box,paint};
}
