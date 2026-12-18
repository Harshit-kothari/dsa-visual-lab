// Original views of the five next-company execution stories. These renderers
// display recorded proofs and item identities; none searches for a future answer.
const NS = 'http://www.w3.org/2000/svg';
const node = (tag, cls = '', text) => { const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=String(text);return n; };
const shape = (tag, attrs = {}, text) => { const n=document.createElementNS(NS,tag);for(const [key,value]of Object.entries(attrs))n.setAttribute(key,String(value));if(text!==undefined)n.textContent=String(text);return n; };
const finite = value => typeof value==='number'&&Number.isFinite(value);
const list = (frame,...names) => {for(const name of names)if(Array.isArray(frame.arrays?.[name]))return frame.arrays[name];return null;};
function actor(n,key,role='cell',value=n.textContent){n.dataset.motionKey=`cn:${key}`;n.dataset.motionRole=role;n.dataset.motionValue=typeof value==='object'?JSON.stringify(value):String(value??'');return n;}
function scene(host,cls){const n=node('div',`cn-scene cn-${cls}`);host.append(n);return n;}
function canvas(host,context,height,label){const width=Math.max(280,Math.min(900,context.width||650)),svg=shape('svg',{width,height,viewBox:`0 0 ${width} ${height}`,class:'cn-canvas',role:'img','aria-label':label});host.append(svg);return {svg,width};}
function text(svg,x,y,value,cls='cn-text'){const n=shape('text',{x,y,class:cls,'text-anchor':'middle','dominant-baseline':'middle'},value);svg.append(n);return n;}
function label(host,value){host.append(node('div','cn-label',value));}
function caption(host,value){host.append(node('p','cn-caption',value));}
function metrics(host,fields){const row=node('div','cn-metrics');for(const [name,value]of fields)if(finite(value)||typeof value==='string'||typeof value==='boolean'){const entry=node('div','cn-metric');entry.append(node('small','',name),actor(node('strong','',value),`metric:${name}`,'value',value));row.append(entry);}if(row.children.length)host.append(row);}
function spanPairs(chars,span){
  if(!Array.isArray(span)||span.length!==2)return [];
  const stack=[],pairs=[];
  for(let i=span[0];i<=span[1];i++){if(chars[i]==='(')stack.push(i);else if(chars[i]===')'&&stack.length)pairs.push([stack.pop(),i]);}
  return pairs;
}

function bracketBridges(host,frame,input,context={}){
  if(typeof input.s!=='string')return false;
  const view = scene(host, 'bracket-bridges');
  const story = frame.story?.type === 'bracket-span' ? frame.story : {};
  const chars = [...input.s], current = Number.isInteger(story.current) ? story.current : null;
  const candidate = story.candidate || [], best = story.bestSpan || [];
  const strip = node('div', 'cn-bridge-strip');
  view.append(strip);
  const { svg } = canvas(strip, context, 205, 'Matched pairs and longest balanced segment');
  const width = Math.max(chars.length * 29 + 46, Math.min(context.width || 650, 900));
  svg.setAttribute('width', width);
  svg.setAttribute('viewBox', `0 0 ${width} 205`);
  svg.style.minWidth = width + 'px';
  const gap=(width-46)/Math.max(1,chars.length),x=i=>23+(i+.5)*gap;
  svg.append(shape('line',{x1:18,y1:138,x2:width-18,y2:138,class:'cn-bracket-baseline'}));
  if(best.length===2){const band=actor(shape('rect',{x:x(best[0])-gap*.43,y:115,width:(best[1]-best[0]+.86)*gap,height:44,rx:6,class:'cn-bracket-best'}),'bracket-best-span','node',best);band.dataset.span=JSON.stringify(best);svg.append(band);}
  const pairs=new Map();
  for(const pair of spanPairs(chars,best))pairs.set(pair.join(':'),{pair,candidate:false});
  for(const pair of spanPairs(chars,candidate))pairs.set(pair.join(':'),{pair,candidate:true});
  for(const {pair:[left,right],candidate:active}of pairs.values()){
    const depth=Math.min(89,25+(right-left)*9),bridge=actor(shape('path',{d:`M${x(left)},118 C${x(left)},${118-depth} ${x(right)},${118-depth} ${x(right)},118`,class:`cn-bracket-bridge${active?' is-candidate':''}`}),`bracket-pair:${left}:${right}`,'edge',`${left}:${right}`);
    bridge.dataset.pair=JSON.stringify([left,right]);svg.append(bridge);
  }
  const lengths=list(frame,'endingLengths');
  chars.forEach((char,i)=>{
    const glyph=actor(shape('text',{x:x(i),y:136,class:`cn-bracket-glyph${i===current?' is-current':''}`,'text-anchor':'middle','dominant-baseline':'middle'},char),`bracket:${i}`,'cell',char);svg.append(glyph);text(svg,x(i),174,i,'cn-small');
    if(lengths&&current!==null&&i<=current)text(svg,x(i),193,`${lengths[i]}`,'cn-tiny');
  });
  if(current!==null&&current>=0&&current<chars.length)svg.append(actor(shape('path',{d:`M${x(current)-4},103 L${x(current)},109 L${x(current)+4},103`,class:'cn-bracket-pointer'}),'bracket-cursor','pointer',current));
  const stack=list(frame,'stack');if(stack){const boundary=node('div','cn-boundary-rack');boundary.append(node('small','','Unmatched boundaries'));for(const [i,value]of stack.entries())boundary.append(actor(node('span','',value),`boundary:${i}`,'cell',value));view.append(boundary);}
  if (current >= 0 && strip.clientWidth) strip.scrollLeft = Math.max(0, x(current) - strip.clientWidth * .72);
  if (!chars.length) text(svg, width/2, 104, 'No brackets to pair');
  const length = candidate.length === 2 ? candidate[1] - candidate[0] + 1 : 0;
  const opening = frame.vars?.opening;
  metrics(view, [['Length ending here', current >= 0 && current !== null ? length : undefined],
    ['Longest so far', frame.vars?.best], ['Boundary', frame.vars?.boundary],
    ['Opening tested', current !== null && chars[current] === ')' && opening >= 0 ? opening : undefined]]);
  let hint = 'A blue arch pairs two brackets. The green strip keeps the longest balanced stretch so far.';
  if (current !== null && current >= 0) {
    if (length) hint = `The stretch from ${candidate[0]} through ${candidate[1]} contains ${length} brackets. Every opening has a partner inside it.`;
    else if (chars[current] === '(') hint = `The opening at index ${current} still needs a closing partner. A balanced stretch cannot end here.`;
    else hint = `Nothing can pair with this closing bracket. A new balanced stretch must start after index ${current}.`;
  }
  caption(view, hint);
  return true;
}

function squareTiles(host,frame,input,context={}){
  if(!Array.isArray(input.matrix))return false;
  const view=scene(host,'square-tiles'),story=frame.story?.type==='square-tiles'?frame.story:{},matrix=input.matrix,rows=matrix.length,cols=matrix[0]?.length||0,current=story.current,candidate=story.candidate,best=story.bestSquare,cell=Math.min(43,(Math.max(280,Math.min(900,context.width||650))-44)/Math.max(1,cols)),height=Math.max(95,rows*cell+45),{svg,width}=canvas(view,context,height,'Binary tiles with recorded candidate and best all-one squares'),left=(width-cols*cell)/2,top=18;
  const outline=(square,key,cls)=>{
    if(!square||!Number.isInteger(square.side)||square.side<=0)return;
    const rect=actor(shape('rect',{x:left+square.column*cell+1,y:top+square.row*cell+1,width:square.side*cell-2,height:square.side*cell-2,rx:5,class:cls}),key,'node',square);
    rect.dataset.row=String(square.row);rect.dataset.column=String(square.column);rect.dataset.side=String(square.side);svg.append(rect);
  };
  outline(best,'best-square','cn-square-best');
  const lengths=list(frame,'cornerLengths');
  matrix.forEach((row,r)=>row.forEach((value,c)=>{
    const isOne=Number(value)===1,active=Array.isArray(current)&&r===current[0]&&c===current[1],tile=actor(shape('rect',{x:left+c*cell+3,y:top+r*cell+3,width:cell-6,height:cell-6,rx:4,class:`cn-square-cell${isOne?' is-one':''}${active?' is-current':''}`}),`square-tile:${r}:${c}`,'cell',value);svg.append(tile);text(svg,left+(c+.5)*cell,top+(r+.47)*cell,value,'cn-tile-text');
    const proved=Array.isArray(current)&&(r<current[0]||r===current[0]&&c<=current[1]);if(lengths&&proved)text(svg,left+(c+.5)*cell,top+(r+.79)*cell,`↖ ${lengths[r]?.[c]??0}`,'cn-tile-badge');
  }));
  outline(candidate,'candidate-square',`cn-square-candidate${story.valid===false?' is-invalid':''}`);
  if(candidate){const status=node('div',`cn-square-status${story.valid===false?' is-invalid':''}`,story.valid===false?'Blocked by a zero':'All tiles are ones');status.dataset.proved=String(story.valid!==false);view.append(status);}
  metrics(view, [['Side', candidate?.side ?? frame.vars?.side], ['Best area', frame.vars?.bestArea],
    ['Row', current?.[0]], ['Column', current?.[1]]]);
  let hint = 'Find the largest square of ones. The green border remembers the best square so far.';
  if (current && lengths) {
    const [r,c] = current;
    const support = [lengths[r-1]?.[c] ?? 0, lengths[r]?.[c-1] ?? 0, lengths[r-1]?.[c-1] ?? 0];
    hint = candidate
      ? `Above, left and diagonal support sides of ${support.join(', ')}. The smallest limits this corner to 1 + ${Math.min(...support)} = ${candidate.side}.`
      : 'A zero breaks the square. The side length at this corner is zero.';
  } else if (candidate) {
    hint = story.valid === false
      ? 'Growing this square would keep the same zero inside. Move on to the next corner.'
      : `All ${candidate.side} rows and columns fit. This square covers ${candidate.side} × ${candidate.side} = ${candidate.side ** 2} cells.`;
  }
  caption(view, hint);
  return true;
}

function wordCars(host,frame,input,context={}){
  if(typeof input.s!=='string')return false;
  const view=scene(host,'word-train'),story=frame.story?.type==='word-train'?frame.story:{},words=input.s.split(' ').filter(Boolean),output=Array.isArray(story.output)?story.output:[],characters=Array.isArray(story.characters)?story.characters:null,current=Number.isInteger(story.current)?story.current:null;
  function train(values, key, active, cls) {
    const track = node('div', 'cn-train-track ' + cls);
    if (!values.length) track.append(node('span', 'cn-empty-train', 'Empty track'));
    let focus;
    values.forEach((word, i) => {
      const car = actor(node('div', 'cn-word-car' + (i === active ? ' is-current' : '')), key + ':' + i, 'node', word);
      car.append(node('strong', '', word), node('i', 'cn-train-wheel'), node('i', 'cn-train-wheel second'));
      car.dataset.word = word;
      track.append(car);
      if (i === active) focus = car;
    });
    view.append(track);
    if (focus && track.clientWidth) track.scrollLeft = focus.offsetLeft + (focus.offsetWidth - track.clientWidth) / 2;
  }
  label(view, 'Starting order');
  train(words,'source-word',characters ? null : current,'cn-source-train');
  if(characters){label(view,'Character buffer');const buffer=node('div','cn-character-buffer'),start=frame.vars?.start,end=frame.vars?.end;characters.forEach((char,i)=>{const tile=actor(node('span',`cn-buffer-character${finite(start)&&i>=start&&i<=end?' is-current':''}${char===' '?' is-space':''}`,char===' '?'·':char),`word-character:${i}`,'cell',char);tile.dataset.character=char;buffer.append(tile);});view.append(buffer);}
  label(view, 'Departure order');
  train(output, 'output-word', output.length - 1, 'cn-departure-train');
  metrics(view,[['Words ready', `${output.length} / ${words.length}`]]);
  const hint = characters
    ? (output.length ? `The letters in “${output.at(-1)}” are back in order. Leave this car in place.`
                     : 'The train has turned around. Each word is also backward, so flip each car once more.')
    : (output.length ? `Move “${output.at(-1)}” from position ${current} to the end of the departure train.`
                     : 'Each car holds one word. Empty spaces between cars collapse to a single space.');
  caption(view, words.length ? hint : 'There are no words to move. The result is an empty string.');
  return true;
}

function rotationWheel(host,frame,input,context={}){
  if(!Array.isArray(input.nums))return false;
  const view = scene(host,'rotation-wheel');
  const story = frame.story?.type === 'rotation-wheel' ? frame.story : {};
  const order = Array.isArray(story.order) ? story.order : input.nums.map((_,i) => i);
  const active = new Set(story.active || []), seated = new Set(order.filter(Number.isInteger));
  const carried = Number.isInteger(story.carriedId) ? story.carriedId : null, n = input.nums.length;
  const {svg,width} = canvas(view,context,274,'Numbered seats and the passenger currently being carried');
  const cx = width / 2, cy = 137, radius = 99;
  const side = Math.min(34, Math.max(20, 2 * Math.PI * radius / Math.max(1,n) * .76));
  svg.dataset.order=JSON.stringify(order);svg.dataset.carriedId=carried===null?'':String(carried);
  svg.append(shape('circle',{cx,cy,r:radius,class:'cn-wheel-track'}));
  const item=(id,x,y,isCarried=false)=>{
    const passenger=actor(shape('rect',{x:x-side/2,y:y-side/2,width:side,height:side,rx:6,class:`cn-wheel-item${isCarried?' is-carried':''}`}),`rotation-item:${id}`,'node',input.nums[id]);passenger.dataset.originalId=String(id);passenger.dataset.value=String(input.nums[id]);svg.append(passenger);
    const glyph=actor(shape('text',{x,y:y-2,class:'cn-wheel-value','text-anchor':'middle','dominant-baseline':'middle'},input.nums[id]),`rotation-label:${id}`,'node',input.nums[id]);if (String(input.nums[id]).length * 7 > side - 3) {
      glyph.setAttribute('textLength', side-3);
      glyph.setAttribute('lengthAdjust','spacingAndGlyphs');
    }
    glyph.dataset.originalId=String(id);svg.append(glyph);actor(text(svg,x,y+side*.29,`id ${id}`,'cn-wheel-id'),`rotation-id:${id}`,'node',id);
  };
  order.forEach((id,seat)=>{const angle=-Math.PI/2+seat*2*Math.PI/Math.max(1,n),x=cx+Math.cos(angle)*radius,y=cy+Math.sin(angle)*radius,seatNode=shape('circle',{cx:x,cy:y,r:side*.62,class:`cn-wheel-seat${active.has(seat)?' is-active':''}${id===null?' is-hole':''}`});seatNode.dataset.seat=String(seat);svg.append(seatNode);text(svg,cx+Math.cos(angle)*(radius+27),cy+Math.sin(angle)*(radius+27),seat,'cn-small');if(Number.isInteger(id))item(id,x,y);else text(svg,x,y,'·','cn-hole-text');});
  const k=n?input.k%n:0;text(svg,cx,cy-21,`right ${k}`,'cn-wheel-direction');
  if(carried!==null&&!seated.has(carried)){item(carried,cx,cy+15,true);text(svg,cx,cy+49,'carried passenger','cn-small');}else text(svg,cx,cy+12,n?'id = starting seat':'empty wheel','cn-small');
  if(!n)text(svg,cx,cy+64,'There are no seats to move.','cn-small');
  const {phase} = story, {current, next, left, right, moved} = frame.vars || {};
  const stages = { all:'Reverse all', front:'Reverse front', back:'Reverse back', cycle:'Carry', buffer:'Write' };
  metrics(view, [['Move', stages[phase]], ['Placed', moved], ['Carrying ID', carried], ['From seat', current], ['To seat', next]]);
  let hint = 'The outside numbers are seats. The small ID stays with its passenger, even when two passengers have equal values.';
  if (phase === 'buffer' || phase === 'cycle') {
    hint = `Seat ${current} moves to (${current} + ${k}) mod ${n} = ${next}.`;
    if (carried !== null) hint += ` Carry passenger ${carried} to the next seat in the cycle.`;
    else if (phase === 'cycle') hint += ' This closes the cycle.';
  } else if (stages[phase]) hint = `Swap the passengers in seats ${left} and ${right}. Work inward until this block is reversed.`;
  caption(view, hint);
  return true;
}

function profitCalendar(host,frame,input,context={}){
  if(!Array.isArray(input.startTime)||!Array.isArray(input.endTime)||!Array.isArray(input.profit))return false;
  const view=scene(host,'profit-calendar'),story=frame.story?.type==='job-timeline'?frame.story:{},jobs=Array.isArray(story.jobs)?story.jobs:input.startTime.map((start,id)=>({id,start,end:input.endTime[id],profit:input.profit[id]})),chosen=new Set(story.chosen||[]),settled=Array.isArray(story.settled)?new Set(story.settled):new Set(Number.isInteger(story.settled)?Array.from({length:story.settled},(_,i)=>i):[]),height=Math.max(105,jobs.length*30+52),{svg,width}=canvas(view,context,height,'Job times and profits with the best compatible schedule so far'),low=jobs.length?Math.min(...jobs.map(j=>j.start)):0,high=Math.max(1,...jobs.map(j=>j.end)),span=Math.max(1,high-low),left=58,right=width-20,time=value=>left+(value-low)/span*(right-left);
  svg.append(shape('line',{x1:left,y1:22,x2:right,y2:22,class:'cn-calendar-axis'}));
  const ticks = [...new Set(jobs.flatMap(job=>[job.start,job.end]))].sort((a,b)=>a-b);
  let lastLabel = -Infinity;
  for (const tick of ticks) {
    const x = time(tick);
    svg.append(shape('line', {x1:x,y1:24,x2:x,y2:height-18,class:'cn-calendar-grid'}));
    if (x - lastLabel >= 36) { text(svg,x,11,tick,'cn-small'); lastLabel = x; }
  }
  jobs.forEach((job,i) => {
    const y = 35 + i * 30, start = time(job.start), end = time(job.end);
    const classes = ['cn-job-block', chosen.has(job.id) && 'is-chosen', job.id === story.active && 'is-active', settled.has(i) && 'is-settled'];
    const block = actor(shape('rect',{x:start,y,width:Math.max(2,end-start),height:22,rx:5,class:classes.filter(Boolean).join(' ')}),
      `job:${job.id}`, 'node', `${job.start}:${job.end}:${job.profit}:${chosen.has(job.id)}`);
    block.dataset.jobId = String(job.id);
    block.dataset.chosen = String(chosen.has(job.id));
    block.dataset.settled = String(settled.has(i));
    svg.append(block);
    actor(text(svg,23,y+11,`job ${job.id}`,'cn-small'), `job-label:${job.id}`, 'node');
    const center = Math.max(left + 20, Math.min(right - 20, (start + end) / 2));
    actor(text(svg,center,y+11,`+${job.profit}`,'cn-job-profit'), `profit:${job.id}`, 'node');
    if (settled.has(i)) text(svg,46,y+11,'✓','cn-job-check');
  });
  const plan = node('div','cn-job-witness');
  plan.append(node('small','','Best schedule so far'));
  if (!chosen.size) plan.append(node('span','cn-no-witness','No jobs selected'));
  for (const id of story.chosen || []) plan.append(actor(node('span','cn-witness-job',`job ${id}`),`witness-job:${id}`,'cell',id));
  view.append(plan);
  const {take, skip, best} = frame.vars || {};
  metrics(view, [['Take', take], ['Skip', skip], ['Best profit', best]]);
  const job = jobs.find(j => j.id === story.active);
  const detail = job && finite(take) && finite(skip)
    ? `Job ${job.id} runs from ${job.start} to ${job.end}. Taking it earns ${job.profit} + ${take - job.profit} from compatible work. ${take > skip ? 'Take it' : 'Skip it'} for a total of ${best}.`
    : 'Pick jobs that fit together. One job can start at the exact moment another ends.';
  caption(view, detail);
  return true;
}

export const definitions=[
  ['longest-valid-parentheses','bracket-bridges','Build a bracket bridge','Find the longest unbroken stretch of pairs',bracketBridges],
  ['maximal-square','square-tiles','Grow a square of tiles','A single zero blocks a larger square',squareTiles],
  ['reverse-words-in-a-string','word-train','Reverse the word train','Keep the letters inside each car in order',wordCars],
  ['rotate-array','rotation-wheel','Ride the rotation wheel','Follow each passenger by its starting seat',rotationWheel],
  ['maximum-profit-in-job-scheduling','profit-calendar','Plan the most profitable day','Green jobs make up the best schedule so far',profitCalendar]
];
