export function decodeCompanyRow(data, file, row) {
  const headers = data.columns[file.columns];
  return Object.fromEntries(headers.map((header, i) => [header, data.strings[row[i + 1]]]));
}

export function createCompanyIndex(data, playableIds = new Set()) {
  if (data.schemaVersion !== 1 || !Array.isArray(data.companies) || !Array.isArray(data.problems) || !Array.isArray(data.files)) throw new Error('The company snapshot has an unsupported format.');
  const companyMap = new Map(data.companies.map(company => [company.id, company]));
  const problemMap = new Map(data.problems.map((problem, index) => [problem.id, { ...problem, index }]));
  const shared = new Uint16Array(data.problems.length), membership = new Map(), companyStats = new Map();
  for (const company of data.companies) {
    const indices = new Set();
    for (const fileIndex of company.files) for (const row of data.files[fileIndex].rows) indices.add(row[0]);
    let animated = 0;
    for (const index of indices) {
      shared[index]++;
      if (playableIds.has(data.problems[index].id)) animated++;
      if (!membership.has(index)) membership.set(index, []);
      membership.get(index).push(company.id);
    }
    companyStats.set(company.id, { problems: indices.size, animated });
  }
  const ranked = data.problems.map((problem, index) => ({ ...problem, index, companyCount: shared[index], animated: playableIds.has(problem.id) }))
    .sort((a, b) => b.companyCount - a.companyCount || a.title.localeCompare(b.title));
  const rankById = new Map(ranked.map((problem, index) => [problem.id, index + 1]));
  const windows = new Map(data.windows.map((window, index) => [window.id, index]));
  const coverage = { companies: companyMap.size, indexedProblems: problemMap.size, animatedProblems: ranked.filter(problem => problem.animated).length, pendingProblems: ranked.filter(problem => !problem.animated).length, rows: data.counts.rows, files: data.files.length };

  function entries(companyId, windowId = 'all', { search = '', difficulty = '', status = '', sort = 'frequency' } = {}) {
    const company = companyMap.get(companyId); if (!company) return [];
    const windowIndex = windows.get(windowId);
    const results = [];
    for (const fileIndex of company.files) {
      const file = data.files[fileIndex]; if (file.window !== windowIndex) continue;
      file.rows.forEach((row, rowIndex) => {
        const problem = data.problems[row[0]], raw = decodeCompanyRow(data, file, row);
        const animated = playableIds.has(problem.id);
        if (difficulty && problem.difficulty !== difficulty) return;
        if (status === 'animated' && !animated || status === 'pending' && animated) return;
        if (search && !`${problem.title} ${problem.id} ${problem.topics.join(' ')}`.toLowerCase().includes(search.toLowerCase().trim())) return;
        results.push({ ...problem, animated, companyCount: shared[row[0]], rank: rankById.get(problem.id), sourceFrequency: raw.Frequency || '', sourceAcceptance: raw['Acceptance Rate'] || '', raw, sourceFile: file.path, sourceLine: rowIndex + 2 });
      });
    }
    const frequency = row => Number(String(row.sourceFrequency).replace('%', '')) || 0;
    results.sort(sort === 'shared' ? (a, b) => b.companyCount - a.companyCount || a.title.localeCompare(b.title) : sort === 'title' ? (a, b) => a.title.localeCompare(b.title) : (a, b) => frequency(b) - frequency(a) || a.title.localeCompare(b.title));
    return results;
  }

  function companies(search = '', sort = 'name') {
    const query = search.toLowerCase().trim();
    return data.companies.filter(company => company.name.toLowerCase().includes(query)).map(company => ({ ...company, ...companyStats.get(company.id) }))
      .sort(sort === 'size' ? (a, b) => b.problems - a.problems || a.name.localeCompare(b.name) : (a, b) => a.name.localeCompare(b.name));
  }

  function expansion(limit = 50) { return ranked.filter(problem => !problem.animated).slice(0, limit).map(problem => ({ ...problem, companies: membership.get(problem.index).map(id => companyMap.get(id).name) })); }
  function requestFor(problemId) {
    const problem = ranked.find(problem => problem.id === problemId); if (!problem) throw new Error('Unknown company-catalog problem.');
    return { kind: 'dsa-visual-lab-animation-request', schemaVersion: 1, problem: { id: problem.id, title: problem.title, difficulty: problem.difficulty, url: problem.url, topics: problem.topics }, priority: { policy: 'distinct-company-count', companyCount: problem.companyCount, rank: rankById.get(problem.id) }, source: { repository: data.source.repository, commit: data.source.commit }, requiredWork: ['Original problem statement and input contract', 'Independently implemented solution approaches and complexity', 'Known-answer and edge-case tests', 'Input-dependent trace and semantic scene', 'Problem-specific questions and source provenance'], executable: false };
  }
  return { data, companyMap, problemMap, companyStats, coverage, ranked, entries, companies, expansion, requestFor };
}
