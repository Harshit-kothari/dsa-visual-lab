import test from 'node:test';
import assert from 'node:assert/strict';
import { animateUpdate, captureMotion, cancelMotion, easedProgress, motionDuration, playMotion, prefersReducedMotion, tweenAttributes } from '../src/motion.js';

const svgNamespace = 'http://www.w3.org/2000/svg';
test('scrubbing and reduced-motion updates skip all geometry measurements', async () => {
  const container = { ownerDocument: { defaultView: null }, querySelectorAll() { throw new Error('Geometry must not be read for an immediate update.'); } };
  for (const options of [{ enabled: false }, { reducedMotion: true }]) {
    let updated = false;
    const result = animateUpdate(container, () => { updated = true; return 7; }, options);
    assert.ok(updated); assert.equal(result.value, 7); assert.deepEqual(result.jobs, []); await result.finished;
  }
});
function actor(key, { x = 0, y = 0, width = 40, height = 40, role = 'cell', value = '1', tag = 'div', attributes = {}, view = null } = {}) {
  const calls = [];
  return {
    dataset: { motionKey: key, motionRole: role, motionValue: value },
    tagName: tag.toUpperCase(), namespaceURI: tag === 'div' ? 'http://www.w3.org/1999/xhtml' : svgNamespace,
    parentElement: null, ownerDocument: { defaultView: view }, calls,
    getBoundingClientRect: () => ({ left: x, top: y, width, height }),
    getAttribute: name => attributes[name] === undefined ? null : String(attributes[name]),
    setAttribute(name, value) { attributes[name] = Number(value); },
    animate(frames, timing) { const call = { frames, timing, cancelled: false }; calls.push(call); return { finished: Promise.resolve(), cancel() { call.cancelled = true; } }; }
  };
}
function root(nodes = [], view = null) {
  return { nodes, ownerDocument: { defaultView: view }, querySelectorAll() { return this.nodes; }, contains(node) { return this.nodes.includes(node); } };
}

test('persistent keyed actors move from their old location across replaced DOM nodes', async () => {
  const initial = actor('array:nums:item:0', { x: 10, y: 20 });
  const container = root([initial]);
  const replacement = actor('array:nums:item:0', { x: 110, y: 20 });
  const result = animateUpdate(container, () => { container.nodes = [replacement]; return 'rendered'; });
  assert.equal(result.value, 'rendered'); assert.equal(result.matched, 1); assert.equal(result.entered, 0);
  assert.equal(replacement.calls[0].frames[0].transform, 'translate(-100px, 0px)');
  assert.equal(replacement.calls[0].frames[1].transform, 'none');
  await result.finished;
});

test('pointer identity moves independently from array item values', () => {
  const container = root([actor('pointer:nums:left', { x: 15, role: 'pointer', value: 'left' })]);
  const next = actor('pointer:nums:left', { x: 75, role: 'pointer', value: 'left' });
  animateUpdate(container, () => { container.nodes = [next]; }, { interval: 300 });
  assert.equal(next.calls[0].frames[0].transform, 'translate(-60px, 0px)');
  assert.equal(next.calls[0].timing.duration, 228);
});

test('a moving window expands smoothly with the same duration as its endpoint pointers', () => {
  const first = actor('window:nums', { x: 80, y: 15, width: 60, height: 50, role: 'window' });
  const next = actor('window:nums', { x: 20, y: 15, width: 180, height: 56, role: 'window' });
  const container = root([first]);
  animateUpdate(container, () => { container.nodes = [next]; }, { interval: 800 });
  assert.deepEqual(next.calls[0].frames, [
    { transform: 'translate(60px, 0px)', width: '60px', height: '50px' },
    { transform: 'none', width: '180px', height: '56px' }
  ]);
  assert.equal(next.calls[0].timing.duration, motionDuration('pointer', { interval: 800 }));
  assert.equal(motionDuration('edge'), motionDuration('node'));
});

test('ambiguous duplicate keys never produce misleading identity matches', () => {
  const container = root([actor('duplicate'), actor('duplicate', { x: 20 }), actor('unique')]);
  const snapshot = captureMotion(container);
  assert.equal(snapshot.has('duplicate'), false); assert.equal(snapshot.has('unique'), true);
  assert.deepEqual([...snapshot.duplicateKeys], ['duplicate']);
});

test('reduced motion updates state immediately without effects', () => {
  const view = { matchMedia: () => ({ matches: true }) };
  const first = actor('a', { x: 0 }), second = actor('a', { x: 100 });
  const container = root([first], view);
  const result = animateUpdate(container, () => { container.nodes = [second]; });
  assert.equal(result.jobs.length, 0); assert.equal(second.calls.length, 0);
  assert.equal(prefersReducedMotion(view), true); assert.equal(motionDuration('node', { reducedMotion: true }), 0);
});

test('new SVG edges draw along their real geometry', () => {
  const edge = actor('edge:1->2', { role: 'edge', tag: 'line' }); edge.getTotalLength = () => 80;
  const container = root([edge]);
  const result = playMotion(container, new Map());
  assert.equal(result.entered, 1); assert.equal(edge.calls[0].frames[0].strokeDashoffset, 80);
  assert.equal(edge.calls[0].frames[1].strokeDashoffset, 0);
});

test('numeric SVG geometry interpolates and cancellation restores the intended endpoint', async () => {
  let nextId = 0; const callbacks = new Map();
  const view = { requestAnimationFrame(callback) { callbacks.set(++nextId, callback); return nextId; }, cancelAnimationFrame(id) { callbacks.delete(id); }, matchMedia: () => ({ matches: false }) };
  const attributes = { cx: 100, cy: 30 }; const node = actor('node:a', { role: 'node', tag: 'circle', attributes, view });
  const job = tweenAttributes(node, { cx: 0, cy: 30 }, { cx: 100, cy: 30 }, { duration: 400 });
  assert.equal(attributes.cx, 0);
  callbacks.get(1)(0); callbacks.get(2)(200);
  assert.ok(attributes.cx > 50 && attributes.cx < 100);
  job.cancel(); assert.equal(attributes.cx, 100); assert.equal(attributes.cy, 30);
  await job.finished;
});

test('nested keyed children subtract parent movement rather than moving twice', () => {
  const parent = actor('parent', { x: 0 }), child = actor('child', { x: 10 });
  child.parentElement = { closest: () => parent };
  const container = root([parent, child]), before = captureMotion(container);
  const parent2 = actor('parent', { x: 100 }), child2 = actor('child', { x: 110 });
  child2.parentElement = { closest: () => parent2 }; container.nodes = [parent2, child2];
  playMotion(container, before);
  assert.equal(parent2.calls.length, 1); assert.equal(child2.calls.length, 0);
});

test('interrupted playback cancels only motion owned by the controller', () => {
  const first = actor('a'), next = actor('a', { x: 20 }), container = root([first]);
  animateUpdate(container, () => { container.nodes = [next]; });
  cancelMotion(container); assert.equal(next.calls[0].cancelled, true);
  cancelMotion(container); // Idempotent.
});

test('easing is bounded, monotone and ends exactly at the intended state', () => {
  const values = Array.from({ length: 101 }, (_, i) => easedProgress(i / 100));
  assert.equal(values[0], 0); assert.equal(values.at(-1), 1);
  assert.ok(values.every((value, i) => value >= 0 && value <= 1 && (!i || value >= values[i - 1])));
  assert.equal(motionDuration('cell', { interval: 100 }), 76);
});
