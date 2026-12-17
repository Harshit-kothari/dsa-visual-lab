function el(tag, className, text) { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }
function button(text, className, action) { const node = el('button', className, text); node.type = 'button'; node.addEventListener('click', action); return node; }
function sourceLink(problem) { const link = el('a', 'company-source-link', 'Original problem ↗'); link.href = `https://leetcode.com/problems/${encodeURIComponent(problem.id)}/`; link.target = '_blank'; link.rel = 'noopener noreferrer'; return link; }
function resultCount() { const node = el('p', 'company-results-count'); node.setAttribute('role', 'status'); node.setAttribute('aria-live', 'polite'); node.setAttribute('aria-atomic', 'true'); return node; }
function snapshotUrl(source) {
  try { const url = new URL(`${source.repository}/tree/${encodeURIComponent(source.commit)}`); return url.protocol === 'https:' ? url.href : null; }
  catch { return null; }
}

export function mountCompanyBrowser(host, index, { onProblem, onRequest, initialCompany = null, initialWindow = 'all', initialPending = null, onCompanyChange = () => {} } = {}) {
  const indexData = index.data;
  const company = index.companyMap.has(initialCompany) ? initialCompany : null;
  const window = indexData.windows.some(item => item.id === initialWindow) ? initialWindow : indexData.windows.find(item => item.id === 'all')?.id || indexData.windows[0]?.id;
  const state = { company, window, mode: initialPending ? 'expansion' : company ? 'company' : 'directory', companySearch: '', companySort: 'name', search: initialPending || '', difficulty: '', status: '', sort: 'frequency', limit: 40 };

  function render(focusHeading = false) {
    host.replaceChildren();
    const heading = el('div', 'company-heading');
    const title = el('div'), headingText = el('h1', '', state.mode === 'company' ? index.companyMap.get(state.company)?.name || 'Company practice' : state.mode === 'expansion' ? 'Next animations' : 'Company practice'); title.append(headingText);
    title.append(el('p', '', state.mode === 'expansion' ? 'New lessons are prioritized by the number of distinct companies that list the problem.' : `${index.coverage.companies} companies, ${index.coverage.indexedProblems.toLocaleString()} indexed problems. ${index.coverage.animatedProblems} have runnable lessons.`));
    heading.append(title);
    const navigation = el('nav', 'company-navigation'); navigation.setAttribute('aria-label', 'Company practice views');
    const directoryButton = button('Companies', `button ${state.mode === 'directory' ? 'secondary' : 'quiet'}`, () => { state.mode = 'directory'; state.company = null; state.limit = 40; onCompanyChange(null, state.window); render(true); });
    const expansionButton = button('Next animations', `button ${state.mode === 'expansion' ? 'secondary' : 'quiet'}`, () => { state.mode = 'expansion'; state.limit = 40; render(true); });
    if (state.mode === 'directory') directoryButton.setAttribute('aria-current', 'page');
    if (state.mode === 'expansion') expansionButton.setAttribute('aria-current', 'page');
    navigation.append(directoryButton, expansionButton);
    heading.append(navigation); host.append(heading);
    if (state.mode === 'directory') renderDirectory();
    else if (state.mode === 'company') renderCompany();
    else renderExpansion();
    const source = el('details', 'company-provenance'); source.append(el('summary', '', 'About this company snapshot'));
    source.append(el('p', '', `Imported ${String(indexData.source.fetchedAt).slice(0, 10)} from ${indexData.counts.files.toLocaleString()} CSV files. All ${indexData.counts.rows.toLocaleString()} source rows and the ${indexData.windows.length} source-labelled time windows are preserved.`));
    source.append(el('p', '', indexData.source.notice));
    const snapshot = snapshotUrl(indexData.source);
    if (snapshot) { const link = el('a', '', 'View the exact source snapshot ↗'); link.href = snapshot; link.target = '_blank'; link.rel = 'noopener noreferrer'; source.append(link); } host.append(source);
    if (focusHeading) { headingText.tabIndex = -1; headingText.focus(); }
  }

  function renderDirectory() {
    const tools = el('div', 'company-tools');
    const search = el('input', 'text-input'); search.type = 'search'; search.placeholder = 'Find a company…'; search.setAttribute('aria-label', 'Find a company'); search.value = state.companySearch;
    const results = el('div', 'company-grid'), count = resultCount();
    const sort = el('select', 'field-select'); sort.setAttribute('aria-label', 'Company order');
    for (const [value, label] of [['name', 'Alphabetical'], ['size', 'Most problems']]) { const option = el('option', '', label); option.value = value; sort.append(option); }
    sort.value = state.companySort;
    const more = button('Show more companies', 'button secondary company-more', () => { state.limit += 40; draw(); });
    function draw() {
      results.replaceChildren();
      const companies = index.companies(state.companySearch, state.companySort);
      count.textContent = `${companies.length} companies`;
      for (const company of companies.slice(0, state.limit)) {
        const card = button('', 'company-card', () => selectCompany(company.id));
        card.append(el('strong', '', company.name), el('span', '', `${company.problems.toLocaleString()} problems`), el('small', company.animated ? 'company-ready' : '', `${company.animated} animated`)); results.append(card);
      }
      if (!companies.length) results.append(el('p', 'empty-state', 'No companies match that search.'));
      more.hidden = companies.length <= state.limit;
    }
    search.addEventListener('input', () => { state.companySearch = search.value; state.limit = 40; draw(); });
    sort.addEventListener('change', () => { state.companySort = sort.value; state.limit = 40; draw(); });
    tools.append(search, sort); host.append(tools, count, results, more); draw();
  }

  function filters() {
    const tools = el('div', 'company-tools');
    const search = el('input', 'text-input'); search.type = 'search'; search.placeholder = 'Search problems or topics…'; search.setAttribute('aria-label', 'Search company problems'); search.value = state.search;
    const difficulty = el('select', 'field-select'); difficulty.setAttribute('aria-label', 'Problem difficulty');
    for (const value of ['', 'Easy', 'Medium', 'Hard']) { const option = el('option', '', value || 'All difficulties'); option.value = value; difficulty.append(option); } difficulty.value = state.difficulty;
    const status = el('select', 'field-select'); status.setAttribute('aria-label', 'Animation availability');
    for (const [value, label] of [['', 'All problems'], ['animated', 'Animated'], ['pending', 'Not animated yet']]) { const option = el('option', '', label); option.value = value; status.append(option); } status.value = state.status;
    tools.append(search, difficulty, status);
    return { tools, search, difficulty, status };
  }

  function renderCompany() {
    const company = index.companyMap.get(state.company); if (!company) { state.mode = 'directory'; return render(); }
    const top = el('div', 'company-window-bar');
    const label = el('label', '', 'Source window');
    const windowSelect = el('select', 'field-select'); windowSelect.setAttribute('aria-label', 'Source time window');
    for (const window of indexData.windows) { const option = el('option', '', `${window.label} (source)`); option.value = window.id; windowSelect.append(option); }
    windowSelect.value = state.window; label.append(windowSelect); top.append(label);
    const sort = el('select', 'field-select'); sort.setAttribute('aria-label', 'Problem order');
    for (const [value, text] of [['frequency', 'Source frequency'], ['shared', 'Most companies'], ['title', 'Alphabetical']]) { const option = el('option', '', text); option.value = value; sort.append(option); } sort.value = state.sort; top.append(sort);
    host.append(top);
    const controls = filters(), count = resultCount(), list = el('div', 'company-problem-list');
    const more = button('Show more problems', 'button secondary company-more', () => { state.limit += 40; draw(); });
    function draw() {
      list.replaceChildren();
      const rows = index.entries(company.id, state.window, { search: state.search, difficulty: state.difficulty, status: state.status, sort: state.sort });
      count.textContent = `${rows.length.toLocaleString()} matching problems. Source frequencies are historical fields, not current interview probabilities.`;
      for (const problem of rows.slice(0, state.limit)) list.append(problemRow(problem, true));
      if (!rows.length) list.append(el('p', 'empty-state', 'No matching rows in this source window. Try another window or filter.'));
      more.hidden = rows.length <= state.limit;
    }
    windowSelect.addEventListener('change', () => { state.window = windowSelect.value; state.limit = 40; onCompanyChange(company.id, state.window); draw(); });
    sort.addEventListener('change', () => { state.sort = sort.value; state.limit = 40; draw(); });
    for (const [name, control] of [['search', controls.search], ['difficulty', controls.difficulty], ['status', controls.status]]) control.addEventListener(name === 'search' ? 'input' : 'change', () => { state[name] = control.value; state.limit = 40; draw(); });
    host.append(controls.tools, count, list, more); draw();
  }

  function renderExpansion() {
    const controls = filters(), count = resultCount(), list = el('div', 'company-problem-list');
    const download = button('Download expansion plan', 'button secondary', () => onRequest({ kind: 'dsa-visual-lab-expansion-plan', schemaVersion: 1, policy: 'distinct-company-count', source: indexData.source, problems: index.expansion(index.coverage.pendingProblems) }));
    const more = button('Show more problems', 'button secondary company-more', () => { state.limit += 40; draw(); });
    function draw() {
      list.replaceChildren();
      const query = state.search.toLowerCase().trim();
      const rows = index.ranked.filter(problem => !problem.animated && (!query || `${problem.title} ${problem.id} ${problem.topics.join(' ')}`.toLowerCase().includes(query)) && (!state.difficulty || problem.difficulty === state.difficulty));
      count.textContent = `${rows.length.toLocaleString()} matching problems of ${index.coverage.pendingProblems.toLocaleString()} still needing reviewed algorithms and scenes. Catalog membership does not imply animation support.`;
      rows.slice(0, state.limit).forEach(problem => list.append(problemRow(problem, false)));
      more.hidden = rows.length <= state.limit;
      if (!rows.length) list.append(el('p', 'empty-state', 'No pending problems match these filters.'));
    }
    controls.status.hidden = true;
    controls.search.addEventListener('input', () => { state.search = controls.search.value; state.limit = 40; draw(); });
    controls.difficulty.addEventListener('change', () => { state.difficulty = controls.difficulty.value; state.limit = 40; draw(); });
    host.append(controls.tools, download, count, list, more); draw();
  }

  function problemRow(problem, includeSource) {
    const row = el('article', 'company-problem');
    const main = el('div', 'company-problem-main'), title = el('div', 'company-problem-title');
    title.append(el('strong', '', problem.title), el('span', `difficulty ${problem.difficulty.toLowerCase()}`, problem.difficulty));
    const summary = el('p', '', `${problem.companyCount} companies list this problem${includeSource ? ` · source frequency ${problem.sourceFrequency || 'not supplied'}` : ''}`);
    main.append(title, summary);
    const topics = el('div', 'company-topics'); problem.topics.slice(0, 4).forEach(topic => topics.append(el('span', '', topic))); main.append(topics);
    const actions = el('div', 'company-problem-actions');
    if (problem.animated) actions.append(button('Animate', 'button primary', () => onProblem(problem.id)));
    else actions.append(el('span', 'company-pending', 'Not animated yet'), button('Contribution brief', 'button secondary', () => onRequest(index.requestFor(problem.id))));
    actions.append(sourceLink(problem));
    for (const action of actions.children) if (action.tagName === 'BUTTON' || action.tagName === 'A') action.setAttribute('aria-label', `${action.textContent}: ${problem.title}`);
    row.append(main, actions);
    if (includeSource) {
      const details = el('details', 'company-source-row'); details.append(el('summary', '', 'Original source row'));
      const table = el('dl');
      for (const [name, value] of Object.entries(problem.raw)) { table.append(el('dt', '', name), el('dd', '', value)); }
      details.append(table, el('p', '', `${problem.sourceFile}, row ${problem.sourceLine}. Values are reproduced as supplied, without changing their scale.`)); row.append(details);
    }
    return row;
  }

  function selectCompany(id) { if (!index.companyMap.has(id)) return; state.company = id; state.mode = 'company'; state.search = ''; state.difficulty = ''; state.status = ''; state.limit = 40; onCompanyChange(id, state.window); render(true); }
  render();
  return { selectCompany, showDirectory() { state.company = null; state.mode = 'directory'; state.limit = 40; onCompanyChange(null, state.window); render(true); }, get selection() { return { company: state.company, window: state.window }; } };
}
