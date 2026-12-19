import http from 'node:http';
import path from 'node:path';
import { readFile, stat, realpath } from 'node:fs/promises';
import { root, releaseManifest } from './assets.mjs';
import { phoneInterface, sameNetwork } from './lan.mjs';
const phone = process.argv.includes('--lan') ? phoneInterface() : null;
const host = phone?.address || '127.0.0.1';
const port = Number(process.env.DSA_PORT || (phone ? 4176 : 4173));
const base = phone || process.argv.includes('--built') ? path.join(root, 'dist', 'web') : root;
const origin = `http://${host}:${port}`;
async function publishedFiles() {
  const release = JSON.parse(await readFile(path.join(base, 'integrity.json'), 'utf8'));
  return new Set([...Object.keys(release.files), 'integrity.json']);
}
let allowed = phone ? await publishedFiles() : null;
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json', '.md':'text/plain; charset=utf-8' };
const server = http.createServer(async (request, response) => {
  try {
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405); return response.end(); }
    if (phone && (!sameNetwork(phone, request.socket.remoteAddress) || request.headers.host !== `${host}:${port}`)) {
      response.writeHead(403); return response.end('Local network only');
    }
    const url = new URL(request.url, origin);
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(base, relative);
    if (!file.startsWith(base + path.sep) || relative.split(/[\\/]/).some(p => p.startsWith('.'))) { response.writeHead(403); return response.end('Forbidden'); }
    let data;
    if (phone) {
      if (relative === 'index.html' || relative === 'design.html') allowed = await publishedFiles();
      if (!allowed.has(relative) || !(await realpath(file)).startsWith(base + path.sep)) {
        response.writeHead(404); return response.end('Not found');
      }
    }
    if (relative === 'offline-files.json' && base === root) data = JSON.stringify(await releaseManifest());
    else if (relative === 'sw.js' && base === root) data = (await readFile(file, 'utf8')).replaceAll('__RELEASE__', (await releaseManifest()).version);
    else { if (!(await stat(file)).isFile()) throw new Error('Not a file'); data = await readFile(file); }
    response.writeHead(200, { 'Content-Type': mime[path.extname(relative)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    response.end(data);
  } catch { response.writeHead(404, { 'Content-Type': 'text/plain' }); response.end('Not found'); }
});
server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? `Port ${port} is in use. Stop the earlier preview or set DSA_PORT to another port.` : error.message); process.exitCode = 1; });
server.listen(port, host, () => console.log(`DSA Visual Lab${phone ? ' on ' + phone.name : ''}: ${origin}/\nPress Ctrl+C to stop.`));
