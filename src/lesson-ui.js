import { changedValues, decisionHistory, growthModel, liveStep, relatedLessons, visitAt } from './learning.js';
import { element as el, pretty } from './render.js';
import { getStatement } from './statements.js';

const $ = id => document.getElementById(id);
const stagesFor = state => state.stages.findIndex(stage => stage.id === state.approach.id);
const short = text => text.split(';')[0];

function drawRoute(host, state) {
  host.replaceChildren();
  state.stages.forEach(({id,label,approach,insight}, i) => {
    const button = el('button','route-stop');
    button.dataset.stage = id;
    button.type = 'button';
    button.title = insight;
    button.setAttribute('aria-pressed',String(id === state.approach.id));
    const legend = el('span','stop-copy');
    legend.append(el('strong','',label), el('small','',short(approach.time)));
    button.append(el('span','stop-number',i+1),legend);
    host.append(button);
  });
}

function renderGrowth(stages) {
  const host = $('growth-chart'), model = growthModel(stages);
  host.replaceChildren();
  const rows = stages.map(({label, approach, insight}, i) => {
    const row = el('article','cost-row');
    const title = el('strong','',label);
    const cost = el('div','cost-pair');
    for (const field of ['time','space']) {
      const term = el('span','');
      term.append(el('small','',field === 'space' ? 'Space' : 'Time'),el('code','',approach[field]));
      cost.append(term);
    }
    const story = el('div','cost-text');
    story.append(title,el('p','',insight));
    row.append(story, cost);
    const bar = el('i',''), value = el('strong','');
    if (model) {
      const scale = el('div','cost-scale'), rail = el('div','cost-rail');
      rail.append(bar);
      scale.append(rail,value);
      row.append(scale);
      row.dataset.stageNumber = i;
    }
    host.append(row);
    return { bar, value };
  });
  if (model) {
    const tools = el('div','scale-tools'), name = el('label',''), amount = el('output','');
    const slider = el('input','');
    slider.type = 'range'; slider.min = '4'; slider.max = '16'; slider.value = '8';
    slider.id = 'growth-size'; name.htmlFor = slider.id;
    name.textContent = 'Input size';
    const update = () => {
      const size = Number(slider.value), values = model.values(size), max = Math.max(...values);
      amount.textContent = 'n = ' + size;
      rows.forEach(({bar,value},i) => {
        const number = values[i];
        bar.style.width = (100*number/max) + '%';
        value.textContent = (number > 99999 ? number.toExponential(1) : String(+number.toFixed(2))) + '×';
      });
    };
    tools.append(name,slider,amount);
    host.prepend(tools);
    host.append(el('p','small-note','Each bar shows how the ' + model.metric +
      ' term grows from n = 4. Each approach starts at 1×. Actual runtimes depend on the input and implementation.'));
    slider.addEventListener('input', update); update();
  } else {
    host.append(el('p','small-note','Compare what each approach needs to visit and store. The same time bound can hide different memory costs.'));
  }
}

export function configureGuide(state) {
  const guide = state.guide;
  $('lesson-intro').hidden = $('deeper').hidden = !guide;
  $('edge-active').hidden = $('coach-next').hidden = true;
  if (!guide) return;
  const statement = getStatement(state.problem.id);
  $('intro-goal').textContent = statement.goal;
  $('intro-return').textContent = statement.output;
  $('pattern-title').textContent = guide.pattern;
  $('pattern-notice').textContent = guide.notice;
  $('pattern-keep').textContent = guide.keep;
  $('edge-title').textContent = guide.edge[1];
  $('pitfall').textContent = guide.pitfall;
  $('edge-lesson').textContent = guide.edge[1] + ' · ' + guide.edge[2];
  $('first-principle').textContent = guide.baseline;
  const connections = $('connections');
  const related = relatedLessons(state.catalog,state.problem.id);
  connections.replaceChildren(el('strong','',related.label));
  for (const row of related.rows) {
    const button = el('button','text-button', row.title + ' ↗');
    button.dataset.related = row.id;
    connections.append(button);
  }
  renderGrowth(state.stages);
}

export function updateGuide(state,teaching) {
  const stage = stagesFor(state);
  $('visual-heading').textContent = stage >= 0 ? (stage + 1) + ' · ' + state.stages[stage].label : teaching.name;
  $('approach-idea').textContent = state.stages[stage]?.insight || teaching.idea;
  if (teaching.sourceAdaptation) $('approach-idea').textContent += ' ' + teaching.sourceAdaptation;
  if (!state.guide) return;
  $('start-lesson').textContent = stage === 0 ? 'Start solving →' : 'Restart from the first idea →';
  drawRoute($('lesson-route'), state);
  drawRoute($('intro-route'), state);
  const next = state.stages[stage+1];
  $('next-idea').textContent = next ? 'Next · ' + next.label : 'Can you explain the pattern?';
  $('next-detail').textContent = next ? next.insight : state.guide.keep;
  $('next-stage').textContent = next ? 'Try this approach →' : 'Practice →';
  $('next-stage').dataset.nextStage = next?.id || '';
}

export function guideInput(state, input) {
  if (!state.guide) return;
  const fields = $('intro-fields');
  fields.replaceChildren();
  for (const {name,description} of getStatement(state.problem.id).input) {
    if (input[name] === undefined) continue;
    const row = el('div','guide-field');
    const code = el('code','',name + ' = ' + pretty(input[name],130));
    code.title = pretty(input[name],2500);
    row.append(code,el('span','',description));
    fields.append(row);
  }
}

export function resetLive() {
  $('logic-phase').textContent = '';
  $('live-values').replaceChildren();
  $('history-bars').replaceChildren();
  $('preview-logic').textContent = '';
  $('preview-caption').textContent = '';
  $('preview-count').textContent = '';
  $('coach-next').hidden = true;
  for (const id of ['preview-play','preview-back','preview-next']) $(id).disabled = true;
  for (const li of $('pseudocode').children) {
    li.classList.remove('active');
    li.removeAttribute('aria-current');
  }
}

export function prepareHistory(state) {
  const steps = state.teaching.steps;
  state.visits = decisionHistory(state.trace.frames,steps);
  const host = $('history-bars');
  host.replaceChildren();
  for (const [i,indices] of state.visits.entries()) {
    const button = el('button','visit-line');
    button.disabled = indices.length === 0;
    button.title = steps[i];
    button.append(el('span','','Line ' + (i+1)),el('i',''),el('strong','','0'));
    host.append(button);
  }
}

export function drawLive(state) {
  const { frames, answer } = state.trace, index = state.step;
  const done = index === frames.length - 1;
  const { active, phase, text } = liveStep(frames,index,state.teaching.steps);
  $('logic-phase').textContent = phase;
  $('pseudocode').dataset.phase = active === -1 ? 'boundary' : 'running';
  const maximum = Math.max(1, ...state.visits.map(v => v.length));
  for (const [i,li] of [...$('pseudocode').children].entries()) {
    li.classList.toggle('active', i === active);
    if (i === active) li.setAttribute('aria-current','step');
    else li.removeAttribute('aria-current');
    const {count,next} = visitAt(state.visits[i],index);
    const button = $('history-bars').children[i];
    button.dataset.seek = next ?? '';
    button.children[1].style.setProperty('--portion', (100*count/maximum) + '%');
    button.children[2].textContent = count;
    button.classList.toggle('active', i === active);
  }
  const chips = $('live-values'); chips.replaceChildren();
  for (const {name,value,previous,changed} of changedValues(frames,index)) {
    const chip = el('span',changed ? 'value-delta changed' : 'value-delta');
    chip.append(el('small','',name));
    if (changed && previous !== undefined) chip.append(el('s','',pretty(previous,18) + ' → '));
    const after = el('b','',pretty(value,24));
    after.dataset.motionKey = 'watch:' + name;
    after.dataset.motionRole = 'value'; after.dataset.motionValue = pretty(value);
    chip.append(after); chips.append(chip);
  }
  if (active < 0) chips.prepend(el('p','logic-boundary',done ? 'Return ' + pretty(answer,80) : text));
  $('coach-next').hidden = !state.guide || !done;
  if (!state.guide) return;
  $('preview-logic').textContent = index === 0 ? 'Before you start' : done ? 'Result · ' + pretty(answer,160) : text;
  $('preview-caption').textContent = index === 0 ? state.profiles[state.problem.id]?.prediction || state.guide.notice :
    done ? state.guide.notice : frames[index].message;
  $('preview-count').textContent = (index+1) + ' / ' + frames.length;
  $('preview-play').disabled = false;
  $('preview-back').disabled = index === 0;
  $('preview-next').disabled = done;
}
