import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdtemp, unlink, rmdir } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { packs } from '../src/registry.js';
import { execute } from '../src/trace.js';
import { tokenizePython, pythonProgram } from '../src/python-code.js';

const root = new URL('../', import.meta.url), pythonRoot = new URL('../python/', import.meta.url);
const unordered = new Set(['group-anagrams','top-k-frequent-elements','three-sum','subsets','subsets-ii','combination-sum','combination-sum-ii','permutations','palindrome-partitioning','letter-combinations-of-a-phone-number','n-queens','pacific-atlantic-water-flow','k-closest-points-to-origin','word-search-ii']);
function normalize(id, value) {
  if (!unordered.has(id) || !Array.isArray(value)) return value;
  const rows = id === 'group-anagrams' ? value.map(group => [...group].sort()) : value;
  return rows.map(row => JSON.stringify(row)).sort();
}
function python(args, input = '', cwd = pythonRoot) {
  const result = spawnSync(process.env.DSA_PYTHON || 'python', args, { cwd, input, encoding:'utf8', timeout:120000, maxBuffer:64*1024*1024, env:{...process.env,PYTHONUTF8:'1'} });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}
function requests() {
  const cases = [];
  for (const pack of packs) for (const approach of pack.approaches) {
    const inputs = [pack.input, ...pack.tests.map(fixture => fixture.input)];
    for (const input of inputs) {
      const fixture = pack.tests.find(item => JSON.stringify(item.input) === JSON.stringify(input));
      cases.push({ pack, approach, input, fixture });
    }
  }
  return cases;
}
function verifyCases(cases, output) {
  const rows = output.trim().split('\n').map(row => JSON.parse(row)), failures = [];
  assert.equal(rows.length, cases.length);
  rows.forEach((row, index) => {
    const { pack, approach, input, fixture } = cases[index], label = `${pack.id}/${approach.id}: ${JSON.stringify(input).slice(0,120)}`;
    try {
      assert.equal(row.error, undefined, `${row.type}: ${row.error}`);
      if (fixture?.check) assert.ok(fixture.check(row.answer, input), 'independent validity checker');
      else assert.deepEqual(normalize(pack.id, row.answer), normalize(pack.id, fixture ? fixture.expected : execute(pack, approach.id, input).answer));
    } catch (error) { failures.push(`${label}\n${error.message}`); }
  });
  assert.equal(failures.length, 0, failures.slice(0,35).join('\n\n'));
}

test('every animation approach has an actual runnable Python registry entry', () => {
  const listed = JSON.parse(python(['-m','dsa_visual_lab','--list']));
  assert.deepEqual(Object.keys(listed).sort(), packs.map(pack=>pack.id).sort());
  for (const pack of packs) assert.deepEqual(listed[pack.id].sort(), pack.approaches.map(approach=>approach.id).sort(), pack.id);
});

test('all Python implementations satisfy production fixtures and nonunique-answer validators', () => {
  const cases = requests();
  const input = cases.map(({pack,approach,input})=>JSON.stringify({problem:pack.id,approach:approach.id,input})).join('\n')+'\n';
  verifyCases(cases, python(['-m','dsa_visual_lab','--batch'], input));
});

test('all downloadable Python snippets independently run the same complete fixture inventory', async () => {
  const source = JSON.parse(await readFile(new URL('../data/python-solutions.json',import.meta.url),'utf8'));
  assert.equal(source.language,'python');
  for (const pack of packs) for (const approach of pack.approaches) {
    const snippet=source.problems[pack.id]?.[approach.id];
    assert.ok(snippet?.algorithm.includes('def '),`${pack.id}/${approach.id}`);
    assert.ok(snippet.code.includes('def solve('));
    const tokens=tokenizePython(snippet.code);
    for (const token of tokens) assert.equal(snippet.code.slice(token.start,token.end),token.value);
    assert.match(pythonProgram(snippet),/json\.load\(sys\.stdin\)/);
  }
  const cases=requests(),input=cases.map(({pack,approach,input})=>JSON.stringify({problem:pack.id,approach:approach.id,input})).join('\n')+'\n';
  verifyCases(cases,python(['scripts/check_python_snippets.py'],input,root));
});

test('Python highlighting preserves comments, triple-quoted strings and Unicode source',()=>{
  const code='def solve(data):\n    """Keep # this as text."""\n    # count words\n    return "😀" if data else None\n';
  const tokens=tokenizePython(code);
  assert.ok(tokens.some(token=>token.type==='comment'&&token.value==='# count words'));
  assert.ok(tokens.some(token=>token.type==='string'&&token.value==='"""Keep # this as text."""'));
  assert.ok(tokens.some(token=>token.type==='keyword'&&token.value==='None'));
});

test('downloaded Python programs run with Unicode input on legacy Windows console encodings', async () => {
  const data = JSON.parse(await readFile(new URL('../data/python-solutions.json',import.meta.url),'utf8'));
  const directory = await mkdtemp(path.join(tmpdir(),'dsa-python-program-')), file = path.join(directory,'solution.py');
  try {
    await writeFile(file, pythonProgram(data.problems['encode-and-decode-strings']['length-prefix']), 'utf8');
    for (const input of ['{"strs":["\\ud83d\\ude42"]}', '{"strs":["🙂"]}']) {
      const result=spawnSync(process.env.DSA_PYTHON||'python',[file],{input,encoding:'utf8',timeout:10000,env:{...process.env,PYTHONIOENCODING:'cp1252',PYTHONUTF8:'0'}});
      assert.equal(result.status,0,result.stderr);
      assert.deepEqual(JSON.parse(result.stdout).decoded,['🙂']);
    }
  } finally { await unlink(file).catch(()=>{}); await rmdir(directory); }
});
