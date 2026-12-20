import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { root } from './assets.mjs';
import { Script } from 'node:vm';
const portable = await readFile(path.join(root, 'dist', 'Design-Lab.html'), 'utf8');
assert.doesNotMatch(portable, /<script[^>]*\bsrc=|href="\.\/design\//);
const source = portable.match(/<script type="module" id="portable">([\s\S]+?)<\/script>/)?.[1];
assert.ok(source && portable.includes('href="#lld"') && portable.includes('href="#hld"'));
new Script(source, {filename:'Design-Lab.html'});
// The single-file bundler needs a separate declaration for each exported symbol.
for (const match of source.matchAll(/const \{([^{}]+)\}=modules\.(\w+);/g)) {
  const key='modules.'+match[2]+'=(()=>{';
  const mod=source.slice(source.indexOf(key)+key.length).split('\n})();')[0];
  const names=mod.match(/\nreturn \{([\w,]+)\};$/)?.[1].split(',')||[];
  for(const member of match[1].split(','))assert.ok(names.includes(member.split(':')[0].trim()),'Missing portable export '+match[2]+' '+member);
}
for (const target of ['web', 'extension']) {
  const directory = path.join(root, 'dist', target);
  const manifest = JSON.parse(await readFile(path.join(directory, 'integrity.json'), 'utf8'));
  for (const [file, expected] of Object.entries(manifest.files)) {
    const absolute = path.resolve(directory, file);
    assert.ok(absolute.startsWith(directory + path.sep), 'Release asset escaped its directory.');
    const bytes = await readFile(absolute);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, `${target}/${file}: integrity mismatch`);
    if (file.endsWith('.js')) for (const match of bytes.toString('utf8').matchAll(/(?:from\s+|import\s*)['"]([^'"]+)['"]/g)) {
      assert.ok(match[1].startsWith('.'), `${file}: unexpected external script import`);
      await access(path.resolve(path.dirname(absolute), match[1]));
    }
  }
  const offline = JSON.parse(await readFile(path.join(directory, 'offline-files.json'), 'utf8'));
  assert.equal(offline.version, manifest.release);
  for (const file of offline.files) assert.ok(offline.integrity[file === '.' ? 'index.html' : file], file);
  const extension = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
  assert.deepEqual(extension.permissions, ['activeTab']); assert.equal(extension.host_permissions, undefined);
  console.log(`Verified ${target}: ${Object.keys(manifest.files).length} asset hashes and all module imports; release ${manifest.release}`);
}
