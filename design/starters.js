// Small projects share the store's ten-second trace protocol.
export const starters={
  links:{
    title:'URL shortener',goal:'Resolve short links without overwhelming the origin. Start with a cold cache, then raise the hit rate to 90% and compare rejected redirects.',
    challenge:'With 1,000 visits/s and 200 reads/s, what minimum hit rate prevents any rejection?',
    answer:'80%. The cache must answer 800 of every 1,000 lookups. A cold start can still overwhelm the database.',
    names:{browser:'Short links',api:'Redirect API',cache:'Link cache',catalog:'URL database',response:'Redirects'},
    fields:{browser:['visitors','burst'],api:['web'],cache:['hit'],catalog:['reads']},
    defaults:{hit:0,reads:200}
  },
  mail:{
    title:'Notification delivery',goal:'Deliver alerts through a durable queue. Start with three workers, then add workers until the backlog stops growing. Try a burst with the same volume.',
    challenge:'At 1,000 alerts/s and 40 deliveries per worker per second, how many workers keep up? What changes during a burst?',
    answer:'25 workers handle steady traffic. A 10,000-alert burst also needs enough API instances to accept it. Ten instances can enqueue it all, then 25 workers drain it over ten seconds.',
    names:{browser:'New alerts',api:'Ingress API',queue:'Message queue',workers:'Senders'},
    fields:{browser:['visitors','burst'],api:['web'],workers:['workers']},
    defaults:{}
  }
};
export function starterProgram(id,d){
  const links=id==='links',project=starters[id];
  const lines=[],calls={},blocks={},settings={},owners={};
  const add=text=>lines.push(...text.split('\n'));
  const indices=i=>Array.from({length:lines.length-i},(_,j)=>i+j);
  function model(key,name,body){
    const i=lines.length;
    add('@dataclass\nclass '+name+':\n'+body);
    blocks[name]=indices(i);owners[name]=key;add('\n');
  }
  function call(key,code,args){
    const i=lines.length;
    add(code.split('\n').map(line=>'        '+line).join('\n'));
    calls[key]=indices(i);add('        emit("'+key+'", '+args+')');
  }
  add('"""'+project.title+' · aggregate simulation"""\nfrom dataclasses import dataclass\n');
  for(const key of Object.values(project.fields).flat()){
    settings[key]=lines.length;
    add(key.toUpperCase()+' = '+(typeof d[key]==='boolean'?(d[key]?'True':'False'):d[key]));
  }
  add('');
  model('api',links?'RedirectAPI':'Ingress','    instances: int\n\n    def accept(self, count):\n        return min(count, self.instances * 1000)');
  if(links){
    model('cache','LinkCache','    hit_rate: int\n\n    def resolve(self, count):\n        return count * self.hit_rate // 100');
    model('catalog','LinkStore','    capacity: int\n\n    def lookup(self, misses):\n        return min(misses, self.capacity)');
  }else{
    model('queue','MessageQueue','    waiting: int = 0\n\n    def enqueue(self, alerts):\n        self.waiting += alerts\n        return self.waiting');
    model('workers','Senders','    count: int\n\n    def drain(self, queue: MessageQueue):\n        sent = min(self.count * 40, queue.waiting)\n        queue.waiting -= sent\n        return sent');
  }
  add('def simulate():\n    trace = []\n    gateway = '+(links?'RedirectAPI(WEB)\n    cache = LinkCache(HIT)\n    store = LinkStore(READS)':'Ingress(WEB)\n    queue = MessageQueue()\n    pool = Senders(WORKERS)'));
  add(`    for t in range(1, 11):
        events = {}

        def emit(name, incoming, ok, via=None):
            events[name] = [incoming, ok]`);
  call('browser','steady = (t * VISITORS + 9) // 10 - ((t - 1) * VISITORS + 9) // 10\nvisits = (VISITORS if t == 1 else 0) if BURST else steady','visits, visits');
  call('api','admitted = gateway.accept(visits)\nrejected = visits - admitted','visits, admitted');
  if(links){
    call('cache','hits = cache.resolve(admitted)\nmisses = admitted - hits','admitted, admitted');
    call('catalog','fetched = store.lookup(misses)\nrejected += misses - fetched\npages = hits + fetched','misses, fetched');
    call('response','redirected = pages','redirected, redirected');
  }else{
    call('queue','ready = queue.enqueue(admitted)','admitted, admitted');
    call('workers','sent = pool.drain(queue)','ready, sent');
  }
  add('        trace.append(dict(second=t, arrivals=visits, events=events,\n                          paid=0, rejected=rejected, declined=0,\n                          '+(links?'browsed=redirected, fulfilled=0, queued=0':'browsed=0, fulfilled=sent, queued=queue.waiting')+'))\n    return trace\n\n\nif __name__ == "__main__":\n    for row in simulate():\n        print(row)');
  return {lines,calls,settings,blocks,owners};
}
