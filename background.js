import { matchProblemUrl, problemSlugFromUrl } from './src/routing.js';
chrome.action.onClicked.addListener(async tab => {
  const catalog = await (await fetch(chrome.runtime.getURL('data/playable-catalog.json'))).json();
  const id = matchProblemUrl(tab.url || '', catalog);
  const url = new URL(chrome.runtime.getURL('index.html'));
  if (id) url.searchParams.set('problem', id);
  else if (problemSlugFromUrl(tab.url || '')) { url.searchParams.set('company', ''); url.searchParams.set('pending', problemSlugFromUrl(tab.url)); }
  await chrome.tabs.create({ url: url.href });
});
