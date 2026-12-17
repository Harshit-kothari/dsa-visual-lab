export function problemSlugFromUrl(url) {
  try {
    const parsed = new URL(url);
    if (!['neetcode.io', 'www.neetcode.io', 'leetcode.com', 'www.leetcode.com'].includes(parsed.hostname)) return null;
    const parts = parsed.pathname.split('/').filter(Boolean);
    const index = parts.findIndex(part => ['problems', 'solutions'].includes(part));
    const slug = index >= 0 ? parts[index + 1] : null;
    return slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : null;
  } catch { return null; }
}

export function matchProblemUrl(url, catalog) {
  const slug = problemSlugFromUrl(url);
  return slug ? catalog.find(p => p.id === slug || p.neetcodeSlug === slug)?.id ?? null : null;
}
