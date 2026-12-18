import test from 'node:test';
import assert from 'node:assert/strict';
import { packs } from '../src/packs/company-next.js';
import { execute } from '../src/trace.js';
import { composeScenes } from '../src/render.js';
import { definitions } from '../src/scenes-company-next.js';

class Element {
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.className='';this._text='';this.style={setProperty(name,value){this[name]=String(value);}};}
  append(...nodes){for(const child of nodes){child.parentElement=this;this.children.push(child);}}
  setAttribute(name,value){this.attributes[name]=String(value);if(name==='class')this.className=String(value);}
  get textContent(){return this._text+this.children.map(child=>child.textContent).join('');}
  set textContent(value){this._text=String(value);this.children=[];}
}
globalThis.document={createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag)};
const descendants=root=>root.children.flatMap(child=>[child,...descendants(child)]);
const byClass=(root,cls)=>descendants(root).filter(n=>n.className.split(' ').includes(cls));
const packFor=id=>packs.find(p=>p.id===id);
function render(id,frame,input,approachId='fixture'){
  const root=new Element('div'),definition=definitions.find(d=>d[0]===id);
  assert.equal(definition[4](root,frame,input,{problemId:id,approachId,width:640}),true);
  return root;
}

test('allfive new company problems have a unique semantic model and original identity',()=>{
  assert.deepEqual(definitions.map(d=>d[0]).sort(),packs.map(p=>p.id).sort());
  for(const column of [0,1,2,3])assert.equal(new Set(definitions.map(d=>d[column])).size,5);
  for(const definition of definitions)assert.equal(typeof definition[4],'function');
});

test('every approach, default and fixture renders all raw and composed frames without mutation or ambiguous identity',()=>{
  let count=0;
  for(const pack of packs)for(const approach of pack.approaches)for(const input of [pack.input,...pack.tests.map(t=>t.input)]){
    const run=execute(pack,approach.id,input),before=JSON.stringify(run);
    for(const frame of [...run.frames,...composeScenes(run.frames)]){
      const root=render(pack.id,frame,input,approach.id),nodes=descendants(root),actors=nodes.filter(n=>n.dataset.motionKey),where=`${pack.id}/${approach.id}`;
      assert.equal(new Set(actors.map(n=>n.dataset.motionKey)).size,actors.length,where);
      for(const actor of actors)assert.ok(['cell','pointer','node','edge','value','window'].includes(actor.dataset.motionRole),where);
      for(const n of nodes){for(const value of Object.values(n.style))if(typeof value==='string')assert.doesNotMatch(value,/NaN|Infinity/,where);for(const value of Object.values(n.attributes))assert.doesNotMatch(value,/NaN|Infinity/,where);}
      assert.ok(byClass(root,'cn-caption').length,where);count++;
    }
    assert.equal(JSON.stringify(run),before,`${pack.id}/${approach.id}: immutable execution`);
  }
  assert.ok(count>500);
});

test('bracket arches never complete an unrecorded second substring',()=>{
  const input={s:'()()'},empty=render('longest-valid-parentheses',{vars:{}},input);
  assert.equal(byClass(empty,'cn-bracket-bridge').length,0);
  const recorded=render('longest-valid-parentheses',{story:{type:'bracket-span',current:1,candidate:[0,1],bestSpan:[0,1]},vars:{best:2}},input);
  assert.deepEqual(byClass(recorded,'cn-bracket-bridge').map(n=>JSON.parse(n.dataset.pair)),[[0,1]]);
  assert.equal(byClass(recorded,'cn-bracket-best')[0].dataset.span,'[0,1]');
});

test('maximal-square footprints are exactly the recorded candidate and best, including failed checks',()=>{
  const input={matrix:[[1,1,1],[1,1,1]]},root=render('maximal-square',{story:{type:'square-tiles',candidate:{row:0,column:1,side:1},bestSquare:{row:0,column:1,side:1},current:[0,1]},vars:{bestArea:1}},input);
  const candidate=byClass(root,'cn-square-candidate')[0],best=byClass(root,'cn-square-best')[0];
  assert.equal(candidate.dataset.side,'1');assert.equal(best.dataset.side,'1');assert.equal(candidate.dataset.column,'1');assert.equal(candidate.dataset.motionRole,'node');
  const failed=render('maximal-square',{story:{type:'square-tiles',candidate:{row:0,column:0,side:2},bestSquare:null,current:[0,0],valid:false},vars:{bestArea:0}},{matrix:[[1,1],[1,0]]});
  assert.equal(byClass(failed,'cn-square-best').length,0);assert.equal(byClass(failed,'cn-square-candidate')[0].className.includes('is-invalid'),true);
});

test('word departures and temporary backward characters come only from the current snapshot',()=>{
  const input={s:'the sky is blue'},empty=render('reverse-words-in-a-string',{vars:{}},input);
  assert.equal(byClass(empty,'cn-departure-train')[0].children.filter(n=>n.dataset.word).length,0);
  const output=['blue'],characters=[...'blue si yks eht'],root=render('reverse-words-in-a-string',{story:{type:'word-train',characters,output,current:0},vars:{start:0,end:3}},input,'reverse-characters');
  assert.deepEqual(byClass(root,'cn-departure-train')[0].children.filter(n=>n.dataset.word).map(n=>n.dataset.word),output);
  assert.deepEqual(byClass(root,'cn-buffer-character').map(n=>n.dataset.character),characters);
});

test('rotation keeps repeated-value item identities distinct and represents only actual seats plus carried identity',()=>{
  const pack=packFor('rotate-array'),input={nums:[1,1,2,3],k:1};
  for(const approach of pack.approaches){const run=execute(pack,approach.id,input);for(const frame of run.frames){const root=render(pack.id,frame,input,approach.id),story=frame.story,order=story?.order||input.nums.map((_,i)=>i),ids=order.filter(Number.isInteger);if(Number.isInteger(story?.carriedId)&&!ids.includes(story.carriedId))ids.push(story.carriedId);const items=byClass(root,'cn-wheel-item');assert.deepEqual(items.map(n=>Number(n.dataset.originalId)).sort(),ids.sort());assert.equal(new Set(items.map(n=>n.dataset.motionKey)).size,items.length);for(const item of items)assert.equal(Number(item.dataset.value),input.nums[Number(item.dataset.originalId)]);assert.equal(byClass(root,'is-hole').length,order.filter(id=>id===null).length);}}
  const root=render(pack.id,{story:{type:'rotation-wheel',order:[null,0,2,3],active:[1],carriedId:1,phase:'cycle'},vars:{carried:1}},input,'cycle-replacements');
  assert.ok(byClass(root,'cn-wheel-item').some(n=>n.dataset.motionKey==='cn:rotation-item:0'));
  assert.ok(byClass(root,'cn-wheel-item').some(n=>n.dataset.motionKey==='cn:rotation-item:1'&&n.className.includes('is-carried')));
});

test('job calendars display only the runner witness for the evaluated prefix or suffix',()=>{
  const pack=packFor('maximum-profit-in-job-scheduling');
  for(const approach of pack.approaches)for(const input of [pack.input,...pack.tests.map(t=>t.input)]){const run=execute(pack,approach.id,input);for(const frame of run.frames){const root=render(pack.id,frame,input,approach.id),story=frame.story,chosen=story?.chosen||[],actual=byClass(root,'cn-job-block').filter(n=>n.dataset.chosen==='true').map(n=>Number(n.dataset.jobId));assert.deepEqual(actual.sort((a,b)=>a-b),chosen.slice().sort((a,b)=>a-b));if(story){const jobs=chosen.map(id=>story.jobs.find(j=>j.id===id)).sort((a,b)=>a.start-b.start);for(let i=1;i<jobs.length;i++)assert.ok(jobs[i-1].end<=jobs[i].start);assert.equal(jobs.reduce((sum,job)=>sum+job.profit,0),frame.vars.best);const settled=new Set(Array.isArray(story.settled)?story.settled:Array.from({length:story.settled},(_,i)=>i));byClass(root,'cn-job-block').forEach((n,i)=>assert.equal(n.dataset.settled,String(settled.has(i))));}else assert.equal(actual.length,0);}}
});
