// Build a portable copy from our own static modules. No fetched dependencies,
// runtime code generation, imports from the network, or account integration.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { root } from './assets.mjs';

const read=file=>readFile(path.join(root,file),'utf8');
const data=(mime,text)=>'data:'+mime+';base64,'+Buffer.from(text,'utf8').toString('base64');
const code=[];
const done=new Set();
async function bundle(name) {
  if(done.has(name)) return;
  if(!/^[a-z]+$/.test(name))throw Error('Unexpected module '+name);
  const source=await read('design/'+name+'.js');
  const imports=[];
  for(const [,bindings,dep] of source.matchAll(/^import\s*\{([^}]+)\}\s*from '\.\/([a-z]+)\.js';$/gm)) {
    await bundle(dep);
    imports.push('const {'+bindings.replaceAll(' as ',':')+'}=modules.'+dep+';');
  }
  const symbols=[...source.matchAll(/^export (?:const|function) (\w+)/gm)].map(m=>m[1]);
  const body=source.replace(/^import .+;$/gm,'').replace(/^export /gm,'');
  if(/^(?:import|export)\b/m.test(body)||/<\/script/i.test(body))throw Error('Unsupported module '+name);
  code.push('modules.'+name+'=(()=>{\n'+imports.join('\n')+'\n'+body+'\nreturn {'+symbols.join(',')+'};\n})();');
  done.add(name);
}
await bundle('app');
const style=await read('design/design.css');
const icon=data('image/svg+xml',await read('icon.svg'));
const worker=await read('design/pyworker.js');
const pythonLicense=await read('design/PYTHON-LICENSE.txt');
const pythonNotice=(await read('THIRD_PARTY_NOTICES.md')).split('## Problem catalog')[0];
const runtime=(await readFile(path.join(root,'design/python.gz'))).toString('base64');
const standalone=(await read('design.html'))
  .replace('</body>',()=>'<script type="text/plain" id="python-license">'+pythonNotice+pythonLicense+'</script><script type="text/plain" id="store-worker">'+worker+'</script><script type="text/plain" id="store-runtime">'+runtime+'</script></body>')
  .replaceAll('./icon.svg',icon)
  .replace('href="./index.html"', 'href="https://harshit-kothari.github.io/dsa-visual-lab/"')
  .replace('<link rel="stylesheet" href="./design/design.css">',()=>'<style>'+style+'</style>')
  .replace('<script type="module" src="./design/app.js"></script>',()=>'<script type="module" id="portable">\nconst modules={};\n'+code.join('\n')+'\n</script>');
await mkdir(path.join(root,'dist'),{recursive:true});
await writeFile(path.join(root,'dist','Design-Lab.html'),standalone);
console.log('Built portable dist/Design-Lab.html from '+done.size+' modules.');
