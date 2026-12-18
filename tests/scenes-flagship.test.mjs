import test from 'node:test';
import assert from 'node:assert/strict';
import { getPack } from '../src/registry.js';
import { execute } from '../src/trace.js';
import { composeScenes } from '../src/render.js';
import { renderStoryScene } from '../src/scenes.js';

class Element {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.className = '';
    this.value = '';
    this.style = {setProperty(key,value){this[key]=String(value);}};
  }
  append(...children) { this.children.push(...children); }
  setAttribute(key,value) {
    this.attributes[key] = String(value);
    if (key === 'class') this.className = String(value);
  }
  get textContent() { return this.value + this.children.map(child=>child.textContent).join(''); }
  set textContent(value) { this.value = String(value); }
}
globalThis.document = {createElement:tag=>new Element(tag), createElementNS:(_,tag)=>new Element(tag)};

const rain = 'trapping-rain-water', stairs = 'climbing-stairs', cost = 'min-cost-climbing-stairs';
function snapshots(id, approach, input) {
  const trace = execute(getPack(id), approach, input);
  return composeScenes(trace.frames);
}
function render(problemId, frame, input, width = 320) {
  const host = new Element('div');
  assert.equal(renderStoryScene(host, frame, input, {problemId, width}), true);
  const descend = n => n.children.flatMap(child=>[child,...descend(child)]);
  const nodes = descend(host);
  const all = name => nodes.filter(n=>n.className.split(' ').includes(name));
  const one = name => {
    const found = all(name);
    assert.equal(found.length,1,name);
    return found[0];
  };
  return { all, one, text:host.textContent };
}

test('repeated rain scans pin i, visit each j and avoid showing an unmeasured right wall', () => {
  const input = {height:[3,0,1,0,3]}, n = input.height.length;
  const frames = snapshots(rain, 'brute-force', input);
  const checks = frames.filter(f => f.story?.phase === 'left-scan');
  assert.equal(checks.length,n*n);
  for (const [index, frame] of checks.entries()) {
    const {all,one} = render(rain, frame, input);
    const i = Math.floor(index/n), j = index%n;
    assert.equal(one('pool-target').dataset.index,String(i));
    assert.equal(one('pool-inspector').dataset.index,String(j));
    assert.equal(one('pool-inspector').textContent,'→');
    assert.equal(one('pool-sweep').dataset.from,'0');
    assert.equal(one('pool-sweep').dataset.to,String(j));
    assert.equal(one('pool-west').dataset.to,String(Math.min(i,j)));
    assert.equal(all('pool-east').length,j>=i ? 1 : 0);
    assert.equal(all('story-metric').find(n=>n.textContent.startsWith('Wall visits')).children[1].textContent,String(index+1));
    assert.equal(all('rain-water')[i].dataset.motionValue,'0');
  }
  const fill = frames.find(f => f.story?.phase === 'settle' && f.story.current === 1);
  assert.equal(render(rain, fill, input).all('pool-inspector').length,0);
  assert.match(render(rain,fill,input).text,/min\(3, 3\) − 0 = 3/);
  assert.equal(render(rain, frames.at(-1), input).all('pool-target').length,0);
});

test('prefix and suffix scans reveal saved values strictly in traversal order', () => {
  const input = {height:[3,0,2,0,1]};
  const frames = snapshots(rain,'prefix-suffix',input);
  const right = frames.filter(f=>f.story?.phase === 'right-scan');
  const firstLeft = frames.find(f=>f.story?.phase === 'left-scan');
  assert.equal(render(rain, firstLeft, input).one('pool-cache-left').textContent,'3····');
  for (const [i,f] of right.entries()) {
    const {one,all} = render(rain,f,input,840);
    assert.equal(one('pool-inspector').textContent,'←');
    assert.equal(one('pool-sweep').dataset.from,String(4-i));
    assert.equal(one('pool-cache-left').textContent,'33333');
    assert.equal(one('pool-cache-right').textContent,'·'.repeat(4-i)+'32211'.slice(4-i));
    assert.ok(all('rain-water').every(w=>w.dataset.motionValue==='0'));
  }
});

test('pointer settlement and stack basin layers follow their different unit calculations', () => {
  const input = {height:[4,1,0,2,0,3]};
  for (const method of ['two-pointers','monotonic-stack']) {
    const frames = snapshots(rain,method,input);
    for (const frame of frames.filter(f=>f.story?.added>0)) {
      const {all,one,text} = render(rain,frame,input);
      const {story,vars} = frame;
      if (method === 'two-pointers') {
        assert.match(text,/pointer inward/);
        assert.equal(all('rain-pointer').length,story.left===story.right?1:2);
      } else {
        assert.equal(all('pool-new-layer').length,vars.width);
        assert.ok(text.includes(`${vars.depth} high × ${vars.width} wide = ${story.added}`));
        assert.deepEqual(one('pool-stack').children.slice(1).map(n=>Number(n.textContent)),frame.arrays.stack);
      }
    }
  }
});

test('tables and memoized stairs show both contributing counts and no future placeholders', () => {
  const input = {n:6};
  for (const method of ['table','memo']) {
    const [start,first,second] = snapshots(stairs,method,input);
    assert.equal(render(stairs,start,input).all('step-ways').length,0);
    const early = render(stairs,first,input);
    assert.deepEqual(early.all('step-ways').map(n=>n.textContent),['1','1','2']);
    assert.deepEqual(early.all('stride-arc').map(n=>[n.dataset.from,n.dataset.to]),[['0','2'],['1','2']]);
    const next = render(stairs,second,input);
    assert.deepEqual(next.all('stride-term').map(n=>n.children[1].textContent),['1','2','3']);
  }
});

test('recursion, rolling, matrix and formula reveal only values that their frames contain', () => {
  const input = {n:5};
  const frameFor = name => snapshots(stairs,name,input)[1];
  const recursion = render(stairs,frameFor('reference-recursion'),input);
  assert.deepEqual(recursion.all('stride-term').map(n=>n.children[1].textContent),['ways(0)','ways(1)','2']);
  const rolling = render(stairs,frameFor('reference-dynamic-programming-space-optimized'),input);
  assert.deepEqual(rolling.all('step-ways').map(n=>n.textContent),['1','2']);
  assert.deepEqual(rolling.all('stride-term').map(n=>n.children[1].textContent),['ways(0)','1','2']);
  const matrix = render(stairs,frameFor('reference-matrix-exponentiation'),input);
  assert.equal(matrix.all('stride-answer').length,0);
  assert.equal(matrix.one('stride-matrix').textContent,'1110');
  const formula = render(stairs,frameFor('reference-math'),input);
  assert.equal(formula.all('stride-arc').length,0);
  assert.match(formula.text,/Estimate/);
});

test('long climbs keep the actual landing and both predecessors in the viewport', () => {
  const input = {n:50};
  const frames = snapshots(stairs,'table',input);
  for (const frame of frames.slice(1)) {
    const {one,all} = render(stairs,frame,input,280);
    const k = frame.vars.i;
    assert.equal(all('story-step').length,7);
    assert.ok(Number(one('stride-board').dataset.first)<=k-2);
    assert.ok(Number(one('stride-board').dataset.last)>=k);
    assert.equal(all('stride-term').at(-1).children[1].textContent,String(frame.arrays.ways[k]));
  }
  const zero = render(stairs,snapshots(stairs,'table',{n:0}).at(-1),{n:0});
  assert.equal(zero.all('stride-arc').length,0);
  assert.match(zero.text,/zero steps/);
});

test('paid prefix arrivals and suffix continuations point in the right direction', () => {
  const input = {cost:[10,15,20]};
  const paid = render(cost,snapshots(cost,'table',input)[2],input);
  assert.match(paid.text,/min\(10 \+ 20, 0 \+ 15\) = 15/);
  const suffix = render(cost,snapshots(cost,'reference-recursion',input)[1],input);
  assert.deepEqual(suffix.all('stride-arc').map(n=>n.dataset.from),['2']);
  assert.equal(suffix.all('stride-equation').length,0);
});
