import {nodeNames} from './shopplans.js';
import {remedies} from './shopwatch.js';

const outcome={inventory:'sold out',workers:'waiting',race:'at risk',suggest:'without suggestions',images:'without photos',history:'to replay'};
export const componentName=id=>Object.hasOwn(nodeNames,id)?nodeNames[id]:id;
export function summarize(result,run,s){
  const {events,rows,frames,error}=result,items=[],totals=Object.create(null),issues=[];
  let problem=null;
  const fail=(msg,line=0)=>{problem??={msg,line};};
  for(const [i,[t,id,input,ok,start,end]] of events.entries()){
    if(t<1||t>10)continue;
    const base=run.ticks[t-1].events.find(e=>e.id===id)||{incoming:0,ok:0,lost:0,added:true};
    const item={t,id,input,ok,lost:input-ok,start,end,label:Object.hasOwn(outcome,id)?outcome[id]:id.endsWith('.copy')?'copies dropped':'rejected',base,via:result.routes[i]};
    if(ok>input)fail(componentName(id)+' processed more work than arrived. Check the capacity clamp.',frames[start]?.[2]);
    items.push(item);
    const agg=totals[id]??={input:0,ok:0,lost:0,peak:0,worst:0};
    if(id==='workers'||id==='api'){
      const capacity=frames.slice(start,end).find(f=>f[3]==='simulate'&&/^capacity = \d+$/.test(f[4]));
      if(capacity)agg.capacity=Number(capacity[4].slice(11));
    }
    agg.input+=input;agg.ok+=ok;agg.lost+=item.lost;
    agg.peak=Math.max(agg.peak,input);agg.worst=Math.max(agg.worst,item.lost);
    if(item.lost>0&&!agg.first){agg.first=item;issues.push(item);}
  }
  const sum=k=>rows.reduce((total,row)=>total+row[k],0);
  const stats={visits:sum('arrivals'),paid:sum('paid'),rejected:sum('rejected'),browsed:sum('browsed'),declined:sum('declined'),waiting:rows.at(-1)?.queued||0,fulfilled:sum('fulfilled')};
  if(totals.workers)totals.workers.lost=stats.waiting;
  if(!error){
    if(!items.length||rows.length!==10)fail('Keep the emit checkpoints and ten recorded seconds.');
    for(const row of rows){
      const t=row.second,bucket=items.filter(o=>o.t===t);
      const at=id=>bucket.find(o=>o.id===id);
      const line=id=>frames[at(id)?.start]?.[2];
      if(!bucket.length)fail('Missing checkpoints in second '+t+'. Keep at least one emit call per second.');
      if(row.paid+row.browsed+row.declined+row.rejected!==row.arrivals)
        fail('Second '+t+' does not balance. Every arrival must browse, pay, sell out or be rejected.',line('response'));
      if(run.stage>=9&&row.queued+row.fulfilled!==(rows[t-2]?.queued||0)+row.paid)
        fail('Second '+t+' loses or duplicates labels. Add prior waiting jobs to paid orders before subtracting completed labels.',line('workers'));
      if(at('provider')?.ok!==undefined&&at('provider').ok!==row.paid)fail('Payment count and receipts disagree.',line('provider'));
    }
  }
  const quote=frames.find(f=>f[1]==='quote'&&/^due = \d+$/.test(f[4]));
  if(error&&result.halt){
    const [t,id,start,end]=result.halt;
    items.push({t,id,start,end,halt:error[1],input:0,ok:0,lost:0,base:{incoming:0,ok:0,lost:0}});
  }else if(problem){
    const item=items.find(o=>o.start<o.end&&frames[o.start][2]===problem.line);
    if(item)item.invalid=problem.msg;
  }
  if(quote)stats.due=Number(quote[4].slice(6));
  const reference={...run.total,visits:run.d.visitors,due:s.due};
  return {items,issues,totals,stats,reference,problem};
}

export function errorHelp(message){
  if(/SyntaxError|IndentationError|TabError/.test(message))return 'Check the highlighted line and the line above it. Check colons, parentheses and four-space indentation.';
  if(/ZeroDivisionError/.test(message))return 'Check the divisor before dividing. For stock and shard calculations the quantity and shard count must be positive.';
  if(/NameError|UnboundLocalError/.test(message))return 'Check the spelling and assign the variable on every branch before reading it.';
  if(/TypeError/.test(message))return 'Check argument types, method parameters and return values. The counters need integers.';
  if(/AttributeError/.test(message))return 'Check the object and method name. A previous call may have returned None.';
  if(/KeyError/.test(message))return 'Check the missing dictionary key or initialize it before using it.';
  return 'Inspect the last executed line. Compare your last edit with the stage source and rerun.';
}

// Only offer an isolated correction when the two sources still line up.
export function restoreLine(source,reference,line){
  const lines=source.split('\n'),old=reference.split('\n');
  const index=line-1;
  if(lines.length!==old.length||!old[index]?.trim()||old[index]===lines[index])return null;
  if(lines[index-1]!==old[index-1]&&lines[index+1]!==old[index+1])return null;
  lines[index]=old[index];
  return {text:old[index],source:lines.join('\n')};
}

// Propose edits against the current source only. Never overwrite a formula
// with a guessed literal. These suggestions assume the original capacity rules.
export function repair(source,report,id){
  const agg=report.totals[id];
  if(!agg?.first)return null;
  const read=key=>Number(source.match(new RegExp('^'+key+' = (\\d+) *$','m'))?.[1]);
  const peak=agg.peak;
  // Infer a linear scaling estimate from this run, including edited rates.
  const units=(setting,required)=>Math.ceil(required*read(setting)/agg.capacity);
  const settings={
    api:['WEB',units('WEB',peak)],catalog:['READS',peak],store:['WRITES',peak],
    provider:['PAY_LIMIT',peak],commit:['CRASH','False'],suggest:['OUTAGE','False'],
    workers:['WORKERS',units('WORKERS',report.totals.queue?.peak||0)],
    history:['SHARDS',Math.ceil(peak/read('SHARD_RATE'))]
  };
  if(id==='images'){
    const size=Number(source.match(/kb = Photo\((\d+)\)/)?.[1]);
    const cut=Number(source.match(/policy = PhotoPolicy\((\d+)\)/)?.[1]);
    settings.images=['MB_PER_SEC',Math.ceil(peak*Math.ceil(size*(100-cut)/100)/1000)];
  }
  if(id==='inventory'||id==='race'){
    const counts=[...source.matchAll(/cart\.add\("N1", (\d+)\)/g)];
    if(counts.length===2)settings[id]=['STOCK',report.totals.cart?.input*counts.reduce((a,m)=>a+Number(m[1]),0)];
  }
  if(!settings[id])return null;
  const [name,value]=settings[id];
  if(value!=='False'&&(!Number.isSafeInteger(value)||value<=0||value<=read(name)))return null;
  const match=source.match(new RegExp('^'+name+' = (?:True|\\d+) *$','m'));
  if(!match)return null;
  const replacement=name+' = '+value;
  return {description:remedies[id],before:match[0],after:replacement,source:source.replace(match[0],replacement)};
}
