import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lessonGroups } from '../src/lesson-picker.js';
import { createCompanyIndex } from '../src/company-model.js';
import { packs } from '../src/registry.js';

const data = file => JSON.parse(readFileSync(new URL('../data/' + file, import.meta.url), 'utf8'));
const catalog = data('playable-catalog.json');
const core = data('catalog.json');
const index = createCompanyIndex(data('company-catalog.json'), new Set(packs.map(p => p.id)));
const ids = rows => rows.map(row => row.id);

test('default picker preserves curriculum order and exposes each playable extra once', () => {
  const { groups } = lessonGroups(catalog);
  const rows = [...groups.values()].flat();
  assert.deepEqual(ids(rows.slice(0, core.length)), ids(core));
  assert.deepEqual(ids(rows).sort(), ids(packs).sort());
  assert.deepEqual(ids(lessonGroups(catalog, { collection:'core' }).matches), ids(core));
  const extras = lessonGroups(catalog, { collection:'extras' });
  assert.deepEqual(extras.matches, groups.get('Company additions'));
  assert.ok(extras.matches.every(row => row.companyCount > 0 && !row.order));
});

test('company order and counts match distinct memberships across historical windows', () => {
  const before = structuredClone(catalog);
  const { matches } = lessonGroups(catalog, { collection:'ranked' });
  const counts = rows => rows.map(({id,companyCount}) => [id,companyCount]);
  assert.deepEqual(counts(matches), counts(index.ranked.filter(row => row.animated)));
  assert.deepEqual(catalog, before);
});

test('search finds extras, topics and NeetCode aliases, independently of the review denominator', () => {
  const result = lessonGroups(catalog, { query:'ARRAY rotate', category:'Two Pointers' });
  assert.deepEqual(ids(result.matches), ['rotate-array']);
  assert.equal(result.selection.length, packs.length);
  assert.deepEqual(ids(lessonGroups(catalog, { query:'two-integer-sum' }).matches), ['two-sum']);
  assert.equal(lessonGroups(catalog, { query:'rotate array', collection:'core' }).matches.length, 0);
  assert.equal(lessonGroups(catalog, { query:'xxx-no-match' }).groups.size, 0);
});
