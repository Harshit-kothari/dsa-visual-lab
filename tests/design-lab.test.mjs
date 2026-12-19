import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { assets } from '../scripts/assets.mjs';
import { tracks, lessons, chapters, resources, byId } from '../design/library.js';
import { workload, increments, snapshots } from '../design/labs.js';
import { examples } from '../design/examples.js';

test('all design sections have five coherent diagram steps, practice, and unique routes',()=>{
  assert.equal(chapters.length,32);
  assert.equal(byId.size,lessons.length);
  assert.ok(lessons.length>=128);
  for(const section of chapters){
    assert.ok(section.lessons.length>=4&&section.drill&&section.scope);
    assert.ok(section.terms.length>=5);
    assert.ok(section.terms.every(([name,text])=>name&&text.length>50));
  }
  for(const l of lessons) {
    assert.equal(l.steps.length,5,l.id);
    assert.equal(l.nodes.length,4,l.id);
    assert.ok(l.question&&l.answer&&l.goal&&l.title);
    assert.match(l.id,/^[a-z0-9-]+$/);
    assert.ok(!['lld','hld','sources','roadmap'].includes(l.id));
    for(const s of l.steps) {
      assert.ok(l.nodes[s.from]&&l.nodes[s.to]&&s.label&&s.text.length>=30,l.id+' '+s.label);
      assert.ok(s.label.length<=28,l.id);
    }
  }
  for(const [,links] of resources)for(const [,url] of links)assert.equal(new URL(url).protocol,'https:');
});

test('the two design routes are independent and visible on the DSA home page',()=>{
  const page=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const [key,track] of Object.entries(tracks)){
    assert.ok(page.includes('design.html#'+key+'">'+track.title));
    assert.ok(track.lessons.every(l=>l.section.track===key));
    assert.deepEqual(track.chapters.map(c=>c.week),track.chapters.map((_,i)=>i+1));
  }
  assert.equal(tracks.lld.lessons.length,52);
  assert.equal(tracks.hld.lessons.length,76);
  for(const [id,[title,labels,rows]] of Object.entries(snapshots)){
    assert.ok(byId.has(id)&&title);
    assert.equal(rows.length,5);
    assert.ok(rows.every(row=>row.length===labels.length));
  }
});
test('overlapping writes lose an increment and a lock prevents it',()=>{
  for(const order of ['serial','overlap','lock']){
    const frames=increments(order);
    assert.equal(frames.length,5);
    assert.equal(frames.at(-1).count,order==='overlap'?1:2);
    assert.deepEqual(frames,increments(order));
  }
});
test('traffic controls preserve counts and payloads at every scale',()=>{
  for(const users of [1,100,10000,1000000,647])for(const burst of [true,false]){
    const frames=workload(users,4,120,500,burst);
    assert.equal(frames.at(-1).arrived,users);
    frames.forEach((f,t)=>{
      assert.equal(f.waiting+f.done,f.arrived);
      assert.equal(f.bytes,500*f.done);
      assert.ok(f.waiting>=0&&f.done<=480*t);
    });
  }
  assert.equal(workload(10000,4,120,10000,false).at(-1).waiting,5200);
  assert.equal(workload(10000,9,120,10000,false).at(-1).waiting,0);
  assert.equal(workload(10000,9,120,10000,true)[1].waiting,8920);
  for(const n of [0,-1,1.5,Infinity,1e7])assert.throws(()=>workload(n,1,1,1,false));
});
test('every LLD example passes an isolated Python execution',()=>{
  assert.deepEqual(Object.keys(examples).sort(),tracks.lld.lessons.map(l=>l.id).sort());
  const runner=`import json,sys
for name,src in json.load(sys.stdin).items():
    exec(compile(src,name,'exec'),{'__name__':'__main__'})`;
  const r=spawnSync(process.env.DSA_PYTHON||'python',['-B','-c',runner],{encoding:'utf8',input:JSON.stringify(examples),timeout:20000});
  assert.equal(r.status,0,r.stderr);
});

test('offline navigation selects the correct page on a project subpath',async()=>{
  const files=await assets();
  for(const file of ['design.html','design/labs.js','design/design.css','design/app.js','design/library.js','design/systems.js'])assert.ok(files.includes(file));
  const events={}, scope='https://example.org/visual-lab/';
  const self={registration:{scope},location:new URL(scope),addEventListener:(type,fn)=>{events[type]=fn;}};
  const caches={open:async()=>({match:async url=>[scope+'index.html',scope+'design.html'].includes(url)?url:null})};
  vm.runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{URL,self,caches,fetch:async()=> 'network'});
  for(const [path,want] of [['?problem=two-sum',scope+'index.html'],['design.html#lld',scope+'design.html'],['design.html?x=1',scope+'design.html'],['other.html','network']]){
    let response;
    events.fetch({request:{method:'GET',mode:'navigate',url:scope+path},respondWith:p=>{response=p;}});
    assert.equal(await response,want);
  }
});
