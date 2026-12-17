import http from 'node:http';
import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { root, releaseManifest } from './assets.mjs';
const port = Number(process.env.DSA_PORT || 4173);
const base = process.argv.includes('--built') ? path.join(root, 'dist', 'web') : root;
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json', '.md':'text/plain; charset=utf-8' };
const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://127.0.0.1:${port}`);
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(base, relative);
    if (!file.startsWith(base + path.sep) || relative.split(/[\\/]/).some(p => p.startsWith('.'))) { response.writeHead(403); return response.end('Forbidden'); }
    let data;
    if (relative === 'offline-files.json' && base === root) data = JSON.stringify(await releaseManifest());
    else if (relative === 'sw.js' && base === root) data = (await readFile(file, 'utf8')).replaceAll('__RELEASE__', (await releaseManifest()).version);
    else { if (!(await stat(file)).isFile()) throw new Error('Not a file'); data = await readFile(file); }
    response.writeHead(200, { 'Content-Type': mime[path.extname(relative)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    response.end(data);
  } catch { response.writeHead(404, { 'Content-Type': 'text/plain' }); response.end('Not found'); }
});
server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? `Port ${port} is in use. Stop the earlier preview or set DSA_PORT to another port.` : error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`DSA Visual Lab: http://127.0.0.1:${port}\nPress Ctrl+C to stop.`));
