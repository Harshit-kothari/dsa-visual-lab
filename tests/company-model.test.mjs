import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createCompanyIndex, decodeCompanyRow } from '../src/company-model.js';
import { mountCompanyBrowser } from '../src/company-ui.js';
import { byId } from '../src/registry.js';
import { packs as companyPacks } from '../src/packs/company-priority.js';
const data = JSON.parse(fs.readFileSync(new URL('../data/company-catalog.json', import.meta.url), 'utf8'));
const index = createCompanyIndex(data, new Set(byId.keys()));

test('company model retains the complete source inventory without confusing index and runner coverage', () => {
  assert.equal(index.coverage.companies, 470); assert.equal(index.coverage.indexedProblems, 3396); assert.equal(index.coverage.files, 2350); assert.equal(index.coverage.rows, 36347);
  assert.equal(index.coverage.pendingProblems + index.coverage.animatedProblems, 3396);
  assert.equal(index.coverage.animatedProblems, data.problems.filter(problem => byId.has(problem.id)).length);
});
test('company-window lookup preserves every original source metric rather than inventing percentages', () => {
  const rows = index.entries('amazon', 'all');
  const file = data.files.find(file => data.companies[file.company].id === 'amazon' && data.windows[file.window].id === 'all');
  assert.equal(rows.length, file.rows.length);
  for (const record of rows.slice(0, 20)) {
    const raw = decodeCompanyRow(data, file, file.rows[record.sourceLine - 2]);
    assert.equal(record.sourceFrequency, raw.Frequency); assert.equal(record.sourceAcceptance, raw['Acceptance Rate']);
  }
});
test('most-shared ranking counts distinct companies across windows, not duplicate rows', () => {
  const problem = index.ranked.find(problem => problem.id === 'longest-common-prefix');
  assert.equal(problem.companyCount, 52);
  const request = index.requestFor(problem.id); assert.equal(request.priority.companyCount, 52); assert.equal(request.executable, false);
  assert.ok(index.ranked.every((problem, i) => !i || index.ranked[i - 1].companyCount >= problem.companyCount));
});
test('search, difficulty and animation status filters are local and exact', () => {
  const rows = index.entries('amazon', 'all', { search: 'two sum', status: 'animated', difficulty: 'Easy' });
  assert.ok(rows.some(problem => problem.id === 'two-sum'));
  assert.ok(rows.every(problem => problem.animated && problem.difficulty === 'Easy'));
  assert.equal(index.companies('amazo').length, 1);
  assert.deepEqual(index.entries('not-a-company', 'all'), []);
});

function smallSnapshot() {
  const snapshot = {
    schemaVersion: 1,
    source: { repository: 'https://github.com/example/company-data', commit: 'abc123', fetchedAt: '2026-12-16T00:00:00Z', notice: 'Historical source labels.' },
    counts: { files: 4, rows: 5 },
    windows: [{ id: '30-days', label: 'Thirty Days' }, { id: 'all', label: 'All' }],
    companies: [{ id: 'alpha', name: 'Alpha', files: [0, 1] }, { id: 'beta', name: 'Beta', files: [2] }, { id: 'empty', name: 'Empty', files: [3] }],
    problems: [
      { id: 'shared-problem', title: 'Shared problem', difficulty: 'Easy', topics: ['Array'], url: 'https://leetcode.com/problems/shared-problem/' },
      { id: 'window-only', title: 'Window only', difficulty: 'Hard', topics: ['Graph'], url: 'https://leetcode.com/problems/window-only/' },
      { id: 'animated', title: 'Animated lesson', difficulty: 'Medium', topics: ['Stack'], url: 'https://leetcode.com/problems/animated/' }
    ],
    columns: [['Difficulty', 'Title', 'Frequency', 'Acceptance Rate', 'Link', 'Topics', 'Notes']], strings: [], files: []
  };
  const stringId = value => { let i = snapshot.strings.indexOf(value); if (i < 0) { i = snapshot.strings.length; snapshot.strings.push(value); } return i; };
  function file(company, window, specs) {
    return { company, window, columns: 0, path: `${snapshot.companies[company].name}/${snapshot.windows[window].label}.csv`, rows: specs.map(([problemIndex, frequency]) => {
      const problem = snapshot.problems[problemIndex];
      return [problemIndex, ...[problem.difficulty.toUpperCase(), problem.title, frequency, '0.0040', problem.url, problem.topics.join(', '), '<script>source text</script>'].map(stringId)];
    }) };
  }
  snapshot.files = [file(0, 0, [[0, '95.40'], [1, '0']]), file(0, 1, [[0, '1.0'], [2, '20']]), file(1, 1, [[0, '80']]), file(2, 1, [])];
  return snapshot;
}

test('overlapping source windows count each company once and retain window-specific raw values', () => {
  const snapshot = smallSnapshot(), fixture = createCompanyIndex(snapshot, new Set(['animated']));
  assert.equal(fixture.ranked.find(problem => problem.id === 'shared-problem').companyCount, 2);
  assert.deepEqual(fixture.companyStats.get('alpha'), { problems: 3, animated: 1 });
  assert.deepEqual(fixture.companyStats.get('empty'), { problems: 0, animated: 0 });
  const recent = fixture.entries('alpha', '30-days'), all = fixture.entries('alpha', 'all');
  assert.deepEqual(recent.map(problem => problem.id), ['shared-problem', 'window-only']);
  assert.deepEqual(all.map(problem => problem.id), ['animated', 'shared-problem']);
  assert.equal(recent[0].sourceFrequency, '95.40'); assert.equal(all[1].sourceFrequency, '1.0');
  assert.equal(recent[0].sourceAcceptance, '0.0040');
  assert.equal(recent[0].raw.Notes, '<script>source text</script>');
  assert.equal(recent[0].raw.Difficulty, 'EASY');
  assert.equal(recent[0].sourceFile, 'Alpha/Thirty Days.csv'); assert.equal(recent[0].sourceLine, 2);
  assert.deepEqual(fixture.entries('alpha', 'unknown-window'), []);
  assert.equal(fixture.entries('alpha', 'all', { search: ' SHARED-PROBLEM ', status: 'pending', difficulty: 'Easy' }).length, 1);
  const expansion = fixture.expansion();
  assert.deepEqual(expansion[0].companies, ['Alpha', 'Beta']);
  assert.equal(expansion[0].id, 'shared-problem');
  assert.equal(fixture.requestFor(expansion[0].id).priority.companyCount, 2);
  assert.ok(expansion.every(problem => !problem.animated));
});

function fakeDocument() {
  const document = { activeElement: null };
  document.createElement = tag => ({
    tagName: tag.toUpperCase(), children: [], attributes: {}, listeners: {}, _text: '',
    get textContent() { return this._text + this.children.map(child => child.textContent).join(''); },
    set textContent(value) { this._text = String(value); this.children = []; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; this._text = ''; },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    addEventListener(name, action) { this.listeners[name] = action; },
    focus() { document.activeElement = this; },
    dispatch(name) { this.listeners[name]?.(); }
  });
  return document;
}
function elements(root, predicate) {
  return [root, ...root.children.flatMap(child => elements(child, () => true))].filter(predicate);
}

test('pending deep links filter by slug, preserve source labels and keep keyboard navigation focus', t => {
  const previous = globalThis.document; globalThis.document = fakeDocument();
  t.after(() => { if (previous === undefined) delete globalThis.document; else globalThis.document = previous; });
  const fixture = createCompanyIndex(smallSnapshot(), new Set(['animated'])), host = document.createElement('section'), changes = [];
  const browser = mountCompanyBrowser(host, fixture, { initialPending: 'shared-problem', initialWindow: 'not-a-window', onCompanyChange: (...args) => changes.push(args), onProblem() {}, onRequest() {} });
  assert.equal(elements(host, node => node.tagName === 'H1')[0].textContent, 'Next animations');
  assert.equal(elements(host, node => node.className === 'company-problem').length, 1);
  assert.match(elements(host, node => node.attributes.role === 'status')[0].textContent, /1 matching problems of 2/);
  assert.equal(elements(host, node => node.textContent === 'Contribution brief' && node.tagName === 'BUTTON')[0].attributes['aria-label'], 'Contribution brief: Shared problem');
  browser.selectCompany('alpha');
  assert.equal(document.activeElement.tagName, 'H1'); assert.equal(document.activeElement.textContent, 'Alpha');
  assert.deepEqual(browser.selection, { company: 'alpha', window: 'all' });
  assert.ok(elements(host, node => node.tagName === 'OPTION').some(node => node.textContent === 'All (source)'));
  assert.ok(!elements(host, node => node.tagName === 'OPTION').some(node => node.textContent.includes('All time')));
  assert.equal(elements(host, node => node.className === 'company-problem').length, 2);
  const search = elements(host, node => node.attributes['aria-label'] === 'Search company problems')[0];
  search.value = 'does not exist'; search.dispatch('input');
  assert.match(elements(host, node => node.attributes.role === 'status')[0].textContent, /^0 matching problems/);
  browser.showDirectory(); assert.deepEqual(changes.at(-1), [null, 'all']);
  assert.equal(document.activeElement.textContent, 'Company practice');
});

test('snapshot provenance never renders an executable URL from metadata', t => {
  const previous = globalThis.document; globalThis.document = fakeDocument();
  t.after(() => { if (previous === undefined) delete globalThis.document; else globalThis.document = previous; });
  const snapshot = smallSnapshot(); snapshot.source.repository = 'javascript:alert(1)';
  const host = document.createElement('section'); mountCompanyBrowser(host, createCompanyIndex(snapshot));
  assert.equal(elements(host, node => node.tagName === 'A').length, 0);
});

test('all 20 company-priority lessons have distinct original narrative profiles', () => {
  const base = JSON.parse(fs.readFileSync(new URL('../data/story-profiles.json', import.meta.url), 'utf8'));
  const stories = JSON.parse(fs.readFileSync(new URL('../data/company-story-profiles.json', import.meta.url), 'utf8'));
  assert.equal(stories.schemaVersion, 1);
  assert.match(stories.scope, /not a claim that a bespoke renderer is implemented/);
  assert.deepEqual(Object.keys(stories.profiles).sort(), companyPacks.map(pack => pack.id).sort());
  const identities = new Set(Object.values(base.profiles).map(profile => profile.identity));
  const prompts = new Set(Object.values(base.profiles).map(profile => profile.prediction));
  for (const [id, profile] of Object.entries(stories.profiles)) {
    assert.ok(!Object.hasOwn(base.profiles, id));
    assert.equal(profile.status, 'authored-profile');
    assert.ok(profile.focus.length > 40); assert.ok(profile.actors.length >= 2);
    assert.match(profile.prediction, /\?$/);
    assert.ok(!identities.has(profile.identity)); assert.ok(!prompts.has(profile.prediction));
    identities.add(profile.identity); prompts.add(profile.prediction);
  }
  assert.equal(identities.size, 170); assert.equal(prompts.size, 170);
});
