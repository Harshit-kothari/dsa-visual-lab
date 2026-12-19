const PREFIX = `dsa-visual-lab:${encodeURIComponent(new URL(self.registration.scope).pathname)}:`;
const CACHE = `${PREFIX}__RELEASE__`;
const COMPLETE = new URL('./__offline_complete__', self.registration.scope).href;
self.addEventListener('install', event => event.waitUntil((async () => {
  const manifest = await (await fetch(new URL('./offline-files.json', self.registration.scope), { cache: 'no-store' })).json();
  const cache = await caches.open(CACHE);
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < manifest.files.length) {
      const file = manifest.files[next++];
      const url = new URL(file, self.registration.scope);
      if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) throw new Error('Invalid release asset path.');
      const response = await fetch(url.href, { cache: 'reload' });
      if (!response.ok) throw new Error('A required release asset was unavailable.');
      const expected = manifest.integrity[file === '.' ? 'index.html' : file];
      if (!expected) throw new Error('A release asset is missing its integrity hash.');
      const bytes = await response.clone().arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const actual = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
      if (actual !== expected) throw new Error('Release changed during download. Retry the update.');
      await cache.put(url.href, response);
    }
  }));
  await cache.put(COMPLETE, new Response('complete'));
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
  for (const client of await self.clients.matchAll()) client.postMessage({ type: 'OFFLINE_READY' });
})()));
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
  if (event.data?.type === 'CHECK_OFFLINE') event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    if (await cache.match(COMPLETE)) event.source?.postMessage({ type: 'OFFLINE_READY' });
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (event.request.mode === 'navigate') {
      const url = new URL(event.request.url);
      const scope = new URL(self.registration.scope);
      if (!url.pathname.startsWith(scope.pathname)) return fetch(event.request);
      url.hash = url.search = '';
      if (url.pathname === scope.pathname) url.pathname += 'index.html';
      return await cache.match(url.href) || fetch(event.request);
    }
    return await cache.match(event.request) || fetch(event.request);
  })());
});
