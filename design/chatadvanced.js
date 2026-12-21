// Stages 8–12 zoom back in to one conversation. Unlike the fan-out
// exercise, every committed send now creates exactly one inbox job.
export const advancedFields={
  cut:['Disconnect at (0 = never)',0,10,0],resume:['Reconnect delay (s)',0,10,2],
  replicas:['Replica count',1,7,3],down:['Unavailable replicas',0,7,0],repair:['Outage duration (s)',0,10,4],
  pulse:['Heartbeat interval (s)',1,10,2],ttl:['Presence lease (s)',1,10,3],
  openat:['Open chat at second',1,10,3],late:['Late receipt at (0 = off)',0,10,0],
  rotate:['Rotate key at second',1,10,4],keydelay:['Key sync delay (s)',0,10,0]
};
export const advancedNames={
  socket:'WebSocket session',quorum:'Replica vote',presence:'Presence lease',read:'Open conversation',
  seen:'Read receipt',seal:'Sender encryption',unlock:'Recipient decryption'
};
export const advancedLessons=[
  {
    title:'Keep a WebSocket open',
    goal:'Zoom back in to one conversation. Open a persistent connection to Jo, interrupt it and watch queued messages catch up.',
    lld:'SocketSession tracks when the link drops and how long to wait before reconnecting. Outbox keeps undelivered work. DeliveryPool advances only while the socket is open.',
    hld:'An HTTP upgrade opens a two-way channel. The gateway can push without polling. After a break, reconnect and resume at the last delivery. This model assumes a single ordered stream.',
    failure:'Drop the connection at second 3. At 10 messages/s and a two-second gap, 20 wait. When the channel reopens, one 40/s worker can deliver 30 in second 5. A zero-delay rerun models instant recovery.',
    challenge:'Does an open socket prove the recipient read a message?',
    answer:'No. A socket describes a transport connection. A device must separately acknowledge delivery and report a read position.',
    preset:{cut:3,resume:2},focus:'socket'
  },{
    title:'Replicate the message log',
    goal:'Keep a committed copy through a storage outage. Try losing one follower, then isolate two of three replicas.',
    lld:'ReplicaSet tracks committed positions. A majority must be available before append advances the log. A recovered replica copies the missing prefix on the next successful round.',
    hld:'Shards divide data. Replicas copy the same data. This conversation has one log with a majority write rule. Acknowledgment comes after the vote and append. Leader election and replica transfer time are outside this model.',
    failure:'One of three votes cannot commit. Restore one replica to reach two votes. Rejected messages need a sender retry. The simulation does not silently replay a failed write.',
    challenge:'Does adding a fourth replica let you tolerate two failures?',
    answer:'A strict majority of four needs three votes. Five replicas need three votes and can therefore tolerate two unavailable copies.',
    preset:{down:2,repair:4},focus:'quorum'
  },{
    title:'Track online presence',
    goal:'Jo’s green dot is a lease. Compare the last heartbeat, the advertised status and whether the socket is actually reachable.',
    lld:'PresenceLease stores the last heartbeat and an expiry window. A reconnect renews it immediately. An expired lease stops routing live deliveries until the next heartbeat.',
    hld:'Gateways refresh a short-lived presence record. A lease shorter than the heartbeat interval causes false offline reports. A long lease can leave Jo apparently online after an abrupt disconnect.',
    failure:'With a four-second heartbeat and a two-second lease, Jo falsely goes offline in seconds 3 and 4. Increase the lease and inspect the drained queue. Then try a socket drop to see stale online status.',
    challenge:'Why can a green dot and a failed delivery appear together?',
    answer:'A sudden disconnect may leave a valid lease behind. Check the session and keep failed pushes for reconnect. Presence is a routing hint.',
    preset:{pulse:4,ttl:2},focus:'presence'
  },{
    title:'Separate delivery from reading',
    goal:'Jo opens the conversation after several deliveries. Replay an older read receipt and see why a read marker can move backwards.',
    lld:'ReadCursor advances only when the chat is open. ReceiptStore merges the latest position and a delayed update. A maximum prevents stale receipts from overwriting progress.',
    hld:'The recipient sends the highest contiguous position read back to the sender. This return path carries a cursor, not another copy of the message. It assumes one ordered conversation.',
    failure:'At second 5 an older receipt arrives after the current one. Last arrival wins can make already read messages appear unread. Merge by largest sequence number instead.',
    challenge:'Can a client acknowledge sequence 10 as a continuous read if 9 is missing?',
    answer:'No. Retain the last complete prefix or track gaps separately. A maximum is safe only for a trusted contiguous cursor.',
    preset:{late:5,monotonic:false},focus:'seen'
  },{
    title:'Encrypt between devices',
    goal:'Follow one encrypted envelope. Mira seals it before the gateway. Jo needs the matching key before it can enter the readable inbox.',
    lld:'EnvelopePolicy tracks the sender’s key version. DeviceKeys keeps older versions for queued envelopes. Python models key availability. Try the browser demonstration to encrypt and open an actual sample.',
    hld:'Only the endpoints handle the message text. The relay forwards ciphertext and still sees routing metadata. This demonstration assumes trusted peer keys. A deployed messenger also needs identity verification and a reviewed session protocol.',
    failure:'Rotate at second 4 and delay the new key by three seconds. Ciphertext waits on Jo’s device. After the matching key arrives, the inbox catches up in order. Never fall back to sending plaintext.',
    challenge:'Can a message reach a device without being readable?',
    answer:'Yes. Count transport delivery separately from successful decryption. Hold the envelope, synchronize the trusted key and acknowledge reading only after the content can be opened.',
    preset:{keydelay:3},focus:'unlock'
  }
];
export function advancedConfig(n){
  const keys={browser:['visitors','burst']};
  if(n>=12)keys.seal=['rotate'];
  keys.api=['web'];
  if(n>=9)keys.quorum=['replicas','down','repair'];
  keys.log=['writes'];keys.outbox=[];keys.socket=['cut','resume'];
  if(n>=10)keys.presence=['pulse','ttl'];
  keys.push=['workers'];
  if(n>=12)keys.unlock=['keydelay'];
  keys.inbox=[];
  if(n>=11){keys.read=['openat'];keys.seen=['late','monotonic'];}
  return keys;
}

export function advancedStep(result,index){
  const [t,k,a,b]=result.events[index],s=result.settings;
  const failed=a>b,peak=Math.max(...result.events.filter(e=>e[1]===k).map(e=>e[2]));
  const step=(label,tip,patch,caption)=>({label,tip,patch:failed?patch:null,caption});
  switch(k){
    case 'seal':return step('held','The device seals messages before the service receives them. The batch model carries counts and key versions.');
    case 'socket':return step('disconnected','A lost connection leaves the outbox intact. Compare with immediate recovery.',{resume:0},b?'Open · ready for frames':'Closed · reconnect pending');
    case 'quorum':return step('not committed','A strict majority must confirm availability before the log accepts a write.',{down:Math.floor((s.REPLICAS-1)/2)});
    case 'log':return step('rejected','Each available copy must keep up with the conversation write rate.',{writes:peak});
    case 'presence':{
      const connected=result.events.find(e=>e[0]===t&&e[1]==='socket')?.[3];
      return step('status mismatch',connected?'Keep the lease valid until the next heartbeat.':'The lease still advertises a disconnected device. Check the socket before pushing.',connected?{ttl:s.PULSE}:{ttl:1},b?'Status matches connection':connected?'False offline':'Stale online');
    }
    case 'push':{
      const socket=result.events.find(e=>e[0]===t&&e[1]==='socket');
      const presence=result.events.find(e=>e[0]===t&&e[1]==='presence');
      if(!socket?.[3])return step('waiting','Resume the connection to drain the outbox.',{resume:0});
      if(presence&&!presence[3])return step('waiting','Renew the lease before it expires.',{ttl:s.PULSE});
      return step('waiting','Workers send up to 40 messages/s each. Size the pool for this backlog.',{workers:Math.ceil(peak/40)});
    }
    case 'unlock':return step('sealed',failed?'Wait for the matching device key. Only successfully opened envelopes enter the inbox.':'All available envelopes can enter the inbox.',{keydelay:0});
    case 'read':return step('unread','A delivery is not a read. Opening the chat advances the local cursor.',null,'Read through #'+b);
    case 'seen':return step('missing read marks','Merge read positions by maximum so delayed updates cannot reverse progress.',{monotonic:true},'Read #'+a+' → sender sees #'+b);
    default:return null;
  }
}
