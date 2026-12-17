import { helperDefinitions, approachHelpers } from './source-index.js';

// Display-only JavaScript source utilities. No displayed source is evaluated.
// Keep the original instrumented runner: it shows the exact validation,
// algorithm and trace calls that produce a lesson, including named helpers.
export function sourceFor(approach) {
  if (typeof approach?.sourceCode === 'string' && approach.sourceCode.trim()) return approach.sourceCode;
  if (typeof approach?.run === 'function') return Function.prototype.toString.call(approach.run);
  return '// Algorithm source is not available in this release.';
}

export function sourceKey(source) {
  let hash = 2166136261;
  for (const char of String(source)) { hash ^= char.codePointAt(0); hash = Math.imul(hash, 16777619) >>> 0; }
  return `${String(source).length}:${hash.toString(16)}`;
}

/** Exact bundled helper definitions used by the displayed entry point. */
export function helpersFor(approach) {
  return (approachHelpers[sourceKey(sourceFor(approach))] || []).map(key => helperDefinitions[key]).filter(Boolean);
}

const KEYWORDS = new Set('async await break case catch class const continue debugger default delete do else export extends false finally for from function get if import in instanceof let new null of return set static super switch this throw true try typeof undefined var void while with yield'.split(' '));
const REGEX_PREFIX = new Set(['(', '[', '{', ',', ';', ':', '=', '==', '===', '!=', '!==', '!', '?', '&&', '||', '??', '=>', '+', '-', '*', '%', '**', '~', '&', '|', '^', '<', '>', '<=', '>=', 'return', 'case', 'throw', 'yield', 'await', 'typeof', 'void', 'delete', 'in', 'of']);
const OPERATORS = ['>>>=', '===', '!==', '>>>', '**=', '&&=', '||=', '??=', '<<=', '>>=', '=>', '==', '!=', '<=', '>=', '++', '--', '+=', '-=', '*=', '/=', '%=', '&&', '||', '??', '?.', '**', '<<', '>>', '&=', '|=', '^=', '...'];

/**
 * A small display lexer rather than a JavaScript parser. String, comment,
 * template and regexp literals remain byte-for-byte intact; formatting only
 * changes whitespace between significant tokens.
 */
export function tokenizeSource(source) {
  source = String(source);
  let index = 0;
  const tokens = [];

  function quoted(quote) {
    const start = index++;
    while (index < source.length) {
      const char = source[index++];
      if (char === '\\') index++;
      else if (char === quote) break;
    }
    return source.slice(start, index);
  }

  function template() {
    const start = index++;
    while (index < source.length) {
      const char = source[index++];
      if (char === '\\') { index++; continue; }
      if (char === '`') break;
      if (char === '$' && source[index] === '{') {
        index++;
        let depth = 1, previous = null;
        while (index < source.length && depth) {
          if (/\s/.test(source[index])) { index++; continue; }
          const token = next(previous);
          if (token.value === '{') depth++;
          else if (token.value === '}') depth--;
          if (token.type !== 'comment') previous = token;
        }
      }
    }
    return source.slice(start, index);
  }

  function regex() {
    const start = index++;
    let inClass = false;
    while (index < source.length) {
      const char = source[index++];
      if (char === '\\') { index++; continue; }
      if (char === '[') inClass = true;
      else if (char === ']') inClass = false;
      else if (char === '/' && !inClass) break;
    }
    while (/[a-z]/i.test(source[index] || '') && index < source.length) index++;
    return source.slice(start, index);
  }

  function next(previous) {
    const start = index, char = source[index];
    if (char === '"' || char === "'") return { type: 'string', value: quoted(char) };
    if (char === '`') return { type: 'template', value: template() };
    if (source.startsWith('//', index)) {
      index += 2; while (index < source.length && !/[\r\n]/.test(source[index])) index++;
      return { type: 'comment', value: source.slice(start, index) };
    }
    if (source.startsWith('/*', index)) {
      index += 2; const end = source.indexOf('*/', index); index = end < 0 ? source.length : end + 2;
      return { type: 'comment', value: source.slice(start, index) };
    }
    if (char === '/' && (!previous || REGEX_PREFIX.has(previous.value))) return { type: 'regex', value: regex() };
    if (/[\p{ID_Start}_$]/u.test(char)) {
      index++; while (index < source.length && /[\p{ID_Continue}$]/u.test(source[index])) index++;
      const value = source.slice(start, index); return { type: KEYWORDS.has(value) ? 'keyword' : 'identifier', value };
    }
    if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(source[index + 1] || ''))) {
      const match = source.slice(index).match(/^(?:0[xX][\da-fA-F_]+n?|0[bB][01_]+n?|0[oO][0-7_]+n?|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?n?)/);
      if (match) { index += match[0].length; return { type: 'number', value: match[0] }; }
    }
    const operator = OPERATORS.find(candidate => source.startsWith(candidate, index));
    if (operator) { index += operator.length; return { type: 'operator', value: operator }; }
    index++;
    return { type: '{}()[];,.:'.includes(char) ? 'punctuation' : 'operator', value: char };
  }

  while (index < source.length) {
    if (/\s/.test(source[index])) { index++; continue; }
    const previous = tokens.findLast(token => token.type !== 'comment');
    const start = index, token = next(previous);
    tokens.push({ ...token, start, end: index });
  }
  return tokens;
}

const WORD_TYPES = new Set(['keyword', 'identifier', 'number', 'string', 'template', 'regex']);
const CONTROL = new Set(['if', 'for', 'while', 'switch', 'catch', 'with']);
const BLOCK_BEFORE = new Set([')', '=>', 'else', 'try', 'finally', 'do']);
const UNARY = new Set(['!', '~', '...', '++', '--']);
const TIGHT_AFTER_BLOCK = new Set([';', ',', ')', ']', '.', '?.', '(', ':']);

/** Format the source without renaming variables, hiding trace calls or rewriting its algorithm. */
export function formatSource(source, { indent = '  ', maxWidth = 110 } = {}) {
  const tokens = tokenizeSource(source);
  const lines = [], stack = [], forParens = [];
  let line = '', depth = 0, parens = 0;
  const begin = () => { if (!line) line = indent.repeat(Math.max(0, depth)); };
  const trim = () => { line = line.trimEnd(); };
  const write = value => { begin(); line += value; };
  const space = () => { if (line && !/\s$/.test(line)) line += ' '; };
  const newline = () => { trim(); if (line.trim()) lines.push(line); line = ''; };
  const previous = index => tokens[index - 1];

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index], value = token.value;
    const before = previous(index), after = tokens[index + 1];
    const prev = before?.value, following = after?.value;
    if (token.type === 'comment') {
      if (line.trim()) space();
      write(value);
      if (value.startsWith('//') || value.includes('\n')) newline();
      else space();
      continue;
    }
    if (value === '{') {
      // Arrow/function/control bodies use blocks; literals and parameter
      // destructuring stay compact. Both preserve the original token stream.
      const block = BLOCK_BEFORE.has(prev) || (prev && before.type === 'identifier' && tokens.slice(Math.max(0, index - 3), index).some(t => t.value === 'class'));
      if (prev && !['(', '[', '.', '?.'].includes(prev)) space();
      write('{'); stack.push({ kind: block ? 'block' : 'object' });
      if (following !== '}') {
        if (block) { depth++; newline(); }
        else space();
      }
      continue;
    }
    if (value === '}') {
      const context = stack.pop();
      if (context?.kind === 'block' && prev !== '{') { depth--; newline(); }
      else if (prev !== '{') { trim(); space(); }
      write('}');
      if (context?.kind === 'block') {
        if (['else', 'catch', 'finally', 'while'].includes(following)) space();
        else if (following && !TIGHT_AFTER_BLOCK.has(following)) newline();
      }
      continue;
    }
    if (value === '(') {
      if (CONTROL.has(prev) || prev === 'function') space();
      else if (prev === 'return' || prev === 'throw' || prev === 'yield' || prev === 'await') space();
      write('('); parens++;
      if (prev === 'for') forParens.push({ depth: parens, blocks: stack.length });
      continue;
    }
    if (value === ')') { trim(); write(')'); if (forParens.at(-1)?.depth === parens) forParens.pop(); parens--; continue; }
    if (value === '[') {
      if (prev && (WORD_TYPES.has(before.type) && ['return', 'throw', 'yield', 'of', 'in', 'const', 'let', 'var'].includes(prev))) space();
      write('['); continue;
    }
    if (value === ']') { trim(); write(']'); continue; }
    if (value === ';') {
      trim(); write(';');
      const header = forParens.at(-1);
      if (header?.depth === parens && header.blocks === stack.length) space(); else newline();
      continue;
    }
    if (value === ',') {
      trim(); write(',');
      if (line.length > maxWidth) newline(); else space();
      continue;
    }
    if (value === '.' || value === '?.') { trim(); if (value === '.' && before?.type === 'number' && !/[.eExXbBoOn]/.test(prev)) space(); write(value); continue; }
    if (value === ':') { trim(); write(':'); space(); continue; }
    if (UNARY.has(value)) {
      if (value === '...' && prev && !['(', '[', ',', '{', '='].includes(prev)) space();
      write(value); continue;
    }
    if (token.type === 'operator') { space(); write(value); space(); continue; }
    if (before && (WORD_TYPES.has(before.type) || [')', ']'].includes(prev) || (prev === '}' && line.trim()))) space();
    write(value);
  }
  newline();
  return lines.join('\n');
}

/** Keep the displayed implementation honest about its environment. */
export const SOURCE_NOTE = 'Actual instrumented JavaScript used by this lesson. Validation and trace helpers are bundled in the project; this function is shown for reading, not executed from the code panel. Pseudocode line highlighting follows the teaching steps rather than JavaScript source lines.';
