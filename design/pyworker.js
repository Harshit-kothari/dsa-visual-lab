// Minimal WASI command host. Only these capabilities reach the guest:
// synthetic argv, random bytes, a read-only
// standard library zip, empty stdin, and bounded output. No host JS bridge.
export function runWasi(module,lib,script){
  const encode=new TextEncoder(),decode=new TextDecoder();
  const argv=['python','-S','-B','-X','utf8','-c',script].map(v=>encode.encode(v+'\0'));
  const env=['PYTHONHOME=/','PYTHONPATH=/python314.zip','PYTHONHASHSEED=0'].map(v=>encode.encode(v+'\0'));
  let memory,exit=0,elapsed=0,used=0;
  const streams=[null,[],[]],files=new Map(),halt={};
  const view=()=>new DataView(memory.buffer);
  const u32=(p,v)=>view().setUint32(p,v,true);
  const u64=(p,v)=>view().setBigUint64(p,BigInt(v),true);
  const buf=(p,len)=>new Uint8Array(memory.buffer,p,len);
  function sizes(items){
    return (a,b)=>{u32(a,items.length);u32(b,items.reduce((n,v)=>n+v.length,0));return 0;};
  }
  function strings(items){
    return (a,b)=>{
      for(const bytes of items){u32(a,b);buf(b,bytes.length).set(bytes);b+=bytes.length;a+=4;}
      return 0;
    };
  }
  function stat(type,p){
    buf(p,64).fill(0);
    u64(p,1);u64(p+8,type);buf(p+16,1)[0]=type;
    u64(p+24,1);u64(p+32,type===4?lib.length:0);return 0;
  }
  function path(fd,p,n){
    const name=decode.decode(buf(p,n)).replace(/^\.?\//,'');
    if(fd!==3)return 0;
    if(name==='python314.zip')return 4;
    return name===''||name==='.'?3:0;
  }
  function read(fd,a,n,result,offset=files.get(fd)){
    let count=0;
    if(fd!==0&&!files.has(fd))return 8;
    for(let i=0;fd!==0&&i<n;i++,a+=8){
      const len=Math.min(view().getUint32(a+4,true),Math.max(0,lib.length-offset-count));
      buf(view().getUint32(a,true),len).set(lib.subarray(offset+count,offset+count+len));
      count+=len;if(!len)break;
    }
    u32(result,count);return 0;
  }
  const wasi={
    args_sizes_get:sizes(argv),args_get:strings(argv),environ_sizes_get:sizes(env),environ_get:strings(env),
    clock_res_get:(id,p)=>{u64(p,1000);return 0;},
    clock_time_get:(id,prec,p)=>{u64(p,elapsed+=1000000);return 0;},
    random_get:(p,n)=>{
      const dest=buf(p,n);
      for(let i=0;i<n;i+=65536)crypto.getRandomValues(dest.subarray(i,i+65536));
      return 0;
    },
    proc_exit:(code)=>{exit=code;throw halt;},
    fd_prestat_get:(fd,p)=>{if(fd!==3)return 8;u32(p,0);u32(p+4,1);return 0;},
    fd_prestat_dir_name:(fd,p)=>{if(fd!==3)return 8;buf(p,1)[0]=47;return 0;},
    fd_fdstat_get:(fd,p)=>{
      if(fd>3&&!files.has(fd))return 8;
      buf(p,24).fill(0);buf(p,1)[0]=fd<3?2:fd===3?3:4;
      u64(p+8,0xffffffff);u64(p+16,0xffffffff);return 0;
    },
    fd_filestat_get:(fd,p)=>fd<3?stat(2,p):fd===3?stat(3,p):files.has(fd)?stat(4,p):8,
    path_filestat_get:(fd,flags,p,len,out)=>path(fd,p,len)?stat(path(fd,p,len),out):44,
    path_open:(fd,flags,p,len,open,rights,inherit,fflags,out)=>{
      if(path(fd,p,len)!==4)return 44;
      if(open||files.size>=24)return 63;
      let index=4;while(files.has(index))index++;
      files.set(index,0);u32(out,index);return 0;
    },
    fd_close:fd=>files.delete(fd)?0:8,
    fd_read:(fd,a,n,out)=>{
      const error=read(fd,a,n,out);
      if(!error&&fd!==0)files.set(fd,files.get(fd)+view().getUint32(out,true));
      return error;
    },
    fd_pread:(fd,a,n,offset,out)=>read(fd,a,n,out,Number(offset)),
    fd_seek:(fd,offset,whence,p)=>{
      if(!files.has(fd))return 70;
      const pos=(whence===2?lib.length:whence===1?files.get(fd):0)+Number(offset);
      if(pos<0||pos>0x7fffffff)return 28;
      files.set(fd,pos);u64(p,pos);return 0;
    },
    fd_tell:(fd,p)=>{if(!files.has(fd))return 70;u64(p,files.get(fd));return 0;},
    fd_write:(fd,a,n,out)=>{
      if(fd!==1&&fd!==2)return 8;
      let count=0;
      for(let i=0;i<n;i++,a+=8){
        const len=view().getUint32(a+4,true);
        used+=len;
        if(used>1600000||streams[fd].length>5000)throw Error('Output limit reached. Reduce print calls.');
        streams[fd].push(buf(view().getUint32(a,true),len).slice());count+=len;
      }
      u32(out,count);return 0;
    }
  };
  for(const item of WebAssembly.Module.imports(module))if(!Object.hasOwn(wasi,item.name))wasi[item.name]=()=>52;
  const instance=new WebAssembly.Instance(module,{wasi_snapshot_preview1:wasi});
  memory=instance.exports.memory;
  try{instance.exports._start();}catch(e){if(e!==halt)throw e;}
  function output(fd){
    const bytes=new Uint8Array(used);let offset=0;
    for(const chunk of streams[fd]){bytes.set(chunk,offset);offset+=chunk.length;}
    return decode.decode(bytes.subarray(0,offset));
  }
  return {exit,stdout:output(1),stderr:output(2)};
}

if(typeof self!=='undefined'&&typeof document==='undefined'){
  self.onmessage=async({data:{bundle,script}})=>{
    try{
      const raw=new Uint8Array(bundle)[0]===31?await new Response(new Blob([bundle]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bundle;
      const end=4+new DataView(raw).getUint32(0,true);
      const module=await WebAssembly.compile(new Uint8Array(raw,4,end-4));
      self.postMessage(runWasi(module,new Uint8Array(raw,end),script));
    }catch(e){self.postMessage({exit:1,stderr:e.message});}
  };
}
