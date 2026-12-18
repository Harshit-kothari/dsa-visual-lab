/**
 * Small, dependency-free motion layer for algorithm actors.
 *
 * Give visual actors stable data-motion-key values, then wrap a synchronous DOM
 * update in animateUpdate(root, update). Keys describe identity, not appearance:
 *   array:nums:item:original-3   pointer:nums:left   graph:node:7
 *   graph:edge:7->9            matrix:dp:2:4
 * A value+occurrence key is a useful fallback for sorting when original IDs are
 * unavailable. Index keys are appropriate for fixed DP cells, not moving items.
 *
 * Optional attributes:
 *   data-motion-role="cell|pointer|window|node|edge|value"
 *   data-motion-value="the value whose change should be emphasized"
 *
 * The updater may replace DOM children: the new keyed actor still travels from
 * its previous visible location. Keeping DOM nodes is preferable when practical.
 * This layer never changes the algorithm state or manufactures intermediate
 * execution frames. Interpolated positions are presentation only.
 */

export const MOTION_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const MOTION_SELECTOR = '[data-motion-key]';
const activeRoots = new WeakMap();
const numericAttributes = ['x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r'];
const svgNamespace = 'http://www.w3.org/2000/svg';

export function prefersReducedMotion(view = globalThis.window) {
  try { return Boolean(view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches); }
  catch { return false; }
}

export function motionDuration(role = 'cell', options = {}) {
  if (options.reducedMotion === true || options.enabled === false) return 0;
  const defaults = { pointer: 440, window: 440, node: 400, edge: 400, cell: 340, value: 260 };
  const requested = Number.isFinite(options.duration) ? options.duration : defaults[role] || 340;
  // Leave a settling interval before automatic playback advances again.
  const limit = Number.isFinite(options.interval) ? Math.max(0, options.interval * 0.76) : 480;
  return Math.max(0, Math.min(requested, limit, 1200));
}

function numberAttributes(node) {
  const result = {};
  if (node.namespaceURI !== svgNamespace || typeof node.getAttribute !== 'function') return result;
  for (const name of numericAttributes) {
    const raw = node.getAttribute(name);
    if (raw !== null && raw !== undefined && raw !== '' && Number.isFinite(Number(raw))) result[name] = Number(raw);
  }
  return result;
}

function bounds(node) {
  const box = node.getBoundingClientRect();
  const left = box.left ?? box.x, top = box.top ?? box.y;
  if (![left, top, box.width, box.height].every(Number.isFinite)) return null;
  if (box.width === 0 && box.height === 0) return null;
  return { left, top, width: box.width, height: box.height };
}

/** Convert a screen-space displacement, not a position, to SVG user units. */
function svgDisplacement(node, x, y) {
  if (node.namespaceURI !== svgNamespace || typeof node.getScreenCTM !== 'function') return { x, y };
  try {
    const matrix = node.getScreenCTM();
    if (!matrix) return { x, y };
    const { a, b, c, d } = matrix, determinant = a * d - b * c;
    if (![a, b, c, d, determinant].every(Number.isFinite) || Math.abs(determinant) < 1e-12) return { x: 0, y: 0 };
    // The inverse linear matrix handles viewBox scale, rotation and skew.
    // e/f are deliberately absent: translating a vector would move it twice.
    const local = { x: (d * x - c * y) / determinant, y: (a * y - b * x) / determinant };
    return Number.isFinite(local.x) && Number.isFinite(local.y) ? local : { x: 0, y: 0 };
  } catch { return { x, y }; }
}

/** Capture visible positions before changing the DOM. Duplicate keys are ignored. */
export function captureMotion(root, options = {}) {
  const result = new Map();
  const duplicateKeys = new Set();
  for (const node of root.querySelectorAll(options.selector || MOTION_SELECTOR)) {
    const key = node.dataset?.motionKey ?? node.getAttribute?.('data-motion-key');
    if (!key || duplicateKeys.has(key)) continue;
    if (result.has(key)) { result.delete(key); duplicateKeys.add(key); continue; }
    const rect = bounds(node);
    if (!rect) continue;
    const parent = node.parentElement?.closest?.(options.selector || MOTION_SELECTOR);
    result.set(key, {
      node,
      rect,
      role: node.dataset?.motionRole || 'cell',
      value: String(node.dataset?.motionValue ?? node.textContent ?? '').slice(0, 500),
      attributes: numberAttributes(node),
      tag: node.tagName?.toLowerCase() || '',
      parentKey: parent && root.contains(parent) ? parent.dataset?.motionKey : null
    });
  }
  // Useful to diagnostics without logging or throwing during a teaching run.
  result.duplicateKeys = duplicateKeys;
  return result;
}

/** Cubic-bezier(.22,1,.36,1), shared with the Web Animations transforms. */
export function easedProgress(progress) {
  const p = Math.max(0, Math.min(1, progress));
  if (p === 0 || p === 1) return p;
  let low = 0, high = 1, t = p;
  for (let i = 0; i < 14; i++) {
    t = (low + high) / 2;
    const inverse = 1 - t;
    const x = 3 * inverse * inverse * t * 0.22 + 3 * inverse * t * t * 0.36 + t * t * t;
    if (x < p) low = t; else high = t;
  }
  return 1 - Math.pow(1 - t, 3);
}

function completed() { return { cancel() {}, finished: Promise.resolve(), kind: 'none' }; }

/**
 * Interpolate numeric SVG geometry so edges remain attached to moving nodes.
 * The final attributes are restored even when playback is interrupted.
 */
export function tweenAttributes(node, before, after, options = {}) {
  const duration = motionDuration(options.role || 'node', options);
  const view = node.ownerDocument?.defaultView || globalThis.window;
  const names = Object.keys(after).filter(name => numericAttributes.includes(name) && Number.isFinite(before[name]) && Number.isFinite(after[name]) && before[name] !== after[name]);
  const finish = () => { for (const name of names) node.setAttribute(name, String(after[name])); };
  if (!names.length || !duration || !view?.requestAnimationFrame || (options.reducedMotion ?? prefersReducedMotion(view))) { finish(); return completed(); }
  let frame = null, start = null, settled = false, resolveFinished;
  const finished = new Promise(resolve => { resolveFinished = resolve; });
  const settle = () => { if (settled) return; settled = true; finish(); resolveFinished(); };
  for (const name of names) node.setAttribute(name, String(before[name]));
  function tick(now) {
    if (settled) return;
    start ??= now;
    const progress = Math.min(1, Math.max(0, (now - start) / duration));
    const eased = easedProgress(progress);
    for (const name of names) node.setAttribute(name, String(before[name] + (after[name] - before[name]) * eased));
    if (progress < 1) frame = view.requestAnimationFrame(tick);
    else settle();
  }
  frame = view.requestAnimationFrame(tick);
  return { kind: 'geometry', finished, cancel() { if (frame !== null) view.cancelAnimationFrame(frame); settle(); } };
}

function webAnimation(node, frames, timing) {
  if (typeof node.animate !== 'function') return completed();
  try {
    const animation = node.animate(frames, { ...timing, fill: 'none' });
    return { kind: 'web-animation', animation, finished: animation.finished.catch(() => {}), cancel() { animation.cancel(); } };
  } catch { return completed(); }
}

function drawEdge(node, duration, easing) {
  if (typeof node.getTotalLength !== 'function') return null;
  let length;
  try { length = node.getTotalLength(); } catch { return null; }
  if (!Number.isFinite(length) || length < 1) return null;
  return webAnimation(node, [
    { strokeDasharray: `${length} ${length}`, strokeDashoffset: length, opacity: 0.25 },
    { strokeDasharray: `${length} ${length}`, strokeDashoffset: 0, opacity: 1 }
  ], { duration, easing });
}

/** Stop only animations owned by this module; leave CSS and other UI motion alone. */
export function cancelMotion(root) {
  const jobs = activeRoots.get(root);
  if (!jobs) return;
  activeRoots.delete(root);
  for (const job of jobs) job.cancel();
}

/** Play from captured positions after a synchronous layout/render update. */
export function playMotion(root, before, options = {}) {
  cancelMotion(root);
  const after = captureMotion(root, options);
  const view = root.ownerDocument?.defaultView || globalThis.window;
  const reducedMotion = options.reducedMotion ?? prefersReducedMotion(view);
  const jobs = new Set();
  if (reducedMotion || options.enabled === false) return { ...completed(), jobs: [], matched: 0, entered: 0 };
  const easing = options.easing || MOTION_EASING;
  const deltas = new Map();
  for (const [key, current] of after) {
    const old = before?.get(key);
    if (old) deltas.set(key, { x: old.rect.left - current.rect.left, y: old.rect.top - current.rect.top });
  }
  let matched = 0, entered = 0, actors = 0;
  // Pointers and topology are more important than decorative/value emphasis.
  const priority = { pointer: 0, window: 0, node: 1, edge: 2, cell: 3, value: 4 };
  const records = [...after].sort((a, b) => (priority[a[1].role] ?? 3) - (priority[b[1].role] ?? 3));
  for (const [key, current] of records) {
    if (actors++ >= (options.maxActors ?? 220)) break;
    const old = before?.get(key), duration = motionDuration(current.role, options);
    if (!duration) continue;
    const add = job => { if (job && job.kind !== 'none') jobs.add(job); };
    if (!old) {
      entered++;
      if (current.role === 'edge') {
        const draw = drawEdge(current.node, duration, easing);
        if (draw) { add(draw); continue; }
      }
      const enterTransform = current.role === 'pointer' ? 'translateY(-5px)' : current.node.namespaceURI === svgNamespace ? 'translateY(5px)' : 'translateY(7px) scale(0.97)';
      add(webAnimation(current.node, [
        { opacity: 0, transform: enterTransform },
        { opacity: 1, transform: 'none' }
      ], { duration: Math.min(duration, 260), easing }));
      continue;
    }
    matched++;
    let geometry = false;
    if (current.node.namespaceURI === svgNamespace && current.tag === old.tag) {
      const changed = Object.keys(current.attributes).some(name => old.attributes[name] !== undefined && old.attributes[name] !== current.attributes[name]);
      if (changed) { add(tweenAttributes(current.node, old.attributes, current.attributes, { ...options, duration, role: current.role, reducedMotion })); geometry = true; }
    }
    const delta = deltas.get(key) || { x: 0, y: 0 };
    const parentDelta = current.parentKey ? deltas.get(current.parentKey) : null;
    // Remove the ancestor's screen movement before converting the child's
    // remaining displacement; nested SVG groups may have their own scale.
    const screenX = delta.x - (parentDelta?.x || 0), screenY = delta.y - (parentDelta?.y || 0);
    const moving = Math.abs(screenX) > 0.25 || Math.abs(screenY) > 0.25;
    const displacement = !geometry && moving ? svgDisplacement(current.node, screenX, screenY) : { x: screenX, y: screenY };
    const dx = displacement.x, dy = displacement.y;
    const changedValue = old.value !== current.value;
    // An absolute window highlight must expand as its endpoints move. Scaling
    // would distort its border/corners, so interpolate its actual box dimensions.
    if (current.role === 'window' && current.node.namespaceURI !== svgNamespace && (Math.abs(old.rect.width - current.rect.width) > 0.25 || Math.abs(old.rect.height - current.rect.height) > 0.25)) {
      add(webAnimation(current.node, [
        { transform: `translate(${dx}px, ${dy}px)`, width: `${old.rect.width}px`, height: `${old.rect.height}px` },
        { transform: 'none', width: `${current.rect.width}px`, height: `${current.rect.height}px` }
      ], { duration, easing }));
      continue;
    }
    if (!geometry && moving && (Math.abs(dx) > 1e-9 || Math.abs(dy) > 1e-9)) {
      add(webAnimation(current.node, [
        { transform: `translate(${dx}px, ${dy}px)`, opacity: changedValue ? 0.65 : 1 },
        { transform: 'none', opacity: 1 }
      ], { duration, easing }));
    } else if (changedValue && current.role !== 'edge') {
      add(webAnimation(current.node, [{ opacity: 0.4 }, { opacity: 1 }], { duration: Math.min(duration, 240), easing }));
    }
  }
  activeRoots.set(root, jobs);
  const finished = Promise.all([...jobs].map(job => job.finished)).then(() => {
    if (activeRoots.get(root) === jobs) activeRoots.delete(root);
  });
  return { jobs: [...jobs], matched, entered, finished, cancel: () => cancelMotion(root) };
}

/** Preferred API: measure the old visible state, update once, then animate actors. */
export function animateUpdate(root, update, options = {}) {
  if (options.enabled === false || options.reducedMotion === true || prefersReducedMotion(root.ownerDocument?.defaultView)) {
    cancelMotion(root);
    const value = update();
    return { value, jobs: [], matched: 0, entered: 0, finished: Promise.resolve(), cancel: () => cancelMotion(root) };
  }
  const before = captureMotion(root, options);
  cancelMotion(root);
  const value = update();
  return { ...playMotion(root, before, options), value };
}
