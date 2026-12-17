import { byId, getPack, packs } from './registry.js';
import { validateInput, runKey } from './trace.js';
import { allDocuments, putDocument, removeDocument, getStorageMode, exportBackup, validateBackup } from './storage.js';
import { element, pretty, renderFrame, composeScenes } from './render.js';
import { animateUpdate, prefersReducedMotion } from './motion.js';
import { pythonSource, tokenizePython, pythonProgram } from './python-code.js';
import { getStatement } from './statements.js';
import { createCompanyIndex } from './company-model.js';
import { mountCompanyBrowser } from './company-ui.js';
import { getSceneDefinition } from './scenes.js';
import { pythonTeaching, pythonQuestionText } from './python-teaching.js';

const $ = id => document.getElementById(id);
const state = { catalog: [], audit: new Map(), profiles: {}, documents: new Map(), problem: null, approach: null, trace: null, scenes: [], step: 0, timer: null, form: true, generation: 0, job: null, cache: new Map(), pendingProgress: null, view: 'visualize', surface: 'lesson', storyMode: true, sourceDirty: true, companyIndex: null, companyLoading: null, companyBrowser: null, companyContext: false };
const DRAFT_KEY = 'dsa-visual-lab-pending-progress-v1';
let toastTimer, saveTimer;

function toast(message) { $('toast').textContent = message; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, 4500); }
function report(error) { if (state.surface === 'companies') { toast(error.message || String(error)); return; } $('error').textContent = error.message || String(error); $('error').hidden = false; }
function guard(fn) { return async event => { try { await fn(event); } catch (error) { report(error); } }; }
function pause() { clearInterval(state.timer); state.timer = null; $('play').textContent = '▶ Play'; $('play').setAttribute('aria-label', 'Play animation'); }
function cancelJob() { if (state.job) { state.job.worker.terminate(); clearTimeout(state.job.timeout); state.job.reject(new Error('Run cancelled.')); state.job = null; } }

function metadataFor(id) {
  const pack = getPack(id), indexed = state.companyIndex?.problemMap.get(id);
  return state.catalog.find(row => row.id === id) || { id, title: pack?.title || indexed?.title || id, difficulty: pack?.difficulty || indexed?.difficulty || 'Medium', category: pack?.category || 'Company practice', sourceQuestion: pack?.sourceQuestion || `https://leetcode.com/problems/${encodeURIComponent(id)}/`, sourceSolution: pack?.sourceSolution };
}

async function companyIndex() {
  if (!state.companyLoading) state.companyLoading = fetch(new URL('../data/company-catalog.json', import.meta.url)).then(response => { if (!response.ok) throw new Error('The bundled company catalog could not load.'); return response.json(); }).then(data => state.companyIndex = createCompanyIndex(data, new Set(byId.keys()))).catch(error => { state.companyLoading = null; throw error; });
  return state.companyLoading;
}

async function showCompanies() {
  await saveProgress(); pause(); state.surface = 'companies';
  $('lesson-workspace').hidden = true; $('companies-view').hidden = false;
  if (!state.companyBrowser) {
    $('companies-view').replaceChildren(element('p', 'company-loading', 'Opening the bundled company snapshot…'));
    try {
      const index = await companyIndex(), query = new URL(location.href).searchParams;
      const initialCompany = index.companyMap.has(query.get('company')) ? query.get('company') : null;
      const initialWindow = index.data.windows.some(row => row.id === query.get('window')) ? query.get('window') : 'all';
      state.companyBrowser = mountCompanyBrowser($('companies-view'), index, {
        initialCompany, initialWindow, initialPending: query.get('pending'),
        onProblem: guard(async id => { state.companyContext = true; await chooseProblem(id); window.scrollTo({ top: 0, behavior: 'instant' }); }),
        onRequest: payload => download(payload, `${payload.problem?.id || 'company-expansion'}-contribution.json`),
        onCompanyChange: (company, sourceWindow = 'all') => { const url = new URL(location.href); url.searchParams.delete('problem'); url.searchParams.delete('pending'); url.searchParams.set('company', company || ''); url.searchParams.set('window', sourceWindow); history.replaceState(null, '', url); }
      });
    } catch (error) { $('companies-view').replaceChildren(element('p', 'company-load-error', error.message)); return; }
  }
  const selection = state.companyBrowser.selection, url = new URL(location.href);
  url.searchParams.delete('problem'); url.searchParams.set('company', selection.company || ''); url.searchParams.set('window', selection.window); history.replaceState(null, '', url);
}

function invalidateInput() {
  pause(); state.generation++; cancelJob(); state.trace = null;
  $('run').disabled = false; $('run').textContent = 'Visualize input';
  $('result').textContent = 'Input changed · run again'; $('step-count').textContent = 'New input';
  $('narration').textContent = 'Run your changed input to generate a fresh sequence of decisions.';
  $('visualization').replaceChildren(element('p', 'empty-state', 'Ready for your new example.'));
  $('variables').replaceChildren();
  for (const id of ['play', 'first', 'previous', 'next', 'last', 'timeline']) $(id).disabled = true;
  [...$('pseudocode').children].forEach(line => line.classList.remove('active'));
  updateInputPreview();
}

function updateInputPreview() {
  try { $('input-preview').textContent = Object.entries(readInput()).map(([key, value]) => `${key} = ${pretty(value, 45)}`).join('   '); }
  catch { $('input-preview').textContent = 'Editing input…'; }
}

function switchView(view) {
  pause(); state.view = view;
  for (const name of ['visualize', 'problem', 'code', 'practice']) {
    $(`view-${name}`).hidden = name !== view;
    $(`tab-${name}`).classList.toggle('active', name === view);
    $(`tab-${name}`).setAttribute('aria-selected', String(name === view));
    $(`tab-${name}`).tabIndex = name === view ? 0 : -1;
  }
  if (view === 'code' && state.sourceDirty) renderAlgorithmCode();
  if (view === 'visualize' && state.trace) renderStep(false);
  if (!prefersReducedMotion()) $(`view-${view}`).animate([{ opacity: .55, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.22,1,.36,1)' });
}

function codeInto(target, raw) {
  target.replaceChildren();
  const formatted = String(raw), tokens = tokenizePython(formatted);
  let offset = 0;
  for (const [index, text] of formatted.split('\n').entries()) {
    const line = element('span', 'source-line'); line.dataset.line = index + 1;
    const end = offset + text.length;
    let cursor = offset;
    for (const token of tokens) {
      if (token.end <= offset || token.start >= end) continue;
      const start = Math.max(offset, token.start), stop = Math.min(end, token.end);
      if (start > cursor) line.append(document.createTextNode(formatted.slice(cursor, start)));
      line.append(element('span', `token-${token.type}`, formatted.slice(start, stop))); cursor = stop;
    }
    if (cursor < end) line.append(document.createTextNode(formatted.slice(cursor, end)));
    if (!text.length) line.append(document.createTextNode(' '));
    target.append(line); offset = end + 1;
  }
}

async function renderAlgorithmCode() {
  const problemId = state.problem.id, approachId = state.approach.id;
  $('algorithm-source').textContent = 'Opening the Python implementation…';
  $('algorithm-helpers')?.replaceChildren();
  try {
    const source = await pythonSource(problemId, approachId);
    if (state.problem.id !== problemId || state.approach.id !== approachId) return;
    codeInto($('algorithm-source'), source.algorithm);
    let helperPanel = $('algorithm-helpers');
    if (!helperPanel) { helperPanel = element('div'); helperPanel.id = 'algorithm-helpers'; $('algorithm-source').closest('pre').after(helperPanel); }
    helperPanel.replaceChildren();
    if (source.support.trim()) {
      const details = element('details', 'code-help');
      const summary = element('summary', '', 'Imports, input checks and supporting algorithms');
      const pre = element('pre', 'source-view'), code = element('code'); pre.append(code); details.append(summary, pre);
      let rendered = false;
      details.addEventListener('toggle', () => { if (details.open && !rendered) { codeInto(code, source.support); rendered = true; } });
      helperPanel.append(details);
    }
    state.sourceDirty = false;
  } catch (error) {
    if (state.problem.id !== problemId || state.approach.id !== approachId) return;
    $('algorithm-source').textContent = error.message;
    report(error);
  }
}

function renderStatement() {
  const statement = getStatement(state.problem.id), host = $('problem-statement'); host.replaceChildren();
  const heading = element('div', 'reading-heading'); heading.append(element('h2', '', 'The problem'), element('p', 'statement-goal', statement.goal)); host.append(heading);
  const fields = element('section', 'statement-section'); fields.append(element('h3', '', 'Input'));
  const rows = element('div', 'statement-inputs');
  for (const field of statement.input) { const row = element('div', 'statement-input'); row.append(element('code', '', field.name), element('p', '', field.description)); rows.append(row); }
  fields.append(rows); host.append(fields);
  const output = element('section', 'statement-section'); output.append(element('h3', '', 'Return'), element('p', 'statement-goal', statement.output)); host.append(output);
  if (statement.notes.length) { const notes = element('ul', 'statement-notes'); statement.notes.forEach(note => notes.append(element('li', '', note))); host.append(notes); }
  const examples = element('section', 'statement-section'); examples.append(element('h3', '', 'Examples'));
  for (const [i, example] of statement.examples.entries()) {
    const block = element('div', 'statement-example');
    block.append(element('pre', '', `Input: ${pretty(example.input, 2000)}\nOutput: ${pretty(example.output, 2000)}`));
    const load = element('button', 'button secondary example-load', `Visualize example ${i + 1}`);
    load.addEventListener('click', guard(async () => { setInput({ ...state.problem.input, ...example.input }); switchView('visualize'); await runCurrent(); }));
    block.append(load); examples.append(block);
  }
  if (statement.examples.length) host.append(examples);
}

function doc(id) { return state.documents.get(id); }
function progress() { return doc(`progress:${state.problem?.id}`); }
async function persist(document) { await putDocument(document); state.documents.set(document.id, document); $('storage-status').textContent = `Saved on this device · ${getStorageMode()}`; }

function readInput() {
  if (!state.form) {
    try { return validateInput(JSON.parse($('input-json').value)); }
    catch (error) { if (error instanceof SyntaxError) throw new Error('The JSON is not valid. Use double quotes for field names and check commas and brackets.'); throw error; }
  }
  const value = {};
  for (const field of $('input-fields').querySelectorAll('[data-input-key]')) {
    const key = field.dataset.inputKey;
    const example = state.problem.input[key];
    if (typeof example === 'string') value[key] = field.value;
    else if (typeof example === 'boolean') value[key] = field.value === 'true';
    else {
      try { value[key] = JSON.parse(field.value); }
      catch { throw new Error(`${key} needs a valid ${Array.isArray(example) ? 'JSON array' : 'JSON value'}.`); }
    }
  }
  return validateInput(value);
}

function setInput(value) {
  $('input-json').value = JSON.stringify(value, null, 2);
  $('input-fields').replaceChildren();
  for (const [key, example] of Object.entries(state.problem.input)) {
    const group = element('div');
    const label = element('label', 'field-label', key); label.htmlFor = `field-${key}`;
    let field;
    if (typeof example === 'boolean') {
      field = element('select', 'text-input');
      for (const v of ['true', 'false']) { const option = element('option', '', v); option.value = v; field.append(option); }
    } else if (Array.isArray(example) || (example !== null && typeof example === 'object')) {
      field = element('textarea', 'text-input'); field.rows = 3; field.spellcheck = false;
    } else { field = element('input', 'text-input'); field.type = 'text'; if (typeof example === 'number') field.inputMode = 'decimal'; }
    field.id = `field-${key}`; field.dataset.inputKey = key;
    field.value = typeof example === 'string' ? value[key] ?? '' : JSON.stringify(value[key]);
    field.addEventListener('input', invalidateInput);
    group.append(label, field);
    if (Array.isArray(example)) group.append(element('p', 'field-hint', 'JSON array · edit the values, order or length'));
    $('input-fields').append(group);
  }
  updateInputPreview();
}

function setMode(form) {
  const value = readInput(); setInput(value); state.form = form;
  $('input-fields').hidden = !form; $('input-json').hidden = form;
  for (const [id, selected] of [['form-mode', form], ['json-mode', !form]]) { $(id).classList.toggle('active', selected); $(id).setAttribute('aria-pressed', String(selected)); }
}

function renderList() {
  const search = $('search').value.toLowerCase().trim(), category = $('category').value;
  const rows = state.catalog.filter(p => (!category || p.category === category) && `${p.title} ${p.category} ${p.id}`.toLowerCase().includes(search));
  $('problem-list').replaceChildren();
  let group = '';
  for (const row of rows) {
    if (row.category !== group) {
      group = row.category; const title = element('div', 'topic-heading');
      title.append(element('span', '', group), element('span', '', String(rows.filter(r => r.category === group).length))); $('problem-list').append(title);
    }
    const button = element('button', `problem-item${state.problem?.id === row.id ? ' active' : ''}`);
    button.type = 'button'; button.dataset.problemId = row.id;
    button.setAttribute('aria-current', state.problem?.id === row.id ? 'page' : 'false');
    const reviewed = doc(`progress:${row.id}`)?.reviewed;
    button.append(element('span', reviewed ? 'problem-number reviewed-icon' : 'problem-number', reviewed ? '✓' : String(row.order).padStart(2, '0')), element('span', 'problem-name', row.title));
    const dot = element('span', `difficulty-dot ${row.difficulty.toLowerCase()}`); dot.title = row.difficulty; button.append(dot);
    if (!getPack(row.id)) { button.disabled = true; button.title = 'Catalog entry; visualization is not packaged yet.'; }
    button.addEventListener('click', guard(() => chooseProblem(row.id))); $('problem-list').append(button);
  }
  if (!rows.length) $('problem-list').append(element('p', 'empty-state', 'No matching problems.'));
  const reviewed = state.catalog.filter(p => doc(`progress:${p.id}`)?.reviewed).length;
  const playable = state.catalog.filter(p => getPack(p.id)).length;
  $('coverage').textContent = `${playable}/150 playable · ${reviewed} reviewed by you`;
  $('coverage-bar').style.width = `${reviewed / 150 * 100}%`;
  $('saved-count').textContent = String([...state.documents.values()].filter(d => d.type === 'scenario').length);
}

function renderQuestions(saved = {}) {
  $('questions').replaceChildren();
  const questions = state.problem.questions || [];
  questions.forEach((q, i) => {
    const question = pythonQuestionText(q.question || q.prompt || q[0]); const answer = pythonQuestionText(q.answer || q[1]);
    const section = element('div', 'question');
    const label = element('label', 'question-title', `${i + 1}. ${question}`); label.htmlFor = `answer-${i}`;
    const field = element('textarea'); field.id = `answer-${i}`; field.dataset.questionIndex = i; field.rows = 2; field.placeholder = 'Make a prediction or explain your reasoning…'; field.value = saved[i] || '';
    field.addEventListener('input', scheduleProgressSave);
    const details = element('details'); details.append(element('summary', '', 'Reveal explanation'), element('p', '', answer));
    section.append(label, field, details); $('questions').append(section);
  });
}

function answers() { return Object.fromEntries([...$('questions').querySelectorAll('textarea')].map(field => [field.dataset.questionIndex, field.value])); }
async function saveProgress() {
  clearTimeout(saveTimer);
  if (!state.problem) return;
  const old = progress() || {};
  const item = { ...old, id: `progress:${state.problem.id}`, type: 'progress', problemId: state.problem.id, reviewed: old.reviewed || false, answers: answers(), notes: $('learning-notes').value, updatedAt: new Date().toISOString() };
  if (!old.id && !item.reviewed && !item.notes && !Object.values(item.answers).some(Boolean)) return;
  stageDraft(item);
  await persist(item);
  if (state.pendingProgress?.updatedAt === item.updatedAt) {
    state.pendingProgress = null;
    try { const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); if (draft?.updatedAt === item.updatedAt) localStorage.removeItem(DRAFT_KEY); } catch {}
  } else $('storage-status').textContent = 'Saving the latest responses…';
}
function stageDraft(item) {
  state.pendingProgress = item;
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(item)); } catch {}
  $('storage-status').textContent = 'Saving your responses…';
}
function scheduleProgressSave() {
  if (!state.problem) return;
  const old = progress() || {};
  stageDraft({ ...old, id: `progress:${state.problem.id}`, type: 'progress', problemId: state.problem.id, reviewed: old.reviewed || false, answers: answers(), notes: $('learning-notes').value, updatedAt: new Date().toISOString() });
  clearTimeout(saveTimer); saveTimer = setTimeout(() => saveProgress().catch(report), 350);
}

function updateApproach() {
  state.approach = state.problem.approaches.find(a => a.id === $('approach').value) || state.problem.approaches[0];
  const teaching = pythonTeaching(state.problem.id, state.approach);
  $('time-complexity').textContent = state.approach.time;
  $('space-complexity').textContent = state.approach.space;
  $('approach-idea').textContent = `${teaching.idea}${teaching.sourceAdaptation ? ` ${teaching.sourceAdaptation}` : ''}`;
  $('pseudocode').replaceChildren(...teaching.steps.map(line => element('li', '', line)));
  state.sourceDirty = true;
  if (state.view === 'code') renderAlgorithmCode();
}

async function chooseProblem(id, scenario = null) {
  await saveProgress();
  const pack = getPack(id); if (!pack) throw new Error('This problem is not packaged in this release.');
  pause(); state.generation++; cancelJob(); state.problem = pack; state.trace = null;
  state.surface = 'lesson'; $('lesson-workspace').hidden = false; $('companies-view').hidden = true;
  $('back-to-company').hidden = !state.companyContext;
  $('browse-dialog').close(); switchView('visualize');
  const metadata = metadataFor(id);
  $('breadcrumb').textContent = `${metadata.category}${metadata.order ? ` / ${String(metadata.order).padStart(2, '0')}` : ' / Company expansion'}`;
  $('problem-title').textContent = metadata.title;
  $('problem-summary').textContent = pack.summary;
  $('difficulty').textContent = metadata.difficulty; $('difficulty').className = `difficulty ${metadata.difficulty.toLowerCase()}`;
  $('question-link').href = metadata.sourceQuestion; $('question-link').textContent = metadata.order ? 'NeetCode question ↗' : 'Original problem ↗';
  $('solution-link').hidden = !metadata.sourceSolution; if (metadata.sourceSolution) $('solution-link').href = metadata.sourceSolution;
  const reference = state.audit.get(id);
  const sourceNames = new Set(pack.approaches.map(a => a.sourceApproach || a.name));
  const matched = reference?.approaches.filter(name => sourceNames.has(name)).length || 0;
  $('source-coverage').textContent = `${pack.approaches.length} playable approaches${reference ? ` · ${matched}/${reference.approaches.length} reference headings mapped` : ' · original teaching implementations with tested inputs'}`;
  $('source-coverage').title = reference?.approaches.join('\n') || 'Company metadata does not include solutions. These implementations are authored for the lab.';
  $('approach').replaceChildren(...pack.approaches.map(a => { const option = element('option', '', pythonTeaching(id, a).name); option.value = a.id; return option; }));
  $('approach').value = scenario?.approachId || pack.approaches.find(a => /one.pass|one pass/i.test(`${a.id} ${a.name}`))?.id || pack.approaches.at(-1).id;
  updateApproach(); setInput(scenario?.input || pack.input);
  renderStatement();
  $('input-editor').open = false;
  const saved = progress(); renderQuestions(scenario?.answers || saved?.answers || {});
  $('learning-notes').value = scenario?.notes || saved?.notes || '';
  $('scenario-name').value = scenario?.name || '';
  $('mark-reviewed').textContent = saved?.reviewed ? '✓ Reviewed by you' : 'Mark reviewed';
  $('error').hidden = true;
  const url = new URL(location.href); url.searchParams.set('problem', id); url.searchParams.delete('pending'); if (!state.companyContext) { url.searchParams.delete('company'); url.searchParams.delete('window'); } history.replaceState(null, '', url);
  renderList(); await runCurrent();
}

function compute(input, generation) {
  const key = runKey(state.problem.id, state.approach.id, input);
  if (state.cache.has(key)) return Promise.resolve(state.cache.get(key));
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  return new Promise((resolve, reject) => {
    const finish = () => { clearTimeout(timeout); worker.terminate(); if (state.job?.worker === worker) state.job = null; };
    const timeout = setTimeout(() => { finish(); reject(new Error('This run exceeded 8 seconds. Try a smaller input or a more efficient approach.')); }, 8000);
    state.job = { worker, timeout, reject };
    worker.onmessage = event => {
      if (event.data.requestId !== generation) return;
      finish();
      if (event.data.error) reject(new Error(event.data.error));
      else {
        if (state.cache.size >= 4) state.cache.delete(state.cache.keys().next().value);
        state.cache.set(key, event.data.result); resolve(event.data.result);
      }
    };
    worker.onerror = event => { finish(); reject(new Error(event.message || 'The algorithm worker could not start. Serve the project using npm start, or load the built extension.')); };
    worker.postMessage({ requestId: generation, problemId: state.problem.id, approachId: state.approach.id, input });
  });
}

async function runCurrent() {
  pause(); const generation = ++state.generation; cancelJob(); $('error').hidden = true;
  state.trace = null; state.step = 0;
  $('run').disabled = true; $('run').textContent = 'Computing the steps…';
  $('result').textContent = 'Computing…'; $('step-count').textContent = 'Running';
  $('visualization').replaceChildren(element('p', 'empty-state', 'Preparing your example…'));
  $('variables').replaceChildren(); $('narration').textContent = 'Computing the decisions for this input.';
  $('scene-kind').textContent = 'Preparing the scene'; $('current-line').textContent = '';
  for (const id of ['play', 'first', 'previous', 'next', 'last', 'timeline']) $(id).disabled = true;
  try {
    const input = readInput();
    const result = await compute(input, generation);
    if (generation !== state.generation) return;
    state.trace = result; state.scenes = composeScenes(result.frames); state.step = 0;
    $('timeline').max = result.frames.length - 1; $('timeline').disabled = false;
    renderStep(false);
  } catch (error) {
    if (generation !== state.generation) return;
    report(error); $('step-count').textContent = 'Input needs attention'; $('result').textContent = 'Run incomplete';
    $('visualization').replaceChildren(element('p', 'empty-state', 'Adjust the input and run again.'));
    $('variables').replaceChildren(); $('narration').textContent = 'No completed trace is available for this input.';
  } finally {
    if (generation === state.generation) { $('run').disabled = false; $('run').textContent = 'Visualize input'; }
  }
}

function renderStep(animate = true) {
  if (!state.trace) return;
  const frames = state.trace.frames;
  state.step = Math.min(Math.max(state.step, 0), frames.length - 1);
  const frame = frames[state.step];
  const scene = state.scenes[state.step] || frame;
  const category = metadataFor(state.problem.id).category;
  const update = () => renderFrame($('visualization'), $('variables'), scene, state.trace.input, { problemId: state.problem.id, approachId: state.approach.id, category, storyMode: state.storyMode });
  animateUpdate($('view-visualize'), update, { enabled: animate && state.view === 'visualize', interval: Number($('speed').value), maxActors: 180 });
  $('scene-kind').textContent = scene.graph ? category === 'Linked List' ? 'Nodes & next pointers' : 'Graph traversal' : scene.tree ? 'Binary tree' : scene.matrix ? /Dynamic Programming/.test(category) ? 'Dynamic programming table' : 'Grid exploration' : category === 'Sliding Window' ? 'Moving window' : ['trapping-rain-water', 'container-with-most-water'].includes(state.problem.id) ? 'Height profile' : 'Values & pointers';
  const definition = getSceneDefinition(state.problem.id);
  if (state.storyMode && definition) $('scene-kind').textContent = definition.title || definition.name || 'Problem story';
  $('toggle-scene').hidden = !definition;
  $('toggle-scene').textContent = state.storyMode ? 'Show trace' : 'Show story'; $('toggle-scene').setAttribute('aria-pressed', String(state.storyMode));
  const profile = state.profiles[state.problem.id];
  $('story-identity').hidden = !profile || (state.storyMode && Boolean(definition)); $('story-identity').textContent = profile ? `${profile.identity} · ${profile.focus}` : '';
  $('story-prediction').hidden = !profile; $('story-prediction').textContent = profile ? `Pause & predict: ${profile.prediction}` : '';
  $('narration').textContent = frame.message; $('step-count').textContent = `${state.step + 1} / ${frames.length} steps`;
  $('decision-label').textContent = state.step === frames.length - 1 ? 'SOLUTION COMPLETE' : 'CURRENT DECISION';
  $('timeline').value = state.step;
  $('result').textContent = state.step === frames.length - 1 ? pretty(state.trace.answer, 800) : 'Step through to reveal';
  [...$('pseudocode').children].forEach((line, i) => line.classList.toggle('active', i === frame.line));
  $('current-line').textContent = pythonTeaching(state.problem.id, state.approach).steps[frame.line] || '';
  $('first').disabled = $('previous').disabled = state.step === 0;
  $('last').disabled = $('next').disabled = state.step === frames.length - 1;
  $('play').disabled = false;
  if (state.step === frames.length - 1) pause();
}

function step(delta) { pause(); if (state.trace) { state.step += delta; renderStep(); } }
function play() {
  if (!state.trace) return;
  if (state.timer) { pause(); return; }
  if (state.step === state.trace.frames.length - 1) state.step = 0;
  $('play').textContent = 'Ⅱ Pause'; $('play').setAttribute('aria-label', 'Pause animation');
  state.timer = setInterval(() => { state.step++; renderStep(); }, Number($('speed').value)); renderStep();
}

async function saveScenario() {
  const name = $('scenario-name').value.trim(); if (!name) throw new Error('Give this example a name before saving it.');
  const input = readInput();
  // Saving is contingent on a completed execution of this exact input and approach.
  const key = runKey(state.problem.id, state.approach.id, input);
  if (!state.cache.has(key)) { await runCurrent(); if (!state.cache.has(key)) throw new Error('Run this input successfully before saving it.'); }
  const item = { id: `scenario:${crypto.randomUUID()}`, type: 'scenario', schemaVersion: 1, runnerVersion: 1, name, problemId: state.problem.id, approachId: state.approach.id, input, notes: $('learning-notes').value, answers: answers(), createdAt: new Date().toISOString() };
  await persist(item); await saveProgress(); renderList(); toast('Lesson saved. Reopen it from Saved lessons.');
}

function download(payload, name) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob); const link = element('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function renderLibrary() {
  await saveProgress(); $('saved-list').replaceChildren();
  const scenarios = [...state.documents.values()].filter(d => d.type === 'scenario').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!scenarios.length) $('saved-list').append(element('p', 'empty-state', 'Save a named example to start your collection.'));
  for (const item of scenarios) {
    const row = element('div', 'saved-item'), text = element('div');
    const metadata = metadataFor(item.problemId);
    const approach = getPack(item.problemId)?.approaches.find(a => a.id === item.approachId);
    text.append(element('strong', '', item.name), element('p', '', `${metadata?.title || item.problemId} · ${approach?.name || item.approachId}`));
    const controls = element('div', 'saved-actions');
    const open = element('button', 'button secondary', 'Open'); open.addEventListener('click', guard(async () => { $('library-dialog').close(); await chooseProblem(item.problemId, item); }));
    const remove = element('button', 'button quiet', 'Delete'); remove.addEventListener('click', guard(async () => { await removeDocument(item.id); state.documents.delete(item.id); await renderLibrary(); renderList(); toast('Saved example removed.'); }));
    controls.append(open, remove); row.append(text, controls); $('saved-list').append(row);
  }
}

async function importFile(file) {
  if (!file) return;
  if (file.size > 2_000_000) throw new Error('Import files must be smaller than 2 MB.');
  let payload;
  try { payload = JSON.parse(await file.text()); } catch { throw new Error('The selected file is not valid JSON.'); }
  const incoming = validateBackup(payload, byId, validateInput);
  await saveProgress();
  let count = 0;
  for (const item of incoming) {
    if (item.type === 'scenario') { item.id = `scenario:${crypto.randomUUID()}`; item.createdAt ||= new Date().toISOString(); }
    else if (state.documents.has(item.id)) continue;
    await persist(item); count++;
  }
  const restored = progress();
  if (restored) { renderQuestions(restored.answers || {}); $('learning-notes').value = restored.notes || ''; $('mark-reviewed').textContent = restored.reviewed ? '✓ Reviewed by you' : 'Mark reviewed'; }
  await renderLibrary(); renderList(); toast(`Imported ${count} items. Existing progress was kept.`);
}

function repositoryLink(repository) {
  $('repository-url').value = repository || '';
  $('contribution-issue').hidden = !repository;
  if (repository) $('contribution-issue').href = `${repository.replace(/\/$/, '')}/issues/new?template=visualization.yml`;
}

async function setupOffline() {
  if (location.protocol.endsWith('-extension:')) { $('availability').textContent = 'Offline ready'; return; }
  if (!('serviceWorker' in navigator)) { $('availability').textContent = 'Local execution'; return; }
  try {
    const ready = new Promise(resolve => navigator.serviceWorker.addEventListener('message', event => { if (event.data?.type === 'OFFLINE_READY') { $('availability').textContent = 'Offline ready'; resolve(); } }));
    const registration = await navigator.serviceWorker.register('./sw.js');
    const showUpdate = () => { $('update-app').hidden = !(registration.waiting && navigator.serviceWorker.controller); };
    showUpdate();
    registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', showUpdate));
    const target = registration.active || registration.waiting || registration.installing;
    if (target?.state === 'activated') target.postMessage({ type: 'CHECK_OFFLINE' });
    else target?.addEventListener('statechange', () => { if (target.state === 'activated') target.postMessage({ type: 'CHECK_OFFLINE' }); });
    $('availability').textContent = 'Preparing offline copy';
    const finished = await Promise.race([ready.then(() => true), new Promise(resolve => setTimeout(() => resolve(false), 15000))]);
    if (!finished && $('availability').textContent !== 'Offline ready') $('availability').textContent = 'Offline copy not ready';
  } catch { $('availability').textContent = 'Online · cache unavailable'; }
}

function bind() {
  $('open-companies').addEventListener('click', guard(showCompanies));
  $('back-to-company').addEventListener('click', guard(showCompanies));
  $('toggle-scene').addEventListener('click', () => { pause(); state.storyMode = !state.storyMode; renderStep(false); });
  $('open-browser').addEventListener('click', () => { $('browse-dialog').showModal(); $('search').focus(); });
  document.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => switchView(button.dataset.view));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault(); const names = ['visualize', 'problem', 'code', 'practice'];
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? 3 : (names.indexOf(state.view) + (event.key === 'ArrowRight' ? 1 : 3)) % 4;
      switchView(names[index]); $(`tab-${names[index]}`).focus();
    });
  });
  $('download-python').addEventListener('click', guard(async () => {
    const problemId = state.problem.id, approachId = state.approach.id;
    const source = await pythonSource(problemId, approachId);
    const url = URL.createObjectURL(new Blob([pythonProgram(source)], { type: 'text/x-python;charset=utf-8' }));
    const anchor = element('a'); anchor.href = url; anchor.download = `${problemId}-${approachId}.py`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }));
  $('copy-code').addEventListener('click', guard(async () => {
    const source = await pythonSource(state.problem.id, state.approach.id);
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable here. Use Download .py for the complete runnable solution.');
    await navigator.clipboard.writeText(pythonProgram(source)); toast('Complete Python solution copied.');
  }));
  $('search').addEventListener('input', renderList); $('category').addEventListener('change', renderList);
  $('run').addEventListener('click', guard(runCurrent));
  $('approach').addEventListener('change', guard(async () => { updateApproach(); await runCurrent(); }));
  $('reset-input').addEventListener('click', guard(async () => { setInput(state.problem.input); await runCurrent(); }));
  $('form-mode').addEventListener('click', guard(() => setMode(true))); $('json-mode').addEventListener('click', guard(() => setMode(false)));
  $('input-json').addEventListener('input', invalidateInput);
  $('update-app').addEventListener('click', guard(async () => {
    await saveProgress();
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration?.waiting) return toast('No waiting update. Close and reopen the page to check again.');
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    registration.waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
  }));
  $('play').addEventListener('click', play); $('previous').addEventListener('click', () => step(-1)); $('next').addEventListener('click', () => step(1));
  $('first').addEventListener('click', () => { pause(); state.step = 0; renderStep(); }); $('last').addEventListener('click', () => { pause(); if (state.trace) { state.step = state.trace.frames.length - 1; renderStep(); } });
  $('timeline').addEventListener('input', () => { pause(); state.step = Number($('timeline').value); renderStep(false); });
  $('speed').addEventListener('change', () => { if (state.timer) { pause(); play(); } });
  $('save-scenario').addEventListener('click', guard(saveScenario));
  $('learning-notes').addEventListener('input', scheduleProgressSave);
  $('mark-reviewed').addEventListener('click', guard(async () => { await saveProgress(); const previous = progress() || { id: `progress:${state.problem.id}`, type: 'progress', problemId: state.problem.id, answers: {}, notes: '' }; const item = { ...previous, reviewed: !previous.reviewed, updatedAt: new Date().toISOString() }; await persist(item); $('mark-reviewed').textContent = item.reviewed ? '✓ Reviewed by you' : 'Mark reviewed'; renderList(); }));
  $('open-library').addEventListener('click', guard(async () => { await renderLibrary(); $('library-dialog').showModal(); }));
  $('open-community').addEventListener('click', guard(async () => { await saveProgress(); repositoryLink(doc('settings:repository')?.repository); $('community-dialog').showModal(); }));
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => $(button.dataset.close).close()));
  $('export-backup').addEventListener('click', guard(async () => { await saveProgress(); download(exportBackup([...state.documents.values()]), 'dsa-visual-lab-backup.json'); }));
  $('export-contribution').addEventListener('click', guard(async () => { await saveProgress(); const payload = exportBackup([...state.documents.values()], true); if (!payload.documents.length) throw new Error('Save at least one example before exporting a contribution.'); download(payload, 'dsa-visual-lab-contribution.json'); toast('Contribution exported. Review its notes before sharing.'); }));
  $('import-backup').addEventListener('change', guard(async event => { const file = event.target.files[0]; event.target.value = ''; await importFile(file); }));
  $('save-repository').addEventListener('click', guard(async () => { const repository = $('repository-url').value.trim().replace(/\/$/, ''); if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error('Enter a GitHub repository URL such as https://github.com/your-name/dsa-visual-lab.'); await persist({ id: 'settings:repository', type: 'settings', repository }); repositoryLink(repository); toast('Repository saved.'); }));
  $('request-persistence').addEventListener('click', guard(async () => { if (!navigator.storage?.persist) return toast('This browser does not offer persistent storage requests. Keep an exported backup.'); const granted = await navigator.storage.persist(); toast(granted ? 'Persistent storage granted. Keep a backup for device changes.' : 'The browser did not grant persistence. Export a backup for a durable copy.'); }));
  document.addEventListener('keydown', event => { if (event.target.closest('input,textarea,select,button,summary,dialog') || event.ctrlKey || event.metaKey || event.altKey) return; if (event.key === '/') { event.preventDefault(); $('browse-dialog').showModal(); $('search').focus(); } else if (state.surface === 'lesson' && state.view === 'visualize' && event.code === 'Space') { event.preventDefault(); play(); } else if (state.surface === 'lesson' && state.view === 'visualize' && event.code === 'ArrowLeft') { event.preventDefault(); step(-1); } else if (state.surface === 'lesson' && state.view === 'visualize' && event.code === 'ArrowRight') { event.preventDefault(); step(1); } });
  let resizeTimer; new ResizeObserver(() => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => state.trace && state.surface === 'lesson' && state.view === 'visualize' && renderStep(false), 150); }).observe($('visualization'));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && state.pendingProgress) saveProgress().catch(() => {}); });
  window.addEventListener('pagehide', () => { if (state.pendingProgress) saveProgress().catch(() => {}); });
}

async function boot() {
  const [catalog, audit, documents, profiles] = await Promise.all([
    fetch(new URL('../data/catalog.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('The bundled catalog is unavailable. Rebuild the application.'); return r.json(); }),
    fetch(new URL('../data/source-audit.json', import.meta.url)).then(r => r.json()).catch(() => ({ pages: [] })),
    allDocuments(),
    Promise.all(['story-profiles.json', 'company-story-profiles.json'].map(name => fetch(new URL(`../data/${name}`, import.meta.url)).then(r => r.ok ? r.json() : { profiles: {} }).catch(() => ({ profiles: {} })))).then(files => ({ profiles: Object.assign({}, ...files.map(file => file.profiles)) }))
  ]);
  state.profiles = profiles.profiles || {};
  state.catalog = catalog; state.audit = new Map(audit.pages.map(p => [p.id, p])); state.documents = new Map(documents.map(d => [d.id, d]));
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (draft && draft.updatedAt > (doc(draft.id)?.updatedAt || '')) {
      validateBackup({ kind: 'dsa-visual-lab-backup', schemaVersion: 1, documents: [draft] }, byId, validateInput);
      await persist(draft); localStorage.removeItem(DRAFT_KEY);
    }
  } catch { /* A pending draft is best-effort; normal IndexedDB data remains authoritative. */ }
  for (const category of [...new Set(catalog.map(row => row.category))]) { const option = element('option', '', category); option.value = category; $('category').append(option); }
  $('build-info').textContent = `${packs.length} problems · ${packs.reduce((sum, p) => sum + p.approaches.length, 0)} local algorithms`;
  $('storage-status').textContent = `Device-local · ${getStorageMode()}`;
  bind(); renderList(); const query = new URL(location.href).searchParams, requested = query.get('problem');
  state.companyContext = query.has('company');
  if (query.has('company') && !getPack(requested)) await showCompanies();
  else await chooseProblem(getPack(requested) ? requested : 'two-sum');
  setupOffline();
}

boot().catch(report);
