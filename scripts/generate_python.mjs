import { spawnSync } from 'node:child_process';
import { root } from './assets.mjs';
import './generate_catalog.mjs';
import './export_python_cases.mjs';
const generated = spawnSync(process.env.DSA_PYTHON || 'python', ['scripts/generate_python_sources.py'], { cwd: root, encoding: 'utf8', timeout: 120000 });
if (generated.stdout) process.stdout.write(generated.stdout);
if (generated.error || generated.status !== 0) throw new Error(generated.stderr || generated.error?.message || 'Python source generation failed. Install Python 3.10+ to rebuild solutions.');
