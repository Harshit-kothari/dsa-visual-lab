import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {runWasi} from '../design/pyworker.js';
import {runnerScript,decodeRun} from '../design/shoprunner.js';
import {freshBoard,buildBoard} from '../design/blueprint.js';
import {chapters,chatStep,chatSummary} from '../design/chat.js';
import {checkMessages,chatTrace} from '../design/chattrace.js';
import {devicePair} from '../design/chatcrypto.js';
import {webcrypto} from 'node:crypto';

const raw=gunzipSync(readFileSync(new URL('../design/python.gz',import.meta.url)));
const end=4+raw.readUInt32LE(0);
const module=new WebAssembly.Module(raw.subarray(4,end));
function execute(source){
  const result=decodeRun(runWasi(module,raw.subarray(end),runnerScript(source,'chat')),source,'chat');
  assert.equal(result.error,undefined,JSON.stringify(result.error));
  return result;
}
function simulate(n,patch={},extra=[]){
  const p=chapters[n-1],state=freshBoard(p.id);
  Object.assign(state.d,patch);
  state.extra=extra;
  const graph=buildBoard(p.id,null,state),result=execute(graph.source);
  assert.equal(checkMessages(result),'');
  const dynamic=chatTrace(result,p);
  assert.deepEqual(dynamic.rows.map(r=>r.event),graph.rows.map(r=>r.event));
  assert.equal(result.events.length,10*graph.rows.length);
  const stats=chatSummary(result.rows);
  assert.equal(stats.Sent,state.d.visitors);
  assert.equal((stats.Sent-stats.Rejected-stats.Lost+stats['Extra sends'])*(n<5?1:state.d.members),stats.Delivered+stats.Waiting);
  const first=result.events.findIndex(e=>e[2]>e[3]);
  const fix=first<0?null:chatStep(p,result,first,graph.rows[first%graph.rows.length]).patch;
  return {result,stats,fix,graph};
}
test('direct, stored and retried messages have distinct outcomes',()=>{
  assert.equal(simulate(1).stats.Delivered,1);
  const lost=simulate(1,{offline:3});
  assert.equal(lost.stats.Lost,1);
  assert.equal(simulate(1,lost.fix).stats.Delivered,1);
  const stored=simulate(2);
  assert.deepEqual(stored.result.rows.slice(0,4).map(r=>[r.delivered,r.queued]),[[0,1],[0,2],[0,3],[4,0]]);
  assert.equal(stored.stats.Delivered,10);
  const replay=simulate(3);
  assert.equal(replay.stats['Extra sends'],100);
  assert.equal(replay.stats.Delivered,200);
  assert.deepEqual(replay.fix,{dedup:true});
  assert.equal(simulate(3,replay.fix).stats.Delivered,100);
});
test('a worker backlog carries across seconds and fan-out changes capacity',()=>{
  for(const [n,count,waiting] of [[4,3,600],[5,20,6800]]){
    const before=simulate(n);
    assert.equal(before.stats.Waiting,waiting);
    assert.deepEqual(before.fix,{workers:count});
    assert.equal(simulate(n,before.fix).stats.Waiting,0);
  }
  const burst=simulate(4,{visitors:200,burst:true,offline:4});
  assert.equal(burst.result.rows[4].queued,160);
  assert.equal(burst.stats.Waiting,0);
});
test('write limits, hot partitions and gateway capacity target different fixes',()=>{
  const even=simulate(6);
  assert.equal(even.stats.Rejected,5000);
  assert.deepEqual(even.fix,{nodes:4});
  assert.equal(simulate(6,even.fix).stats.Rejected,0);
  const hot=simulate(7);
  assert.equal(hot.stats.Rejected,50000);
  assert.deepEqual(hot.fix,{stripes:6});
  assert.equal(simulate(7,hot.fix).stats.Delivered,200000);
  const huge=simulate(7,{visitors:1000000,burst:true});
  assert.deepEqual(huge.fix,{web:1000});
  // 12 gateways admit 12k. Of these, 7,200 hit one 1k shard.
  // All 4,800 ordinary sends fit, despite the extra 6,200 rejections.
  assert.deepEqual(huge.result.events.find(e=>e[1]==='api').slice(2,4),[1000000,12000]);
  assert.deepEqual(huge.result.events.find(e=>e[1]==='log').slice(2,4),[12000,5800]);
  assert.equal(huge.stats.Rejected,988000+6200);
});
test('diagram and handwritten Python change execution, class names and routes',()=>{
  const gate={id:'x1',name:'SpamGuard',method:'check',limit:10,replicas:1,type:'gate',after:'api'};
  const {stats,graph}=simulate(4,{},[gate]);
  assert.equal(stats.Delivered,100);
  assert.equal(stats.Rejected,900);
  const modified=execute(graph.source.replaceAll('SpamGuard','FloodGuard').replace('FloodGuard(10, 1)','FloodGuard(20, 1)'));
  assert.equal(chatSummary(modified.rows).Delivered,200);
  const view=chatTrace(modified,chapters[3]);
  assert.deepEqual(view.rows[2].classKeys,['FloodGuard']);
  assert.equal(view.rows[2].after,view.rows[1].id);
  modified.rows[0].delivered++;
  assert.match(checkMessages(modified),/Second 1/);
  modified.events.pop();
  assert.throws(()=>chatTrace(modified,chapters[3]),/ordered/);
  assert.equal(simulate(2,{},[{...gate,limit:0,after:'browser'}]).stats.Rejected,10);
});
test('chat form rejects invalid capacity, non-boolean flags and executable parameters',()=>{
  for(const bad of [{offline:11},{members:1.5},{visitors:0},{web:'print(1)'},{retry:1}]){
    const state=freshBoard('chat7');
    Object.assign(state.d,bad);
    assert.throws(()=>buildBoard('chat7',null,state));
  }
});

const preset=n=>simulate(n,chapters[n-1].preset);
const checkpoint=(run,t,key)=>run.result.events.findIndex(e=>e[0]===t&&e[1]===key);
const meter=(run,t,key)=>run.result.meters[checkpoint(run,t,key)];
const event=(run,t,key)=>run.result.events[checkpoint(run,t,key)].slice(2,4);
test('socket reconnect starts a new session and drains buffered frames once',()=>{
  const run=preset(8);
  assert.deepEqual(run.result.rows.slice(2,5).map(r=>[r.queued,r.delivered]),[[10,0],[20,0],[0,30]]);
  assert.deepEqual(meter(run,5,'socket'),[2,20]);
  assert.deepEqual(run.fix,{resume:0});
  assert.equal(simulate(8,{cut:3,...run.fix}).result.rows[2].delivered,10);
});
test('replication requires majority, catches up missing copies and rejects uncommitted work',()=>{
  const run=preset(9);
  assert.deepEqual(meter(run,1,'quorum'),[1,2,3]);
  assert.equal(run.stats.Rejected,40);
  assert.equal(run.stats.Delivered,60);
  assert.deepEqual(run.fix,{down:1});
  const healthy=simulate(9,run.fix);
  assert.deepEqual(meter(healthy,4,'log'),[40,40,0]);
  assert.deepEqual(meter(healthy,5,'log'),[50,50,50]);
  assert.equal(simulate(9,{replicas:4,down:2}).stats.Rejected,40);
});
test('presence expires, recovers, and can be stale even with a closed socket',()=>{
  const short=preset(10);
  assert.deepEqual(meter(short,3,'presence'),[1,0,0]);
  assert.deepEqual(short.fix,{ttl:4});
  assert.equal(short.result.rows[4].delivered,30);
  assert.equal(simulate(10,{pulse:4,...short.fix}).stats.Waiting,0);
  const stale=simulate(10,{cut:2,resume:2});
  assert.deepEqual(meter(stale,2,'presence'),[0,1,2]);
  assert.equal(stale.result.rows[1].delivered,0);
});
test('receipt reordering changes read state without changing delivered counts',()=>{
  const run=preset(11);
  assert.deepEqual(event(run,2,'seen'),[0,0]);
  assert.deepEqual(event(run,5,'seen'),[50,40]);
  assert.deepEqual(run.fix,{monotonic:true});
  assert.deepEqual(event(simulate(11,{late:5,...run.fix}),5,'seen'),[50,50]);
  assert.equal(run.stats.Delivered,100);
});
test('device key rotation waits for the right key and preserves older envelopes',()=>{
  const run=preset(12);
  assert.deepEqual(meter(run,6,'unlock'),[1,30]);
  assert.equal(run.result.rows[6].delivered,40);
  assert.deepEqual(run.fix,{keydelay:0});
  assert.equal(simulate(12,run.fix).result.rows[3].delivered,10);
  const overlap=simulate(12,{cut:2,resume:3,keydelay:5});
  assert.deepEqual(event(overlap,5,'unlock'),[40,20]);
  assert.equal(overlap.stats.Delivered,100);
  const chain=Array.from({length:8},(_,i)=>({id:'x'+(i+1),name:'Gate'+i,method:'allow',
    limit:100,replicas:1,type:'gate',after:i?'x'+i:'browser'}));
  assert.equal(simulate(12,{},chain).stats.Delivered,100);
});
test('Web Crypto endpoints round-trip a multilingual sample and keep sessions separate',async()=>{
  if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
  const pair=await devicePair(),second=await devicePair();
  const text='Meet at six? 👋',packet=await pair.seal(text);
  assert.equal(await pair.open(packet),text);
  assert.notDeepEqual(await pair.seal(text),packet);
  await assert.rejects(second.open(packet));
});
