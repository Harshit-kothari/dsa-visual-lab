// Build plain Python with the same source indexes used by the diagram editor.
// The class definitions grow with each design decision.
import {deviceProgram} from './chatdevices.js';
export function chatProgram(project,d){
  const {n}=project;
  const lines=[],calls={},blocks={},settings={},owners={};
  const add=text=>lines.push(...text.split('\n'));
  const range=i=>Array.from({length:lines.length-i},(_,j)=>i+j);
  function model(key,name,body){
    const i=lines.length;
    add('@dataclass\nclass '+name+':\n'+body);
    blocks[name]=range(i);owners[name]=key;add('\n');
  }
  function call(key,body,args){
    const i=lines.length;
    add(body.split('\n').map(line=>'        '+line).join('\n'));
    calls[key]=range(i);add('        emit("'+key+'", '+args+')');
  }
  add('"""Chat · '+n+' · '+project.title+'\nOne batch per second. Counts model sends and recipient jobs.\n"""\nfrom dataclasses import dataclass, field\n');
  for(const key of Object.values(project.fields).flat()){
    settings[key]=lines.length;
    add(key.toUpperCase()+' = '+(typeof d[key]==='boolean'?(d[key]?'True':'False'):d[key]));
  }
  add('');
  model('browser','MessageBatch',`    batch_id: int
    count: int`);
  model('api','SocketGateway',`    instances: int

    def accept(self, count):
        return min(count, self.instances * 1000)`);
  if(n>=8){
    deviceProgram(n,{model,call,add});
    return {lines,calls,settings,blocks,owners};
  }
  if(n===1)model('direct','DirectSocket',`    offline_seconds: int

    def push(self, second, messages):
        return messages if second > self.offline_seconds else 0`);
  if(n===7)model('router','RoomRouter',`    hot_percent: int
    partitions: int

    def split(self, count):
        popular = count * self.hot_percent // 100
        return popular, count - popular`);
  if(n>=2&&n<6)model('log','MessageLog',`    rate: int
    end: int = 0

    def append(self, count):
        written = min(count, self.rate)
        self.end += written
        return written`);
  if(n>=6)model('log','PartitionedLog',`    shards: int
    rate: int
    end: int = 0

`+(n===6?`    def append(self, count):
        # Ideal balance across independent room logs.
        written = min(count, self.shards * self.rate)`:`    def append(self, hot, other, router: RoomRouter):
        # Ordinary rooms can use any space left after the hot room.
        routes = min(self.shards, router.partitions)
        saved = min(hot, routes * self.rate)
        spare = self.shards * self.rate - saved
        written = saved + min(other, spare)`)+`
        self.end += written
        return written`);
  if(n>=3)model('receipt','ReceiptIndex',`    enabled: bool
    seen: set = field(default_factory=set)

    def accept(self, batch_id, count):
        if self.enabled and batch_id in self.seen:
            return 0
        self.seen.add(batch_id)
        return count`);
  if(n>=2&&n<4)model('sync','InboxCursor',`    position: int = 0

    def sync(self, end, online):
        if not online:
            return 0
        sent = end - self.position
        self.position = end
        return sent`);
  if(n>=5)model('room','Room',`    recipients: int

    def expand(self, messages):
        return messages * self.recipients`);
  if(n>=4){
    model('outbox','DeliveryQueue',`    pending: int = 0

    def enqueue(self, jobs):
        self.pending += jobs
        return self.pending`);
    model('push','WorkerPool',`    size: int

    def drain(self, queue: DeliveryQueue, online):
        sent = min(queue.pending, self.size * 40) if online else 0
        queue.pending -= sent
        return sent`);
  }
  model('inbox','RecipientInbox',`    received: int = 0

    def receive(self, jobs):
        self.received += jobs
        return jobs`);
  add('def simulate():\n    trace = []\n    gateway = SocketGateway(WEB)\n    inbox = RecipientInbox()');
  if(n===1)add('    socket = DirectSocket(OFFLINE)');
  if(n>=2)add(n>=6?'    log = PartitionedLog(NODES, WRITES)':'    log = MessageLog(WRITES)');
  if(n===7)add('    router = RoomRouter(HOT, STRIPES)');
  if(n>=3)add('    receipts = ReceiptIndex(DEDUP)');
  if(n===2||n===3)add('    cursor = InboxCursor()\n    delivery_end = 0');
  if(n>=4)add('    queue = DeliveryQueue()\n    pool = WorkerPool(WORKERS)');
  if(n>=5)add('    room = Room(MEMBERS)');
  add(`    for t in range(1, 11):
        events = {}

        def emit(name, incoming, ok, via=None):
            events[name] = [incoming, ok]
`);
  call('browser',`start = ((t - 1) * VISITORS + 9) // 10
end = (t * VISITORS + 9) // 10
count = (VISITORS if t == 1 else 0) if BURST else end - start
batch = MessageBatch(t, count)
visits = batch.count`,'visits, visits');
  call('api','admitted = gateway.accept(visits)\nrejected = visits - admitted','visits, admitted');
  if(n===1){
    call('direct','sent = socket.push(t, admitted)\ndropped = admitted - sent','admitted, sent');
  }else{
    if(n===7)call('router','hot, other = router.split(admitted)','admitted, hot + other');
    call('log','written = log.append('+(n===7?'hot, other, router':'admitted')+')\nrejected += admitted - written','admitted, written');
    if(n>=3)call('receipt',`original = receipts.accept(batch.batch_id, written)
retry_count = written if RETRY else 0
duplicates = receipts.accept(batch.batch_id, retry_count)
messages = original + duplicates`,'retry_count, retry_count - duplicates');
    if(n<4){
      call('sync',(n===2?'delivery_end = log.end':'delivery_end += messages')+`
unread = delivery_end - cursor.position
sent = cursor.sync(delivery_end, t > OFFLINE)
waiting = delivery_end - cursor.position`,'unread, sent');
    }else{
      if(n>=5)call('room','jobs = room.expand(messages)','messages, jobs');
      call('outbox',(n<5?'jobs = messages\n':'')+'ready = queue.enqueue(jobs)','jobs, jobs');
      call('push','sent = pool.drain(queue, t > OFFLINE)\nwaiting = queue.pending','ready, sent');
    }
  }
  call('inbox','delivered = inbox.receive(sent)','sent, delivered');
  add('        trace.append(dict(second=t, arrivals=visits, events=events,\n                          rejected=rejected, delivered=delivered,\n                          dropped='+(n===1?'dropped':'0')+', queued='+(n===1?'0':'waiting')+', duplicates='+(n>=3?'duplicates':'0')+'))\n    return trace\n\n\nif __name__ == "__main__":\n    for row in simulate():\n        print(row)');
  return {lines,calls,settings,blocks,owners};
}
