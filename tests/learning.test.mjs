import test from 'node:test';
import assert from 'node:assert/strict';
import { packs } from '../src/registry.js';
import { statements } from '../src/statements.js';
import { composeScenes } from '../src/render.js';
import { execute } from '../src/trace.js';

test('all bundled problems have original task statements, exact input descriptions and honest fixture examples', () => {
  assert.equal(statements.size, packs.length);
  let examples = 0;
  for (const pack of packs) {
    const statement = statements.get(pack.id); assert.ok(statement?.original, pack.id);
    assert.ok(statement.goal.length > 50 && statement.output.length > 10);
    assert.deepEqual(statement.input.map(field => field.name).sort(), Object.keys(pack.input).sort());
    for (const field of statement.input) assert.ok(field.description.length > 12 && !field.description.includes('task-specific input shown'), `${pack.id}/${field.name}`);
    for (const example of statement.examples) {
      examples++;
      assert.ok(pack.tests.some(fixture => Object.hasOwn(fixture, 'expected') && JSON.stringify(fixture.input) === JSON.stringify(example.input) && JSON.stringify(fixture.expected) === JSON.stringify(example.output)), pack.id);
    }
  }
  assert.ok(examples >= 290);
});

test('presentation carries real structure through bookkeeping frames without modifying execution snapshots', () => {
  const frames = [{ line:0, message:'read', arrays:{nums:[5,5]}, vars:{target:10} }, { line:1,message:'remember',arrays:{nums:[5,5]},vars:{indices:{5:0}},pointers:{nums:{i:0}} }, { line:2,message:'return',vars:{answer:[0,1]} }];
  const before = structuredClone(frames), scenes = composeScenes(frames);
  assert.deepEqual(scenes[2].arrays.nums, [5,5]); assert.deepEqual(scenes[2].vars.indices, {5:0}); assert.equal(scenes[2].pointers.nums.i, 0);
  assert.deepEqual(frames, before); assert.equal(scenes[2].message, 'return');
});

test('switching from input arrays to actual node diagrams avoids a stale duplicate input row', () => {
  const frames = [{line:0,message:'input',arrays:{head:[1,2]}},{line:1,message:'nodes',graph:{directed:true,nodes:[{id:0,label:'1'}],edges:[]},arrays:{}}];
  const scenes = composeScenes(frames); assert.deepEqual(scenes[1].arrays, {}); assert.equal(scenes[1].graph.nodes[0].label, '1');
});

test('every production lesson produces a complete derived scene sequence without changing answers', () => {
  for (const pack of packs) {
    const approach = pack.approaches[0], run = execute(pack, approach.id, pack.input), scenes = composeScenes(run.frames);
    assert.equal(scenes.length, run.frames.length); assert.equal(scenes.at(-1).message, run.frames.at(-1).message);
    assert.deepEqual(scenes.at(-1).result, run.answer);
  }
});
