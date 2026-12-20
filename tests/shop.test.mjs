import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {assets} from '../scripts/assets.mjs';
import {stages,defaults,calculate,fields,concepts,checkout} from '../design/shop.js';
import {tasks,checks,pythonProject} from '../design/shopcode.js';
import {drawShop,cover,drawCheckout} from '../design/shopart.js';
import {byId} from '../design/library.js';

const change=(s,values)=>Object.fromEntries(s.keys.map((k,j)=>[k,values[j]]));
const scenarios=[{},...stages.flatMap(s=>[
  change(s,s.edge),...s.keys.flatMap(k=>{
    const [,lo,hi]=fields[k];
    return (Array.isArray(lo)?lo:[lo,hi]).map(v=>({[k]:v}));
  })
])];

test('course routes, exercises and offline assets include the shop',async()=>{
  const files=await assets();
  for(const file of ['shop','shopart','shopcode','project'])assert.ok(files.includes('design/'+file+'.js'));
  for(const file of ['index.html','design.html'])assert.match(readFileSync(new URL('../'+file,import.meta.url),'utf8'),/#projects/);
  assert.equal(stages.length,12);
  assert.equal(concepts.length,stages.length);
  assert.equal(tasks.length,stages.length);
  assert.equal(new Set(stages.map(s=>s.id)).size,12);
  for(const stage of stages){
    assert.ok(byId.has(stage.link));
    assert.equal(stage.keys.length,stage.edge.length);
    assert.equal(stage.trace(calculate()).length,5);
  }
  for(const key of Object.keys(fields))assert.throws(()=>calculate({[key]:-1}));
});

test('all guided answers, including distractors, match real Python and the store works end to end',()=>{
  const solved=Object.fromEntries(stages.map((s,i)=>[s.id,tasks[i].answers[tasks[i].correct][0]]));
  assert.equal(pythonProject({},solved),pythonProject({}, {},true));
  const programs=tasks.flatMap((t,i)=>t.answers.map(([answer])=>pythonProject({},{...solved,[stages[i].id]:answer})));
  const rows=[];
  for(const cfg of scenarios){
    const s=calculate(cfg);
    tasks.forEach((t,i)=>{
      t.answers.forEach(([expression],k)=>{
        const results=checks(i,expression,s);
        assert.equal(results.every(c=>c.got===c.expected),t.correct===k,stages[i].id);
        for(const r of results)rows.push([3*i+k,r.call,r.got]);
      });
      assert.deepEqual(checks(i,'other',s),[]);
    });
  }
  const forecasts=scenarios.map(cfg=>{
    const s=calculate(cfg);
    return [{...defaults,...cfg},[s.price,s.qty,s.due,s.stock-s.qty*s.committed,s.committed*s.due,s.sold,s.reads,s.wait,s.balanced,s.probes,s.small*s.reads]];
  });
  // Only bundled expressions and typed numeric / enumerated fixtures reach Python.
  const verify=`import json, sys
programs, rows, ref, forecasts = json.load(sys.stdin)
envs = []
for source in programs:
    env = {"__name__": "shop"}
    exec(source, env)
    envs.append(env)
for k, call, expected in rows:
    out = eval(call, envs[k])
    assert out == expected, (k, call, out, expected)
env = {"__name__": "shop"}
exec(ref, env)
env["test_shop"]()
for config, outputs in forecasts:
    got = list(env["launch"](config).values())
    assert outputs == got, (config, outputs, got)
`;
  const run=spawnSync(process.env.DSA_PYTHON||'python',['-I','-X','utf8','-c',verify],{input:JSON.stringify([programs,rows,pythonProject({}, {},true),forecasts]),encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
});
test('shared custom cart, payment, crash and load boundaries',()=>{
  const s=calculate({first:1,more:2,dollars:2,cents:1,discount:50,shipping:35,attempts:6,stock:5,buyers:4});
  assert.deepEqual([s.price,s.qty,s.subtotal,s.due,s.committed,s.sold],[201,3,603,336,0,1]);
  assert.equal(calculate({stock:3,fault:'None'}).committed,1);
  assert.equal(calculate({stock:2,fault:'None'}).committed,0);
  assert.equal(calculate({hit:100}).reads,0);
  assert.equal(calculate({visits:7,hit:50}).reads,4);
  assert.equal(calculate({outage:5}).probes,1);
  assert.equal(calculate({outage:6}).probes,2);
});
class Graphic {
  constructor(){this.children=[];this.attrs={};}
  setAttribute(k,v){this.attrs[k]=v;}
  append(n){this.children.push(n);}
  replaceChildren(){this.children=[];}
  animate(){}
}
test('project frames seek and replay with reduced motion',t=>{
  globalThis.document={createElementNS:()=>new Graphic()};
  let frames=0;
  const host=new Graphic();
  cover(host);
  for(const [stock,fault,end] of [[1,'None','Inventory'],[3,'After order','Order'],[3,'None','Receipt']]){
    const rows=checkout(calculate({stock,fault}));
    assert.equal(rows.at(-1)[0],end);
    for(let i=0;i<rows.length;i++){
      drawCheckout(host,rows,i,true);
      assert.doesNotMatch(JSON.stringify(host.children),/undefined|NaN/);
    }
  }
  for(const stage of stages){
    const variations=new Set();
    for(const cfg of scenarios){
      const s=calculate(cfg),steps=stage.trace(s),art=new Set();
      for(const i of [4,2,3,0,1]){
        assert.ok(steps[i][1].length>24);
        assert.doesNotMatch(steps[i].join(' '),/undefined|Infinity|NaN/);
        const draw=motion=>{
          drawShop(host,stage.id,s,i,motion,steps[i][0]);
          return JSON.stringify(host.children[0].children);
        };
        const still=draw(false);
        assert.equal(still,draw(true));
        assert.doesNotMatch(still,/undefined|Infinity|NaN|null/);
        art.add(still);frames++;
      }
      assert.equal(art.size,5,stage.id);
      variations.add([...art].join(''));
    }
    assert.ok(variations.size>1,stage.id);
  }
  t.diagnostic(frames+' frames checked in both playback modes');
});
