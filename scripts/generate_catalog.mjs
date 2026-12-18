import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { root } from './assets.mjs';
import { packs } from '../src/registry.js';
import { createCompanyIndex } from '../src/company-model.js';
const core = JSON.parse(await readFile(path.join(root, 'data/catalog.json'), 'utf8'));
// Keep company ranking available in the small lesson picker without loading
// the full snapshot on each visit. A company counts once across all windows.
const companies = JSON.parse(await readFile(path.join(root, 'data/company-catalog.json'), 'utf8'));
const counts = new Map(createCompanyIndex(companies).ranked.map(row => [row.id, row.companyCount]));
const byId = new Map(core.map(row => [row.id, row]));
const rows = packs.map(pack => byId.get(pack.id) || {
  id: pack.id, title: pack.title, difficulty: pack.difficulty, category: pack.category,
  sourceQuestion: pack.sourceQuestion || `https://leetcode.com/problems/${pack.id}/`
});
const playable = rows.map(row => ({ ...row, companyCount: counts.get(row.id) || 0 }));
await writeFile(path.join(root, 'data/playable-catalog.json'), JSON.stringify(playable, null, 2) + '\n');
