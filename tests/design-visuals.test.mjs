import {ranges,validate} from '../design/inputs.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {tradeoffs} from '../design/tradeoffs.js';
import {lessons,chapters,readingList} from '../design/library.js';
import {models,renderModel} from '../design/models.js';
import {problems} from '../design/study.js';

class Item {
  constructor(tag){
    this.tag=tag;
    this.children=[];
    this.attrs={};
    this.style={};
  }
  append(node){this.children.push(node);}
  replaceChildren(){this.children=[];}
  setAttribute(key,val){this.attrs[key]=String(val);}
  animate(){ }
}
globalThis.document={createElementNS:(_,t)=>new Item(t)};

test('every lesson has its own model and independent practice problem',()=>{
  const expected=lessons.map(l=>l.id).sort();
  assert.deepEqual(Object.keys(models).sort(),expected);
  for(const section of chapters)assert.ok(readingList(section).every(row=>row?.[1].startsWith('https://')),section.id);
  assert.deepEqual(Object.keys(tradeoffs).sort(),expected);
  assert.equal(new Set(Object.values(tradeoffs)).size,lessons.length);
  assert.deepEqual(Object.keys(problems).sort(),expected);
  assert.equal(new Set(Object.values(models).map(m=>m.draw)).size,lessons.length);
  assert.equal(new Set(Object.values(problems).map(p=>p[0])).size,lessons.length);
  for(const [id,task] of Object.entries(problems)){
    assert.equal(task.length,3,id);
    assert.ok(task.every(field=>typeof field==='string'&&field.length>=24),id);
  }
});

test('the spoken outcome follows the selected release sample',()=>{
  const host=new Item('div');
  const canary=lessons.find(l=>l.id==='canary');
  const run=failures=>{
    renderModel(host,canary,4,models.canary.choices.indexOf(failures),false);
    return host.children[0].attrs['aria-label'];
  };
  assert.match(run(8),/Pause and investigate/);
  assert.match(run(1),/Keep monitoring/);
  assert.doesNotMatch(run(1),/Pause and investigate/);
});

test('all model steps and variants replay consistently, including with reduced motion',t=>{
  const host=new Item('div');
  let frames=0;
  const failures=[];
  for(const lesson of lessons){
    const spec=models[lesson.id];
    assert.ok(spec.control&&spec.choices.length>=2,lesson.id);
    const results=new Set();
    for(let choice=0;choice<spec.choices.length;choice++){
      const run=[];
      for(let i=0;i<5;i++){
        const key=[lesson.id,choice,i].join('/');
        const caption=renderModel(host,lesson,i,choice,true);
        assert.ok(typeof caption==='string'&&caption.length>5,key);
        const snapshot=JSON.stringify(host.children);
        assert.doesNotMatch(snapshot,/NaN|undefined|Infinity/,key);
        const svg=host.children[0];
        assert.ok(svg.children.length>=3,key);
        assert.equal(renderModel(host,lesson,i,choice,false),caption,key);
        assert.equal(JSON.stringify(host.children),snapshot,key);
        for(const {tag,attrs:a} of svg.children){
          const coords=tag==='circle'?[+a.cx-a.r,+a.cy-a.r,+a.cx+Number(a.r),+a.cy+Number(a.r)]:
            tag==='rect'?[+a.x,+a.y,+a.x+Number(a.width),+a.y+Number(a.height)]:
            tag==='line'?[+a.x1,+a.y1,+a.x2,+a.y2]:[+a.x,+a.y,+a.x,+a.y];
          if(coords.some((v,j)=>!Number.isFinite(v)||v< -1||v>(j%2?197:361)))failures.push(key+' '+tag+' '+coords);
          if(tag==='rect')assert.ok(a.width>=0&&a.height>=0,key);
        }
        run.push([svg.children,caption]);frames++;
      }
      const uniqueFrames = new Set(run.map(([shapes])=>JSON.stringify(shapes)));
      if(uniqueFrames.size!==5)failures.push(lesson.id+' input '+choice+' has '+uniqueFrames.size+' graphic states');
      results.add(JSON.stringify(run));
    }
    if(results.size!==spec.choices.length)failures.push(lesson.id+' has duplicate runs');
  }
  t.diagnostic(frames+' distinct settings and steps checked');
  assert.deepEqual(failures.slice(0,20),[]);
});

test('every lesson accepts bounded edits that change the simulation and replay cleanly',t=>{
  assert.deepEqual(Object.keys(ranges).sort(),Object.keys(models).sort());
  const host=new Item('div');
  let frames=0;
  const samples=(lo,hi)=>lo==='text'?['X','W'.repeat(hi)]:[lo,Math.floor((lo+hi)/2),hi];
  for(const lesson of lessons){
    const id=lesson.id,spec=models[id],[min,max,name,lo,hi,initial]=ranges[id];
    assert.ok(min!==null||name,id);
    const values=new Set([...spec.choices,...(min===null?[]:samples(min,max))]);
    const others=new Set([initial,...(name?samples(lo,hi):[])]);
    assert.throws(()=>validate(id,spec,min===null?'invalid':max+1,initial),id);
    if(name)assert.throws(()=>validate(id,spec,spec.choices[0],lo==='text'?'x'.repeat(hi+1):lo-1),id);
    const runs=new Map();
    for(const value of values)for(const extra of others){
      const input=validate(id,spec,String(value),extra),run=[];
      for(let step=0;step<5;step++){
        const key=JSON.stringify([id,input,step]);
        const caption=renderModel(host,lesson,step,input,true);
        assert.ok(caption&&typeof caption==='string',key);
        const result=JSON.stringify(host.children[0].children);
        assert.doesNotMatch(result+caption,/NaN|undefined|Infinity/,key);
        assert.equal(renderModel(host,lesson,step,input,false),caption,key);
        assert.equal(JSON.stringify(host.children[0].children),result,key);
        for(const {attrs:a} of host.children[0].children){
          for(const [axis,max,size] of [['x',360,'width'],['y',196,'height']]){
            const origin=+(a[axis]??a['c'+axis]??a[axis+'1']),radius=+(a.r||0);
            const end=+(a[axis+'2']??origin)+radius+Number(a[size]||0);
            assert.ok(origin-radius>=-1&&origin<=max+1&&end>=-1&&end<=max+1,key+' '+axis+' '+end);
          }
        }
        run.push(result);frames++;
      }
      runs.set(JSON.stringify([value,extra]),run.join(''));
    }
    const changes=(xs,f)=>new Set([...xs].map(f)).size>1;
    assert.ok([...others].some(b=>changes(values,n=>runs.get(JSON.stringify([n,b])))),id+' primary');
    if(name)assert.ok([...values].some(n=>changes(others,b=>runs.get(JSON.stringify([n,b])))),id+' secondary');
  }
  t.diagnostic(frames+' custom settings and steps');
});

test('counterexamples and fixes respond to boundary values',()=>{
  const host=new Item('div');
  function read(id,value,extra,i){
    const l=lessons.find(l=>l.id===id);
    return renderModel(host,l,i,validate(id,models[id],value,extra),false);
  }
  assert.match(read('skew',7,7,2),/leave 0 on duty/);
  assert.match(read('skew',7,7,4),/Operators still on duty · 1/);
  assert.match(read('wal',80,62,4),/redoes 18/);
  assert.match(read('fencing',15,15,4),/Reject token 7/);
  assert.match(read('fencing',14,15,4),/Accept A/);
  assert.match(read('lru',4,1,4),/evict 2/);
  assert.match(read('fanout',2,10,2),/19%/);
});
