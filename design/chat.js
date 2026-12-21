// Messages are counted once at ingress. Fan-out produces recipient deliveries,
// which have their own conservation law and may wait across seconds.
import {advancedFields,advancedLessons,advancedConfig,advancedNames,advancedStep} from './chatadvanced.js';
const fields={
  ...advancedFields,
  visitors:['Messages in 10 s',1,1000000,1],web:['Gateways',1,1000,1],
  offline:['Offline seconds',0,10,0],writes:['Writes / s per shard',1,1000000,250],
  workers:['Delivery workers',1,100000,1],members:['Recipients / message',1,100,8],
  nodes:['Log shards',1,1000,2],hot:['Hot room share (%)',0,100,60],
  stripes:['Hot room partitions',1,1000,1]
};
export const chatToggles={burst:'Send all at once',retry:'Replay each batch once',dedup:'Ignore repeated IDs',monotonic:'Keep highest read position'};
const lessons=[
  {
    title:'Send one message',goal:'Mira taps Send. How does “Meet at six?” reach Jo? Start with one message and an open connection, then disconnect Jo.',
    lld:'MessageBatch carries the count and a stable batch ID. DirectSocket can only push to an online recipient.',
    hld:'The gateway accepts up to 1,000 sends per second. It forwards immediately over an open socket. A gateway receipt proves only that the send reached the gateway.',
    failure:'Without storage, an offline recipient misses the message. Reconnecting helps future sends. Add a durable log in stage 2 to recover missed ones.',
    challenge:'If the gateway accepts one message while Jo is offline, how many can Jo recover later?',answer:'Zero. The direct socket left no durable copy.',
    preset:{visitors:1,offline:3}
  },{
    title:'Save before sending',goal:'Keep a message safe when Jo disconnects. Store it first and replay the unread part of the log after reconnect.',
    lld:'MessageLog assigns a growing sequence number. InboxCursor remembers the last delivered position and advances only when Jo receives messages.',
    hld:'A durable write comes before acknowledgment. The difference between the log end and the cursor is unread work. Reconnection replays the gap.',
    failure:'Watch seconds 1–3 and then second 4. Waiting is safe here. A full log rejects new writes before acknowledgment, so added storage capacity can help.',
    challenge:'With one send per second and three offline seconds, how many arrive in second 4?',answer:'Four. Three unread messages plus the new one. This first model assumes unlimited catch-up throughput.',
    defaults:{visitors:10,offline:3},preset:{visitors:5000,offline:3}
  },{
    title:'Make retries safe',goal:'A receipt gets lost. The same committed batch reaches the delivery service twice. Can Jo see each message just once?',
    lld:'ReceiptIndex records a stable batch ID. Replaying that ID should return zero new deliveries. A real service would persist the key with its side effect.',
    hld:'Retry delivery after a missing receipt. The inbox must distinguish another attempt from another message. Turn on duplicate protection and compare.',
    failure:'More workers cannot identify a duplicate. Use an idempotency key that survives retries. This model replays a whole batch immediately, once.',
    challenge:'Why is the message text a bad deduplication key?',answer:'Two separate messages can both say “OK”. Use a stable sender and message identifier instead.',
    defaults:{visitors:100,retry:true},preset:{visitors:100,retry:true,dedup:false}
  },{
    title:'Drain a delivery queue',goal:'A busy room sends faster than the network can deliver. Keep accepted work and drain it over time.',
    lld:'DeliveryQueue adds new work to its previous balance. WorkerPool takes up to 40 deliveries per worker each second.',
    hld:'Separate accepting a write from pushing a notification. A durable outbox feeds the workers. The simulation assumes committed messages always enter the queue.',
    failure:'At 100 messages/s one worker leaves 60 waiting every second. Add workers and rerun. A burst can create temporary waiting even when average throughput is sufficient.',
    challenge:'What is the smallest pool for a steady 100 deliveries/s?',answer:'Three workers give 120/s. Two give 80/s, so 20 accumulate each second.',
    defaults:{visitors:1000},preset:{visitors:1000,workers:1}
  },{
    title:'Fan out to a room',goal:'Send one message to many people. Count stored messages and delivery jobs separately.',
    lld:'Room.expand multiplies committed messages by the number of recipients. Each job targets one recipient. Duplicate sends multiply too.',
    hld:'Write one log entry, then expand it into recipient jobs. Delivery capacity now depends on room size as well as message rate.',
    failure:'100 messages/s to eight recipients require 800 pushes/s. Increasing database writes alone leaves that queue untouched.',
    challenge:'How many workers does an eight-person audience need at 100 sends/s?',answer:'20 workers at 40 deliveries/s each. The sender is excluded from the audience count.',
    defaults:{visitors:1000,workers:3},preset:{visitors:1000,members:8,workers:3}
  },{
    title:'Partition the log',goal:'The log is now rejecting writes. Spread conversations across independent storage shards and find the next limit.',
    lld:'PartitionedLog caps writes per shard. This first estimate assumes an even distribution, with no single hot conversation.',
    hld:'A router assigns rooms to log shards. More shards improve aggregate write bandwidth. Keep one room on the same shard to preserve local ordering.',
    failure:'With two shards at 250 writes/s and 1,000 sends/s, half the writes fail. Restore write throughput and check whether delivery can keep up.',
    challenge:'Why can adding log shards expose a new problem?',answer:'More commits reach fan-out. At two recipients per message, 1,000 commits/s create 2,000 deliveries/s.',
    defaults:{visitors:10000,members:2,workers:50},preset:{visitors:10000,nodes:2,writes:250}
  },{
    title:'Handle a hot room',goal:'One room dominates traffic. Test why evenly balanced capacity estimates fail and how splitting a hot stream changes the result.',
    lld:'RoomRouter separates hot and ordinary messages. The log gives the hot stream its configured partitions first, then fills spare slots with ordinary traffic.',
    hld:'Stripe a popular room across several shards. This increases write capacity but needs sequence numbers and a merge reader for ordered history. The simulation models throughput only.',
    failure:'At 10,000 sends/s, 60% in one room needs 6,000 writes/s on its route. Idle capacity elsewhere cannot accept that room until its route changes.',
    challenge:'Why might ten shards at 1,000 writes/s still reject 5,000 sends/s?',answer:'Only one shard takes the 6,000 hot messages. It fits 1,000. The other 4,000 ordinary messages fit elsewhere. Six hot partitions remove that constraint in this idealized model.',
    defaults:{visitors:100000,web:12,nodes:10,writes:1000,members:2,workers:500},preset:{visitors:100000,hot:60,stripes:1}
  }
];
const names={browser:'Sender',api:'Socket gateway',log:'Message log',router:'Room router',receipt:'Retry check',room:'Room fan-out',outbox:'Delivery queue',push:'Delivery pool',sync:'Inbox sync',direct:'Live socket',inbox:'Recipient'};
export const chapters=[...lessons,...advancedLessons].map((lesson,i)=>{
  const n=i+1;
  const config={browser:['visitors','burst'],api:['web']};
  if(n>=7)config.router=['hot','stripes'];
  if(n>=2)config.log=n>=6?['writes','nodes']:['writes'];
  if(n>=3)config.receipt=['retry','dedup'];
  if(n>=5)config.room=['members'];
  if(n>=4){config.outbox=[];config.push=['workers','offline'];}
  else config[n===1?'direct':'sync']=['offline'];
  config.inbox=[];
  return {...lesson,n,id:'chat'+n,names:{...names,...advancedNames},fields:n>=8?advancedConfig(n):config,limits:fields,defaults:{
    ...Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f[3]])),burst:false,retry:false,dedup:n>=4,monotonic:true,
    ...(n>=8?{visitors:100,members:1}:{}),...lesson.defaults
  }};
});
export const chatFor=id=>chapters.find(c=>c.id===id);

export function chatDemand(project,d){
  const value={...project.defaults,...d};
  for(const [k,[name,min,max]] of Object.entries(fields)){
    if(!Number.isInteger(value[k])||value[k]<min||value[k]>max)throw Error(name+' must be an integer between '+min+' and '+max+'.');
  }
  for(const k of Object.keys(chatToggles))if(typeof value[k]!=='boolean')throw Error('Invalid setting '+k);
  return value;
}

export function chatSummary(rows){
  const sum=k=>rows.reduce((n,r)=>n+r[k],0);
  return {Sent:sum('arrivals'),Rejected:sum('rejected'),Lost:sum('dropped'),'Extra sends':sum('duplicates'),Delivered:sum('delivered'),Waiting:rows.at(-1).queued};
}
const descriptions={
  browser:'Mira sends this batch with a stable ID.',api:'The gateway admits sends up to its combined capacity.',
  log:'Only accepted writes advance the durable log.',router:'The router separates hot-room traffic before writing.',
  receipt:'A repeated ID should create no additional work.',room:'One send becomes a job for each recipient.',
  outbox:'Add jobs to the previous balance.',push:'Workers take jobs while recipients are online.',
  direct:'Jo needs a live connection to receive this push.',sync:'Jo resumes after the last delivered position.',
  inbox:'Jo and the other recipients receive these deliveries.'
};
export function chatStep(project,result,index,row){
  if(project.n>=8){
    const step=advancedStep(result,index);
    if(step)return step;
  }
  const [t,key,input,ok]=result.events[index],s=result.settings;
  const gap=input-ok,loss=gap>0;
  let label='rejected',tip=descriptions[key]||'Follow the connected component.',patch;
  const peak=Math.max(...result.events.filter(e=>e[1]===key).map(e=>e[2]));
  if(loss){
    switch(key){
      case 'api':patch={web:Math.ceil(peak/1000)};tip='Each gateway admits 1,000 sends/s.';break;
      case 'direct':label='lost';tip='An offline socket has no history. Try online, then add storage in stage 2.';patch={offline:0};break;
      case 'sync':label='unread';tip='Stored safely until Jo reconnects. Try the same sends online.';patch={offline:0};break;
      case 'receipt':label='duplicate sends';tip='Record the batch ID before replaying delivery.';patch={dedup:true};break;
      case 'push':{
        label='waiting';
        if(t<=s.OFFLINE){tip='Delivery is paused. Restore connectivity before sizing the pool.';patch={offline:0};}
        else{
          const jobs=Math.max(...result.events.filter(e=>e[1]==='outbox').map(e=>e[2]));
          const needed=Math.ceil(jobs/40);
          tip='Each worker drains 40 jobs/s. Peak new work is '+jobs.toLocaleString('en-US')+'/s.';
          if(needed>s.WORKERS&&needed<=fields.workers[2])patch={workers:needed};
          else if(s.OFFLINE)patch={offline:0};
          else tip+=' Spread the burst or reduce recipients.';
        }
        break;
      }
      case 'log':{
        const shards=s.NODES||1,rate=s.WRITES,hot=Math.floor(peak*(s.HOT||0)/100);
        const need=Math.ceil(peak/rate);
        if(project.n>=6&&need>shards&&need<=1000){patch={nodes:need};tip='Total log capacity is below the offered write rate.';}
        else if(project.n===7&&hot>Math.min(shards,s.STRIPES)*rate&&Math.ceil(hot/rate)<=shards){
          patch={stripes:Math.ceil(hot/rate)};tip='The hot room cannot use spare shards until its route is split.';
        }else{patch={writes:Math.ceil(peak/shards)};tip='Increase the per-shard write budget.';}
        break;
      }
      default:
        if(row.extra?.type==='mirror')label='copies dropped';
        tip='Check the capacity and pass rate on this component.';
    }
  }
  return {label,tip,patch};
}
