import {lesson} from './course.js';
import {scenario,blue,green,red,grey,ink,fmt} from './drawing.js';

// Keep the walkthrough and custom replay on one calculation. A run supplies
// narration, a short diagram caption and a drawing for the current input.
export const extraInputs={};
export const extraModels={};
export const extraCosts={};
export const extraPractice={};
export const extraExamples={};
export const workshops=[];
let section;
function group(id,title,subtitle,drill,term,definition){
  section={id,title,subtitle,scope:subtitle,drill,terms:[[term,definition]],lessons:[]};
  workshops.push(section);
}
function lab(id,title,goal,nodes,labels,domain,compute,question,answer,cost,prompt,hint,check,python){
  const [name,min,max,start,other,second,low,high,base]=domain;
  const steps=labels.split('|'),captions=compute(start,base).story;
  const routes=({
    skew:['02','01','23','12','30'],fencing:['01','12','03','13','30'],
    lru:['01','12','23','12','30'],framing:['01','12','23','12','23'],
    wal:['01','12','23','12','23'],mvcc:['01','10','21','01','10'],
    balancer:['01','12','23','12','23'],rook:['01','12','23','12','23'],
    factory:['01','12','23','02','23'],consumers:['01','12','23','01','23']
  })[id]||['01','12','23','12','30'];
  section.lessons.push(lesson(id,title,goal,nodes,steps.map((label,i)=>[routes[i],label,captions[i]]),question,answer));
  section.terms.push([title,goal]);
  extraInputs[id]=[min,max,second,low,high,base];
  extraModels[id]=scenario(name,[start,other],(g,n,i,f,b=base)=>{
    const result=compute(n,b),c=f?green:i===2?red:blue;
    g.text(180,19,steps[i],ink,14);
    result.draw(g,i,f,c);
    g.move(g.text(180,183,result.notes[i],c,13),0,7);
    return n===start&&b===base&&!g.comparing?result.notes[i]:result.story[i];
  });
  extraCosts[id]=cost;
  extraPractice[id]=[prompt,hint,check];
  if(python)extraExamples[id]=python;
}

function lanes(g,i,labels,values,max){
  labels.forEach((label,j)=>g.bar(53+j*42,label,values[j],max,fmt(values[j]),j===2?green:j===1&&i===2?red:blue));
}
function chain(g,i,labels,values,c){
  labels.forEach((label,j)=>{
    const x=57+j*123;
    g.card(x,94,label,values[j],j<=i?c:grey,103);
    if(j&&j<=i)g.wire(x-70,94,x-54,94,c);
  });
}
group('creation','Creation and lifetime','Choose who builds an object, who can share it and which decisions should vary independently.','Build two themed document editors. Add a new export type without copying a toolbar or sharing a draft.','Lifetime','A resource can live for one operation, one session or the life of a process. Scope mutable data to its owner.');

lab('factory','Factory method','A factory method moves the choice of product into a creator. Imagine adding an image decoder to several import screens.','Designer|Screen|Decoder|Test',
'Add a format|Copy the selection logic|Miss one branch|Delegate construction|Test the new decoder',
['Import screens',1,80,5,1,'Existing formats',1,30,3],(n,b)=>({
 story:[`Each of ${n} screens imports ${b} formats. Add one format while keeping the same import workflow.`,`With one branch per format in every screen you maintain ${n*b} decisions before this change.`,`Updating only the first screen leaves ${n-1} behind. ${n===1?'One caller hides duplication.':'Those screens reject valid files.'}`,`Move the shared import workflow into a creator. A subclass supplies the decoder through one overridable method. Wire it into all screens.`,`Test all ${n} screens with the new creator. Keep ${b+1} format tests for the decoder contract.`],
 notes:[n+' screens',n*b+' branches',n-1+' missed screens','One creation hook',b+1+' decoder types'],
 draw(g,i,f,c){chain(g,i,['Screens',f?'Creator':'Branches','Supported'],[n,f?1:n*b,i<2?0:f?n:1],c);}
}),'When is a simple function enough?','When callers can pass a constructor directly and there is no shared workflow to inherit.','Extra subclasses complicate navigation. Inject a callable for a small family.',
'Three screens must open compressed logs. How do you add a decoder once?','Separate opening a file from decoding its bytes.','Put the opening workflow in one reader. Override decoder construction and test all three screens with the same compressed fixture.',
`class Importer:
    def make_decoder(self):
        return str.lower

    def run(self, data):
        return self.make_decoder()(data.strip())

class UpperImporter(Importer):
    def make_decoder(self):
        return str.upper

assert UpperImporter().run(" cat ") == "CAT"`);

lab('family','Abstract factory','An abstract factory creates compatible objects together. A theme must supply matching buttons and menus.','Theme|Page|Widgets|Preview',
'Choose a theme|Mix independent choices|Count mismatches|Build as one family|Verify compatibility',
['Themes',1,20,3,1,'Pages',1,100,4],(n,b)=>({
 story:[`Each of ${b} pages needs one button and one menu in the same theme. There are ${n} themes.`,`Choosing independently allows ${n} × ${n} = ${n*n} pairs per page.`,`Only ${n} pairs match. This leaves ${n*n-n} invalid pairings per page. One theme hides the risk.`,`Give the page a theme factory. Ask it for both widgets so one selection determines both styles.`,`Render ${b*n} page and theme combinations. Check the button and menu always share the chosen theme.`],
 notes:[n+' themes',n*n+' pairs per page',n*n-n+' incompatible','One family per page',b*n+' preview checks'],
 draw(g,i,f,c){const d=114/n;for(let x=0;x<n;x++)for(let y=0;y<n;y++)if((i>0&&!f)||x===y)g.rect(123+x*d,39+y*d,d*.88,d*.88,x===y?green:i===2?red:grey,'none',1);g.text(55,97,'Button',ink);g.text(298,97,'Menu',ink);}
}),'What happens when adding a slider?','Every family must now supply a slider, even if adding a theme was easy.','Adding a product type changes the factory interface and all implementations.',
'Build a chart and legend for both light and dark modes. Prevent mixed palettes.','Which object should choose the colors for both elements?','Inject a palette factory at the page boundary. Render each pair and assert matching palettes.',
`class Theme:
    def __init__(self, color):
        self.color = color

    def button(self):
        return ("button", self.color)

    def menu(self):
        return ("menu", self.color)

night = Theme("navy")
assert night.button()[1] == night.menu()[1]`);

lab('singleton','Singleton and scope','A singleton shares one instance inside its scope. A global cart accidentally shares orders between shoppers.','Shopper|Session|Cart|Receipt',
'Open sessions|Share one instance|Inspect one receipt|Scope by session|Check isolation',
['Shoppers',1,200,4,1,'Items each',1,50,3],(n,b)=>({
 story:[`${n} shoppers add ${b} items each. Each receipt should contain only that shopper’s items.`,`A process-wide cart receives every addition. It now contains ${n*b} items.`,`One receipt shows ${n*b} items. ${(n-1)*b} belong to others. With one shopper this bug is invisible.`,`Construct one cart per session. Pass the right instance to checkout. Share only immutable configuration.`,`Check each of the ${n} carts has ${b} items. Empty one cart and confirm all others retain their items.`],
 notes:[n+' shoppers','Shared state',(n-1)*b+' unrelated items',n+' separate carts',b+' items on each receipt'],
 draw(g,i,f,c){g.dots(49,Math.min(n,10),10);g.wire(180,62,180,91,c);g.card(180,121,f?'My cart':'Global cart',i?(f?b:n*b):0,c,145);}
}),'Can a singleton coordinate multiple processes?','Each process can have its own instance. A shared invariant needs a common authority.','Explicit scopes require setup and cleanup when sessions end.',
'Two tests write to the same fake database. How do you remove ordering dependencies?','Think about the lifetime of a fixture.','Construct a new fake per test and inject it. Run the tests in both orders and verify no rows leak.',
`carts = {name: [] for name in ("Jo", "Kim")}
carts["Jo"].append("pear")
assert carts["Kim"] == []
assert carts["Jo"] is not carts["Kim"]`);

lab('bridge','Bridge pattern','A bridge separates two dimensions that change independently. Reports have a layout and an output device.','Author|Report|Printer|Output',
'List the two dimensions|Subclass every pair|Add a new printer|Compose at runtime|Exercise every pairing',
['Layouts',1,80,6,1,'Devices',1,40,4],(n,b)=>({
 story:[`A report has one of ${n} layouts and prints on one of ${b} device types.`,`Naming a class for every combination creates ${n*b} concrete combinations.`,`A new printer requires ${n} more pair classes. A single layout may not justify a bridge.`,`Have each layout delegate drawing to an injected device interface. Implement the new printer once.`,`Maintain ${n+b+1} layout and device implementations. Still test ${n*(b+1)} combinations because integration can fail.`],
 notes:[n+' layouts · '+b+' devices',n*b+' classes',n+' additions','One device adapter',n*(b+1)+' combinations'],
 draw(g,i,f,c){g.card(67,57,'Layout',n,blue,112);g.card(293,57,'Device',b+(i>=2?1:0),c,112);if(i)g.wire(124,57,236,57,c);g.card(180,131,f?'Implementations':'Pair classes',f?n+b+1:n*(b+(i>=2?1:0)),c,178);}
}),'Does composition remove the test matrix?','No. The number of implementations and the number of possible combinations measure different things.','An additional interface adds indirection and may hide device-specific features.',
'Support three remote controls and four televisions. Add a fifth television.','Count implementations and compatibility tests separately.','Implement one new television behind the device interface. Check the three new remote and television pairs.',
`class Report:
    def __init__(self, device):
        self.device = device

    def print_title(self, title):
        self.device(title.upper())

lines = []
Report(lines.append).print_title("total")
assert lines == ["TOTAL"]`);

group('wrappers','Sharing and wrapping objects','Add behavior, delay work, share immutable data and visit one value at a time.','Design a gallery for a low-memory phone. Decide which assets to load, share or discard.','Delegation','An object forwards part of its work to another object while keeping control over the caller’s contract.');
lab('decorator','Decorator order','A decorator adds behavior around an existing operation. Discounts must apply to goods before adding delivery.','Buyer|Basket|Wrappers|Total',
'Price the basket|Add delivery first|Apply half price|Wrap in reverse order|Check the difference',
['Goods in cents',0,9999,800,101,'Delivery in cents',0,999,100],(n,b)=>{
 const wrong=Math.floor((n+b)/2),ok=Math.floor(n/2)+b;
 return {story:[`Goods cost ${n}¢. Charge ${b}¢ delivery without discount. Round half cents down.`,`Wrapping goods with shipping first gives ${n+b}¢. The discount now sees this larger price.`,`Half of the whole bill gives ${wrong}¢. The store loses ${ok-wrong}¢ compared with its rule.`,`Wrap goods in the discount first. The inner operation returns ${Math.floor(n/2)}¢. Apply shipping on the outside.`,`Charge ${ok}¢. Compare with ${wrong}¢ and test an odd number of cents as well.`],
 notes:[n+'¢ goods',n+b+'¢ before discount',wrong+'¢ charged','Discount inside shipping',ok+'¢ due'],
 draw(g,i,f,c){g.rect(54,36,252,121,'#f4f7ff',c);g.text(180,56,f?'Delivery':'Discount');g.rect(93,66,174,80,'white',blue);g.text(180,87,f?'Discount':'Delivery');g.card(180,121,'Goods '+n+'¢','',c,135);}
}},'Why does order matter?','The discount changes everything inside it. Keep exempt charges outside.','Every new wrapper creates ordering decisions and another layer to debug.',
'Add a 20% coupon to a 500¢ order with 50¢ shipping. Shipping is exempt.','Which operation should see only the goods?','Discount the goods to 400¢ then add 50¢. A total of 440¢ exposes the wrong order.',
`def half(price):
    return lambda: price() // 2

def ship(price):
    return lambda: price() + 100

goods = lambda: 800
assert ship(half(goods))() == 500
assert half(ship(goods))() == 450`);
lab('proxy','Virtual proxy','A proxy stands in for a costly object until someone actually needs it. A gallery opens before photos load.','Viewer|Gallery|Proxy|Storage',
'Open thumbnails|Fetch originals|Measure wasted bytes|Load on demand|Count real downloads',
['Photos',1,500,60,3,'Photos opened',0,500,4],(n,b)=>{
 const used=Math.min(n,b),waste=(n-used)*2;
 return {story:[`List ${n} thumbnails. At most ${used} originals will be opened. Ignore thumbnail bytes.`,`Loading each 2 MB original at startup transfers ${2*n} MB.`,`${waste} MB serve no view. If every original is opened there is no bandwidth saving.`,`Give each thumbnail a proxy with an ID. Fetch on first open and reuse that image while resident.`,`Opening ${used} different photos transfers ${2*used} MB. Reopen one without eviction and expect no extra fetch.`],
 notes:[n+' thumbnails',2*n+' MB fetched',waste+' MB unused','Wait for first open',2*used+' MB on demand'],
 draw(g,i,f,c){for(let j=0;j<12;j++){const x=32+(j%6)*51,y=47+Math.floor(j/6)*58;g.rect(x,y,39,44,j>=n?'#eee':!i||f&&j>=used?'white':c,grey);if(j<n)g.move(g.circle(x+20,y+18,7,'#c7dcff'),0,-8);}g.text(180,162,'First 12 slots',grey,11);}
}},'When does the first viewer pay?','On the initial open of each uncached original.','Lazy loading saves unnecessary work but adds first-use latency and invalidation rules.',
'A dashboard has 30 optional charts. A user opens three. Each costs 5 MB.','Count distinct charts that were actually opened.','Lazy proxies fetch 15 MB instead of 150 MB. Test closing and reopening the same chart.',
`from functools import cached_property
class Photo:
    @cached_property
    def pixels(self):
        return bytearray(12)

p = Photo()
assert "pixels" not in vars(p)
assert p.pixels is p.pixels`);
lab('flyweight','Flyweight','A flyweight shares immutable details. Thousands of map markers can refer to the same icon pixels.','Map|Markers|Icon pool|Memory',
'Place markers|Copy pixels|Count duplicate bytes|Intern by style|Keep locations separate',
['Markers',1,9999,800,3,'Distinct styles',1,100,4],(n,b)=>{
 const k=Math.min(n,b);
 return {story:[`Draw ${n} markers in ${k} styles. Each style uses 8 KiB. Ignore reference and coordinate costs.`,`Each marker owns its own bitmap. This requires ${8*n} KiB of pixel memory.`,`${8*(n-k)} KiB are redundant. When styles are unique, sharing saves nothing.`,`Look up one immutable bitmap per style. Store position and selection on each marker separately.`,`Pixel storage falls to ${8*k} KiB. Moving one marker must leave every other location unchanged.`],
 notes:[n+' locations',8*n+' KiB copied',8*(n-k)+' KiB redundant',k+' shared styles',8*k+' KiB of pixels'],
 draw(g,i,f,c){for(let j=0;j<Math.min(n,7);j++){let x=42+j*46,y=f?42+(j%k)*46:x;g.circle(x,55,10,blue);if(i){g.wire(x,68,y,124,c);g.rect(y-11,126,22,22,c,'none');}}g.text(180,162,'Sample of up to 7 markers',grey,11);}
}},'Which property must never be shared?','An individual marker’s mutable location belongs to that marker.','Pool lookup and retention cost memory when few styles repeat.',
'A document repeats 5,000 characters in two fonts. What can be shared?','Separate the glyph shape from where the glyph appears.','Cache glyphs by font, size and character. Keep cursor positions and selection per occurrence.',
`icons = {kind: bytes(32) for kind in ("park", "road")}
a, b = [icons["park"], 1], [icons["park"], 2]
a[1] = 7
assert a[0] is b[0] and b[1] == 2`);
lab('iterator','Iterator and laziness','An iterator exposes one value at a time. A reader previews a small prefix of a large event log.','Reader|Log|Cursor|Preview',
'Request a preview|Build the full list|Count unused rows|Yield one row|Stop at the limit',
['Log rows',1,1000000,5000,5,'Preview limit',1,500,10],(n,b)=>{
 const k=Math.min(n,b);
 return {story:[`The log contains ${n} rows. A preview needs at most ${b} rows in order.`,`A list parses all ${n} rows before the first result appears.`,`The preview discards ${n-k} parsed rows. Small files can hide the extra work.`,`Yield one parsed record per advance. Stop after ${b} advances or at the end of the file.`,`The parser touches ${k} rows. Reopen the stream or build a new iterator to start from the beginning.`],
 notes:[n+' available','Materialize all rows',n-k+' unused rows','Pull as needed',k+' rows consumed'],
 draw(g,i,f,c){g.cells(64,Array.from({length:8},(_,j)=>j<n?j+1:'–'),j=>j<(f?k:i?n:0),c);g.bar(132,'Parsed',f?k:i?n:0,n,fmt(f?k:i?n:0),c);}
}},'Why can a second pass be empty?','An exhausted iterator remembers its position. Request a fresh iterator for another pass.','A lazy pipeline delays errors and may keep an open stream alive.',
'Find the first five positive readings in a file without storing it.','Filter before limiting the result.','Yield only positive values. Stop after the fifth positive or when the input ends. Count examined rows separately.',
`from itertools import islice
rows = iter(range(5000))
assert list(islice(rows, 3)) == [0, 1, 2]
assert next(rows) == 3`);

group('behavior','Coordinating behavior','Separate collaboration, workflow, reporting operations and undo history.','Build a drawing editor. Support a new report, undo one edit and refresh only the affected panels.','Extension point','A deliberate place to insert behavior without changing the stable parts of a program.');
lab('mediator','Mediator','A mediator coordinates components that would otherwise each know about every other component in a form.','Control|Form|Peers|Update',
'Add a form control|Connect every pair|Count new references|Route through the form|Check the recipients',
['Controls',2,100,6,2,'Listeners',1,100,3],(n,b)=>{
 const k=Math.min(n-1,b);
 return {story:[`One of ${n} controls changes. Only ${k} others should be notified.`,`Direct subscriptions in both directions for every pair create ${n*(n-1)} references.`,`Adding another control takes ${2*n} more references. Broadcast also reaches ${n-1-k} uninterested peers per event.`,`Each control talks to one form mediator. The mediator stores the routing rules and selects interested peers.`,`Assert that exactly ${k} peers receive the change, excluding the sender. A mediator still needs to manage its routes.`],
 notes:[n+' controls',n*(n-1)+' direct links',2*n+' additional links','One routing point',k+' recipients'],
 draw(g,i,f,c){const p=Array.from({length:Math.min(8,n)},(_,j)=>[180+108*Math.cos(6.28*j/Math.min(n,8)),97+56*Math.sin(6.28*j/Math.min(n,8))]);for(const [j,[x,y]] of p.entries()){if(f)g.line(180,97,x,y,j<=k?green:grey);else if(i)for(const [u,v] of p)g.line(x,y,u,v,c);g.circle(x,y,7,blue);}if(f)g.circle(180,97,12,green);}
}},'What should stay outside the mediator?','Keep local validation in the controls and domain rules in the model.','A single mediator can become too broad. Split it by use case.',
'One filter changes both a map and a count widget. Prevent a feedback loop.','Identify the source of the update.','Route user changes through a coordinator. Render without emitting new user events. Assert one update per target.',
`def route(source, peers):
    for name, update in peers.items():
        if name != source:
            update(source)

log = []
route("map", {"map": log.append, "count": log.append})
assert log == ["map"]`);
lab('template','Template method','A template method fixes the order of a workflow and leaves selected steps to subclasses. Every import must validate.','File|Importer|Validator|Store',
'Read the file|Duplicate the pipeline|Skip validation|Keep a fixed skeleton|Count accepted rows',
['Input rows',1,5000,150,10,'Malformed rows',0,5000,7],(n,b)=>{
 const bad=Math.min(n,b);
 return {story:[`Read ${n} rows including ${bad} malformed rows. Only validated records may reach storage.`,`A new parser duplicates the old workflow but writes its ${n} results immediately.`,`${bad} malformed rows reach the table. A clean fixture cannot catch the missing step.`,`Put parse, validate and save in a single base method. Allow a subclass to supply parsing alone.`,`Check ${n-bad} accepted plus ${bad} rejected equals ${n}. Test a file containing only bad rows.`],
 notes:[n+' rows','Write immediately',bad+' bad writes','Always validate',n-bad+' accepted'],
 draw(g,i,f,c){chain(g,i,['Parse',f?'Check':'Bypass','Save'],[n,f?bad+' bad':'—',i?(f?n-bad:n):0],c);if(i===2)g.line(128,65,230,122,red);}
}},'What should a subclass override?','Only the format-specific part of decoding. The shared workflow owns validation.','A rigid superclass is inconvenient when workflows need different step orders.',
'Two payroll formats require a nonnegative hours check. One uses JSON.','Which operation changes with file format?','Keep validation and persistence in one method. Substitute only the parser and test negative hours in both formats.',
`class Import:
    def run(self, text):
        return [n for n in self.parse(text) if n >= 0]

class Numbers(Import):
    def parse(self, text):
        return map(int, text.split())

assert Numbers().run("3 -1 4") == [3, 4]`);
lab('visitor','Visitor','A visitor adds operations to a stable family of node types. A document contains paragraphs and embedded charts.','Document|Nodes|Visitor|Report',
'Walk the document|Count paragraphs only|Find omitted charts|Dispatch by type|Reconcile the total',
['Paragraphs',1,999,8,1,'Charts',0,999,3],(n,b)=>({
 story:[`An accessibility audit must check ${n} paragraphs and ${b} charts. Each needs a different rule.`,`The first audit assumes text only. It visits ${n} paragraphs and never inspects a chart.`,`${b} charts escape inspection. Text-only documents make this failure hard to see.`,`Let each node call its matching visitor method. Give charts a description check and text a language check.`,`The audit receives ${n+b} visits. Test that adding an export visitor changes no document data.`],
 notes:[n+b+' nodes',n+' text checks',b+' missed charts','Dispatch to two handlers',n+b+' checks'],
 draw(g,i,f,c){g.card(75,62,'Paragraphs',n,blue);g.card(75,130,'Charts',b,c);g.card(275,94,'Audit',f?n+b:i?n:0,c);if(i)g.wire(126,62,222,88,blue);if(i>=2)g.wire(126,130,222,105,c,!f);}
}),'What changes when a new node type appears?','Every complete visitor needs a matching handler for the new type.','A changing node hierarchy forces frequent visitor updates.',
'Add a size estimator to a tree of folders and images. Where does it live?','Separate traversal from node-specific processing.','Create a visitor with folder and image methods. Walk each child once and test mixed and empty trees.',
`class Chart:
    def accept(self, visitor):
        return visitor.chart(self)

class Audit:
    def chart(self, node):
        return "check description"

assert Chart().accept(Audit()) == "check description"`);
lab('memento','Memento','A memento stores a snapshot for undo. A reference to mutable state changes along with the editor.','Artist|Canvas|History|Undo',
'Save a checkpoint|Store the same list|Draw more strokes|Freeze the snapshot|Restore the canvas',
['Initial strokes',0,100,5,0,'Added strokes',1,100,3],(n,b)=>({
 story:[`Save a canvas with ${n} strokes. Undo must recover exactly this drawing.`,`History stores a reference to the live list. Both names currently see ${n} strokes.`,`Append ${b} strokes. History now contains ${n+b} too, so restoring it changes nothing.`,`Replay from the beginning. Capture the original ${n} immutable stroke values in a tuple before editing.`,`Rebuild the editable list with ${n} strokes. Add another stroke and confirm the checkpoint is unchanged.`],
 notes:[n+' strokes','Two names, one list',n+b+' in both lists',n+' preserved',n+' restored'],
 draw(g,i,f,c){for(let j=0;j<2;j++){const size=j?(f?n:i>=2?n+b:n):i===2||i===3?n+b:n;g.rect(20+180*j,43,139,108,'white',c);g.text(90+180*j,66,j?'Checkpoint':'Canvas');g.text(90+180*j,136,size);for(let k=0;k<Math.min(12,size);k++)g.line(31+180*j+10*k,112,37+180*j+10*k,80,j&&f?green:blue,false,3);}if(i)g.wire(160,96,199,96,c,f);}
}),'Is a tuple always a safe snapshot?','Only if the values inside it cannot change or are copied deeply enough.','Frequent full snapshots consume memory. Use checkpoints and edits for large documents.',
'A drawing program stores a list of mutable points for undo. Fix a shallow copy bug.','Check the identity of each point as well as the outer list.','Save immutable coordinate pairs and rebuild points on restore. Mutate a point and verify that history stays unchanged.',
`canvas = [[2, 3]]
snapshot = tuple(tuple(p) for p in canvas)
canvas[0][0] = 99
canvas = [list(p) for p in snapshot]
assert canvas == [[2, 3]]`);

group('casebook','Building stateful components','Identify the state that owns a decision. Reproduce the bug with a minimal sequence of operations.','Write a public API for one of these components, two assertions about state and a test for a failed operation.','Postcondition','A promise about state after an operation. A rejected operation often needs to preserve the previous state.');
lab('lru','LRU cache','A least recently used cache evicts the entry whose last access is oldest. Insertion order can discard a hot key.','Reader|Cache|Order|Eviction',
'Fill the cache|Read an old key|Insert a new key|Promote on every hit|Check eviction',
['Capacity',2,10,5,2,'Key read',1,10,1],(n,b)=>{
 const a=Array.from({length:n},(_,j)=>j+1),hit=b<=n,order=hit?[...a.filter(x=>x!==b),b]:a;
 return {story:[`Keys 1 through ${n} fill the cache in order. Left is the next eviction candidate.`,`Read key ${b}. ${hit?'It is a hit.':'It misses and this read does not insert.'} A FIFO queue keeps key 1 first.`,`Adding key ${n+1} evicts 1. ${b===1?'The key we just touched is gone.':'The first eviction happens to agree with LRU. Try key 1.'}`,`Replay the read. Move a hit to the right in an ordered map. Key ${order[0]} now has the oldest access.`,`Insert ${n+1}, evict ${order[0]} and verify exactly ${n} entries remain. A miss must not create an entry.`],
 notes:[n+' slots',hit?'Read '+b:'Miss '+b,'FIFO removes 1','Most recent on the right','LRU removes '+order[0]],
 draw(g,i,f,c){let row=f?order:a;if(i===2||i===4)row=[...row.slice(1),n+1];g.cells(87,row,j=>row[j]===b,c);g.text(38,132,'Oldest',grey,12);g.text(316,132,'Newest',grey,12);}
}},'How do you avoid scanning for the victim?','Combine key lookup with a linked recency order or use an ordered dictionary.','Every hit updates shared ordering. Contention can outweigh perfect eviction accuracy.',
'Capacity is three. Insert A, B, C, then read A, then insert D. What remains?','List keys from oldest to newest after each action.','After reading A the order is B, C, A. Remove B and append D to get C, A, D.',
`from collections import OrderedDict
cache = OrderedDict.fromkeys("ABC")
cache.move_to_end("A")
cache["D"] = None
assert cache.popitem(last=False)[0] == "B"
assert list(cache) == list("CAD")`);
lab('library','Library circulation','A library lends individual physical copies. Two copies with the same title can have different borrowers.','Member|Title|Copies|Loan',
'Count copies|Flag a title as lent|Turn readers away|Assign unique copies|Reconcile loans',
['Borrowers',1,100,6,1,'Copies',1,12,4],(n,b)=>{
 const k=Math.min(n,b);
 return {story:[`${n} members request one title with ${b} available copies. Each copy may have only one active loan.`,`After one loan the title has a single borrowed flag. Every later request is refused.`,`${k-1} additional loans were possible. A single-copy library hides the modeling error.`,`Give each copy its own barcode. Reserve one available barcode and record the loan in a single transaction.`,`Verify ${k} active loans, ${b-k} free copies and ${n-k} waiting members. Return by barcode.`],
 notes:[b+' copies','One title flag',k-1+' missed loans','One record per copy',n-k+' waiting'],
 draw(g,i,f,c){for(let j=0;j<b;j++){const x=180-b*13+j*26;g.rect(x,52,22,88,j<(f?k:i?1:0)?c:'#e3ecf7',grey,2);g.text(x+11,123,j+1,j<(f?k:i?1:0)?'white':ink,11);}g.line(16,144,344,144,grey,false,4);}
}},'What must a second return do?','It must leave the same copy available without increasing stock twice.','Per-copy tracking requires barcode maintenance and atomic changes to loan state.',
'Five students request three identical lab kits. One returns a kit twice.','Track kits by serial number and loans by open status.','Allow three loans and queue two requests. Close the matching loan once. Repeated returns cannot create another kit.',
`free = {11, 12}
loans = {}
for member in ("Ana", "Jo", "Li"):
    if free:
        loans[member] = free.pop()
assert len(set(loans.values())) == 2 and not free`);
lab('rook','Chess move validation','A rook can move along a row, but cannot jump over a friendly piece. Separate validation from changing the board.','Player|Rook|Board|Move',
'Choose a target|Check direction only|Inspect the path|Scan before moving|Verify the board',
['Target file',2,8,7,3,'Friendly piece file',2,8,4],(n,b)=>{
 const block=b<=n;
 return {story:[`Start on file 1. Move to ${n} on the same rank. A friendly piece occupies ${b}. Ignore check for this exercise.`,`A direction-only validator accepts every horizontal move, including the move to ${n}.`,block?`File ${b} is occupied. The attempted move would cross or replace a friendly piece.`:`File ${b} lies beyond the target. This move is clear. Try a closer blocker.`,`Inspect files 2 through ${n} for friendly occupancy before any mutation. A full engine also checks the position of its king.`,`The rook finishes on ${block?1:n}. The friendly piece stays on ${b}. Verify rejected moves leave the board unchanged.`],
 notes:['Target '+n,'Horizontal path',block?'Blocked on '+b:'Clear path','Validate before commit','Rook on '+(block?1:n)],
 draw(g,i,f,c){for(let j=1;j<=8;j++){let x=12+42*(j-1);g.rect(x,70,42,44,j%2?'#e0ebfa':'#f8faff',grey,0);g.text(x+21,137,j,grey,11);const rook=j===(i===4&&!block?n:1);const piece=g.text(x+21,98,j===b?'P':rook?'R':'',ink,19);if(rook&&i===4&&!block)g.move(piece,42*(1-n),0);}if(i)g.wire(33,52,33+42*(n-1),52,c,block&&i>=2);}
}},'Why validate before applying the move?','A rejected operation must not remove the rook from its original square.','Full chess requires enemy captures, turn order, checks and special moves.',
'A bishop moves diagonally by three squares. A piece blocks the second square. Design the rejection test.','Track the intermediate coordinates separately from the destination.','Assert the move is rejected and all pieces keep their original squares. Repeat without the blocker.',
`def move(target, friendly):
    if any(x in friendly for x in range(2, target + 1)):
        return 1
    return target

assert move(7, {4}) == 1
assert move(3, {4}) == 3`);
lab('scheduler','Priority starvation','Strict priority can leave background work waiting forever. Give a scheduler an explicit fairness policy.','Job|Queue|Scheduler|Worker',
'Queue a background job|Prefer urgent work|Track waiting time|Reserve a turn|Check the bound',
['Urgent jobs',1,999,30,1,'Every Nth turn',2,20,5],(n,b)=>{
 const turn=Math.min(n+1,b);
 return {story:[`One report waits behind ${n} urgent jobs. Each job runs for one second on a single worker.`,`Strict priority runs every urgent job first. The report starts after ${n} seconds.`,`Its turn is ${n+1}. A continuing supply of urgent jobs could postpone the report forever.`,`Reserve every ${b}th slot for waiting reports. Use the earliest idle slot if the urgent queue drains first.`,`This report starts after ${turn-1} seconds. Check the urgent jobs displaced by that turn wait one extra second.`],
 notes:[n+' urgent jobs','Urgent first','Report on turn '+(n+1),'Reserve turn '+b,'Report on turn '+turn],
 draw(g,i,f,c){const at=f?turn:n+1;g.cells(85,Array.from({length:10},(_,j)=>j>n?'–':j+1===at?'R':'U'),at-1,c);g.text(180,129,'First 10 turns · U urgent · R report',grey,12);}
}},'Does a turn bound guarantee a time bound?','Only if the time per job is also bounded. A single long job can delay every later turn.','Fairness introduces extra latency for some urgent jobs.',
'An export shares a worker with 12 previews. Reserve every fourth turn for an export.','Number the first service slot as one.','The export runs on turn four after three previews. With two seconds per preview it waits six seconds.',
`def schedule(urgent, every):
    jobs = ["urgent"] * urgent
    jobs.insert(every - 1, "report")
    return jobs

assert schedule(12, 4).index("report") == 3
assert schedule(1, 4).index("report") == 1`);

group('transport','Inside a request path','Trace bytes and connections before adding capacity. Separate arrival rate, concurrency and latency.','Trace a request split across reads, arriving at a slow instance and waiting for a pooled connection. Estimate the deadline.','Concurrency','The number of operations in progress at one time. It is distinct from the number completing each second.');
lab('framing','TCP message framing','TCP provides an ordered byte stream. A single read can contain only part of an application message.','Sender|Stream|Parser|Message',
'Send one frame|Read a chunk|Check frame length|Buffer partial data|Deliver complete frames',
['Payload bytes',1,65535,1500,80,'Bytes per read',1,8192,512],(n,b)=>{
 const size=n+4,k=Math.ceil(size/b),left=Math.max(0,size-b);
 return {story:[`A four-byte length field precedes ${n} payload bytes. The full frame contains ${size} bytes.`,`Assume full chunks of up to ${b} bytes per read. The first read yields ${Math.min(b,size)} bytes.`,`${left} bytes are missing. ${left?'Parsing this as a complete message is premature.':'This one fits, but the next read could split anywhere.'}`,`Accumulate four header bytes, validate the length against a limit, then wait for the entire body. Retain any following bytes.`,`With these chunk sizes, ${k} reads complete one message. Test splitting the header and combining two frames too.`],
 notes:[size+' bytes on wire','First read',left+' bytes missing','Read until complete',k+' reads · 1 frame'],
 draw(g,i,f,c){g.rect(17,57,326,45,'#e2ebf6');g.move(g.rect(17,57,326*(f?1:i?Math.min(1,b/size):0),45,c,'none'),-14,0);g.text(180,131,'4-byte prefix + '+n+' bytes',ink);if(i)g.line(17+326*Math.min(1,b/size),45,17+326*Math.min(1,b/size),110,ink,true);}
}},'What if a read returns two complete frames?','Consume both frames in order and preserve any partial third frame.','A buffer needs a size limit and a deadline for incomplete messages.',
'A 10-byte frame and a 6-byte frame arrive in chunks of 8 and 8. Trace your parser.','Retain incomplete data between reads.','After read one emit nothing. After read two consume ten bytes, then six. No bytes remain.');
lab('balancer','Load balancing','Round robin rotates through backends. Equal request counts can overload a slower server.','Clients|Balancer|Servers|Queue',
'Measure capacities|Split traffic equally|Find local overload|Weight by capacity|Recheck both queues',
['Requests per second',1,2000,160,30,'Slow server rate',1,150,50],(n,b)=>{
 const x=Math.floor(n/2),y=Math.floor(n*b/(b+150)),back=a=>Math.max(0,a-b)+Math.max(0,n-a-150);
 return {story:[`Server A handles ${b}/s and B handles 150/s. Route ${n} equal-cost requests each second.`,`Alternation gives A ${x} and B ${n-x}. Assume every second starts with this split.`,`Waiting work grows by ${back(x)}/s. Spare capacity on one machine cannot serve work already queued on the other.`,`Give A a share of ${b}/${b+150}. Round down to ${y} requests and send ${n-y} to B.`,`Backlog grows by ${back(y)}/s. ${back(y)?'Add capacity or limit arrivals. Routing alone cannot meet demand.':'Both rates fit. Monitor queue delay if request costs change.'}`],
 notes:[b+150+' total capacity','Round robin',back(x)+' waiting per second','Weighted split',back(y)+' waiting per second'],
 draw(g,i,f,c){let a=f?y:x;g.card(68,98,'Inbound',n,blue);[b,150].forEach((rate,j)=>{let val=j?n-a:a;g.card(270,61+j*75,'Server '+(j?'B':'A'),(i?val:0)+' / '+rate,val>rate&&i?red:c,152);if(i)g.wire(120,98,192,61+j*75,c);});}
}},'When are weights insufficient?','When costs differ widely or aggregate demand exceeds total capacity.','Weights need remeasurement, particularly after a dependency slows down.',
'Servers can process 40 and 120 tasks/s. Split 120 tasks fairly by capacity.','The smaller server owns one quarter of capacity.','Send 30 and 90 tasks. An even split leaves 20 waiting on the first server each second.');
lab('pool','Connection pooling','A connection pool reuses a limited number of database sessions. Limit the total across all application replicas.','Request|Application|Database|Reply',
'Measure the burst|Open one per call|Hit the database cap|Bound the pool|Check the last wave',
['Concurrent queries',1,5000,125,8,'Available connections',1,250,50],(n,b)=>{
 const k=Math.ceil(n/b),excess=Math.max(n-b,0);
 return {story:[`${n} queries arrive together. Each holds a connection for 20 ms. This simplified database serves ${b} in parallel.`,`Opening a fresh connection for each query demands ${n} simultaneous sessions. Ignore setup time.`,`${excess} calls exceed the limit. Without a wait policy the database can reject them.`,`Lease up to ${b} sessions from a shared budget. Queue remaining calls with a deadline and always return the lease.`,`The last wave finishes after ${k} × 20 = ${k*20} ms. If that exceeds the deadline, reject excess work early.`],
 notes:[b+' sessions',n+' requests',excess+' above cap',k+' waves',k*20+' ms until done'],
 draw(g,i,f,c){g.dots(57,Math.min(n,12),12,blue);g.text(180,84,'First 12 requests',grey,12);g.bar(116,'In use',Math.min(n,b),b,Math.min(n,b),c);g.bar(147,f?'Queued':'Excess',i===4?0:excess,n,i===4?0:excess,c);}
}},'Why divide the pool budget?','Each replica can create a pool. Their combined maximum must fit the database limit.','Queued clients still use memory and deadlines. Pools need cancellation and cleanup.',
'Four identical replicas share 100 connections. Keep 20 available for maintenance.','Subtract the reserve before dividing.','Cap each at 20 connections. During rolling deployments account for extra replicas too.');
lab('fanout','Fan-out and tail latency','A page waits for several independent calls. Even a rare slow call becomes common when the page needs all results.','Page|Calls|Deadline|Render',
'Set the latency target|Wait for every call|Find the slow tail|Allow partial results|Check the critical path',
['Parallel calls',1,100,20,1,'Slow chance (%)',0,100,5],(n,b)=>{
 const risk=fmt(100*(1-(1-b/100)**n));
 return {story:[`Each call has a ${b}% chance of missing its deadline. Assume independent delays and ${n} simultaneous calls.`,`The page is fast only when every call is fast. Multiply ${(100-b)/100} by itself ${n} times.`,`Subtract that probability from one. About ${risk}% of page loads miss the target.`,`Require just one essential result. Give the other ${n-1} optional panels a fallback when their deadlines expire.`,`Only the critical call can now delay the page, with probability ${b}%. Count missing panels separately.`],
 notes:[n+' parallel calls','All must finish',risk+'% late pages','One required call',b+'% late pages'],
 draw(g,i,f,c){g.gauge(91,94,50,b,100,b+'%',blue);g.gauge(265,94,50,f?b:+risk,100,(f?b:risk)+'%',c);g.text(91,161,'One call',grey,12);g.text(265,161,'Page',grey,12);}
}},'What if calls share a slow database?','The delays can be correlated, so multiplying independent probabilities is no longer justified.','Partial results can confuse users. Distinguish missing data from an empty successful response.',
'Two independent panels each miss a deadline 10% of the time. Both are required.','Compute the probability that both succeed first.','Both finish with probability 0.9 × 0.9 = 0.81. At least one is late 19% of the time.');

group('engines','Inside the storage engine','Follow an update from memory to disk and find the version a reader can see.','Design a write-heavy order history that survives a restart. Trace a read before and after recovery.','Durability','A committed change must survive the failures covered by the storage contract, even after a process exits.');
lab('wal','Write-ahead logging','A write-ahead log records changes before data pages are persisted. Use it to recover after a crash.','Writer|Memory|Disk|Recovery',
'Accept committed writes|Acknowledge memory|Crash before flush|Persist the log first|Replay missing updates',
['Writes',1,9999,73,10,'Pages flushed',0,9999,40],(n,b)=>{
 const saved=Math.min(n,b),lost=n-saved;
 return {story:[`${n} updates each touch a distinct page. Assume a crash loses memory while durable disk survives.`,`The first system acknowledges all writes while only ${saved} pages have reached disk.`,`After restart, ${lost} acknowledged changes are missing. A full flush would hide the bug.`,`Log each change and its commit durably before acknowledging. Flush the relevant log before any modified page reaches disk.`,`Recovery skips ${saved} current pages and redoes ${lost} missing updates using page versions. All ${n} committed changes survive.`],
 notes:[n+' updates','Acknowledged too early',lost+' missing updates','Commit log on disk',n+' durable updates'],
 draw(g,i,f,c){lanes(g,i,['Memory','Data pages','Log'],[i===2?0:n,i===4?n:saved,f?n:0],n);}
}},'What if disk and log are both destroyed?','This single-disk model cannot recover. Use independent replicas and tested backups.','Log writes consume storage bandwidth. Batching commits may add latency.',
'Of 80 acknowledged writes, 62 pages survive. Each write targets one page. What must recovery do?','Assume every commit record was made durable.','Redo the remaining 18 updates. Restart recovery during replay and verify previously applied pages are skipped.');
lab('lsm','LSM compaction','A log-structured merge tree writes sorted files called runs. Merging overlapping runs reduces the files a read must inspect.','Write|Sorted runs|Compactor|Read',
'Flush sorted runs|Keep every version|Search a missing key|Merge old versions|Measure the tradeoff',
['Sorted runs',1,100,9,1,'Keys per run',1,500,40],(n,b)=>({
 story:[`Each of ${n} runs contains a new version of the same ${b} keys. No snapshots or deletions need old versions.`,`Appending runs avoids updating old files in place. The store now holds ${n*b} versions.`,`A missing key inside all ranges may require ${n} run probes without filters or a cached answer.`,`Merge by key and keep the newest version. Read ${n*b} entries and write ${b} into a new run before switching readers.`,`One run remains. Retire ${(n-1)*b} obsolete entries when old readers release their files. Measure the rewrite cost.`],
 notes:[n+' sorted runs',n*b+' versions',n+' probes',b+' output entries','One run probe'],
 draw(g,i,f,c){const k=Math.min(7,n);for(let j=0;j<k;j++)g.rect(32,40+j*16,110,12,i===2?red:blue,'none',3);if(f){g.wire(148,91,214,91,c);g.card(279,92,'Latest',b,c,121);}g.text(180,164,'Showing up to seven input runs',grey,11);}
}),'When is an old version still required?','A snapshot may still need it. Deletes can also need tombstones to hide older values in other files.','Compaction competes with live traffic for disk bandwidth and temporary space.',
'Four sorted runs each replace the same 200 keys. Estimate a full merge.','Assume no snapshots and no tombstones.','Read 800 entries and emit 200 newest versions. Reclaim old files only after readers release them.');
lab('mvcc','MVCC snapshots','Multi-version concurrency control can let a reader see an earlier committed state while another transaction writes.','Report|Balance|Writer|Result',
'Start a report|Read the first value|Mix two snapshots|Pin one snapshot|Read again',
['Opening balance',0,9999,80,0,'Deposit',0,9999,25],(n,b)=>({
 story:[`A report reads a balance twice. Its figures must refer to one point in time. Initially the balance is ${n}.`,`Under statement-level snapshots, the first statement sees ${n}. A writer then commits a deposit of ${b}.`,`The next statement sees ${n+b}. The report contains a difference of ${b} despite no write by the report itself.`,`Use a transaction-wide snapshot for this read-only report. Keep the original row version visible while the writer commits.`,`Both reads now return ${n}. A fresh transaction sees ${n+b}. End the snapshot promptly so old versions can be reclaimed.`],
 notes:[n+' at start','First read · '+n,'Second read · '+(n+b),'Snapshot pinned','Both reads · '+n],
 draw(g,i,f,c){g.card(78,62,'Version 1',n,blue,125);if(i)g.card(278,62,'Version 2',n+b,green,125);g.card(180,135,'Report',i===2?n+b:n,c,126);g.wire(i===2?278:78,90,180,107,c);}
}),'Does a stable snapshot enforce every business invariant?','No. Concurrent writers can still make mutually incompatible decisions under snapshot isolation.','Long snapshots retain older versions and increase cleanup pressure.',
'A dashboard shows a total of 90, then a subtotal of 110 after a deposit. Explain how to align them.','Ask whether the two queries share a snapshot.','Use one consistent read transaction or a single statement. Verify that a later report includes the deposit.');
lab('compound','Composite indexes','A composite B-tree sorts by one column and then the next. Match the leading key to a frequent query.','Query|Index|Range|Rows',
'Find one tenant|Sort by time first|Filter other tenants|Put tenant first|Count scanned entries',
['Tenants',1,1000,80,1,'Rows each in window',1,500,20],(n,b)=>({
 story:[`Find one tenant’s ${b} rows in a time window containing equal activity from ${n} tenants.`,`An index ordered by time then tenant allows a contiguous time scan of ${n*b} entries.`,`That scan skips ${(n-1)*b} unrelated entries. This simplified plan assumes no skip scans or other shortcuts.`,`Order by tenant then time. Seek to the tenant and range start. Its matching rows now sit together.`,`Scan ${b} entries after the seek. Check an actual query plan because other filters and data distributions change costs.`],
 notes:[n+' tenants',n*b+' entries in range',(n-1)*b+' filtered','Tenant then time',b+' matching entries'],
 draw(g,i,f,c){for(let j=0;j<4;j++)g.cells(48+j*32,Array.from({length:8},(_,k)=>j*8+k<n*b?(f?Math.floor((j*8+k)/b):((j*8+k)%n))+1:'–'),k=>j*8+k<n*b&&(f?j*8+k<b:(j*8+k)%n===0),c);}
}),'What if the query asks for all recent events?','A time-first index can serve that range directly. Choose the order based on workload.','Each additional index costs space and slows writes.',
'Ten teams publish 50 events each per day. Compare a time-first range scan with a team-first scan for one team.','Assume equal activity and a single contiguous range scan.','Scan 500 versus 50 index entries after the seek. Test both plans with representative data.');

group('resilience','Coordination under pressure','Stress a business rule, replay a stale writer, distribute a backlog and avoid rapid changes in capacity.','Design a worker service. Show what happens if a worker pauses, more workers start and traffic falls soon after.','Feedback loop','A controller observes a measurement and changes the system. Delayed measurements can cause repeated overcorrection.');
lab('skew','Write skew','Two transactions can read the same snapshot and update different rows while breaking a shared rule. Keep one operator on duty.','Staff|Snapshot|Roster|Coverage',
'Set a minimum|Check the same snapshot|Commit separate rows|Serialize decisions|Retry and recheck',
['Operators on duty',2,100,2,6,'Leave requests',1,100,2],(n,b)=>{
 const ask=Math.min(n,b),left=n-ask,stay=Math.max(1,left);
 return {story:[`${n} operators are on duty. Distinct requests to leave · ${ask}. At least one must stay.`,`Every transaction sees ${n} operators. Each calculates that removing itself leaves ${n-1}, so all approve.`,`Independent row writes leave ${left} on duty. ${left?'Coverage survives this input. Try simultaneous requests from everyone.':'The shared rule fails without any row being written twice.'}`,`Use a serializable transaction with retries or lock one shared roster record before reading the count. Recheck after each commit.`,`Approved requests · ${n-stay}. Operators still on duty · ${stay}. Retry the entire decision with a fresh snapshot if serialization fails.`],
 notes:[n+' operators',ask+' approvals',left+' on duty','Check under coordination',stay+' still on duty'],
 draw(g,i,f,c){const active=f?stay:i===2?left:n;g.gauge(97,94,49,active,n,active+' / '+n,c);g.card(264,94,'Minimum','1 on duty',active?blue:red,130);}
}},'Why is one lock per departing operator insufficient?','They lock different rows. The rule depends on the whole roster.','Serializing all changes for one roster limits throughput and retries need a bound.',
'Two people can independently remove administrators. Only two admins remain. Can both resign?','Draw the counts both operations see before either commits.','Each sees two. Without coordination both can leave. Serialize membership changes and reject the final removal.');
lab('fencing','Fencing tokens','A lease expires while a writer is paused. A newer writer must be able to protect its result from a late stale write.','Writer A|Lease|Writer B|Store',
'Issue token 7|Pause the writer|Receive a late write|Reject older tokens|Verify the winner',
['Pause in seconds',0,300,18,3,'Lease in seconds',1,120,10],(n,b)=>{
 const expired=n>=b;
 return {story:[`A holds token 7 for ${b} seconds. Treat the expiry instant as outside the lease.`,`A pauses for ${n} seconds. ${expired?'B obtains token 8 and the store commits B’s update before A resumes.':'A returns while the lease is valid. B has not written.'}`,`The naive store accepts A’s write. ${expired?'It overwrites newer data from B.':'There is no conflicting newer write yet.'}`,`Assign increasing tokens. The store atomically compares the token against its highest accepted token, ${expired?8:7}, and rejects smaller values.`,`${expired?'Reject token 7 and preserve B’s update.':'Accept A under token 7.'} Fencing orders writes seen by the store. It does not check elapsed lease time.`],
 notes:['Lease · '+b+' s',n+' s paused',expired?'B overwritten':'A is current','Check token at the store',expired?'Keep token 8':'Keep token 7'],
 draw(g,i,f,c){g.card(72,58,'Writer A',7,blue);g.card(72,129,'Writer B',expired&&i?8:'—',grey);g.card(282,92,'Stored token',expired&&(i===1||f)?8:7,c,127);if(expired&&i)g.wire(124,129,215,105,grey);if(i>=2)g.wire(124,58,215,82,c,f&&expired);}
}},'Why must storage check the token?','The writer can pause immediately after a local check. Only the recipient can reject its delayed operation.','Every protected write needs a durable comparison and a trustworthy source of increasing tokens.',
'Editor A resumes with version 11 after version 12 has been accepted. What should storage do?','Look at the highest version the store already accepted.','Reject version 11 atomically. Verify that the data written under version 12 survives a delayed retry.');
lab('consumers','Consumer partitions','A partition is an ordered stream of events. Within one consumer group a partition is assigned to one active consumer at a time.','Producer|Partitions|Consumers|Lag',
'Receive 600 events a second|Add consumers|Find idle capacity|Repartition by key|Check sustainable rate',
['Partitions',1,24,3,10,'Consumers',1,20,8],(n,b)=>{
 const k=Math.min(n,b),after=Math.max(n,6),used=Math.min(after,b);
 return {story:[`Distribute 600 events per second evenly across ${n} partitions. One consumer handles at most 100/s.`,`Start ${b} consumers in one group. Only ${k} can own work at once.`,`${b-k} have no partition. Even with perfect balance, lag grows by at least ${Math.max(0,600-k*100)}/s.`,`Plan ${after} partitions and distribute keys deliberately. Migrate in order because changing a key’s partition can reorder events.`,`At most ${used} consumers now process events. The ideal ceiling is ${used*100}/s. ${used<6?'More consumers are needed too.':'Check for uneven assignment and hot keys before promising this rate.'}`],
 notes:[n+' streams',b+' consumers',b-k+' idle',after+' planned partitions',used*100+'/s ideal ceiling'],
 draw(g,i,f,c){const m=f?after:n;g.dots(54,m,24,blue);g.dots(139,Math.min(m,b),20,c);if(i)for(let j=0;j<m;j++)g.line(22+(j+.5)*316/24,64,22+(j%b+.5)*316/20,128,grey,false,1);}
}},'Can a single hot key use more partitions automatically?','No. Preserving order for that key normally keeps its events together.','Repartitioning can disrupt ordering and force a consumer rebalance. Extra partitions cost metadata.',
'Four partitions, twelve consumers and 80 events/s per consumer. How much can the group handle?','Count the consumers that can own a partition.','At most four consumers work. The ideal ceiling is 320 events/s. Eight consumers are idle.');
lab('autoscale','Autoscaling stability','An autoscaler adjusts instance count from observed demand. Short dips can remove capacity just before a second burst.','Demand|Controller|Workers|Queue',
'Serve the first peak|Shrink during a dip|Wait for new workers|Delay scale down|Measure the tradeoff',
['Peak requests per second',101,5000,800,350,'Quiet interval (s)',1,120,12],(n,b)=>{
 const k=Math.ceil(n/100),hold=b<60;
 return {story:[`${k} warm workers serve ${n} requests/s at 100/s each. Starting another worker takes 20 seconds.`,`Traffic drops to 100/s for ${b} seconds. An immediate scale-down policy removes ${k-1} workers.`,`The peak returns. While replacements start, ${(n-100)*20} requests queue up. Assume no drops or retries.`,`Retain the largest recent recommendation for a 60-second window before shrinking. This model treats a dip of 60 seconds as expired.`,`${hold?0:(n-100)*20} requests queue during restart. Keeping capacity costs ${Math.min(b,60)*(k-1)} extra worker-seconds. A longer dip can still trigger a cold start.`],
 notes:[k+' warm workers','Shrink to 1 worker',(n-100)*20+' queued requests','60 s stabilization',hold?'Warm for the peak':'Cold start remains'],
 draw(g,i,f,c){g.line(26,146,340,146);g.line(26,146,26,32);const x=120+b*1.14;g.line(28,45,120,45,blue,false,3);if(i){g.line(120,45,120,132,blue);g.line(120,132,x,132,blue,false,3);}if(i>=2){g.line(x,132,x,45,blue);g.line(x,45,338,45,blue,false,3);g.line(120,hold&&f?40:138,x+38,hold&&f?40:138,c,true,3);}g.text(186,163,'Time →',grey,11);}
}},'Does returning to the original capacity clear the backlog?','Only if spare capacity remains. At exactly 100% utilization the old backlog cannot drain.','Keeping idle workers absorbs short bursts but consumes resources throughout the hold window.',
'Four workers handle 400/s. One remains during a 15 s dip. Startup takes ten seconds. Estimate the queue.','Subtract the remaining service rate during startup.','The gap is 300/s for ten seconds, so 3,000 requests wait. Holding all four through the dip costs 45 extra worker-seconds.');
