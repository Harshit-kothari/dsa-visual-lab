// Generate display-only helper source data without evaluating any source text.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packs } from '../src/registry.js';
import { sourceFor, sourceKey, tokenizeSource } from '../src/code.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const directory = path.join(root, 'src/packs');
const modules = new Map();
for (const name of (await readdir(directory)).filter(name => name.endsWith('.js')).sort()) {
  const filename = `src/packs/${name}`;
  modules.set(filename, { source: await readFile(path.join(root, filename), 'utf8'), declarations: new Map(), imports: new Map() });
}
modules.set('src/kit.js', { source: await readFile(path.join(root, 'src/kit.js'), 'utf8'), declarations: new Map(), imports: new Map() });

function endPair(tokens, start, open, close) {
  let depth = 0;
  for (let index = start; index < tokens.length; index++) {
    if (tokens[index].value === open) depth++;
    else if (tokens[index].value === close && --depth === 0) return index;
  }
  throw new Error(`Unclosed source ${open}`);
}

for (const [filename, module] of modules) {
  for (const match of module.source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(filename), match[2]));
    for (const binding of match[1].split(',')) {
      const [original, alias] = binding.trim().split(/\s+as\s+/);
      if (original) module.imports.set(alias || original, { filename: target, name: original });
    }
  }
  const tokens = tokenizeSource(module.source);
  const bracePairs = new Map(), scopes = [], braces = [];
  for (let index = 0; index < tokens.length; index++) {
    scopes[index] = braces.at(-1);
    if (tokens[index].value === '{') braces.push(index);
    else if (tokens[index].value === '}') bracePairs.set(braces.pop(), index);
  }
  function declare(name, start, end) {
    const owner = scopes[start], scopeStart = owner === undefined ? 0 : tokens[owner].start;
    const scopeEnd = owner === undefined ? module.source.length : tokens[bracePairs.get(owner)].end;
    const declaration = { source: module.source.slice(tokens[start].start, tokens[end].end), sourceStart: tokens[start].start, scopeStart, scopeEnd };
    if (!module.declarations.has(name)) module.declarations.set(name, []);
    module.declarations.get(name).push(declaration);
  }
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.value === 'function') {
      let nameAt = index + 1;
      if (tokens[nameAt]?.value === '*') nameAt++;
      const name = tokens[nameAt]?.value;
      const opening = tokens.findIndex((t, n) => n > nameAt && t.value === '(');
      if (name && opening >= 0) {
        const paramsEnd = endPair(tokens, opening, '(', ')');
        const body = paramsEnd + 1;
        if (tokens[body]?.value === '{') {
          const end = endPair(tokens, body, '{', '}');
          declare(name, index, end);
        }
      }
    }
    if (token.value === 'class' && tokens[index + 1]?.type === 'identifier') {
      const name = tokens[index + 1].value;
      const opening = tokens.findIndex((t, n) => n > index && t.value === '{');
      const end = endPair(tokens, opening, '{', '}');
      declare(name, index, end);
    }
    if (['const', 'let', 'var'].includes(token.value) && tokens[index + 1]?.type === 'identifier') {
      let arrow = false;
      const expression = index + 3;
      if (tokens[expression]?.value === '(') arrow = tokens[endPair(tokens, expression, '(', ')') + 1]?.value === '=>';
      else arrow = tokens[expression]?.value === 'function' || tokens[expression + 1]?.value === '=>';
      if (scopes[index] !== undefined && !arrow) continue;
      let brace = 0, bracket = 0, paren = 0, end = index + 1;
      for (; end < tokens.length; end++) {
        const value = tokens[end].value;
        if (value === '{') brace++; else if (value === '}') brace--;
        else if (value === '[') bracket++; else if (value === ']') bracket--;
        else if (value === '(') paren++; else if (value === ')') paren--;
        if (value === ';' && !brace && !bracket && !paren) break;
      }
      if (end < tokens.length) {
        declare(tokens[index + 1].value, index, end);
      }
    }
  }
}

const helperDefinitions = {}, approachHelpers = {}, hashes = new Map();

function resolve(filename, name, position, seen = new Set()) {
  const key = `${filename}:${name}`;
  if (seen.has(key)) return null;
  seen.add(key);
  const module = modules.get(filename);
  if (!module) return null;
  const visible = (module.declarations.get(name) || []).filter(declaration => position >= declaration.scopeStart && position <= declaration.scopeEnd).sort((a, b) => (a.scopeEnd - a.scopeStart) - (b.scopeEnd - b.scopeStart))[0];
  if (visible) return { key: `${key}:${visible.sourceStart}`, name, module: filename, ...visible };
  const binding = module.imports.get(name);
  return binding ? resolve(binding.filename, binding.name, 0, seen) : null;
}

function references(source, filename, position, output, visiting = new Set()) {
  const tokens = tokenizeSource(source);
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type !== 'identifier' || ['.', '?.'].includes(tokens[index - 1]?.value)) continue;
    const definition = resolve(filename, token.value, position);
    if (!definition || visiting.has(definition.key)) continue;
    visiting.add(definition.key);
    helperDefinitions[definition.key] = { name: definition.name, module: definition.module, source: definition.source };
    output.push(definition.key);
    references(definition.source, definition.module, definition.sourceStart, output, visiting);
  }
}

let unresolved = 0;
for (const pack of packs) for (const approach of pack.approaches) {
  const source = sourceFor(approach), key = sourceKey(source);
  if (hashes.has(key) && hashes.get(key) !== source) throw new Error('Display source key collision.');
  hashes.set(key, source);
  const candidates = [...modules].filter(([, module]) => module.source.includes(source));
  const relevant = candidates.find(([, module]) => module.source.includes(`'${pack.id}'`) || module.source.includes(`"${pack.id}"`)) || candidates[0];
  const helpers = [];
  if (relevant) references(source, relevant[0], relevant[1].source.indexOf(source), helpers);
  else unresolved++;
  approachHelpers[key] = [...new Set(helpers)];
}

const generated = `// Generated by scripts/generate_sources.mjs. Static, display-only source data.\nexport const helperDefinitions = ${JSON.stringify(helperDefinitions, null, 2)};\nexport const approachHelpers = ${JSON.stringify(approachHelpers, null, 2)};\n`;
await writeFile(path.join(root, 'src/source-index.js'), generated);
console.log(`Indexed ${Object.keys(helperDefinitions).length} bundled helper definitions for ${hashes.size} runner sources (${unresolved} sources without a matching module).`);
