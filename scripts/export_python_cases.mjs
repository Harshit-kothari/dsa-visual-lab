import { mkdir, writeFile } from 'node:fs/promises';
import { packs as foundations } from '../src/packs/foundations.js';
import { packs as structures } from '../src/packs/structures.js';
import { packs as optimization } from '../src/packs/optimization.js';
import { packs as company } from '../src/packs/company-priority.js';
import { packs as company_next } from '../src/packs/company-next.js';
import { execute } from '../src/trace.js';
const groups = { foundations, structures, optimization, company, company_next };
await mkdir(new URL('../python/', import.meta.url), { recursive: true });
for (const [group, packs] of Object.entries(groups)) {
  const rows = packs.map(pack => ({ id: pack.id, approaches: pack.approaches.map(approach => ({ id: approach.id, name: approach.name, time: approach.time, space: approach.space, cases: [pack.input, ...pack.tests.map(test => test.input)].map(input => ({ input, output: execute(pack, approach.id, input).answer })) })) }));
  await writeFile(new URL(`../python/cases-${group}.json`, import.meta.url), JSON.stringify(rows, null, 2) + '\n');
  console.log(`${group}: ${rows.length} problems, ${rows.reduce((n,p)=>n+p.approaches.length,0)} approaches`);
}
