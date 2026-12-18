import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { root } from './assets.mjs';
import { packs } from '../src/registry.js';
import './generate_sources.mjs';
import './generate_catalog.mjs';
import './generate_python.mjs';
import { createCompanyIndex } from '../src/company-model.js';
import { storySceneDefinitions } from '../src/scenes.js';
import { paths, lessonStages, growthModel } from '../src/learning.js';
const catalog = JSON.parse(await readFile(path.join(root, 'data/catalog.json'), 'utf8'));
const audit = JSON.parse(await readFile(path.join(root, 'data/source-audit.json'), 'utf8'));
assert.equal(catalog.length, 150); assert.equal(new Set(catalog.map(p => p.id)).size, 150);
const byId = new Map(packs.map(p => [p.id, p]));
const rows = catalog.map(p => {
  const pack = byId.get(p.id), source = audit.pages.find(row => row.id === p.id);
  const matched = new Set(pack?.approaches.flatMap(a => a.sourceApproach ? [a.sourceApproach] : [a.name]) || []);
  const remaining = source?.approaches.filter(name => !matched.has(name)) || [];
  return { id: p.id, title: p.title, playable: !!pack, localApproaches: pack?.approaches.length || 0, referenceApproaches: source?.approaches.length || 0, referenceMapped: (source?.approaches.length || 0) - remaining.length, remainingReferenceHeadings: remaining };
});
const report = { checkedAt: new Date().toISOString(), catalogProblems: 150, playableProblems: rows.filter(r => r.playable).length, localApproaches: rows.reduce((n, r) => n + r.localApproaches, 0), referencePagesFetched: audit.pages.filter(p => p.status === 200).length, referenceApproaches: rows.reduce((n, r) => n + r.referenceApproaches, 0), referenceHeadingsMapped: rows.reduce((n, r) => n + r.referenceMapped, 0), problems: rows };
const guided = catalog.filter(row => paths.has(row.id));
const routes = guided.map(row => lessonStages(byId.get(row.id)));
for (const [i, stages] of routes.entries()) {
  assert.ok(stages.length > 1 && stages.every(stage => stage.approach), guided[i].id);
}
report.guidedProblems = guided.length;
report.teachingStages = routes.reduce((sum, stages) => sum + stages.length, 0);
report.replayableEdgeCases = guided.filter(row => paths.get(row.id).edge?.[0]).length;
report.growthCharts = routes.filter(stages => growthModel(stages)).length;
assert.equal(report.guidedProblems, catalog.length);
assert.equal(report.replayableEdgeCases, catalog.length);
await writeFile(path.join(root, 'docs/COVERAGE.json'), JSON.stringify(report, null, 2));
const lines = ['# Curriculum coverage', '', `Generated ${report.checkedAt}. Counts come from executable pack exports and the dated source audit, not the navigation catalog.`, '', `- Playable problems: ${report.playableProblems}/150`, `- Local algorithm implementations: ${report.localApproaches}`, `- Reference pages fetched: ${report.referencePagesFetched}/150`, `- Reference approach headings explicitly mapped: ${report.referenceHeadingsMapped}/${report.referenceApproaches}`, '', 'Problem coverage and reference-variant parity are separate milestones. A heading mapping identifies the corresponding algorithm; it is not an independent correctness certification. Methods which relax an original constraint are explicitly labelled in their teaching text.', '', '| Problem | Local approaches | Source headings mapped | Remaining reference headings |', '| --- | ---: | ---: | --- |', ...rows.map(r => `| ${r.title} | ${r.localApproaches} | ${r.referenceMapped}/${r.referenceApproaches} | ${r.remainingReferenceHeadings.join('; ') || '—'} |`), ''];
lines.splice(4,0,
  `- ${report.guidedProblems} lessons explain the first idea and its limits.`,
  `- ${report.teachingStages} guided stages connect working approaches.`,
  `- ${report.replayableEdgeCases} edge cases include a pitfall and an input to replay.`,
  `- ${report.growthCharts} lessons include a growth slider for comparable cost formulas. All guided lessons compare time and space.`);
await writeFile(path.join(root, 'docs/COVERAGE.md'), lines.join('\n'));
const companyData = JSON.parse(await readFile(path.join(root, 'data/company-catalog.json'), 'utf8'));
const companyIndex = createCompanyIndex(companyData, new Set(byId.keys()));
const expansion = { policy: 'distinct-company-count-descending', sourceCommit: companyData.source.commit, coverage: companyIndex.coverage, totalPlayableProblems: packs.length, totalAlgorithms: packs.reduce((n, pack) => n + pack.approaches.length, 0), pending: companyIndex.expansion(companyIndex.coverage.pendingProblems).map(problem => ({ id: problem.id, title: problem.title, companyCount: problem.companyCount })) };
await writeFile(path.join(root, 'docs/EXPANSION.json'), JSON.stringify(expansion, null, 2) + '\n');
console.log(JSON.stringify({ companyCoverage: companyIndex.coverage, totalPlayableProblems: expansion.totalPlayableProblems, totalAlgorithms: expansion.totalAlgorithms }, null, 2));
const sceneCoverage = { scope: 'Problem-specific semantic renderers are separate from narrative profiles and algorithm coverage.', semanticScenes: storySceneDefinitions.length, totalPlayableProblems: packs.length, scenes: storySceneDefinitions, traceViewProblems: packs.filter(pack => !storySceneDefinitions.some(scene => scene.problemId === pack.id)).map(pack => pack.id) };
await writeFile(path.join(root, 'docs/SCENE_COVERAGE.json'), JSON.stringify(sceneCoverage, null, 2) + '\n');
console.log(JSON.stringify(Object.fromEntries(Object.entries(report).filter(([key]) => key !== 'problems')), null, 2));
if (report.playableProblems !== 150) process.exitCode = 1;
