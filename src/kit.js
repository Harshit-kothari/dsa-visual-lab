export const clone = value => structuredClone(value);
export const assert = (condition, message) => { if (!condition) throw new Error(message); };
export const range = n => Array.from({ length: n }, (_, i) => i);
export const numeric = (values, max = 80) => {
  assert(Array.isArray(values) && values.length <= max && values.every(Number.isFinite), `Use an array of at most ${max} finite numbers.`);
  return [...values];
};
export function grid(value, max = 12) {
  assert(Array.isArray(value) && value.length <= max && value.every(row => Array.isArray(row) && row.length <= max && row.length === (value[0]?.length ?? 0)), `Use a rectangular matrix with at most ${max} rows and columns.`);
  return clone(value);
}
