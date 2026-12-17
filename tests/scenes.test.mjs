import test from 'node:test';
import assert from 'node:assert/strict';
import { getPack } from '../src/registry.js';
import { execute } from '../src/trace.js';
import { getSceneDefinition, storySceneDefinitions, renderStoryScene } from '../src/scenes.js';

// A deliberately small DOM double: scene tests inspect emitted marks and labels,
// while real-browser motion is verified by the separate motion test suite.
class Element {
  constructor(tag) { this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.className='';this._text='';this.style={setProperty(name,value){this[name]=String(value);}};this.clientWidth=700; }
  append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
  setAttribute(name,value){this.attributes[name]=String(value);if(name==='class')this.className=String(value);if(name.startsWith('data-'))this.dataset[name.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=String(value);}
  get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
  set textContent(value){this._text=String(value);this.children=[];}
  remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this);}
}
globalThis.document={createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag)};
const descendants = root => root.children.flatMap(node=>[node,...descendants(node)]);
const withClass = (root,name) => descendants(root).filter(node=>node.className.split(' ').includes(name));

test('dedicated scene coverage names actual packs and discloses its finite scope',()=>{
  assert.equal(storySceneDefinitions.length,39);
  assert.equal(new Set(storySceneDefinitions.map(d=>d.problemId)).size,39);
  assert.ok(new Set(storySceneDefinitions.map(d=>d.kind)).size>=25);
  for(const definition of storySceneDefinitions){assert.ok(getPack(definition.problemId),definition.problemId);assert.deepEqual(getSceneDefinition(definition.problemId),definition);assert.ok(definition.title&&definition.identity);}
  assert.equal(getSceneDefinition('unsupported-company-problem'),null);
});

test('every frame of every dedicated-scene approach and known-answer fixture renders without mutation or ambiguous animation keys',()=>{
  for(const definition of storySceneDefinitions){
    const pack=getPack(definition.problemId);
    for(const approach of pack.approaches)for(const input of [pack.input,...pack.tests.map(t=>t.input)]){
      const trace=execute(pack,approach.id,input),before=JSON.stringify(trace);
      for(const [i,frame] of trace.frames.entries()){
        const root=new Element('div'),where=`${pack.id}/${approach.id}/frame ${i}`;
        assert.equal(renderStoryScene(root,frame,input,{problemId:pack.id,width:640}),true,where);
        const actors=descendants(root).filter(node=>node.dataset.motionKey),keys=actors.map(n=>n.dataset.motionKey);
        assert.equal(keys.length,new Set(keys).size,`${where}: duplicate keys`);
        for(const actor of actors)assert.ok(['cell','pointer','node','edge','value','window'].includes(actor.dataset.motionRole),where);
        for(const node of descendants(root))for(const value of Object.values(node.style))if(typeof value==='string')assert.doesNotMatch(value,/NaN|Infinity/,where);
      }
      assert.equal(JSON.stringify(trace),before,`${pack.id}/${approach.id}: immutable trace`);
    }
  }
});

test('the rain garden stays dry until a recorded proof and fills only the recorded column depths',()=>{
  const input={height:[3,0,1,0,3]},initial=new Element('div');
  renderStoryScene(initial,{arrays:{height:input.height},vars:{}},input,{problemId:'trapping-rain-water'});
  assert.deepEqual(withClass(initial,'rain-water').map(node=>node.style.height),['0px','0px','0px','0px','0px']);
  const story={type:'rainwater',water:[0,2,0,0,0],settled:[false,false,false,false,false],active:[1],phase:'layer',total:2,added:2};
  const root=new Element('div');renderStoryScene(root,{story},input,{problemId:'trapping-rain-water'});
  const water=withClass(root,'rain-water');assert.deepEqual(water.map(n=>n.dataset.motionValue),['0','2','0','0','0']);
  assert.equal(water[1].style.height,'116px');assert.equal(water[3].style.height,'0px');assert.equal(water[1].dataset.motionRole,'window');
  assert.match(root.textContent,/horizontal basin layer/);assert.equal(story.total,2);
});

test('water geometry follows every actual emitted pool state for all rainwater algorithms',()=>{
  const pack=getPack('trapping-rain-water'),input={height:[4,1,0,2,0,3]};
  for(const approach of pack.approaches){const run=execute(pack,approach.id,input);for(const frame of run.frames){const root=new Element('div');renderStoryScene(root,frame,input,{problemId:pack.id});const water=withClass(root,'rain-water');assert.deepEqual(water.map(n=>Number(n.dataset.motionValue)),frame.story?.water||input.height.map(()=>0));}}
});

test('unsupported or incompatible scenes leave the caller free to show the generic execution view',()=>{
  const root=new Element('div');assert.equal(renderStoryScene(root,{}, {},{problemId:'two-sum'}),false);assert.equal(root.children.length,0);
  assert.equal(renderStoryScene(root,{}, {},{problemId:'trapping-rain-water'}),false);assert.equal(root.children.length,0);
});

test('scheduler formula illustrates its rule without inventing a future execution timeline',()=>{
  const root=new Element('div');renderStoryScene(root,{vars:{cooldownBound:8}},{tasks:['A','A','B'],n:2},{problemId:'task-scheduler'});
  assert.equal(withClass(root,'task-timeline').length,0);assert.match(root.textContent,/not a proposed completed schedule/);
});
