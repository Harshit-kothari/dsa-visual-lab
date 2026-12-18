import test from 'node:test';
import assert from 'node:assert/strict';
import { definitions } from '../src/scenes-structures.js';
import { packs } from '../src/packs/structures.js';
import { execute } from '../src/trace.js';
import { composeScenes } from '../src/render.js';

class Element {
  constructor(tag) { this.tagName=tag; this.children=[]; this.dataset={}; this.attributes={}; this.className=''; this._text=''; this.style={setProperty(name,value){this[name]=String(value);}}; }
  append(...nodes) { for(const node of nodes){node.parentElement=this;this.children.push(node);} }
  setAttribute(name,value) { this.attributes[name]=String(value);if(name==='class')this.className=String(value); }
  get textContent() { return this._text+this.children.map(node=>node.textContent).join(''); }
  set textContent(value) { this._text=String(value);this.children=[]; }
}
globalThis.document={createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag)};
const nodes = root => [root,...root.children.flatMap(nodes)];
const classNodes = (root,name) => nodes(root).filter(node=>node.className.split(' ').includes(name));
const actorNodes = root => nodes(root).filter(node=>node.dataset.motionKey);
const render = (id,frame,input,approachId='test',width=640) => { const host=new Element('section'),definition=definitions.find(item=>item[0]===id);assert.ok(definition,id);assert.equal(definition[4](host,frame,input,{problemId:id,approachId,width}),true,id);return host; };

test('course diagrams fit short and multi-row graphs at phone width',()=>{
  for (const numCourses of [0,1,4,16,30]) {
    const host=render('course-schedule',{}, {numCourses,prerequisites:[]},'queue',300);
    const canvas=classNodes(host,'ss-drawing')[0];
    const height=Number(canvas.attributes.height);
    assert.equal(classNodes(canvas,'ss-vertex').length,numCourses);
    if(numCourses<=4) assert.ok(height<210);
    for(const n of nodes(canvas)) {
      const y=Number(n.attributes.y || 0), h=Number(n.attributes.height || 0);
      assert.ok(y>=0 && y+h<=height);
    }
  }
});

test('the 44 new structure scenes cover every remaining structure pack with distinct semantic identities',()=>{
  const existing=new Set(['task-scheduler','n-queens','rotting-oranges','number-of-islands','max-area-of-island','word-search','word-search-ii','design-twitter','find-median-from-data-stream']);
  assert.equal(definitions.length,44);
  assert.deepEqual(definitions.map(d=>d[0]).sort(),packs.filter(p=>!existing.has(p.id)).map(p=>p.id).sort());
  for(const slot of [0,1,2,3])assert.equal(new Set(definitions.map(d=>d[slot])).size,44,`unique metadata slot ${slot}`);
  for(const definition of definitions)assert.equal(typeof definition[4],'function');
});

test('every method and fixture renders raw and composed frames without mutation, invalid geometry or duplicate actors',()=>{
  let rendered=0;
  for(const [id,,,,renderer]of definitions){
    const pack=packs.find(p=>p.id===id);
    for(const approach of pack.approaches)for(const input of [pack.input,...pack.tests.map(t=>t.input)]){
      const trace=execute(pack,approach.id,input),before=JSON.stringify(trace),originalInput=JSON.stringify(input);
      for(const frames of [trace.frames,composeScenes(trace.frames)])for(const [i,frame]of frames.entries()){
        const host=new Element('section'),where=`${id}/${approach.id}/frame ${i}`;
        assert.equal(renderer(host,frame,input,{problemId:id,approachId:approach.id,width:rendered%2?320:800}),true,where);
        const actors=actorNodes(host),keys=actors.map(node=>node.dataset.motionKey);
        assert.equal(keys.length,new Set(keys).size,`${where}: duplicate motion key`);
        for(const actor of actors)assert.ok(['cell','pointer','node','edge','value','window'].includes(actor.dataset.motionRole),where);
        for(const node of nodes(host)){
          for(const [name,v]of Object.entries(node.attributes))if(['x','y','x1','y1','x2','y2','cx','cy','r','width','height','d','transform','viewBox'].includes(name))assert.doesNotMatch(v,/NaN|Infinity|undefined/,`${where}: ${name}`);
          for(const v of Object.values(node.style))if(typeof v==='string')assert.doesNotMatch(v,/NaN|Infinity|undefined/,where);
        }
        rendered++;
      }
      assert.equal(JSON.stringify(trace),before,`${id}/${approach.id}: trace mutation`);assert.equal(JSON.stringify(input),originalInput,`${id}: input mutation`);
    }
  }
  assert.ok(rendered>5000,`checked ${rendered} scenes`);
});

test('the mirror orchard moves distinct fruits only when the frame records their swapped structure',()=>{
  const input={tree:[4,2,7]},before=render('invert-binary-tree',{},input),after=render('invert-binary-tree',{tree:[4,7,2],vars:{node:4}},input);
  const fruit=(root,value)=>actorNodes(root).find(node=>node.dataset.motionKey===`structure:mirror-after:fruit:${value}:0`);
  assert.ok(Number(fruit(before,7).attributes.cx)>Number(fruit(after,7).attributes.cx));
  assert.equal(fruit(before,7).attributes.cx,fruit(after,2).attributes.cx);
  assert.equal(fruit(before,2).attributes.cx,fruit(after,7).attributes.cx);
});

test('BST borders and kth-arrival desks display recorded evidence rather than solving the input tree',()=>{
  const input={tree:[5,1,4,null,null,3,6]};
  const initial=render('validate-binary-search-tree',{},input),checked=render('validate-binary-search-tree',{vars:{node:3,lower:5,upper:4,valid:false}},input);
  assert.equal(classNodes(initial,'ss-bound')[0].children.at(-1).textContent,'?');
  assert.equal(classNodes(checked,'ss-bound')[0].children.at(-1).textContent,'5');
  assert.equal(classNodes(checked,'ss-bound')[2].children.at(-1).textContent,'4');assert.match(checked.textContent,/false/);
  const rankInput={tree:[3,1,4,null,2],k:2},rankInitial=render('kth-smallest-element-in-a-bst',{},rankInput),rankVisit=render('kth-smallest-element-in-a-bst',{arrays:{visitedValue:[1]},vars:{rank:1}},rankInput);
  assert.equal(actorNodes(rankInitial).filter(n=>n.dataset.motionKey.startsWith('structure:rank-arrival:')).length,0);
  assert.deepEqual(actorNodes(rankVisit).filter(n=>n.dataset.motionKey.startsWith('structure:rank-arrival:')).map(n=>n.dataset.motionValue),['1']);
});

test('trie roads never expand future insert operations and cloning never guesses copied edges',()=>{
  const input={operations:[['insert','futurexyz'],['search','futurexyz']]};
  const trie=render('implement-trie-prefix-tree',{},input);assert.doesNotMatch(trie.textContent,/futurexyz/);
  assert.equal(actorNodes(trie).filter(n=>n.dataset.motionRole==='node').length,0);
  const clone=render('clone-graph',{arrays:{cloned:[0,1]},vars:{node:0}},{adj:[[1],[0]]});
  assert.equal(actorNodes(clone).filter(n=>n.dataset.motionKey.startsWith('structure:clone-copies:node:')).length,2);
  assert.equal(actorNodes(clone).filter(n=>n.dataset.motionKey.startsWith('structure:clone-copies:edge:')).length,0);
});

test('radar highlights only recorded points and signal arrows preserve directed network geometry',()=>{
  const input={points:[[0,0],[9,9]],k:1},initial=render('k-closest-points-to-origin',{},input),step=render('k-closest-points-to-origin',{arrays:{retained:['(9,9)']}},input);
  assert.equal(classNodes(initial,'ss-radar-point').filter(n=>n.className.includes('is-active')).length,0);
  const selected=classNodes(step,'ss-radar-point').filter(n=>n.className.includes('is-active'));
  assert.equal(selected.length,1);assert.equal(selected[0].dataset.motionKey,'structure:radar:point:1');
  const network=render('network-delay-time',{arrays:{arrival:[0,'∞']},graph:{nodes:[{id:0,label:1},{id:1,label:2}],edges:[[0,1,7]],active:[0]}},{times:[[1,2,7]],n:2,k:1});
  assert.equal(classNodes(network,'ss-arrow').length,1);assert.match(network.textContent,/clock ∞/);
  assert.equal(classNodes(network,'is-signaled').length,1);
});

test('water trials distinguish submerged cells from proved visits and flight fares stay in their recorded budget layers',()=>{
  const water=render('swim-in-rising-water',{vars:{threshold:1},arrays:{visited:[1,0,0,0]}},{grid:[[0,2],[1,3]]});
  assert.equal(classNodes(water,'is-submerged').length,2);assert.equal(classNodes(water,'is-visited').length,1);
  const input={n:3,flights:[[0,1,2],[1,2,2]],src:0,dst:2,k:1},initial=render('cheapest-flights-within-k-stops',{},input),step=render('cheapest-flights-within-k-stops',{matrix:[[0,'∞','∞'],['∞',2,'∞']],vars:{flightsUsed:1}},input);
  assert.equal(classNodes(initial,'ss-flight-layer').length,0);assert.equal(classNodes(step,'ss-flight-layer').length,2);
  assert.match(step.textContent,/1 flights used/);assert.doesNotMatch(step.textContent,/2 flights used/);
});
