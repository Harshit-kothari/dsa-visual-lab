// Original, deterministic teaching runners. No dynamic code evaluation.
export function assert(ok, message) { if (!ok) throw new Error(message); }
export function nums(value, name = 'nums', max = 40) {
  assert(Array.isArray(value) && value.length <= max && value.every(x => Number.isSafeInteger(x) && Math.abs(x) <= 1000000), `${name} must be an integer array of at most ${max} values (absolute value ≤ 1,000,000).`);
  return [...value];
}
export function str(value, name = 's', max = 100) { assert(typeof value === 'string' && value.length <= max, `${name} must be a string of at most ${max} UTF-16 characters.`); return value; }
export function integer(value, name, lo, hi) { assert(Number.isSafeInteger(value) && value >= lo && value <= hi, `${name} must be an integer from ${lo} through ${hi}.`); return value; }
export function sorted(a, name = 'nums') { assert(a.every((x,i) => !i || a[i-1] <= x), `${name} must be sorted in nondecreasing order.`); return a; }
export function nonnegative(a, name = 'nums') { assert(a.every(x => x >= 0), `${name} must contain nonnegative values.`); return a; }
export function textArray(value, name = 'strs', max = 24) { assert(Array.isArray(value) && value.length <= max, `${name} must have at most ${max} strings.`); return value.map((s,i) => str(s, `${name}[${i}]`, 40)); }
export function counts(values) { const m = new Map(); for (const x of values) m.set(x, (m.get(x) || 0) + 1); return m; }
export function plain(m) { return Object.fromEntries(m); }
export function frame(emit, line, message, arrays = {}, vars = {}, pointers = {}, extra = {}) { emit({line, message, arrays, vars, pointers, ...extra}); }
export function approach(id, name, time, space, idea, steps, run) {
  return {id,name,time,space,idea,steps,sourceCode:Function.prototype.toString.call(run),run(input, emit = () => {}) {
    frame(emit,0,'Read the custom input.', {}, {input});
    const answer = run(input,emit);
    frame(emit,steps.length-1,'Return the computed answer.', {}, {answer});
    return answer;
  }};
}
export function pack(id, summary, input, approaches, questions, tests) { return {id,summary,input,approaches,questions:questions.map(([question,answer])=>({question,answer})),tests}; }
export const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
export function listGraph(values, next, active = []) { return {directed:true,nodes:values.map((v,i)=>({id:String(i),label:`${i}: ${v}`})),edges:next.flatMap((n,i)=>n == null ? [] : [[String(i),String(n)]]),active:active.filter(x=>x!=null).map(String)}; }

