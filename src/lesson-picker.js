// Numbered rows belong to the original curriculum. The remaining packs
// follow in company priority order, independently of the displayed filter.
export function lessonGroups(catalog, { collection = 'all', category = '', query = '' } = {}) {
  const selection = catalog.filter(row =>
    collection === 'core' ? Boolean(row.order) : collection === 'extras' ? !row.order : true);
  const search = query.trim().toLowerCase();
  const exact = search && catalog.find(row =>
    row.title.toLowerCase() === search || row.id === search || row.neetcodeSlug === search);
  const words = search.split(/[\s-]+/).filter(Boolean);
  const matches = selection.filter(row => {
    if (category && row.category !== category) return false;
    if (exact) return row.id === exact.id;
    const label = [row.title, row.id, row.category, row.neetcodeSlug, row.code].join(' ').toLowerCase();
    return words.every(word => label.includes(word));
  });
  const rank = (a, b) => b.companyCount - a.companyCount || a.title.localeCompare(b.title);
  if (collection === 'ranked' || collection === 'extras') matches.sort(rank);
  else matches.sort((a, b) => (a.order || Number.MAX_SAFE_INTEGER) - (b.order || Number.MAX_SAFE_INTEGER) || rank(a,b));
  const groups = new Map();
  for (const row of matches) {
    const title = collection === 'ranked' ? 'Shared by the most companies' : row.order ? row.category : 'Company additions';
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push(row);
  }
  return { selection, matches, groups };
}
