import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packs } from '../src/packs/foundations.js';
const byId = new Map(packs.map(p=>[p.id,p]));
for(const p of packs) {
  test(`${p.id}: every approach computes the published examples`,()=>{
    for(const a of p.approaches) for(const t of p.tests) {
      const input=structuredClone(t.input),before=JSON.stringify(input),answer=a.run(input,()=>{});
      if(t.check) assert.ok(t.check(answer,input),`${a.id}: output checker`); else assert.deepEqual(answer,t.expected,a.id);
      assert.equal(JSON.stringify(input),before,`${a.id}: input must not be mutated`);
    }
  });
  test(`${p.id}: custom-input traces obey the frame contract`,()=>{
    assert.ok(p.questions.length>=3); assert.ok(p.approaches.length>=1);
    for(const a of p.approaches) {
      const frames=[]; a.run(structuredClone(p.input),f=>frames.push(structuredClone(f)));
      assert.ok(frames.length>0 && frames.length<=3000,`${a.id}: ${frames.length} frames`);
      for(const f of frames) {
        assert.ok(Number.isInteger(f.line)&&f.line>=0&&f.line<a.steps.length,`${a.id}: line ${f.line}`);assert.equal(typeof f.message,'string');
        for(const value of Object.values(f.arrays||{}))assert.ok(Array.isArray(value),`${a.id}: array panel values must be arrays`);
        if(f.graph){assert.equal(f.graph.directed,true,`${a.id}: pointer graphs show link direction`);const ids=new Set(f.graph.nodes.map(n=>String(n.id)));assert.equal(ids.size,f.graph.nodes.length,`${a.id}: graph identities are unique`);for(const edge of f.graph.edges)for(const id of edge)assert.ok(ids.has(String(id)),`${a.id}: graph edge target exists`);for(const id of f.graph.active||[])assert.ok(ids.has(String(id)),`${a.id}: active identity exists`);}
      }
      assert.ok(frames.some(f=>Object.keys(f.arrays||{}).length||f.matrix||f.graph||f.tree),`${a.id}: show an actual structure`);
    }
  });
}
let seed=1337;
const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
function agree(id,input){const p=byId.get(id),outputs=p.approaches.map(a=>a.run(structuredClone(input),()=>{}));for(const x of outputs.slice(1))assert.deepEqual(x,outputs[0],`${id}: ${JSON.stringify(input)}`);}
test('seeded differential checks across independent array and window algorithms',()=>{
  for(let n=0;n<65;n++){
    const a=Array.from({length:random(11)},()=>random(11)-5),height=a.map(Math.abs),s=Array.from({length:random(15)},()=>String.fromCharCode(97+random(4))).join('');
    agree('contains-duplicate',{nums:a});agree('longest-consecutive-sequence',{nums:a});agree('3sum',{nums:a});agree('product-of-array-except-self',{nums:a});
    agree('container-with-most-water',{height});agree('trapping-rain-water',{height});agree('best-time-to-buy-and-sell-stock',{prices:height});
    agree('longest-substring-without-repeating-characters',{s});agree('longest-repeating-character-replacement',{s,k:random(s.length+1)});
    agree('sliding-window-maximum',{nums:a,k:a.length?1+random(a.length):1});
    const t=Array.from({length:random(6)},()=>String.fromCharCode(97+random(4))).join('');
    agree('valid-anagram',{s,t});agree('permutation-in-string',{s1:t,s2:s});agree('minimum-window-substring',{s,t});agree('valid-palindrome',{s:s+' ,'+t});
    const distinct=new Set(a).size;agree('top-k-frequent-elements',{nums:a,k:random(distinct+1)});
    const target=random(15)-7;for(const approach of byId.get('two-sum').approaches){const answer=approach.run({nums:a,target},()=>{}),possible=a.some((x,i)=>a.some((y,j)=>i<j&&x+y===target));assert.equal(answer.length===2,possible);if(answer.length)assert.ok(answer[0]!==answer[1]&&a[answer[0]]+a[answer[1]]===target);}
  }
});
test('all45 foundation catalog problems and all audited source methods have runners',()=>{
  const catalog=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url),'utf8')).slice(0,45),audit=JSON.parse(readFileSync(new URL('../data/source-audit.json',import.meta.url),'utf8'));
  assert.equal(packs.length,45);assert.deepEqual(new Set(packs.map(p=>p.id)),new Set(catalog.map(p=>p.id)));
  for(const p of packs){const headings=audit.pages.find(x=>x.id===p.id).approaches,implemented=new Set(p.approaches.map(a=>a.sourceApproach));for(const heading of headings)assert.ok(implemented.has(heading),`${p.id}: ${heading}`);}
});
test('preconditions reject invalid teaching inputs',()=>{
  const run=(id,input)=>byId.get(id).approaches[0].run(input,()=>{});
  assert.throws(()=>run('two-sum-ii-input-array-is-sorted',{numbers:[3,1],target:4}),/sorted/);
  assert.throws(()=>run('trapping-rain-water',{height:[1,-1]}),/nonnegative/);
  assert.throws(()=>run('top-k-frequent-elements',{nums:[1],k:2}),/k/);
  assert.throws(()=>run('valid-sudoku',{board:[[1]]}),/9/);
  assert.throws(()=>run('longest-repeating-character-replacement',{s:'a',k:2}),/k/);
});
test('codecs preserve delimiters, empty strings and Unicode on generated inputs',()=>{
  const atoms=['a','#',',','🙂','\\','\u0000'];
  for(let trial=0;trial<65;trial++){
    const strs=Array.from({length:random(12)},()=>Array.from({length:random(10)},()=>atoms[random(atoms.length)]).join(''));
    for(const a of byId.get('encode-and-decode-strings').approaches){const actual=a.run({strs},()=>{});assert.deepEqual(actual.decoded,strs,a.id);assert.equal(typeof actual.encoded,'string');}
  }
});
test('sorted two-sum approaches return valid original one-based positions',()=>{
  for(let trial=0;trial<100;trial++){
    const numbers=Array.from({length:random(14)},()=>random(13)-6).sort((a,b)=>a-b),target=random(20)-10;
    const possible=numbers.some((v,i)=>numbers.some((w,j)=>i<j&&v+w===target));
    for(const a of byId.get('two-sum-ii-input-array-is-sorted').approaches){const pair=a.run({numbers,target},()=>{});assert.equal(pair.length===2,possible,a.id);if(pair.length)assert.ok(pair[0]<pair[1]&&numbers[pair[0]-1]+numbers[pair[1]-1]===target,a.id);}
  }
});
test('largest supported exhaustive examples stay within the teaching trace budget',()=>{
  const examples={
    '3sum':{nums:Array(24).fill(0)},
    'minimum-window-substring':{s:'a'.repeat(60),t:'b'},
    'longest-substring-without-repeating-characters':{s:Array.from({length:60},(_,i)=>String.fromCharCode(33+i)).join('')},
    'longest-repeating-character-replacement':{s:'a'.repeat(60),k:0},
    'trapping-rain-water':{height:Array.from({length:40},(_,i)=>(i*7)%11)},
    'longest-consecutive-sequence':{nums:Array.from({length:40},(_,i)=>i)}
  };
  for(const [id,input] of Object.entries(examples))for(const a of byId.get(id).approaches){let frames=0;a.run(input,()=>frames++);assert.ok(frames<=3000,`${id}/${a.id}: ${frames}`);}
});
test('linked variants agree with independent sequence and cache oracles',()=>{
  for(let trial=0;trial<120;trial++){
    const a=Array.from({length:random(14)},()=>random(21)-10),b=Array.from({length:random(10)},()=>random(21)-10),reordered=[];
    for(let left=0,right=a.length-1;left<=right;){reordered.push(a[left++]);if(left<=right)reordered.push(a[right--]);}
    const check=(id,input,expected)=>{for(const method of byId.get(id).approaches)assert.deepEqual(method.run(structuredClone(input),()=>{}),expected,`${id}/${method.id}: ${JSON.stringify(input)}`);};
    check('reverse-linked-list',{values:a},a.slice().reverse());check('reorder-list',{values:a},reordered);
    check('merge-two-sorted-lists',{list1:a.slice().sort((x,y)=>x-y),list2:b.slice().sort((x,y)=>x-y)},[...a,...b].sort((x,y)=>x-y));
    if(a.length){const n=1+random(a.length),expected=a.slice();expected.splice(a.length-n,1);check('remove-nth-node-from-end-of-list',{values:a,n},expected);}
    const k=1+random(8),grouped=[];for(let i=0;i<a.length;i+=k){const part=a.slice(i,i+k);grouped.push(...(part.length===k?part.reverse():part));}check('reverse-nodes-in-k-group',{values:a,k},grouped);
    const nodes=a.map(v=>[v,random(a.length+1)===a.length?null:random(a.length)]);check('copy-list-with-random-pointer',{nodes},nodes);
    const lists=Array.from({length:random(6)},()=>Array.from({length:random(8)},()=>random(15)-7).sort((x,y)=>x-y));check('merge-k-sorted-lists',{lists},lists.flat().sort((x,y)=>x-y));
    const n=1+random(15),repeat=1+random(n),multiplicity=2+random(n),others=Array.from({length:n},(_,i)=>i+1).filter(v=>v!==repeat).slice(0,n+1-multiplicity),duplicate=[...Array(multiplicity).fill(repeat),...others];
    for(let i=duplicate.length-1;i>0;i--){const j=random(i+1);[duplicate[i],duplicate[j]]=[duplicate[j],duplicate[i]];}check('find-the-duplicate-number',{nums:duplicate},repeat);
    const capacity=random(6),ops=Array.from({length:25},()=>random(3)?['put',random(7),random(30)-15]:['get',random(7)]),store=new Map(),recency=[],output=[];
    for(const op of ops){if(op[0]==='get'&&!store.has(op[1])){output.push(-1);continue;}const at=recency.indexOf(op[1]);if(at>=0)recency.splice(at,1);recency.push(op[1]);if(op[0]==='put'){store.set(op[1],op[2]);output.push(null);}else output.push(store.get(op[1]));if(recency.length>capacity)store.delete(recency.shift());}check('lru-cache',{capacity,ops},output);
  }
});
