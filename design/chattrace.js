// A draft may introduce new Python classes and checkpoints. Draw the actual
// path, using internal node IDs so arbitrary checkpoint text is only a label.
export function chatTrace(result,project){
  const {events,classes,frames,lines,routes}=result;
  const first=events.filter(e=>e[0]===1);
  if(!first.length||new Set(first.map(e=>e[1])).size!==first.length||
    events.length!==10*first.length||events.some(([t,k],i)=>t!==Math.floor(i/first.length)+1||k!==first[i%first.length][1]||routes[i]!==routes[i%first.length]))
    throw Error('Keep the same ordered, uniquely named emit steps each second. Use zero counts for idle steps.');
  const by={},rows=[],parents=new Map();
  for(const [i,[,event]] of first.entries()){
    const id='step'+i,via=routes[i],after=via?parents.get(via):rows.at(-1)?.id||'';
    if(via&&!after)throw Error('Input for '+event+' must name an earlier checkpoint.');
    const hits=new Set(),source=new Set();
    for(const f of frames){
      if(f[1]!==event)continue;
      if(f[5])hits.add(f[5]);
      else source.add(f[2]);
    }
    for(const [line,name] of result.constructors)if(source.has(line))hits.add(name);
    const types=classes.filter(c=>hits.has(c[0]));
    const snippet=[...types.flatMap(c=>lines.slice(c[1]-1,c[2])),...[...source].map(n=>lines[n-1]?.trim())].join('\n');
    const row={id,event,after,label:Object.hasOwn(project.names,event)?project.names[event]:event,
      classKeys:types.map(c=>c[0]),config:[],snippet,branch:event.endsWith('.copy')};
    rows.push(row);by[id]=row;parents.set(event,id);
  }
  return {rows,by,source:lines.join('\n')};
}

export function checkMessages(result){
  let waiting=0;
  for(const row of result.rows){
    const at=k=>result.events.find(e=>e[0]===row.second&&e[1]===k);
    const newJobs=at('outbox')?.[2]??(row.arrivals-row.rejected-row.dropped+row.duplicates);
    if(row.arrivals<row.rejected+row.dropped||waiting+newJobs!==row.delivered+row.queued||
       (at('inbox')&&at('inbox')[3]!==row.delivered)){
      return 'Second '+row.second+' does not balance. Previous waiting plus new jobs must equal delivered plus still waiting. Check the Python counters.';
    }
    waiting=row.queued;
  }
  return '';
}
