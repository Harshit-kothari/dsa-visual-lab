import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function filesIn(directory) {
  const items = await readdir(path.join(root, directory), { withFileTypes: true });
  const result = [];
  for (const item of items) {
    const relative = `${directory}/${item.name}`;
    if (item.isDirectory()) result.push(...await filesIn(relative));
    else result.push(relative);
  }
  return result;
}
export async function assets() {
  const runtime = ['index.html', 'design.html', 'styles.css', 'scenes.css', 'companies.css', 'icon.svg', 'app.webmanifest', 'background.js', 'manifest.json', ...await filesIn('src'), ...await filesIn('data'), ...await filesIn('design')].filter(file => /\.(html|css|svg|webmanifest|js|json)$/.test(file));
  return [...runtime, 'design/python.gz','design/PYTHON-LICENSE.txt','LICENSE', 'THIRD_PARTY_NOTICES.md', 'docs/NEETCODE_METADATA_LICENSE.txt'].sort();
}
export async function releaseManifest() {
  const files = await assets(), integrity = {};
  for (const file of files) integrity[file] = createHash('sha256').update(await readFile(path.join(root, file))).digest('hex');
  const version = createHash('sha256').update(JSON.stringify(integrity)).digest('hex').slice(0, 16);
  return { version, files: ['.', ...files], integrity };
}
