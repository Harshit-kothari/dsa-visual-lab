import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { packs, corePacks, byId, getPack } from '../src/registry.js';
import { execute, validateInput, runKey } from '../src/trace.js';
import { exportBackup, validateBackup } from '../src/storage.js';
import { matchProblemUrl, problemSlugFromUrl } from '../src/routing.js';
import { root, assets } from '../scripts/assets.mjs';
const catalog = JSON.parse(await readFile(path.join(root, 'data/catalog.json'), 'utf8'));
const audit = JSON.parse(await readFile(path.join(root, 'data/source-audit.json'), 'utf8'));

test('the extension catalog routes every bundled company and curriculum lesson', async () => {
  const playable = JSON.parse(await readFile(path.join(root, 'data/playable-catalog.json'), 'utf8'));
  assert.deepEqual(playable.map(row => row.id).sort(), packs.map(pack => pack.id).sort());
  for (const row of playable) assert.equal(matchProblemUrl(`https://leetcode.com/problems/${row.id}/description/`, playable), row.id);
  assert.equal(problemSlugFromUrl('https://leetcode.com/problems/longest-valid-parentheses/description/'), 'longest-valid-parentheses');
  assert.equal(matchProblemUrl('https://leetcode.com/problems/remove-duplicates-from-sorted-array/', playable), null);
  for (const invalid of ['https://evil.example/problems/two-sum/', 'https://leetcode.com/problems/a%2Fb/', 'invalid']) assert.equal(problemSlugFromUrl(invalid), null);
});

test('all150 catalog entries have real unique runners, original questions, and audited references', () => {
  assert.equal(catalog.length, 150); assert.equal(corePacks.length, 150); assert.equal(byId.size, packs.length); assert.equal(new Set(packs.map(pack => pack.id)).size, packs.length);
  for (const row of catalog) {
    const pack = getPack(row.id); assert.ok(pack, row.id);
    assert.ok(pack.summary.length > 15); assert.ok(pack.questions.length >= 3); assert.ok(pack.tests.length > 0);
    assert.equal(new Set(pack.approaches.map(a => a.id)).size, pack.approaches.length);
    const source = audit.pages.find(p => p.id === row.id); assert.equal(source.status, 200);
    for (const approach of pack.approaches) {
      assert.equal(typeof approach.run, 'function'); assert.ok(approach.time && approach.space && approach.idea && approach.steps.length >= 2);
      if (approach.sourceApproach) assert.ok(source.approaches.includes(approach.sourceApproach), `${row.id}: unmapped source heading ${approach.sourceApproach}`);
    }
  }
});

test('all bundled approaches execute their default custom input through the production trace engine', () => {
  for (const pack of packs) for (const approach of pack.approaches) {
    const input = structuredClone(pack.input), before = JSON.stringify(input);
    const run = execute(pack, approach.id, input);
    assert.equal(JSON.stringify(input), before, `${pack.id}/${approach.id}: caller input`);
    assert.ok(run.frames.length >= 2, `${pack.id}/${approach.id}`);
    assert.ok(run.frames.at(-1).message.startsWith('Finished.'));
    assert.equal(run.runnerVersion, 1);
  }
});

test('the production trace engine verifies every known-answer fixture for every bundled approach', () => {
  for (const pack of packs) for (const approach of pack.approaches) for (const fixture of pack.tests) {
    const { answer } = execute(pack, approach.id, fixture.input);
    if (fixture.check) assert.ok(fixture.check(answer, fixture.input), `${pack.id}/${approach.id}: custom answer check`);
    else assert.deepEqual(answer, fixture.expected, `${pack.id}/${approach.id}`);
  }
});

test('Two Sum traces and results depend on current inputs across all four methods', () => {
  const pack = getPack('two-sum'); assert.equal(pack.approaches.length, 4);
  for (const approach of pack.approaches) {
    const one = execute(pack, approach.id, { nums: [10, 1, 7, 3], target: 10 });
    const two = execute(pack, approach.id, { nums: [5, 5], target: 10 });
    assert.deepEqual(one.answer, [2, 3]); assert.deepEqual(two.answer, [0, 1]);
    assert.notDeepEqual(one.frames, two.frames);
  }
});

test('trace snapshots cannot be rewritten by later mutations and limits fail visibly', () => {
  const pack = { id: 'fixture', input: { nums: [1] }, approaches: [{ id: 'a', steps: ['start', 'return'], run(input, emit) { const a = [1]; emit({ line: 0, message: 'before', arrays: { a } }); a[0] = 9; emit({ line: 1, message: 'after', arrays: { a } }); return a; } }] };
  const run = execute(pack, 'a', { nums: [1] });
  assert.equal(run.frames[1].arrays.a[0], 1); assert.equal(run.frames[2].arrays.a[0], 9);
  assert.throws(() => execute(pack, 'a', { nums: [1] }, { maxFrames: 2 }), /incomplete/);
  assert.throws(() => execute(pack, 'unknown', { nums: [] }), /not included/);
});

test('invalid or oversized input is rejected, and floating-point model parameters remain valid', () => {
  assert.throws(() => validateInput([]), /JSON object/);
  assert.throws(() => validateInput({ nums: Array(2001).fill(0) }), /too large/);
  assert.throws(() => validateInput({ n: Infinity }), /finite/);
  assert.throws(() => validateInput(JSON.parse('{"__proto__":{"polluted":true}}')), /reserved/);
  assert.deepEqual(validateInput({ x: 2.1, n: 3 }), { x: 2.1, n: 3 });
  assert.throws(() => execute(getPack('two-sum'), 'one-pass-map', { target: 10 }), /Missing input/);
});

test('stable recipe keys reuse equivalent inputs but distinguish algorithms and values', () => {
  assert.equal(runKey('two-sum', 'one-pass-map', { target: 9, nums: [2, 7] }), runKey('two-sum', 'one-pass-map', { nums: [2, 7], target: 9 }));
  assert.notEqual(runKey('two-sum', 'one-pass-map', { nums: [2, 7], target: 9 }), runKey('two-sum', 'brute-force', { nums: [2, 7], target: 9 }));
});

test('portable scenario backups and community files round-trip as passive data', () => {
  const scenario = { id: 'scenario:test', type: 'scenario', name: 'Duplicate values', problemId: 'two-sum', approachId: 'one-pass-map', input: { nums: [5, 5], target: 10 }, answers: { 0: 'Read before insert.' }, notes: 'Separate indices.' };
  const documents = [scenario, { id: 'progress:two-sum', type: 'progress', problemId: 'two-sum', answers: {} }];
  assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(exportBackup(documents))), byId, validateInput), documents);
  const community = exportBackup(documents, true); assert.equal(community.documents.length, 1);
  assert.deepEqual(validateBackup(community, byId, validateInput), [scenario]);
  community.documents[0].approachId = 'downloaded-code';
  assert.throws(() => validateBackup(community, byId, validateInput), /not bundled/);
  community.documents[0].approachId = 'one-pass-map';
  community.documents[0].input = { target: 10 };
  assert.throws(() => validateBackup(community, byId, validateInput), /Missing input/);
  community.documents[0].input = { nums: [5, 5], target: 10 };
  community.documents[0].runnerVersion = 999;
  assert.throws(() => validateBackup(community, byId, validateInput), /unsupported model version/);
  assert.throws(() => validateBackup({ kind: 'other', schemaVersion: 1, documents: [] }, byId, validateInput), /backup/);
});

test('extension routes canonical NeetCode and LeetCode URLs to packaged problems', () => {
  assert.equal(matchProblemUrl('https://neetcode.io/problems/two-integer-sum/solution?list=neetcode150', catalog), 'two-sum');
  assert.equal(matchProblemUrl('https://neetcode.io/solutions/two-sum', catalog), 'two-sum');
  assert.equal(matchProblemUrl('https://leetcode.com/problems/two-sum/description/', catalog), 'two-sum');
  assert.equal(matchProblemUrl('https://neetcode.io.evil.example/problems/two-sum', catalog), null);
  assert.equal(matchProblemUrl('not a url', catalog), null);
});

test('extension privileges are narrow and every local module import resolves', async () => {
  const manifest = JSON.parse(await readFile(path.join(root, 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest.permissions, ['activeTab']); assert.equal(manifest.manifest_version, 3); assert.equal(manifest.host_permissions, undefined);
  for (const file of (await assets()).filter(f => f.endsWith('.js'))) {
    const text = await readFile(path.join(root, file), 'utf8');
    assert.ok(!/\beval\s*\(|new\s+Function\s*\(/.test(text), file);
    for (const match of text.matchAll(/(?:from\s+|import\s*)['"]([^'"]+)['"]/g)) {
      assert.ok(match[1].startsWith('.'), `${file}: no remote module imports`);
      await access(path.resolve(root, path.dirname(file), match[1]));
    }
  }
});
