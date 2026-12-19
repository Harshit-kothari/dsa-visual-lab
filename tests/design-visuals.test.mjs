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
