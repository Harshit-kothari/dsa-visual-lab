import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { packs } from '../src/registry.js';
import { sourceFor, helpersFor, tokenizeSource, formatSource, SOURCE_NOTE } from '../src/code.js';
import { helperDefinitions } from '../src/source-index.js';

const significant = text => tokenizeSource(text).map(token => [token.type, token.value]);

test('every bundled algorithm exposes its actual instrumented source instead of a generic wrapper', () => {
  let count = 0;
  for (const pack of packs) for (const approach of pack.approaches) {
    count++;
    const source = sourceFor(approach);
    assert.ok(source.includes('=>') || source.includes('function') || source.startsWith('run('), `${pack.id}/${approach.id}: missing function source`);
    assert.ok(!source.includes('const answer = run(input,emit)'), `${pack.id}/${approach.id}: foundation wrapper leaked`);
    assert.ok(!/^run\(input, emit = \(\) => \{\}\)\s*\{/.test(source), `${pack.id}/${approach.id}: generic wrapper leaked`);
    assert.ok(!source.includes('[native code]'));
    if (source.length < 100) assert.ok(helpersFor(approach).some(helper => helper.source.length > 100), `${pack.id}/${approach.id}: short delegator must expose its actual helper implementation`);
  }
  assert.ok(count >= 542);
  assert.ok(SOURCE_NOTE.includes('instrumented JavaScript'));
});

test('formatting preserves every significant token and parses all bundled runner functions', () => {
  for (const pack of packs) for (const approach of pack.approaches) {
    const source = sourceFor(approach), formatted = formatSource(source);
    assert.deepEqual(significant(formatted), significant(source), `${pack.id}/${approach.id}: source tokens changed`);
    assert.doesNotThrow(() => new vm.Script(`const displayedRunner = (${formatted});`), `${pack.id}/${approach.id}: formatted code must parse`);
    if (source.length > 110 && source.includes('{')) assert.ok(formatted.includes('\n'), `${pack.id}/${approach.id}: minified body was not expanded`);
  }
});

test('delegated implementations expose exact readable bundled helpers with module provenance', () => {
  const delegated = ['reference-manacher-s-algorithm', 'binary-versions'];
  for (const id of delegated) {
    const approach = packs.flatMap(pack => pack.approaches).find(approach => approach.id === id);
    assert.ok(approach, id);
    const helpers = helpersFor(approach);
    assert.ok(helpers.length, `${id}: missing helper source`);
    for (const helper of helpers) {
      assert.equal(typeof helper.name, 'string'); assert.ok(helper.module.startsWith('src/')); assert.equal(typeof helper.source, 'string');
      const formatted = formatSource(helper.source);
      assert.deepEqual(significant(formatted), significant(helper.source));
      assert.doesNotThrow(() => new vm.Script(formatted), `${helper.module}:${helper.name}: helper display must parse`);
    }
  }
});

test('every indexed helper is exact original project source and its formatted display parses', async () => {
  const modules = new Map();
  for (const helper of Object.values(helperDefinitions)) {
    if (!modules.has(helper.module)) modules.set(helper.module, await readFile(new URL(`../${helper.module}`, import.meta.url), 'utf8'));
    assert.ok(modules.get(helper.module).includes(helper.source), `${helper.module}:${helper.name}: helper must be actual bundled source`);
    const formatted = formatSource(helper.source);
    assert.deepEqual(significant(formatted), significant(helper.source));
    assert.doesNotThrow(() => new vm.Script(formatted), `${helper.module}:${helper.name}: formatted helper must parse`);
  }
});

test('strings, regular expressions, comments and nested templates remain intact', () => {
  const source = "({s},emit)=>{const pattern=/[{}\\/]/gu;const quoted='a; { b }';const nested=`outer ${`${s.replace(/a/g,'{')}`} end`;/* keep { braces } */for(let i=0;i<3;i++){emit({line:1,message:`at ${i}`,vars:{quoted,nested}});}return pattern.test(s);}";
  const formatted = formatSource(source);
  assert.deepEqual(significant(formatted), significant(source));
  assert.ok(formatted.includes("'a; { b }'"));
  assert.ok(formatted.includes('/[{}\\/]/gu'));
  assert.ok(formatted.includes('/* keep { braces } */'));
  assert.doesNotThrow(() => new vm.Script(`const displayed = (${formatted});`));
});

test('for-loop headers stay intact while callback-body statements get readable line breaks', () => {
  const formatted = formatSource('(items)=>{items.forEach(x=>{const y=x+1;console.log(y);});for(let i=0;i<items.length;i++){items[i]++;}return 1 .toString();}');
  assert.match(formatted, /for \(let i = 0; i < items\.length; i\+\+\)/);
  assert.match(formatted, /const y = x \+ 1;\n\s+console\.log/);
  assert.ok(formatted.includes('1 .toString()'));
  assert.doesNotThrow(() => new vm.Script(`const displayed = (${formatted});`));
});

test('code discovery has an honest direct-function fallback', () => {
  const run = ({ value }) => value + 1;
  assert.equal(sourceFor({ run }), run.toString());
  assert.equal(sourceFor({ run, sourceCode: '(input) => input.value' }), '(input) => input.value');
  assert.match(sourceFor({}), /not available/);
});
