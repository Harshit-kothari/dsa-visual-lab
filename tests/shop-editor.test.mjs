import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {runWasi} from '../design/pyworker.js';
import {runnerScript,decodeRun} from '../design/shoprunner.js';
import {repair,summarize,restoreLine} from '../design/shopresults.js';
import {calculate} from '../design/shop.js';
import {runtimeModel} from '../design/shoplive.js';
import {simulate} from '../design/shopflow.js';
import {storeProgram} from '../design/shopprogram.js';

const raw=gunzipSync(readFileSync(new URL('../design/python.gz',import.meta.url)));
const end=4+raw.readUInt32LE(0);
const module=new WebAssembly.Module(raw.subarray(4,end));
const command=script=>runWasi(module,raw.subarray(end),script);
const execute=source=>decodeRun(command(runnerScript(source)),source);
const shop=calculate({});
const original=simulate(12,shop);
const source=storeProgram(original,shop).source;

test('the bundled CPython worker reproduces every original stage and checkpoint',()=>{
  for(let n=1;n<=12;n++){
    const run=simulate(n,shop),p=storeProgram(run,shop),result=execute(p.source);
    assert.equal(result.error,undefined);
    const report=summarize(result,run,shop);
    const model=runtimeModel(result,report);
    assert.equal(model.seconds.size,10);
    assert.equal(model.seconds.get(1).length,run.events.length);
    assert.ok(model.classes.has('Product'));
    assert.ok(model.classes.get('Catalog').hits.length);
    assert.equal(report.problem,null);
    assert.equal(report.stats.waiting,run.total.waiting);
    assert.equal(report.stats.rejected,run.total.rejected);
    assert.deepEqual(result.events.map(e=>e.slice(0,4)),run.ticks.flatMap(r=>r.events.map(e=>[r.second,e.id,e.incoming,e.ok])));
    for(const [second,id,,,start,stop] of result.events){
      const block=result.frames.slice(start,stop);
      assert.ok(block.length);
      assert.ok(block.every(f=>f[0]===second&&f[1]===id));
      assert.deepEqual(block.filter(f=>f[3]==='simulate').map(f=>f[2]-1),p.calls[id]);
    }
  }
});
test('edited methods, new statements, prints and parameter repairs use guest results',()=>{
  const changed=source.replace('return cents * (100 - self.percent) // 100','print("promo")\n        return cents // 2').replace('WORKERS = 3','WORKERS = 1');
  const result=execute(changed);
  assert.match(result.output,/promo/);
  assert.ok(result.frames.some(f=>f[3]==='apply'&&f[4]==='return 1912'));
  const report=summarize(result,original,shop);
  assert.equal(report.stats.due,2212);
  assert.equal(report.stats.waiting,1600);
  const fix=repair(changed,report,'workers');
  assert.equal(fix.after,'WORKERS = 5');
  assert.equal(execute(fix.source).rows.at(-1).queued,0);
  const slower=source.replace('WORKERS * 40','WORKERS * 20');
  assert.equal(repair(slower,summarize(execute(slower),original,shop),'workers').after,'WORKERS = 10');
  const burst=source.replace('BURST = False','BURST = True');
  const before=summarize(execute(burst),original,shop);
  assert.equal(before.stats.rejected,8200);
  const after=summarize(execute(repair(burst,before,'api').source),original,shop);
  assert.equal(after.stats.rejected,1800);
  assert.equal(after.issues[0].id,'store');
});
test('exceptions report exact edited line numbers and keep completed checkpoints',()=>{
  const bad=source.replace('capacity = WORKERS * 40','capacity = WORKERS // 0');
  const result=execute(bad);
  assert.equal(result.error[0],bad.split('\n').findIndex(l=>l.includes('WORKERS // 0'))+1);
  assert.match(result.error[1],/ZeroDivisionError/);
  const fix=restoreLine(bad.replace('WEB = 2','WEB = 8'),source,result.error[0]);
  assert.equal(fix.source,source.replace('WEB = 2','WEB = 8'));
  assert.equal(restoreLine('# New line\n'+bad,source,result.error[0]),null);
  assert.equal(result.events.at(-1)[1],'queue');
  assert.equal(result.halt[1],'workers');
  assert.ok(summarize(result,original,shop).items.at(-1).halt);
  assert.match(execute(source.replace('def simulate():','def simulate(')).error[1],/SyntaxError/);
  assert.match(execute(source.replace('ready = waiting + jobs','ready = waiting + missing')).error[1],/NameError/);
  const broken=execute(source.replace('waiting = ready - done','waiting = 0'));
  assert.match(summarize(broken,original,shop).problem.msg,/labels/);
  assert.throws(()=>runnerScript('x'.repeat(60001)));
});
test('live diagrams track renamed and added classes, calls, settings and extra checkpoints',()=>{
  const draft=source.replaceAll('LabelWorker','Printer').replace('WORKERS = 3','WORKERS = 6')
    .replace('def simulate():','class Audit:\n    count: int = 0\n    def check(self, jobs):\n        self.count = jobs\n        return jobs\n\ndef simulate():')
    .replace('self.seen.add(batch_id)','Audit().check(count)\n        self.seen.add(batch_id)')
    .replace('capacity = WEB * 1000','emit("throttle", visits, visits, via="browser")\n        capacity = WEB * 1000');
  const result=execute(draft),report=summarize(result,original,shop);
  assert.equal(result.error,undefined);
  assert.equal(report.problem,null);
  const model=runtimeModel(result,report);
  assert.equal(model.classes.has('LabelWorker'),false);
  assert.ok(model.classes.has('Printer'));
  assert.ok(model.classes.get('Audit').methods.includes('check(jobs)'));
  assert.ok(model.classes.get('Audit').fields.includes('count · int'));
  const edge=model.links.find(e=>e.a==='Printer'&&e.b==='Audit');
  assert.ok(edge.frames.length);
  assert.equal(result.frames[edge.frames.at(-1)][5],'Audit');
  const bucket=model.seconds.get(1);
  assert.equal(bucket[1].id,'throttle');
  assert.match(result.lines[result.frames[bucket[1].start][2]-1],/emit\("throttle"/);
  assert.equal(bucket[1].parent,0);
  assert.match(bucket.at(-1).detail,/6 workers.*240/);
  assert.equal(bucket.at(-1).lost,0);
  assert.equal(bucket.at(-1).frameHits.has('Audit'),true);
});
test('live map retains the failing class and last active line and removes bypassed checkpoints',()=>{
  const bad=execute(source.replace('self.seen.add(batch_id)','raise ValueError("label jam")'));
  const model=runtimeModel(bad,summarize(bad,original,shop));
  const failed=model.seconds.get(1).at(-1);
  assert.equal(failed.id,'workers');
  assert.match(failed.halt,/label jam/);
  assert.ok(failed.frameHits.has('LabelWorker'));
  const bypass=execute(source.replace('emit("images", fetched, photos)','pass'));
  const report=summarize(bypass,original,shop);
  assert.equal(report.problem,null);
  assert.equal(runtimeModel(bypass,report).seconds.get(1).some(e=>e.id==='images'),false);
});
test('Python has no JS bridge or host files, uses a bounded trace and starts fresh',()=>{
  assert.notEqual(command('import js').exit,0);
  assert.notEqual(command("open('README.md')").exit,0);
  assert.notEqual(command("open('hello.txt','w')").exit,0);
  assert.equal(command('print(7)').stdout,'7\n');
  assert.match(execute(source.replace('seen = 0','for i in range(5000):\n        seen = 0')).error[1],/Trace limit/);
});
