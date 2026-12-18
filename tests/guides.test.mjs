import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { corePacks, getPack } from '../src/registry.js';
import { execute } from '../src/trace.js';
import { pythonTeaching } from '../src/python-teaching.js';
import { paths, lessonStages, relatedLessons, growthModel, liveStep, changedValues,
  decisionHistory, visitAt } from '../src/learning.js';

const catalog = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url),'utf8'));

test('each core problem teaches a first idea, a real progression, a pitfall and a related pattern', () => {
  assert.deepEqual([...paths.keys()].sort(),corePacks.map(p => p.id).sort());
  const baselines = new Set();
  for (const pack of corePacks) {
    const guide = paths.get(pack.id), stages = lessonStages(pack);
    for (const key of ['baseline','pattern','notice','keep','pitfall']) {
      assert.ok(guide[key].trim(), pack.id + '/' + key);
    }
    baselines.add(guide.baseline);
    assert.ok(stages.length >= 2,pack.id);
    assert.equal(new Set(stages.map(s => s.id)).size,stages.length,pack.id);
    const brute = pack.approaches.find(a => /brute.force/i.test(a.name+' '+a.sourceApproach));
    if (brute) assert.equal(stages[0].id,brute.id,pack.id);
    for (const {id,approach,label,insight} of stages) {
      assert.equal(approach?.id,id,pack.id);
      assert.ok(label.trim() && insight.trim(),pack.id);
    }
    const [input,name,reason] = guide.edge;
    assert.ok(name.trim() && reason.trim());
    assert.deepEqual(Object.keys(input).sort(),Object.keys(pack.input).sort(),pack.id);
    const related = relatedLessons(catalog,pack.id);
    assert.ok(related.label && related.rows.length,pack.id);
    for (const row of related.rows) assert.ok(paths.has(row.id) && row.id !== pack.id,pack.id);
  }
  assert.equal(baselines.size,corePacks.length);
});

test('every default and guided edge input shows a real decision between input and output', () => {
  for (const pack of corePacks) for (const a of pack.approaches) {
    const id = pack.id + '/' + a.id;
    const steps = pythonTeaching(pack.id,a).steps;
    for (const input of [pack.input,paths.get(pack.id).edge[0]]) {
      const {frames} = execute(pack,a.id,input);
      assert.equal(liveStep(frames,0,steps).phase,'Input',id);
      assert.equal(liveStep(frames,frames.length-1,steps).phase,'Result',id);
      const visits = decisionHistory(frames,steps).flat();
      assert.ok(visits.length > 0,id);
      assert.equal(visits.length,frames.length-2,id);
      for (const i of visits) {
        const step = liveStep(frames,i,steps);
        assert.ok(step.text && step.text === steps[frames[i].line],id);
        assert.doesNotMatch(frames[i].message,/^(Read (and validate )?the custom input|Return the computed answer)\.$/,id);
      }
    }
  }
});

test('history seeks to the next visit, wraps around and skips unexecuted branches', () => {
  const frames = [{line:0},{line:0},{line:1},{line:0},{line:2,result:false}];
  const history = decisionHistory(frames,['loop','check','fallback']);
  assert.deepEqual(history,[[1,3],[2],[]]);
  assert.deepEqual(visitAt(history[0],0),{count:0,next:1});
  assert.deepEqual(visitAt(history[0],1),{count:1,next:3});
  assert.deepEqual(visitAt(history[0],4),{count:2,next:1});
  assert.deepEqual(visitAt([],3),{count:0,next:undefined});
});

test('variable changes preserve zero, false and null, prioritize changed values and skip tables', () => {
  const frames = [
    {vars:{left:0,go:false,sum:1},pointers:{nums:{i:0}}},
    {vars:{left:0,go:true,sum:null,counts:[1,2]},pointers:{nums:{i:1}}}
  ];
  assert.deepEqual(changedValues(frames,1),[
    {name:'i',previous:0,value:1,changed:true},
    {name:'go',previous:false,value:true,changed:true},
    {name:'sum',previous:1,value:null,changed:true},
    {name:'left',previous:0,value:0,changed:false}
  ]);
});

test('scale bars show growth relative to the same method at size four, only on comparable axes', () => {
  const model = growthModel(lessonStages(getPack('two-sum')));
  assert.equal(model.metric,'time');
  assert.deepEqual(model.values(8),[4,2,2]);
  const stage = (time,space) => ({approach:{time,space}});
  assert.equal(growthModel([stage('O(nk)','O(k)'),stage('O(n)','O(1)')]),null);
  assert.equal(growthModel([stage('O(n)','O(n)'),stage('O(n)','O(1)')]).metric,'space');
  for (const pack of corePacks) {
    const graph = growthModel(lessonStages(pack));
    if (!graph) continue;
    assert.ok(graph.values(4).every(v => v === 1));
    for (let n=4; n<=16; n++) assert.ok(graph.values(n).every(v => v>=1 && Number.isFinite(v)));
  }
});
