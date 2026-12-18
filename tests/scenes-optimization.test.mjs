import test from 'node:test';
import assert from 'node:assert/strict';
import { packs } from '../src/packs/optimization.js';
import { getPack } from '../src/registry.js';
import { execute } from '../src/trace.js';
import { definitions } from '../src/scenes-optimization.js';

class Element {
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.className='';this._text='';this.style={setProperty(name,value){this[name]=String(value);}};}
  append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
  setAttribute(name,value){this.attributes[name]=String(value);if(name==='class')this.className=String(value);}
  get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
  set textContent(value){this._text=String(value);this.children=[];}
}
globalThis.document={createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag)};
const descendants=root=>root.children.flatMap(node=>[node,...descendants(node)]);
const classes=(root,name)=>descendants(root).filter(n=>n.className.split(' ').includes(name));
const definitionFor=id=>definitions.find(d=>d[0]===id);
function render(id,frame,input,approachId='fixture'){const root=new Element('div');assert.equal(definitionFor(id)[4](root,frame,input,{problemId:id,approachId,width:640}),true);return root;}

test('all30 remaining optimization stories have distinct semantic models and real problem runners',()=>{
  const expected=['decode-ways','maximum-product-subarray','word-break','longest-increasing-subsequence','partition-equal-subset-sum','longest-common-subsequence','best-time-to-buy-and-sell-stock-with-cooldown','interleaving-string','longest-increasing-path-in-a-matrix','distinct-subsequences','edit-distance','burst-balloons','regular-expression-matching','maximum-subarray','merge-triplets-to-form-target-triplet','valid-parenthesis-string','minimum-interval-to-include-each-query','rotate-image','spiral-matrix','set-matrix-zeroes','powx-n','multiply-strings','detect-squares','single-number','number-of-1-bits','counting-bits','reverse-bits','missing-number','sum-of-two-integers','reverse-integer'];
  assert.deepEqual(definitions.map(d=>d[0]).sort(),expected.sort());
  assert.equal(new Set(definitions.map(d=>d[1])).size,30);
  const optimization=new Set(packs.map(p=>p.id));for(const [id,kind,title,identity,renderer]of definitions){assert.ok(optimization.has(id));assert.ok(getPack(id));assert.ok(kind&&title&&identity);assert.equal(typeof renderer,'function');}
});

test('every default and fixture frame of every optimization story method renders immutable, finite, uniquely keyed geometry',()=>{
  let rendered=0;
  for(const [id,,,,renderer]of definitions){const pack=getPack(id);for(const approach of pack.approaches)for(const input of [pack.input,...pack.tests.map(t=>t.input)]){const run=execute(pack,approach.id,input),before=JSON.stringify(run);for(const [i,frame]of run.frames.entries()){const host=new Element('div'),where=`${id}/${approach.id}/${i}`;assert.equal(renderer(host,frame,input,{problemId:id,approachId:approach.id,width:640}),true,where);const nodes=descendants(host),actors=nodes.filter(n=>n.dataset.motionKey);assert.equal(new Set(actors.map(n=>n.dataset.motionKey)).size,actors.length,`${where}: unique actor keys`);for(const n of nodes){for(const value of Object.values(n.style))if(typeof value==='string')assert.doesNotMatch(value,/NaN|Infinity/,where);for(const value of Object.values(n.attributes))assert.doesNotMatch(value,/NaN|Infinity/,where);}assert.ok(classes(host,'opt-note').length,`${where}: explains interpretation`);rendered++;}assert.equal(JSON.stringify(run),before,`${id}/${approach.id}: no execution mutation`);}}
  assert.ok(rendered>1500);
});

test('future initialized binary counts remain unknown instead of appearing solved',()=>{
  const root=render('counting-bits',{arrays:{counts:[0,1,1,0,0,0]},vars:{i:2,half:1,lastBit:0}},{n:5});
  const child=descendants(root).find(n=>n.dataset.motionKey==='opt:bit-child:5');assert.equal(child.dataset.motionValue,'5:?');
  const known=descendants(root).find(n=>n.dataset.motionKey==='opt:bit-child:2');assert.equal(known.dataset.motionValue,'2:1');
});

test('a string bit reversal reveals only copied destination positions',()=>{
  const root=render('reverse-bits',{arrays:{inputBits:Array(32).fill('0'),reversedDigits:['1','0']},vars:{sourceIndex:30}},{n:1},'string');
  const output=descendants(root).filter(n=>n.dataset.motionKey?.startsWith('opt:reverse-output:'));assert.equal(output.length,32);assert.deepEqual(output.slice(0,3).map(n=>n.dataset.motionValue),['1','0','?']);assert.equal(output.filter(n=>n.dataset.motionValue==='?').length,30);
});

test('parking bays inspect recorded arrivals without pre-solving the missing value',()=>{
  const input={nums:[3,0,1]},initial=render('missing-number',{vars:{}},input);assert.equal(classes(initial,'is-occupied').length,0);
  const first=render('missing-number',{arrays:{nums:input.nums},vars:{i:0,value:3,xor:0},pointers:{nums:{current:0}}},input);const occupied=classes(first,'is-occupied');assert.equal(occupied.length,1);assert.equal(occupied[0].dataset.motionKey,'opt:parking-bay:3');
});

test('spiral prefix uses positions and stays truthful when all cell values are equal',()=>{
  const input={matrix:[[1,1,1],[1,1,1]]},root=render('spiral-matrix',{arrays:{visitedOrder:[1,1]},vars:{row:0,column:1}},input);
  assert.deepEqual(classes(root,'is-peeled').map(n=>n.dataset.motionKey),['opt:spiral:0:0','opt:spiral:0:1']);assert.equal(classes(root,'spiral-tile').length,6);
});

test('square point multiplicities come from the supplied story snapshot only',()=>{
  const input={operations:[['add',[3,10]],['add',[11,2]],['count',[11,10]]]},root=render('detect-squares',{story:{type:'squares',points:[[3,10,2]]},vars:{point:[3,10],multiplicity:2}},input);
  const stored=descendants(root).filter(n=>n.dataset.motionKey?.startsWith('opt:stored-corner:'));assert.equal(stored.length,1);assert.equal(stored[0].dataset.motionKey,'opt:stored-corner:3:10');assert.equal(stored[0].dataset.motionValue,'2');
  const cleared=render('detect-squares',{story:{type:'squares',points:[[3,10,2]],query:null,diagonal:null,sameColumn:null},vars:{query:[11,10],diagonal:[3,2]}},input);
  assert.equal(descendants(cleared).filter(n=>n.dataset.motionKey==='opt:corner:query'||n.dataset.motionKey?.startsWith('opt:candidate-square:')).length,0);
});

test('zero paint colors actual current values and does not apply remembered row rules early',()=>{
  const input={matrix:[[1,1,1],[1,0,1],[1,1,1]]},root=render('set-matrix-zeroes',{matrix:input.matrix,vars:{zeroRows:[1],zeroColumns:[1]}},input,'sets');assert.equal(classes(root,'is-painted').length,1);assert.equal(classes(root,'is-marked').length,5);
});
