export const RUNNER_VERSION = 1;
export const MAX_FRAMES = 3000;
export const MAX_INPUT_VALUES = 2000;

export function validateInput(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Enter a JSON object with the fields shown in the example.');
  let count = 0;
  function visit(item, depth) {
    if (++count > MAX_INPUT_VALUES || depth > 35) throw new Error('This input is too large for a step-by-step lesson. Use fewer than 2,000 values.');
    if (typeof item === 'number' && (!Number.isFinite(item) || Math.abs(item) > Number.MAX_SAFE_INTEGER)) throw new Error('Numbers must be finite and within the safe numeric range.');
    if (typeof item === 'string' && item.length > 10000) throw new Error('Keep each string below 10,000 characters.');
    if (item && typeof item === 'object') {
      for (const [key, child] of Object.entries(item)) {
        if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('This object contains a reserved field.');
        visit(child, depth + 1);
      }
    }
  }
  visit(value, 0);
  return value;
}

export function validatePackInput(pack, input) {
  validateInput(input);
  for (const [key, example] of Object.entries(pack.input)) {
    if (!(key in input)) {
      if (pack.optionalFields?.includes(key)) continue;
      throw new Error(`Missing input field: ${key}. Restore the example to see the expected shape.`);
    }
    const actual = input[key];
    if (Array.isArray(example) && !Array.isArray(actual)) throw new Error(`${key} must be an array.`);
    if (example !== null && !Array.isArray(example) && typeof example !== typeof actual) throw new Error(`${key} must be a ${typeof example}.`);
  }
  return input;
}

export function execute(pack, approachId, input, { maxFrames = MAX_FRAMES } = {}) {
  validatePackInput(pack, input);
  const approach = pack.approaches.find(item => item.id === approachId);
  if (!approach || typeof approach.run !== 'function') throw new Error('This approach is not included in this release.');
  const source = structuredClone(input);
  const frames = [];
  let bytes = 0;
  const emit = frame => {
    if (frames.length >= maxFrames) throw new Error(`Trace limit reached (${maxFrames.toLocaleString()} steps). Use a smaller example; this run is incomplete.`);
    const clean = structuredClone(frame);
    if (!Number.isInteger(clean.line) || clean.line < 0 || clean.line >= approach.steps.length) throw new Error('This teaching model emitted an invalid pseudocode line. Please report the approach to its maintainers.');
    clean.message = String(clean.message || 'Inspect the current state.');
    bytes += JSON.stringify(clean).length;
    if (bytes > 12_000_000) throw new Error('The trace needs too much memory. Use a smaller teaching input; this run is incomplete.');
    frames.push(clean);
  };
  emit({ line: 0, message: 'Start with the supplied input.', arrays: Object.fromEntries(Object.entries(source).filter(([, value]) => Array.isArray(value) && !value.some(Array.isArray))), vars: Object.fromEntries(Object.entries(source).filter(([, value]) => !Array.isArray(value))) });
  const answer = approach.run(source, emit);
  const result = structuredClone(answer ?? null);
  emit({ ...(frames.at(-1) || {}), line: approach.steps.length - 1, message: 'Finished. Compare the result with the original goal.', result });
  return { schemaVersion: 1, runnerVersion: RUNNER_VERSION, problemId: pack.id, approachId, input: structuredClone(input), answer: result, frames };
}

export function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}

export function runKey(problemId, approachId, input) {
  return `${RUNNER_VERSION}:${problemId}:${approachId}:${stableStringify(input)}`;
}
