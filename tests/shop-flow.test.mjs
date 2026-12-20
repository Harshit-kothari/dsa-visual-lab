import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate} from '../design/shop.js';
import {simulate,fixFor,demand} from '../design/shopflow.js';
import {classes,architecture,evolution} from '../design/shopplans.js';
import {explanation,suggestion} from '../design/shopdiagnosis.js';

const shop=calculate({});
const nodes=rows=>rows.flatMap(row=>[row.left,row.right]).filter(Boolean);
test('every stage changes both diagrams and traces exactly its modeled components',()=>{
  assert.equal(evolution.length,12);
  let previous=[];
  for(let n=1;n<=12;n++){
    const objects=nodes(classes(n,shop)),run=simulate(n,shop),systems=nodes(architecture(run));
    for(const items of [objects,systems])assert.ok(items.some(item=>item.born===n));
    for(const item of previous)assert.ok(objects.some(o=>o.name===item.name));
    previous=objects;
    assert.deepEqual(systems.map(o=>o.id).sort(),run.events.map(e=>e.id).sort());
    for(const e of run.events)assert.ok(explanation(run,e,shop));
  }
});
test('all visits, stock and label jobs are accounted for across all stages',()=>{
  const large=calculate({first:9,more:9,reduction:0,size:5000});
  for(let n=1;n<=12;n++)for(const visitors of [1,11,100,10000,1000000])for(const burst of [false,true]){
    for(const extra of [{},{purchase:100,stock:18,hit:0},{stock:0,hit:100,purchase:0},{crash:true,outage:true,network:1}]){
      const r=simulate(n,large,{visitors,burst,...extra}),t=r.total;
      assert.equal(t.paid+t.browsed+t.declined+t.rejected,visitors);
      if(n>=5)assert.equal(t.stock,r.d.stock-large.qty*t.paid);
      if(n>=9)assert.equal(t.paid,t.fulfilled+t.waiting);
      for(const tick of r.ticks){
        assert.equal(tick.paid+tick.browsed+tick.declined+tick.rejected,tick.arrivals);
        assert.ok(tick.stock>=0);
      }
      for(const e of r.issues){
        assert.ok(suggestion(r,e));
        assert.doesNotThrow(()=>demand({...r.d,...fixFor(r,e.id)}));
      }
    }
  }
});
test('same traffic, different constraints and downstream effects of scaling',()=>{
  const buyer=simulate(12,shop,{visitors:1,purchase:100});
  assert.equal(buyer.ticks[0].fulfilled,1);
  assert.equal(buyer.ticks[1].fulfilled,0);
  assert.equal(buyer.by.provider.incoming,1);
  assert.equal(buyer.total.stock,buyer.d.stock-shop.qty);
  const r=simulate(12,shop);
  assert.equal(r.total.paid,2000);
  assert.equal(r.total.waiting,800);
  assert.equal(r.issues[0].id,'workers');
  assert.equal(simulate(12,shop,fixFor(r,'workers')).total.waiting,0);
  const spike=simulate(12,shop,{burst:true});
  assert.equal(spike.by.api.lost,8000);
  assert.equal(spike.total.rejected,8200);
  assert.equal(spike.issues[0].id,'api');
  assert.equal(spike.by.workers.extra,80);
  assert.equal(spike.by.workers.lost,0);
  const fixed=simulate(12,shop,{...spike.d,...fixFor(spike,'api')});
  assert.equal(fixed.issues[0].id,'store');
  assert.equal(fixed.by.store.lost,1700);
  assert.equal(fixed.by.provider.lost,100);
  assert.equal(simulate(12,shop,{visitors:1000000}).by.api.lost,980000);
});
test('optional failures, crashes and atomic stock decisions stay distinct',()=>{
  const r=simulate(12,shop,{outage:true,network:1,nodes:1});
  assert.equal(r.total.paid,2000);
  assert.equal(r.by.suggest.extra,2);
  assert.equal(r.by.history.lost,1000);
  assert.equal(r.by.images.lost,900);
  const crashed=simulate(6,shop,{crash:true});
  assert.equal(crashed.total.stock,crashed.d.stock);
  assert.equal(crashed.by.provider.incoming,0);
  const d={visitors:2,burst:true,stock:3,purchase:100};
  assert.equal(simulate(6,shop,d).by.race.lost,1);
  const protectedRun=simulate(7,shop,d);
  assert.equal(protectedRun.by.race,undefined);
  assert.equal(protectedRun.total.declined,1);
  assert.equal(protectedRun.total.paid,1);
  assert.equal(simulate(8,shop,{visitors:100,hit:100}).by.catalog.incoming,0);
  for(const data of [{visitors:0},{visitors:1000001},{hit:101},{burst:1},{pay:1.2}])assert.throws(()=>simulate(1,shop,data));
});
