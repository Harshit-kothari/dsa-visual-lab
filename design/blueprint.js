import {limits,demand,simulate} from './shopflow.js';
import {eventForClass,storeProgram} from './shopprogram.js';
import {nodeNames} from './shopplans.js';
import {starters,starterProgram} from './starters.js';
import {chatFor,chatDemand} from './chat.js';
import {chatProgram} from './chatprogram.js';

const fields={browser:['visitors','burst'],api:['web'],catalog:['reads'],cache:['hit'],cart:['purchase'],inventory:['stock'],store:['writes'],commit:['crash'],provider:['pay'],workers:['workers'],history:['nodes','shardRate'],suggest:['outage'],images:['network']};
const slots={browser:'visits',api:'admitted',catalog:'pages',cart:'buyers',quote:'buyers',inventory:'held',store:'written',commit:'committed'};
const side=new Set(['images','suggest','history','race']);
export const boardPrograms=new Map();
const reserved=new Set('False True None and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self limit replicas'.split(' '));
export function freshBoard(id,traffic){
  const chat=chatFor(id);
  return {d:chat?chatDemand(chat):demand(typeof id==='number'?traffic:starters[id].defaults),names:{},extra:[]};
}
export function canInsert(id){return Object.hasOwn(slots,id);}
export function buildBoard(id,shop,board){
  const chat=chatFor(id),project=chat||starters[id];
  const d=chat?chatDemand(chat,board.d):demand(board.d),store=typeof id==='number';
  const base=store?storeProgram(simulate(id,shop,d),shop):chat?chatProgram(chat,d):starterProgram(id,d);
  const {lines,calls,settings,blocks,owners=eventForClass}=base;
  const labels=store?nodeNames:project.names;
  const keys=store?fields:project.fields;
  const names=board.names,extra=board.extra;
  if(!Array.isArray(extra)||extra.length>8)throw Error('Use up to eight added components per design.');
  const used=new Set(lines.join('\n').match(/\b[A-Za-z_]\w*/g));
  function checkName(name){
    if(typeof name!=='string'||!/^([A-Z][a-zA-Z0-9_]{0,30})$/.test(name)||reserved.has(name)||used.has(name))throw Error('Choose a unique Python class name starting with a capital letter (up to 31 characters).');
    used.add(name);
  }
  for(const [key,value] of Object.entries(names)){
    if(!Object.hasOwn(blocks,key))throw Error('Unknown class.');
    checkName(value);
  }
  const rename=line=>line.replace(/\b[A-Za-z_]\w*/g,key=>Object.hasOwn(names,key)?names[key]:key);
  const rows=[],by={},insertions={},definitions=[],init=[],children=new Map();
  const known=new Set(Object.keys(calls));
  for(const x of extra){
    checkName(x.name);
    if(typeof x.id!=='string'||!/^x[1-8]$/.test(x.id)||known.has(x.id))throw Error('Invalid component ID.');
    known.add(x.id);
    if(typeof x.method!=='string'||!/^([a-z][a-zA-Z0-9_]{0,27})$/.test(x.method)||reserved.has(x.method))throw Error('Use a Python method name starting in lowercase.');
    if(!Number.isInteger(x.limit)||x.limit<0||x.limit>1000000||!Number.isInteger(x.replicas)||x.replicas<1||x.replicas>1000)throw Error('Use 0–1,000,000 requests/s and 1–1,000 instances.');
    if(!['gate','mirror','filter'].includes(x.type)||x.type==='filter'&&x.limit>100)throw Error('Use a pass rate between 0 and 100%.');
    if(!children.has(x.after))children.set(x.after,[]);
    const list=children.get(x.after);
    if(x.after&&x.type!=='mirror'&&list.some(other=>other.type!=='mirror'))throw Error('That output already has a gate. Connect to the end of its chain or use a side copy.');
    list.push(x);
  }
  const append=row=>{by[row.id]=row;rows.push(row);};
  function extend(parent,root,variable,route){
    let tail=parent;
    for(const x of [...(children.get(parent)||[])].sort((a,b)=>Number(b.type==='mirror')-Number(a.type==='mirror'))){
      const mirror=x.type==='mirror';
      if(root&&!mirror&&!variable)throw Error('This output supports side copies only. Choose a solid route or change the component to Side copy.');
      const ref=x.id,instance='node_'+ref,local='out_'+ref,event=x.name+(mirror?'.copy':'');
      const input=mirror?route:variable;
      const formula=x.type==='filter'?'count * self.limit // 100':'min(count, self.limit * self.replicas)';
      const def='@dataclass\nclass '+x.name+':\n    limit: int\n    replicas: int\n\n    def '+x.method+'(self, count):\n        return '+formula;
      definitions.push(def);
      const ctor=instance+' = '+x.name+'('+x.limit+', '+x.replicas+')';
      init.push('    '+ctor);
      const output=mirror?local:variable;
      const statements=[];
      if(root){
        const via=by[parent].event;
        statements.push('in_'+ref+' = '+input,local+' = '+instance+'.'+x.method+'(in_'+ref+')');
        if(!mirror){
          statements.push('rejected += '+input+' - '+local);
          if(root==='inventory')statements.push('inventory.release(qty, held - '+local+')');
          statements.push(variable+' = '+local);
          if(root==='store')statements.push('order.count = written');
        }
        statements.push('emit("'+event+'", in_'+ref+', '+local+', via="'+via+'")');
        insertions[root].push(...statements);
      }
      append({id:ref,after:parent,extra:x,label:x.name,root,branch:mirror||!root||by[parent]?.branch,
        snippet:[def,'',ctor,...statements].join('\n'),event,inline:!!root&&!mirror});
      const last=extend(ref,root,mirror?null:output,output);
      if(!mirror)tail=last;
    }
    return tail;
  }
  let previous='';
  for(const key of Object.keys(calls)){
    const classKeys=Object.keys(blocks).filter(name=>owners[name]===key);
    const config=keys[key]||[];
    const after=({images:'catalog',history:'provider',queue:store?'provider':previous})[key]??previous;
    append({id:key,label:labels[key],classKeys,config,event:key,branch:side.has(key)||key==='queue'&&store,after,inline:canInsert(key)});
    insertions[key]=[];
    const variable=slots[key]||null;
    const tail=extend(key,key,variable,variable||'events["'+key+'"][1]');
    if(!side.has(key))previous=tail;
  }
  extend('',null,null,null);
  if(rows.length!==known.size)throw Error('Choose a connected input outside this chain. Loops are not supported.');
  const mods=lines.map(rename);
  // Explicit parents preserve the edited route in the separate Python workshop,
  // even where its default layout would otherwise follow a side branch.
  if(extra.length)for(const row of rows){
    if(row.extra||!row.after)continue;
    const line=calls[row.id].at(-1)+1;
    mods[line]=mods[line].slice(0,-1)+', via="'+by[row.after].event+'")';
  }
  const post=(key,code)=>{const i=calls[key].at(-1)+1;mods[i]+='\n        '+code;};
  // Keep the original arrivals and buyer split for conservation. Holds
  // rejected by an inserted gate must be released exactly once.
  if(by.browser&&extra.some(x=>x.after==='browser'&&x.type!=='mirror')){
    post('browser','arrivals = visits\n        rejected = 0');
    const index=calls.api.find(i=>lines[i].includes('rejected ='));
    mods[index]=mods[index].replace('rejected =','rejected +=');
    const row=lines.findIndex(l=>l.includes('arrivals=visits'));
    mods[row]=mods[row].replace('arrivals=visits','arrivals=arrivals');
  }
  if(store&&extra.some(x=>['cart','quote'].includes(x.after)&&x.type!=='mirror')){
    post('cart','attempted = buyers');
    const i=calls.response[0];
    mods[i]='        browsed = pages - attempted'+(id<4?' + buyers':'');
  }
  for(const [key,code] of Object.entries(insertions))if(code.length)post(key,code.join('\n        '));
  if(extra.length){
    const i=lines.indexOf('def simulate():');
    mods[i]=definitions.join('\n\n\n')+'\n\n\n'+mods[i]+'\n'+init.join('\n');
  }
  for(const row of rows){
    if(row.extra)continue;
    const snippet=[...row.config.map(k=>mods[settings[k]]),...row.classKeys.flatMap(k=>blocks[k].map(i=>mods[i]).concat('')),
      ...calls[row.id].map(i=>mods[i].trimStart()),mods[calls[row.id].at(-1)+1].split('\n')[0].trimStart()];
    row.snippet=snippet.join('\n');
  }
  return {source:mods.join('\n'),rows,by,limits:chat?.limits||limits,classes:Object.keys(blocks)};
}
