import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { root } from './assets.mjs';
import { packs } from '../src/registry.js';
const core = JSON.parse(await readFile(path.join(root, 'data/catalog.json'), 'utf8'));
const byId = new Map(core.map(row => [row.id, row]));
const rows = packs.map(pack => byId.get(pack.id) || {
  id: pack.id, title: pack.title, difficulty: pack.difficulty, category: pack.category,
  sourceQuestion: pack.sourceQuestion || `https://leetcode.com/problems/${pack.id}/`
});
await writeFile(path.join(root, 'data/playable-catalog.json'), JSON.stringify(rows, null, 2) + '\n');
