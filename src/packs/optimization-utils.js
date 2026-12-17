export function requireValue(condition, message) { if (!condition) throw new Error(message); }
export function number(value, name, min = -1000000, max = 1000000) {
  requireValue(Number.isFinite(value) && value >= min && value <= max, `${name} must be a finite number from ${min} to ${max}.`);
  return value;
}
export function integer(value, name, min = 0, max = 200) {
  number(value, name, min, max); requireValue(Number.isInteger(value), `${name} must be an integer.`); return value;
}
export function list(value, name, {max = 60, min = 0, low = -1000000, high = 1000000, integers = true} = {}) {
  requireValue(Array.isArray(value) && value.length >= min && value.length <= max, `${name} must be an array with ${min}–${max} items.`);
  value.forEach((n, i) => { number(n, `${name}[${i}]`, low, high); if (integers) requireValue(Number.isInteger(n), `${name} must contain integers.`); });
  return value.slice();
}
export function text(value, name, max = 40) { requireValue(typeof value === 'string' && value.length <= max, `${name} must be a string of at most ${max} characters.`); return value; }
export function grid(value, name = 'matrix', {square = false, max = 12, low = -10000, high = 10000} = {}) {
  requireValue(Array.isArray(value) && value.length <= max && value.every(Array.isArray), `${name} must be a matrix of at most ${max} rows.`);
  const width = value[0]?.length || 0;
  requireValue(width <= max && value.every(row => row.length === width), `${name} must be rectangular, with at most ${max} columns.`);
  requireValue(!square || value.length === width, `${name} must be square.`);
  return value.map(row => list(row, name, {max, low, high}));
}
export function frame(emit, message, vars = {}, arrays = {}, matrix, line = 1) {
  vars={...vars};
  if(matrix!==undefined){
    for(const [r,c] of [['row','column'],['r','c'],['i','j'],['left','right'],['leftBoundary','rightBoundary'],['usedS1','usedS2'],['sourcePrefix','targetPrefix'],['stringIndex','patternIndex']]){
      if(Number.isInteger(vars[r])&&Number.isInteger(vars[c])&&vars[r]>=0&&vars[r]<matrix.length&&vars[c]>=0&&vars[c]<(matrix[vars[r]]?.length||0)){vars.row=vars[r];vars.column=vars[c];break;}
    }
  }
  const pointers={};
  const primary=new Set(['nums','houses','cost','characters','digits','prices','tokens','hand','meetings','intervals','sorted','ordered']);
  const tables=new Set(['ways','dp','minimum','reachable','minimumJumps','lengths','counts','endingBest','pathCounts','lcsRow','editRow','matchingRow']);
  for(const [label,values]of Object.entries(arrays)){
    const at={};
    if(primary.has(label)){
      const i=vars.index??vars.i??vars.position??vars.day??vars.house??vars.station;
      if(Number.isInteger(i))at.current=i;
      if(Number.isInteger(vars.left))at.left=vars.left;
      if(Number.isInteger(vars.right))at.right=vars.right;
    }else if(tables.has(label)){
      const i=vars.amount??vars.position??vars.i??vars.index??vars.column??vars.end;
      if(Number.isInteger(i))at.current=i;
    }else if(label==='prefixBest'&&Number.isInteger(vars.house))at.prefix=vars.house+1;
    else if(['text1','word1','source','s1','first'].includes(label)){
      const i=vars.i??vars.sourceIndex??vars.text1Index??vars.sourcePrefix-1;
      if(Number.isInteger(i))at.current=i;
    }else if(['text2','word2','target','s2','second'].includes(label)){
      const i=vars.j??vars.targetIndex??vars.targetPrefix-1;
      if(Number.isInteger(i))at.current=i;
    }
    if(Object.keys(at).length&&Array.isArray(values))pointers[label]=at;
  }
  emit({line, message, vars, arrays, pointers, ...(matrix === undefined ? {} : {matrix})});
}
export function approach(id, name, time, space, idea, steps, run) { return {id, name, time, space, idea, steps: steps.split('|'), sourceCode:Function.prototype.toString.call(run), run}; }
export function pack(id, summary, input, approaches, tests, questions) {
  return {id, summary, input, approaches, tests, questions: questions.map(([question, answer]) => ({question, answer}))};
}
export function positiveCoins(value) {
  const coins = list(value, 'coins', {max: 20, min: 0, low: 1, high: 300});
  requireValue(new Set(coins).size === coins.length, 'Use distinct coin denominations.'); return coins;
}
export function intervals(value, name = 'intervals') {
  requireValue(Array.isArray(value) && value.length <= 40, `${name} must have at most 40 intervals.`);
  return value.map(pair => { requireValue(Array.isArray(pair) && pair.length === 2, 'Each interval needs exactly two endpoints.'); const [s,e]=list(pair,name,{max:2,min:2}); requireValue(s<=e,'Each interval start must be at most its end.'); return [s,e]; });
}
