// Shared by the five single-conversation stages. The model uses sequence
// counts, never actual message contents, host sockets or keys in the guest.
export function deviceProgram(n,{model,add,call}){
  if(n>=12)model('seal','EnvelopePolicy',`    rotate_at: int

    def version(self, second):
        # Metadata model only. The separate Web Crypto sample seals real bytes.
        return 1 if second < self.rotate_at else 2`);
  if(n>=9)model('quorum','ReplicaSet',`    copies: int
    unavailable: int
    recover_after: int
    positions: list = field(default_factory=list)

    def __post_init__(self):
        self.positions = [0] * self.copies

    def votes(self, second):
        missing = self.unavailable if second <= self.recover_after else 0
        return max(0, self.copies - missing)

    def confirm(self, votes, count):
        return count if votes >= self.copies // 2 + 1 else 0

    def sync(self, votes, end):
        if votes >= self.copies // 2 + 1:
            self.positions[:votes] = [end] * votes`);
  model('log','ConversationLog',`    capacity: int
    end: int = 0

    def append(self, approved):
        saved = min(approved, self.capacity)
        self.end += saved
        return saved`);
  model('outbox','Outbox',`    pending: int = 0

    def enqueue(self, committed):
        self.pending += committed
        return self.pending`);
  model('socket','SocketSession',`    disconnect_at: int
    retry_delay: int
    opened: bool = False
    generation: int = 0

    def tick(self, second):
        if second == self.disconnect_at:
            self.opened = False
        paused = (self.disconnect_at > 0 and
                  self.disconnect_at <= second < self.disconnect_at + self.retry_delay)
        if not self.opened and not paused:
            self.generation += 1  # fresh handshake
            self.opened = True
        return self.opened`);
  if(n>=10)model('presence','PresenceLease',`    interval: int
    ttl: int
    last: int = -100
    generation: int = 0

    def refresh(self, second, session: SocketSession):
        new_link = session.generation != self.generation
        if session.opened and (new_link or second - self.last >= self.interval):
            self.generation = session.generation
            self.last = second
        return second - self.last < self.ttl`);
  model('push','DeliveryPool',`    size: int

    def drain(self, queue: Outbox, online):
        sent = min(queue.pending, self.size * 40) if online else 0
        queue.pending -= sent
        return sent`);
  if(n>=12)model('unlock','DeviceKeys',`    sync_delay: int
    previous_end: int = 0
    sealed: int = 0

    def open_ready(self, second, policy: EnvelopePolicy, log, received, frames):
        # A previous key remains available for older frames in flight.
        if second < policy.rotate_at:
            self.previous_end = log.end
        self.sealed += frames
        old_remaining = max(0, self.previous_end - received)
        have_next = second >= policy.rotate_at + self.sync_delay
        ready = self.sealed if have_next else min(self.sealed, old_remaining)
        self.sealed -= ready
        return ready`);
  model('inbox','RecipientInbox',`    received: int = 0

    def receive(self, count):
        self.received += count
        return count`);
  if(n>=11){
    model('read','ReadCursor',`    opens: int
    position: int = 0

    def view(self, second, inbox: RecipientInbox):
        if second >= self.opens:
            self.position = inbox.received
        return self.position`);
    model('seen','ReceiptStore',`    monotonic: bool
    position: int = 0

    def merge(self, cursor):
        self.position = max(self.position, cursor) if self.monotonic else cursor
        return self.position`);
  }
  add('def simulate():\n    trace = []\n    gateway = SocketGateway(WEB)');
  if(n>=12)add('    policy = EnvelopePolicy(ROTATE)\n    keys = DeviceKeys(KEYDELAY)');
  if(n>=9)add('    cluster = ReplicaSet(REPLICAS, DOWN, REPAIR)');
  add(`    log = ConversationLog(WRITES)
    queue = Outbox()
    session = SocketSession(CUT, RESUME)
    workers = DeliveryPool(WORKERS)
    inbox = RecipientInbox()`);
  if(n>=10)add('    lease = PresenceLease(PULSE, TTL)');
  if(n>=11)add('    cursor = ReadCursor(OPENAT)\n    receipts = ReceiptStore(MONOTONIC)');
  add(`    for t in range(1, 11):
        events = {}

        def emit(name, incoming, ok, via=None, note="", meters=None):
            events[name] = [incoming, ok, note]
`);
  call('browser',`start = ((t - 1) * VISITORS + 9) // 10
end = (t * VISITORS + 9) // 10
count = (VISITORS if t == 1 else 0) if BURST else end - start
batch = MessageBatch(t, count)
visits = batch.count`,'visits, visits');
  if(n>=12)call('seal','version = policy.version(t)','visits, visits, note=f"Seal on Mira’s device · key v{version}", meters=[version]');
  call('api','admitted = gateway.accept(visits)\nrejected = visits - admitted','visits, admitted');
  if(n>=9)call('quorum',`votes = cluster.votes(t)
needed = cluster.copies // 2 + 1
approved = cluster.confirm(votes, admitted)
rejected += admitted - approved`,'admitted, approved, note=f"{votes} of {REPLICAS} replicas online · {needed} required", meters=[votes, needed, REPLICAS]');
  call('log',(n<9?'approved = admitted\n':'')+`written = log.append(approved)
rejected += approved - written`+(n>=9?'\ncluster.sync(votes, log.end)':''),'approved, written, note='+ (n>=9?'f"Replica positions {cluster.positions}", meters=cluster.positions.copy()':'f"Committed through #{log.end}"'));
  call('outbox','ready = queue.enqueue(written)','written, written, note=f"{ready} pending including earlier work"');
  call('socket','connected = session.tick(t)\nstate = "OPEN" if connected else "CLOSED"','1, int(connected), note=f"{state} · session {session.generation} · readable through #{inbox.received}", meters=[session.generation, inbox.received]');
  if(n>=10)call('presence',`listed = lease.refresh(t, session)
accurate = int(listed == connected)
advertised = "online" if listed else "offline"
last_ping = str(lease.last) if lease.last > 0 else "none"`,'1, accurate, note=f"Listed {advertised} · heartbeat at {last_ping} · lease {TTL}s", meters=[int(connected), int(listed), max(0, lease.last + TTL - t)]');
  call('push','sent = workers.drain(queue, connected'+(n>=10?' and listed':'')+')\nwaiting = queue.pending','ready, sent, note=f"{sent} socket frames · {waiting} in outbox"');
  if(n>=12)call('unlock',`pending = keys.sealed + sent
opened = keys.open_ready(t, policy, log, inbox.received, sent)
waiting += keys.sealed
device_version = 2 if t >= ROTATE + KEYDELAY else 1`,'pending, opened, note=f"Jo has key v{device_version} · {keys.sealed} still sealed", meters=[device_version, keys.sealed]');
  const received=n>=12?'opened':'sent';
  call('inbox','delivered = inbox.receive('+received+')',received+', delivered, note=f"Readable through #{inbox.received}", meters=[inbox.received]');
  if(n>=11){
    call('read','older = cursor.position\nread = cursor.view(t, inbox)','read, read, note=f"{inbox.received - read} unread · cursor #{read}"');
    call('seen',`reported = receipts.merge(read)
if t == LATE:
    reported = receipts.merge(older)`,'read, reported, note=f"Jo read #{read} · Mira sees #{reported}"');
  }
  add(`        trace.append(dict(second=t, arrivals=visits, events=events,
                          rejected=rejected, delivered=delivered,
                          dropped=0, queued=waiting, duplicates=0))
    return trace


if __name__ == "__main__":
    for row in simulate():
        print(row)`);
}
