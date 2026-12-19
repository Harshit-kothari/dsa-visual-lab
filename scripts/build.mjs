import path from 'node:path';
import { mkdir, copyFile, readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { root, releaseManifest } from './assets.mjs';
import './generate_sources.mjs';
import './generate_catalog.mjs';
import './generate_python.mjs';
import './design_single.mjs';
const manifest = await releaseManifest();
for (const target of ['web', 'extension']) {
  const out = path.join(root, 'dist', target); await mkdir(out, { recursive: true });
  const expected = new Set([...manifest.files.filter(file => file !== '.'), 'offline-files.json', 'sw.js', 'integrity.json']);
  // Reconcile generated files individually: never recursively delete a computed directory.
  async function reconcile(directory, prefix = '') {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const relative = prefix + item.name, file = path.resolve(directory, item.name);
      if (!file.startsWith(out + path.sep) || item.isSymbolicLink()) throw new Error('Refusing an unexpected build output path.');
      if (item.isDirectory()) await reconcile(file, `${relative}/`);
      else if (!expected.has(relative)) await unlink(file);
    }
  }
  await reconcile(out);
  for (const file of manifest.files.filter(file => file !== '.')) {
    const dest = path.join(out, file); await mkdir(path.dirname(dest), { recursive: true }); await copyFile(path.join(root, file), dest);
  }
  await writeFile(path.join(out, 'offline-files.json'), JSON.stringify(manifest, null, 2));
  await writeFile(path.join(out, 'sw.js'), (await readFile(path.join(root, 'sw.js'), 'utf8')).replaceAll('__RELEASE__', manifest.version));
  const integrity = { ...manifest.integrity };
  for (const file of ['offline-files.json', 'sw.js']) integrity[file] = createHash('sha256').update(await readFile(path.join(out, file))).digest('hex');
  await writeFile(path.join(out, 'integrity.json'), JSON.stringify({ release: manifest.version, algorithm: 'sha256', files: integrity }, null, 2));
  console.log(`Built dist/${target}: ${Object.keys(integrity).length} files; release ${manifest.version}`);
}
