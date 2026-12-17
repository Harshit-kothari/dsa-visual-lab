import test from 'node:test';
import assert from 'node:assert/strict';
import {packs} from '../src/packs/optimization.js';
import {execute} from '../src/trace.js';

test('all 52 optimization problem packs have distinct executable approaches and questionnaires',()=>{
  assert.equal(packs.length,52);
  assert.equal(new Set(packs.map(p=>p.id)).size,52);
  for(const p of packs){assert.ok(p.approaches.length>=2,p.id);assert.ok(p.questions.length>=3,p.id);assert.equal(new Set(p.approaches.map(a=>a.id)).size,p.approaches.length,p.id);}
});
for(const p of packs)for(const a of p.approaches)for(const [i,t]of p.tests.entries())test(`${p.id} / ${a.id} / case ${i+1}`,()=>{
  let frames=0;
  const input=structuredClone(t.input);
  const result=a.run(input,frame=>{frames++;assert.equal(typeof frame.message,'string');assert.ok(Number.isInteger(frame.line)&&frame.line>=0&&frame.line<a.steps.length,`${p.id}: line ${frame.line}`);assert.doesNotThrow(()=>structuredClone(frame));});
  if(t.check)assert.ok(t.check(result,input));else assert.deepEqual(result,t.expected);
  assert.ok(frames<=3000,`${p.id} emits too many frames`);
});

test('invalid optimization teaching inputs are rejected',()=>{
  const bad=[['coin-change',{coins:[0],amount:3}],['decode-ways',{s:'1x'}],['rotate-image',{matrix:[[1,2,3],[4,5,6]]}],['single-number',{nums:[1,1]}],['regular-expression-matching',{s:'a',p:'*a'}],['powx-n',{x:0,n:-1}],['meeting-rooms-ii',{intervals:[[1,1]]}],['insert-interval',{intervals:[[4,8],[1,2]],newInterval:[3,5]}]];
  for(const [id,input]of bad)for(const a of packs.find(p=>p.id===id).approaches)assert.throws(()=>a.run(structuredClone(input),()=>{}),undefined,`${id}/${a.id}`);
});

test('array and matrix algorithms do not modify their caller input',()=>{
  for(const p of packs)for(const a of p.approaches){const input=structuredClone(p.input),before=structuredClone(input);a.run(input,()=>{});assert.deepEqual(input,before,`${p.id}/${a.id}`);}
});

test('every optimization default works through the production trace engine',()=>{
  for(const p of packs)for(const a of p.approaches){const result=execute(p,a.id,structuredClone(p.input));assert.ok(result.frames.length>=2);assert.ok(result.frames.length<=3000);}
});

test('seeded custom inputs agree across independent optimization algorithms',()=>{
  let seed=20261216;
  const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
  const array=(length,maximum,minimum=0)=>Array.from({length},()=>minimum+random(maximum-minimum+1));
  const string=length=>Array.from({length},()=>['a','b','c'][random(3)]).join('');
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
  function agree(id,input){const p=packs.find(p=>p.id===id),answers=p.approaches.map(a=>({id:a.id,value:a.run(structuredClone(input),()=>{})}));for(const a of answers.slice(1))assert.deepEqual(a.value,answers[0].value,`${id}/${a.id} input=${JSON.stringify(input)}`);}
  for(let iteration=0;iteration<35;iteration++){
    agree('climbing-stairs',{n:random(13)});
    agree('min-cost-climbing-stairs',{cost:array(random(7),12)});
    agree('house-robber',{nums:array(random(8),12)});
    agree('house-robber-ii',{nums:array(random(8),12)});
    const s=string(random(8));agree('longest-palindromic-substring',{s});agree('palindromic-substrings',{s});
    agree('decode-ways',{s:Array.from({length:random(7)},()=>String(random(10))).join('')});
    const coins=[1,2,3,4].filter(()=>random(2)),amount=random(9);agree('coin-change',{coins,amount});agree('coin-change-ii',{coins,amount});
    agree('maximum-product-subarray',{nums:array(1+random(7),3,-3)});
    agree('word-break',{s:string(random(7)),wordDict:['a','b','ab','bc','ca','abc']});
    agree('longest-increasing-subsequence',{nums:array(random(8),5,-3)});
    agree('partition-equal-subset-sum',{nums:array(random(8),5)});
    agree('unique-paths',{m:1+random(4),n:1+random(4)});
    agree('longest-common-subsequence',{text1:string(random(5)),text2:string(random(5))});
    agree('best-time-to-buy-and-sell-stock-with-cooldown',{prices:array(random(8),8)});
    agree('target-sum',{nums:array(random(8),3),target:random(13)-6});
    agree('interleaving-string',{s1:string(random(4)),s2:string(random(4)),s3:string(random(7))});
    agree('longest-increasing-path-in-a-matrix',{matrix:Array.from({length:1+random(3)},()=>array(3,4))});
    agree('distinct-subsequences',{s:string(random(7)),t:string(random(4))});
    agree('edit-distance',{word1:string(random(4)),word2:string(random(4))});
    agree('burst-balloons',{nums:array(random(6),5)});
    const p=Array.from({length:random(4)},()=>['a','b','.'][random(3)]+(random(2)?'*':'')).join('');agree('regular-expression-matching',{s:string(random(5)),p});
    agree('maximum-subarray',{nums:array(1+random(7),8,-8)});
    const jumpInput={nums:array(1+random(7),4)};agree('jump-game',jumpInput);agree('jump-game-ii',jumpInput);
    agree('hand-of-straights',{hand:array(random(10),5),groupSize:1+random(4)});
    agree('merge-triplets-to-form-target-triplet',{triplets:Array.from({length:random(5)},()=>array(3,5,1)),target:array(3,5,1)});
    agree('partition-labels',{s:string(random(12))});
    agree('valid-parenthesis-string',{s:Array.from({length:random(8)},()=>['(',')','*'][random(3)]).join('')});
    const ranges=Array.from({length:random(7)},()=>{const s=random(12)-3;return [s,s+random(5)];});
    agree('merge-intervals',{intervals:ranges});agree('non-overlapping-intervals',{intervals:ranges});
    const sorted=ranges.filter(([s,t])=>s<t).sort((a,b)=>a[0]-b[0]);const disjoint=[];for(const pair of sorted)if(!disjoint.length||pair[0]>disjoint.at(-1)[1])disjoint.push(pair);
    const start=random(12)-3;agree('insert-interval',{intervals:disjoint,newInterval:[start,start+random(5)]});
    agree('meeting-rooms',{intervals:sorted});agree('meeting-rooms-ii',{intervals:sorted});
    agree('minimum-interval-to-include-each-query',{intervals:ranges,queries:array(random(8),12,-4)});
    const square=Array.from({length:3},()=>array(3,3));agree('rotate-image',{matrix:square});agree('set-matrix-zeroes',{matrix:square});agree('spiral-matrix',{matrix:Array.from({length:random(4)},()=>array(3,9))});
    agree('happy-number',{n:1+random(1000)});
    const digits=array(1+random(7),9);if(digits.length>1&&digits[0]===0)digits[0]=1;agree('plus-one',{digits});
    agree('powx-n',{x:[-2,-1,-0.5,0.5,1,2][random(6)],n:random(13)-6});
    agree('multiply-strings',{num1:String(random(100000)),num2:String(random(100000))});
    const operations=Array.from({length:12},()=>[random(3)?'add':'count',array(2,2,-2)]);agree('detect-squares',{operations});
    const unique=100+random(5),paired=[1,2,3].filter(()=>random(2));agree('single-number',{nums:shuffle([unique,...paired,...paired])});
    const n=random(4294967295);agree('number-of-1-bits',{n});agree('reverse-bits',{n});agree('counting-bits',{n:random(20)});
    const length=random(8),absent=random(length+1);agree('missing-number',{nums:shuffle(Array.from({length:length+1},(_,i)=>i).filter(i=>i!==absent))});
    agree('sum-of-two-integers',{a:random(31)-15,b:random(31)-15});agree('reverse-integer',{x:random(2000000000)-1000000000});
    const gas=array(1+random(7),5),cost=array(gas.length,5),input={gas,cost},pGas=packs.find(p=>p.id==='gas-station');
    for(const a of pGas.approaches){const start=a.run(structuredClone(input),()=>{});if(start===-1)assert.ok(gas.reduce((a,b)=>a+b,0)<cost.reduce((a,b)=>a+b,0));else{let fuel=0;for(let step=0;step<gas.length;step++){const index=(start+step)%gas.length;fuel+=gas[index]-cost[index];assert.ok(fuel>=0,`gas-station/${a.id} invalid start ${start}`);}}}
  }
});
