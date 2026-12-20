// The user's draft is data for a new CPython guest. It is never JS or HTML.
// Capture the executed line before a function call and its result on return
// to the caller. Group actual statements at the existing emit checkpoints.
export function runnerScript(source){
  if(!source.trim()||source.length>60000)throw Error('Enter a program between 1 and 60,000 characters.');
  return `import sys, json, io, types
source = `+JSON.stringify(source)+`
result = {"frames": [], "events": [], "rows": []}
frames = result["frames"]
output = io.StringIO()
real_out = sys.stdout
sys.stdout = sys.stderr = output
pending = {}
cursor = 0
second = 0
count = 0
filename = "store.py"

def primitive(x):
    if type(x) in (int, bool, float, str, type(None)):
        return repr(x)[:58]
    return None

def watch(f, action, arg):
    global count, cursor, second
    if f.f_code.co_filename != filename:
        return None
    fn = f.f_code.co_name
    loc = f.f_locals
    if fn == "emit":
        if action == "call":
            name, incoming, ok = (loc[k] for k in ("name", "incoming", "ok"))
            if type(name) is not str or any(type(x) is not int or not 0 <= x <= 10**12 for x in (incoming, ok)):
                raise ValueError("emit expects a name and nonnegative integer counts up to 10**12")
            if len(result["events"]) >= 250:
                raise ValueError("Keep the simulation to ten seconds.")
            for frame in frames[cursor:]:
                frame[1] = name
                frame[0] = second
            result["events"].append([second, name, incoming, ok, cursor, len(frames)])
            cursor = len(frames)
        return None
    if action not in ("line", "return"):
        return watch
    count += 1
    if count > 4500:
        raise RuntimeError("Trace limit reached. Keep each second as a batch.")
    if fn == "simulate":
        second = loc.get("t", 0)
        if type(second) is not int or second < 0 or second > 10:
            raise ValueError("Use seconds 1 to 10.")
    if not second or fn == "<module>":
        return watch
    current = {}
    for key, value in loc.items():
        if key.startswith("_"):
            continue
        shown = primitive(value)
        if shown is not None:
            current[key] = shown
    if f in pending:
        previous, index = pending.pop(f)
        lhs = lines[frames[index][2]-1].split("=")[0].strip().rstrip("+-*/ ")
        updates = [k + " = " + v for k,v in current.items() if previous.get(k) != v or k == lhs]
        if action == "return" and arg is not None and primitive(arg) is not None:
            updates.append("return " + primitive(arg))
        frames[index][4] = ", ".join(updates)[:130]
    if action == "line" and 1 <= f.f_lineno <= len(lines):
        text = lines[f.f_lineno-1].strip()
        if not (fn == "simulate" and (text.startswith(("def emit(", "events = ", "for t in ", "trace.append(", "paid=paid,", "fulfilled=done,", "declined=", "return trace", "emit(")) or not text)):
            pending[f] = (current, len(frames))
            frames.append([second, "", f.f_lineno, fn[:45], ""])
    return watch

def main():
    mod = types.ModuleType("edit_store")
    sys.modules[mod.__name__] = mod
    exec(compile(source, filename, "exec"), mod.__dict__)
    if not callable(getattr(mod, "simulate", None)):
        raise ValueError("Keep the simulate() entry point.")
    sys.settrace(watch)
    try:
        rows = mod.simulate()
    finally:
        sys.settrace(None)
    if type(rows) is not list or len(rows) != 10:
        raise ValueError("simulate() must return the ten recorded seconds.")
    for i, row in enumerate(rows, 1):
        keys = ("second","arrivals","paid","rejected","browsed","fulfilled","queued","declined","stock")
        values = {k: row[k] for k in keys if k in row}
        if len(values) < 8 or values.get("second") != i or any(type(x) is not int or not 0 <= x <= 10**12 for x in values.values()):
            raise ValueError("Check the trace counters for second " + str(i) + ". Use nonnegative integers.")
        result["rows"].append(values)

lines = source.splitlines()
try:
    main()
except BaseException as err:
    sys.settrace(None)
    line = getattr(err, "lineno", None)
    tb = err.__traceback__
    while tb:
        if tb.tb_frame.f_code.co_filename == filename:
            line = tb.tb_lineno
        tb = tb.tb_next
    result["error"] = [line or 0, type(err).__name__ + " · " + str(err)[:250]]
result["output"] = output.getvalue()[:3500]
real_out.write(json.dumps(result, ensure_ascii=True))
`;
}

export function decodeRun(raw,source){
  if(raw.exit||!raw.stdout)throw Error(raw.stderr?.slice(-300)||'Python stopped before returning its trace. Check memory use or an early exit.');
  let data;
  try{data=JSON.parse(raw.stdout);}catch{throw Error('Keep the standard output stream intact so the replay can read its trace.');}
  const {events,rows,frames,error,output}=data;
  const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
  if(!Array.isArray(events)||events.length>250||!Array.isArray(rows)||rows.length>10||
    !Array.isArray(frames)||frames.length>4500||typeof output!=='string'||
    (error&&(!Array.isArray(error)||!integer(error[0])||typeof error[1]!=='string'))||
    !events.every(e=>Array.isArray(e)&&e.length===6&&typeof e[1]==='string'&&[e[0],...e.slice(2)].every(integer)&&e[4]<=e[5]&&e[5]<=frames.length)||
    !frames.every(f=>Array.isArray(f)&&integer(f[0])&&integer(f[2])&&[f[1],f[3],f[4]].every(x=>typeof x==='string'))||
    !rows.every(r=>r&&['second','arrivals','paid','rejected','browsed','fulfilled','queued','declined'].every(k=>integer(r[k]))))
    throw Error('The trace format changed. Keep the original counters, emit calls and return value.');
  data.lines=source.split('\n');
  return data;
}

export function executeDraft(source,finish){
  let worker,url,timer,closed=false;
  const stop=()=>{
    closed=true;clearTimeout(timer);worker?.terminate();
    if(url)URL.revokeObjectURL(url);
  };
  const done=(err,data)=>{if(!closed){stop();finish(err,data);}};
  async function start(){
    const script=runnerScript(source);
    const embedded=document.getElementById('store-runtime');
    let bundle;
    if(embedded){
      url=URL.createObjectURL(new Blob([document.getElementById('store-worker').textContent],{type:'text/javascript'}));
      bundle=Uint8Array.from(atob(embedded.textContent),c=>c.charCodeAt(0)).buffer;
    }else{
      const response=await fetch('./design/python.gz');
      if(!response.ok)throw Error('Python is unavailable. Reconnect once to refresh the offline app.');
      bundle=await response.arrayBuffer();
    }
    if(closed)return;
    worker=new Worker(url||'./design/pyworker.js',{type:'module'});
    worker.onerror=()=>done(Error('Python could not start. Refresh the app in a browser with WebAssembly support.'));
    worker.onmessage=({data})=>{
      let result;
      try{result=decodeRun(data,source);}catch(e){done(e);return;}
      done(null,result);
    };
    clearTimeout(timer);
    timer=setTimeout(()=>done(Error('Stopped after 12 seconds. Check loops and reduce work per request.')),12000);
    worker.postMessage({script,bundle},[bundle]);
  }
  timer=setTimeout(()=>done(Error('Python download timed out. Reconnect and retry.')),30000);
  start().catch(e=>done(e));
  return stop;
}
