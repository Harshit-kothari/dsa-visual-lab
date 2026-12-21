// The user's draft is data for a new CPython guest. It is never JS or HTML.
// Capture the executed line before a function call and its result on return
// to the caller. Group actual statements at the existing emit checkpoints.
const counters=['second','arrivals','paid','rejected','browsed','fulfilled','queued','declined'];
const chatCounters=['second','arrivals','rejected','dropped','duplicates','delivered','queued'];
export function runnerScript(source,kind='store'){
  if(!source.trim()||source.length>60000)throw Error('Enter a program between 1 and 60,000 characters.');
  return `import sys, json, io, types, ast
source = `+JSON.stringify(source)+`
result = {"frames": [], "events": [], "rows": [], "classes": [], "links": [], "constructors": [], "routes": [], "settings": {}}
frames = result["frames"]
result["notes"] = []
result["meters"] = []
output = io.StringIO()
real_out = sys.stdout
sys.stdout = sys.stderr = output
pending = {}
cursor = 0
second = 0
count = 0
filename = "store.py"
class_names = set()
checkpoints = []

def describe(tree):
    # Read syntax without invoking descriptors or instantiating user classes.
    definitions = {c.name: c for c in tree.body if isinstance(c, ast.ClassDef)}
    if len(definitions) > 64:
        raise ValueError("Keep the diagram to 64 top-level classes.")
    class_names.update(definitions)
    for name, c in definitions.items():
        fields, methods, edges = {}, [], {}
        for member in c.body:
            if isinstance(member, (ast.FunctionDef, ast.AsyncFunctionDef)):
                args = [a.arg for a in member.args.posonlyargs + member.args.args + member.args.kwonlyargs if a.arg not in ("self","cls")]
                methods.append([member.name, ", ".join(args)[:100], member.lineno])
            elif isinstance(member, ast.AnnAssign) and isinstance(member.target, ast.Name):
                fields[member.target.id] = ast.unparse(member.annotation)[:60]
            elif isinstance(member, ast.Assign):
                for target in member.targets:
                    if isinstance(target, ast.Name):
                        fields[target.id] = ""
        for node in ast.walk(c):
            if isinstance(node, ast.Attribute) and isinstance(node.ctx, ast.Store) and isinstance(node.value, ast.Name) and node.value.id == "self":
                fields.setdefault(node.attr, "")
            if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load) and node.id in definitions and node.id != name:
                edges[node.id] = "extends" if node in c.bases else "uses"
        result["classes"].append([name,c.lineno,c.end_lineno,list(fields.items())[:60],methods[:60]])
        result["links"].extend([name,target,role] for target,role in edges.items())
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call) or not isinstance(node.func, ast.Name):
            continue
        if node.func.id in definitions:
            result["constructors"].append([node.lineno,node.func.id])
        if node.func.id == "emit" and node.args and isinstance(node.args[0], ast.Constant) and type(node.args[0].value) is str:
            checkpoints.append((node.lineno,node.args[0].value))

def owner(frame):
    if frame is None:
        return ""
    name = frame.f_code.co_qualname.partition(".")[0]
    return name if name in class_names else ""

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
    if fn == "emit" and f.f_code.co_qualname == "simulate.<locals>.emit":
        if action == "call":
            name, incoming, ok = (loc[k] for k in ("name", "incoming", "ok"))
            via = loc.get("via")
            if type(name) is not str or not 1 <= len(name) <= 48 or (via is not None and (type(via) is not str or len(via)>48)):
                raise ValueError("Use short checkpoint names (1 to 48 characters).")
            if type(name) is not str or any(type(x) is not int or not 0 <= x <= 10**12 for x in (incoming, ok)):
                raise ValueError("emit expects a name and nonnegative integer counts up to 10**12")
            if len(result["events"]) >= 250:
                raise ValueError("Keep the simulation to ten seconds.")
            # A new checkpoint can follow another emit with no intervening
            # computation. Keep that call itself available for line seeking.
            if cursor == len(frames):
                caller = f.f_back
                frames.append([second, name, caller.f_lineno, caller.f_code.co_name[:45], str(ok) + " through", owner(caller), ""])
            for frame in frames[cursor:]:
                frame[1] = name
                frame[0] = second
            result["events"].append([second, name, incoming, ok, cursor, len(frames)])
            result["routes"].append(via or "")
            note = loc.get("note")
            result["notes"].append(note[:180] if type(note) is str else "")
            meters = loc.get("meters")
            result["meters"].append(meters if type(meters) is list and len(meters) <= 12 and all(type(x) is int and 0 <= x <= 10**12 for x in meters) else [])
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
            frames.append([second, "", f.f_lineno, fn[:45], "", owner(f), owner(f.f_back)])
    return watch

def main():
    tree = ast.parse(source, filename)
    describe(tree)
    mod = types.ModuleType("edit_store")
    sys.modules[mod.__name__] = mod
    exec(compile(tree, filename, "exec"), mod.__dict__)
    result["settings"] = {k:v for k,v in vars(mod).items() if k.isupper() and type(v) in (int,bool) and abs(v) <= 10**12}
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
        keys = `+JSON.stringify(kind==='chat'?chatCounters:[...counters,'stock'])+`
        values = {k: row[k] for k in keys if k in row}
        if len(values) < `+(kind==='chat'?chatCounters.length:counters.length)+` or values.get("second") != i or any(type(x) is not int or not 0 <= x <= 10**12 for x in values.values()):
            raise ValueError("Check the trace counters for second " + str(i) + ". Use nonnegative integers.")
        result["rows"].append(values)

lines = source.splitlines()
try:
    main()
except BaseException as err:
    sys.settrace(None)
    line = getattr(err, "lineno", None)
    site = None
    tb = err.__traceback__
    while tb:
        if tb.tb_frame.f_code.co_filename == filename:
            line = tb.tb_lineno
            if tb.tb_frame.f_code.co_name == "simulate":
                site = line
        tb = tb.tb_next
    result["error"] = [line or 0, type(err).__name__ + " · " + str(err)[:250]]
    if site and type(second) is int and 1 <= second <= 10:
        target = next((name for pos,name in sorted(checkpoints) if pos >= site), "simulate")
        result["halt"] = [second,target[:48],cursor,len(frames)]
result["output"] = output.getvalue()[:3500]
real_out.write(json.dumps(result, ensure_ascii=True))
`;
}

export function decodeRun(raw,source,kind='store'){
  if(raw.exit||!raw.stdout)throw Error(raw.stderr?.slice(-300)||'Python stopped before returning its trace. Check memory use or an early exit.');
  let data;
  try{data=JSON.parse(raw.stdout);}catch{throw Error('Keep the standard output stream intact so the replay can read its trace.');}
  const {events,rows,frames,error,output}=data;
  const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
  const text=v=>typeof v==='string'&&v.length<=256;
  const list=(a,limit,test)=>Array.isArray(a)&&a.length<=limit&&a.every(v=>Array.isArray(v)&&test(v));
  if(!list(data.classes,64,c=>text(c[0])&&integer(c[1])&&integer(c[2])&&
      list(c[3],60,a=>text(a[0])&&text(a[1]))&&list(c[4],60,m=>text(m[0])&&text(m[1])&&integer(m[2])))||
    !list(data.links,4096,e=>e.every(text)&&e.length===3)||!list(data.constructors,10000,a=>integer(a[0])&&text(a[1]))||
    !Array.isArray(data.routes)||data.routes.length!==events?.length||!data.routes.every(text)||
    !Array.isArray(data.notes)||data.notes.length!==events?.length||!data.notes.every(text)||
    !list(data.meters,250,m=>m.length<=12&&m.every(integer))||data.meters.length!==events?.length||
    !data.settings||typeof data.settings!=='object'||!Object.values(data.settings).every(v=>typeof v==='boolean'||Number.isSafeInteger(v))||
    (data.halt&&(!Array.isArray(data.halt)||!text(data.halt[1])||![data.halt[0],data.halt[2],data.halt[3]].every(integer)||data.halt[3]>frames?.length)))
    throw Error('The Python diagram data is incomplete. Check the stage definitions.');
  if(!Array.isArray(events)||events.length>250||!Array.isArray(rows)||rows.length>10||
    !Array.isArray(frames)||frames.length>4500||typeof output!=='string'||
    (error&&(!Array.isArray(error)||!integer(error[0])||typeof error[1]!=='string'))||
    !events.every(e=>Array.isArray(e)&&e.length===6&&typeof e[1]==='string'&&[e[0],...e.slice(2)].every(integer)&&e[4]<=e[5]&&e[5]<=frames.length)||
    !frames.every(f=>Array.isArray(f)&&integer(f[0])&&integer(f[2])&&[f[1],f[3],f[4],f[5],f[6]].every(text))||
    !rows.every(r=>r&&(kind==='chat'?chatCounters:counters).every(k=>integer(r[k]))))
    throw Error('The trace format changed. Keep the original counters, emit calls and return value.');
  data.lines=source.split('\n');
  return data;
}

export function executeDraft(source,finish,kind='store'){
  let worker,url,timer,closed=false;
  const stop=()=>{
    closed=true;clearTimeout(timer);worker?.terminate();
    if(url)URL.revokeObjectURL(url);
  };
  const done=(err,data)=>{if(!closed){stop();finish(err,data);}};
  async function start(){
    const script=runnerScript(source,kind);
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
      try{result=decodeRun(data,source,kind);}catch(e){done(e);return;}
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
