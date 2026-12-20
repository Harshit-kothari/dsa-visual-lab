import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {calculate} from '../design/shop.js';
import {storeProgram,eventForClass} from '../design/shopprogram.js';
import {simulate,fixFor} from '../design/shopflow.js';
import {inspectLocals,traceSecond,remedies} from '../design/shopwatch.js';
import {classes} from '../design/shopplans.js';

// Only the bundled generator is run here. Neither drafts nor browser input
// enter Python. Sample each watched local at the next line of simulate().
const verify=`
import json, sys
def check(case):
    env = {"__name__": "test_shop"}
    exec(compile(case["source"], "store.py", "exec"), env)
    expected = case["expected"]
    order = []
    def trace(frame, event, arg):
        if frame.f_code != env["simulate"].__code__ or event != "line":
            return trace
        line = str(frame.f_lineno - 1)
        if line in expected:
            t = frame.f_locals['t']
            path, value = expected[line][t-1]
            obj = dict(frame.f_locals)
            for key in path.split('.'):
                obj = obj[key] if isinstance(obj, dict) else getattr(obj, key)
            assert obj == value, (line, t, path, obj, value)
            order.append(int(line))
        return trace
    sys.settrace(trace)
    rows = env['simulate']()
    sys.settrace(None)
    assert order == sorted(map(int, expected)) * 10
    for row, target in zip(rows, case["rows"], strict=True):
        assert row == target, (row, target)

for i, case in enumerate(json.load(sys.stdin)):
    try:
        check(case)
    except Exception:
        print("Failed program", i, file=sys.stderr)
        raise
`;
test('all stage downloads execute every highlighted statement in order and reproduce the JS replay and locals',()=>{
  const programs=[];
  function include(run,s){
    const p=storeProgram(run,s),expected={};
    assert.deepEqual(Object.keys(p.calls),run.events.map(e=>e.id));
    const items=classes(run.stage,s).flatMap(r=>[r.left,r.right]).filter(Boolean);
    for(const {name} of items){
      assert.ok(p.blocks[name]?.length,name);
      assert.ok(p.calls[eventForClass[name]],name);
    }
    for(const e of run.events){
      assert.ok(traceSecond(run,e,0)>=1);
      assert.equal(traceSecond(run,e,6),6);
      if(run.issues.includes(e))assert.ok(remedies[e.id]);
      const lines=p.calls[e.id];
      for(let t=1;t<=10;t++){
        const locals=inspectLocals(run,s,t,e.id);
        assert.equal(locals.length,lines.length,e.id);
        for(const [i,{key,value}] of locals.entries()){
          (expected[lines[i]+1]??=[]).push([key,value]);
        }
      }
    }
    const rows=run.ticks.map(({events,stock,...tick})=>({
      ...tick,...(run.stage>=5?{stock}:{}),events:Object.fromEntries(events.map(e=>[e.id,[e.incoming,e.ok]]))
    }));
    programs.push({source:p.source,expected,rows});
  }
  for(let n=1;n<=12;n++){
    const shop=calculate({});
    for(const options of [{},{visitors:1,purchase:100},{visitors:10000,burst:true},{visitors:1237,stock:4,hit:67,purchase:55,reads:7,network:1,outage:true,crash:true},{stock:3,visitors:2,purchase:100,burst:true}]){
      include(simulate(n,shop,options),shop);
    }
  }
  const custom=calculate({first:9,more:9,method:'Wallet',dollars:99,cents:99,shipping:2000,discount:31,size:5000,reduction:37,outage:6});
  const stress=simulate(12,custom,{visitors:1000000,web:85,reads:50000,workers:1,stock:18000000,purchase:100,hit:20,writes:90,pay:75,nodes:1,shardRate:3,network:1,outage:true});
  include(stress,custom);
  for(const e of stress.issues){
    const fixed=simulate(12,custom,{...stress.d,...fixFor(stress,e.id)});
    assert.equal(fixed.by[e.id].lost,0);
    include(fixed,custom);
  }
  const result=spawnSync(process.env.DSA_PYTHON||'python',['-I','-X','utf8','-c',verify],{input:JSON.stringify(programs),encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
});
