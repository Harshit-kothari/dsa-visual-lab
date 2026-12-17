export function assert(ok, message) { if (!ok) throw new Error(message); }
export function nums(a, label = 'nums', max = 64) { assert(Array.isArray(a) && a.length <= max && a.every(Number.isFinite), `${label} must be an array of at most ${max} finite numbers.`); return [...a]; }
export function integer(n, label, min = 0, max = 100) { assert(Number.isInteger(n) && n >= min && n <= max, `${label} must be an integer from ${min} to ${max}.`); return n; }
export function strings(a, label = 'words', max = 40) { assert(Array.isArray(a) && a.length <= max && a.every(x => typeof x === 'string' && x.length <= 30), `${label} must contain at most ${max} strings of length at most 30.`); return [...a]; }
export function grid(a, allowed) { assert(Array.isArray(a) && a.length <= 10 && a.every(r => Array.isArray(r) && r.length <= 10 && r.length === (a[0]?.length || 0)), 'Use a rectangular grid of at most 10 by 10 cells.'); assert(a.every(r => r.every(v => allowed ? allowed(v) : Number.isFinite(v))), 'Grid contains an invalid cell.'); return a.map(r => [...r]); }
export const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
export const inside = (a,r,c) => r >= 0 && c >= 0 && r < a.length && c < (a[0]?.length || 0);
export const canonical = a => [...a].sort((a,b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
export function tree(a) {
  assert(Array.isArray(a) && a.length <= 127 && a.every(v => v === null || Number.isFinite(v)), 'tree must be a level-order array of at most 127 numbers/nulls.');
  if (!a.length || a[0] === null) { assert(a.every(x => x === null), 'A null root cannot have descendants.'); return null; }
  const root = {v:a[0], l:null, r:null, id:0}, q=[root]; let i=1, id=1;
  for(let p=0;p<q.length && i<a.length;p++) for(const k of ['l','r']) if(i<a.length) { const v=a[i++]; if(v!==null) {q[p][k]={v,l:null,r:null,id:id++};q.push(q[p][k]);} }
  assert(a.slice(i).every(x=>x===null), 'Tree contains values without a reachable parent.'); return root;
}
export function level(root) { if(!root)return []; const out=[], q=[root]; for(let p=0;p<q.length;p++){const n=q[p];out.push(n?n.v:null);if(n)q.push(n.l,n.r);}while(out.at(-1)===null)out.pop();return out; }
export function nodes(root) { const out=[]; function dfs(n){if(!n)return;out.push(n);dfs(n.l);dfs(n.r);}dfs(root);return out; }
export function emitTree(emit, root, line, message, vars={}, arrays={}) { emit({line,message,tree:level(root),vars,arrays}); }
export function approach(id,name,time,space,idea,steps,run){return {id,name,time,space,idea,steps,sourceCode:Function.prototype.toString.call(run),run};}
export function pack(id,summary,input,approaches,facts,tests){return {id,summary,input,approaches,questions:facts.map(([question,answer])=>({question,answer})),tests};}
export class Heap {
  constructor(compare=(a,b)=>a-b){this.a=[];this.compare=compare;}
  get size(){return this.a.length;} peek(){return this.a[0];}
  push(v){const a=this.a; a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(this.compare(a[p],a[i])<=0)break;[a[p],a[i]]=[a[i],a[p]];i=p;}}
  pop(){if(!this.a.length)return undefined;const a=this.a,out=a[0],v=a.pop();if(a.length){a[0]=v;let i=0;while(true){let j=i,l=i*2+1,r=l+1;if(l<a.length&&this.compare(a[l],a[j])<0)j=l;if(r<a.length&&this.compare(a[r],a[j])<0)j=r;if(i===j)break;[a[i],a[j]]=[a[j],a[i]];i=j;}}return out;}
}
export function graphInput(input, directed=false, weighted=false){const n=integer(input.n,'n',0,30),edges=input.edges;assert(Array.isArray(edges)&&edges.length<=120,'edges must contain at most 120 edges.');const adj=Array.from({length:n},()=>[]);for(const e of edges){assert(Array.isArray(e)&&e.length===(weighted?3:2),'Invalid edge tuple.');const [u,v,w]=e;integer(u,'edge endpoint',0,n-1);integer(v,'edge endpoint',0,n-1);if(weighted)assert(Number.isFinite(w)&&w>=0,'Weights must be finite and nonnegative.');adj[u].push(weighted?[v,w]:v);if(!directed)adj[v].push(weighted?[u,w]:u);}const normalized=edges.map(e=>[...e]);Object.defineProperty(normalized,'directed',{value:directed});return {n,edges:normalized,adj};}
export function graphFrame(n,edges,active=[]){return {nodes:Array.from({length:n},(_,i)=>({id:i,label:String(edges.labels?.[i]??i)})),edges:edges.map(e=>[...e]),active,directed:!!edges.directed};}
export class DSU {constructor(n){this.p=Array.from({length:n},(_,i)=>i);this.sz=Array(n).fill(1);this.count=n;}find(x){while(x!==this.p[x]){this.p[x]=this.p[this.p[x]];x=this.p[x];}return x;}join(a,b){a=this.find(a);b=this.find(b);if(a===b)return false;if(this.sz[a]<this.sz[b])[a,b]=[b,a];this.p[b]=a;this.sz[a]+=this.sz[b];this.count--;return true;}}
