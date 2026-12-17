import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {packs} from '../src/packs/structures.js';
import {tree as parseTree,level as serializeTree} from '../src/packs/structures-common.js';
import {execute} from '../src/trace.js';
const catalog=JSON.parse(await readFile(new URL('../data/catalog.json',import.meta.url),'utf8'));
const categories=new Set(['Trees','Tries','Heap / Priority Queue','Backtracking','Graphs','Advanced Graphs']);
test('all 53 assigned catalog entries have runnable packs',()=>{
  const wanted=catalog.filter(p=>categories.has(p.category)).map(p=>p.id).sort();
  assert.equal(wanted.length,53);
  assert.deepEqual(packs.map(p=>p.id).sort(),wanted);
  assert.equal(new Set(packs.map(p=>p.id)).size,packs.length);
});
for(const p of packs)for(const a of p.approaches){
  test(`${p.id}: ${a.name}: defaults and expected cases`,()=>{
    assert.ok(p.questions.length>=3);
    assert.ok(a.steps.length>=3);
    for(const fixture of p.tests){
      const original=JSON.stringify(fixture.input),frames=[];
      const actual=a.run(structuredClone(fixture.input),f=>{
        assert.ok(Number.isInteger(f.line)&&f.line>=0&&f.line<a.steps.length,`${p.id}: invalid pseudocode line`);
        assert.equal(typeof f.message,'string');frames.push(structuredClone(f));
      });
      if(fixture.check)assert.ok(fixture.check(actual,fixture.input),JSON.stringify(actual));
      else assert.deepEqual(actual,fixture.expected);
      assert.equal(JSON.stringify(fixture.input),original);
    }
    const frames=[];
    assert.notEqual(a.run(structuredClone(p.input),f=>frames.push(structuredClone(f))),undefined);
    assert.ok(frames.length>0,`${p.id} default must produce teaching frames`);
  });
}
function rng(seed=1931){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};}
const random=rng(),ri=n=>Math.floor(random()*n);
function compare(id,input){const p=packs.find(p=>p.id===id),answers=p.approaches.map(a=>a.run(structuredClone(input),()=>{}));for(const answer of answers.slice(1))assert.deepEqual(answer,answers[0],`${id}: ${JSON.stringify(input)}`);return answers[0];}
test('randomized differential tree traversals and path algorithms',()=>{
 for(let trial=0;trial<35;trial++){
   const tree=Array.from({length:1+ri(14)},()=>ri(19)-9);
   for(const id of ['invert-binary-tree','maximum-depth-of-binary-tree','diameter-of-binary-tree','balanced-binary-tree','binary-tree-level-order-traversal','binary-tree-right-side-view','count-good-nodes-in-binary-tree','validate-binary-search-tree','binary-tree-maximum-path-sum'])compare(id,{tree});
   compare('same-tree',{p:tree,q:trial%2?tree:[...tree,11]});
   compare('subtree-of-another-tree',{root:tree,subRoot:trial%2?tree:[ri(19)-9]});
 }
});
test('randomized heap rank, stone, median, and scheduler comparisons',()=>{
 for(let trial=0;trial<55;trial++){
   const nums=Array.from({length:1+ri(20)},()=>ri(21)-10),k=1+ri(nums.length);
   assert.equal(compare('kth-largest-element-in-an-array',{nums,k}),[...nums].sort((a,b)=>b-a)[k-1]);
   compare('kth-largest-element-in-a-stream',{nums:nums.slice(0,3),adds:nums.slice(3),k});
   compare('find-median-from-data-stream',{nums});
   compare('last-stone-weight',{stones:nums.map(Math.abs)});
   compare('k-closest-points-to-origin',{points:nums.map((x,i)=>[x,i%4]),k});
   compare('task-scheduler',{tasks:nums.map(x=>String(Math.abs(x)%4)),n:ri(5)});
 }
});
test('randomized grid flood, ocean, capture, rot, and gate comparisons',()=>{
 for(let trial=0;trial<30;trial++){
  const h=1+ri(4),w=1+ri(4),g=Array.from({length:h},()=>Array.from({length:w},()=>ri(2)));
  compare('number-of-islands',{grid:g});compare('max-area-of-island',{grid:g});
  compare('surrounded-regions',{board:g.map(r=>r.map(x=>x?'O':'X'))});
  compare('rotting-oranges',{grid:g.map(r=>r.map(()=>ri(3)))});
  compare('walls-and-gates',{rooms:g.map(r=>r.map(()=>[-1,0,2147483647][ri(3)]))});
  compare('pacific-atlantic-water-flow',{heights:g.map(r=>r.map(()=>ri(9)))});
 }
});
test('randomized graph components, trees, MST, shortest paths and bounded flights',()=>{
 for(let trial=0;trial<40;trial++){
  const n=1+ri(8),edges=[];for(let u=0;u<n;u++)for(let v=u+1;v<n;v++)if(random()<0.25)edges.push([u,v]);
  compare('number-of-connected-components-in-an-undirected-graph',{n,edges});compare('graph-valid-tree',{n,edges});compare('redundant-connection',{edges});
  compare('min-cost-to-connect-all-points',{points:Array.from({length:n},()=>[ri(15),ri(15)])});
  const times=edges.flatMap(([u,v])=>random()<0.5?[[u+1,v+1,ri(9)]]:[[v+1,u+1,ri(9)]]);
  compare('network-delay-time',{n,k:1+ri(n),times});
  compare('cheapest-flights-within-k-stops',{n,flights:times.map(([u,v,w])=>[u-1,v-1,w]),src:ri(n),dst:ri(n),k:ri(4)});
  const side=1+ri(4);compare('swim-in-rising-water',{grid:Array.from({length:side},()=>Array.from({length:side},()=>ri(30)))});
 }
});
test('randomized finite combinatorial searches agree',()=>{
 for(let trial=0;trial<20;trial++){
   const nums=Array.from({length:ri(7)},()=>ri(5));
   compare('subsets-ii',{nums});compare('combination-sum-ii',{candidates:nums.map(v=>v+1),target:ri(12)});
   const unique=[...new Set(nums)];compare('subsets',{nums:unique});compare('permutations',{nums:unique});
   compare('combination-sum',{candidates:unique.map(v=>v+1),target:ri(15)});
   compare('palindrome-partitioning',{s:nums.map(v=>'ab'[v%2]).join('')});
   const board=Array.from({length:3},()=>Array.from({length:3},()=>'ab'[ri(2)]));
   const words=Array.from({length:5},()=>Array.from({length:1+ri(4)},()=>'ab'[ri(2)]).join(''));
   compare('word-search',{board,word:words[0]});compare('word-search-ii',{board,words});
 }
 for(let n=1;n<=6;n++)compare('n-queens',{n});
});
test('invalid preconditions produce useful errors',()=>{
 const bad=[['combination-sum',{candidates:[0],target:3}],['n-queens',{n:9}],['word-search',{board:[['a']],word:'a'.repeat(26)}],['validate-binary-search-tree',{tree:[null,1]}],['network-delay-time',{n:2,k:1,times:[[1,2,-1]]}],['reconstruct-itinerary',{tickets:[['A','B']],start:'JFK'}],['construct-binary-tree-from-preorder-and-inorder-traversal',{preorder:[1,2,3],inorder:[3,1,2]}]];
 for(const [id,input]of bad)for(const a of packs.find(p=>p.id===id).approaches)assert.throws(()=>a.run(input,()=>{}),id);
});
test('all reference headings are mapped exactly once with no invented heading',async()=>{
 const audit=JSON.parse(await readFile(new URL('../data/source-audit.json',import.meta.url),'utf8'));
 let mapped=0;
 for(const p of packs){const source=audit.pages.find(s=>s.id===p.id),labels=p.approaches.map(a=>a.sourceApproach).filter(Boolean);
  assert.equal(new Set(labels).size,labels.length,`${p.id}: repeated source label`);
  assert.deepEqual([...labels].sort(),[...source.approaches].sort(),p.id);mapped+=labels.length;
 }
 assert.equal(mapped,161);
});
test('every default and fixture executes through the production trace validator',()=>{
 for(const p of packs)for(const a of p.approaches){const result=execute(p,a.id,p.input);assert.ok(result.frames.length>=2);for(const fixture of p.tests)execute(p,a.id,fixture.input);}
});
test('Morris threading, recursive bounds and reconstructed trees agree on sparse random trees',()=>{
 function inorder(n,out=[]){if(n){inorder(n.l,out);out.push(n.v);inorder(n.r,out);}return out;}
 function preorder(n,out=[]){if(n){out.push(n.v);preorder(n.l,out);preorder(n.r,out);}return out;}
 for(let trial=0;trial<40;trial++){
  const count=1+ri(17),pool=Array.from({length:80},(_,i)=>i-40).sort(()=>random()-0.5).slice(0,count);
  const root={v:pool[0],l:null,r:null},available=[[root,'l'],[root,'r']];
  for(const v of pool.slice(1)){const index=ri(available.length),[parent,key]=available.splice(index,1)[0],n={v,l:null,r:null};parent[key]=n;available.push([n,'l'],[n,'r']);}
  const input={preorder:preorder(root),inorder:inorder(root)},expected=serializeTree(root);
  assert.deepEqual(compare('construct-binary-tree-from-preorder-and-inorder-traversal',input),expected);
  const codec=packs.find(p=>p.id==='serialize-and-deserialize-binary-tree');for(const a of codec.approaches)assert.deepEqual(a.run({tree:expected},()=>{}).roundTrip,expected);
  let bst=null;for(const v of pool){if(!bst){bst={v,l:null,r:null};continue;}let n=bst;while(true){const side=v<n.v?'l':'r';if(!n[side]){n[side]={v,l:null,r:null};break;}n=n[side];}}
  const repr=serializeTree(bst),k=1+ri(count);assert.equal(compare('kth-smallest-element-in-a-bst',{tree:repr,k}),[...pool].sort((a,b)=>a-b)[k-1]);
  compare('lowest-common-ancestor-of-a-binary-search-tree',{tree:repr,p:pool[ri(count)],q:pool[ri(count)]});
 }
 assert.deepEqual(serializeTree(parseTree([1,null,2,3])),[1,null,2,3]);
});
test('optimized Twitter agrees with full history after many authors, posts, and follow changes',()=>{
 for(let trial=0;trial<12;trial++){
  const operations=[];for(let user=2;user<=16;user++)operations.push(['follow',1,user]);
  for(let i=0;i<55;i++)operations.push(['postTweet',1+ri(16),1000+i]);
  operations.push(['getNewsFeed',1]);for(let user=2;user<8;user++)operations.push(['unfollow',1,user]);
  for(let i=0;i<10;i++)operations.push(['getNewsFeed',1+ri(16)]);
  compare('design-twitter',{operations});
 }
 const operations=Array.from({length:30},(_,i)=>['postTweet',1,i]);operations.push(['getNewsFeed',1]);
 assert.deepEqual(compare('design-twitter',{operations}).at(-1),[29,28,27,26,25,24,23,22,21,20]);
});
test('dictionary operations and wildcard searches agree on custom sequences',()=>{
 for(let trial=0;trial<25;trial++){
  const operations=[],dictionary=[];
  for(let i=0;i<35;i++){const word=Array.from({length:ri(6)},()=>'abc'[ri(3)]).join('');operations.push([['insert','search','startsWith'][ri(3)],word]);dictionary.push([random()<0.5?'addWord':'search',word]);}
  compare('implement-trie-prefix-tree',{operations});
  for(let i=0;i<dictionary.length;i++)if(dictionary[i][0]==='search'&&random()<0.5)dictionary[i][1]=dictionary[i][1].replace(/[ab]/g,'.');
  compare('design-add-and-search-words-data-structure',{operations:dictionary});
 }
});
test('word graph methods agree and itinerary algorithms choose the same lexical Euler trail',()=>{
 const all=[];for(const a of 'ab')for(const b of 'ab')for(const c of 'ab')all.push(a+b+c);
 for(let trial=0;trial<35;trial++){
  compare('word-ladder',{beginWord:all[ri(all.length)],endWord:all[ri(all.length)],wordList:all.filter(()=>random()<0.7)});
  const airports=['JFK','ATL','SFO','LAX'],tickets=[];let current='JFK';
  for(let i=0;i<1+ri(8);i++){const next=airports[ri(airports.length)];tickets.push([current,next]);current=next;}
  for(let i=tickets.length-1;i>0;i--){const j=ri(i+1);[tickets[i],tickets[j]]=[tickets[j],tickets[i]];}
  compare('reconstruct-itinerary',{tickets,start:'JFK'});
 }
});
test('directed weighted models keep arrows, edge weights, and original node labels',()=>{
 for(const id of ['course-schedule','course-schedule-ii','alien-dictionary','network-delay-time','cheapest-flights-within-k-stops']){
  const p=packs.find(p=>p.id===id);for(const a of p.approaches){const frames=[];a.run(structuredClone(p.input),f=>frames.push(f));const graphFrames=frames.filter(f=>f.graph);assert.ok(graphFrames.length,id);assert.ok(graphFrames.every(f=>f.graph.directed===true),`${id}:${a.id}`);
   if(id==='network-delay-time')for(const f of graphFrames){assert.equal(f.graph.nodes[0].label,'1');assert.ok(f.graph.edges.every(e=>e.length===3));}
  }
 }
});
