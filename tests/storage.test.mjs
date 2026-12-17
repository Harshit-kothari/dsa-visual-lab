import test from 'node:test';
import assert from 'node:assert/strict';

let instance=0;
const storageKey='dsa-visual-lab-backup-v1';
const securityError=()=>Object.assign(new Error('Storage access denied.'),{name:'SecurityError'});
async function mocked(surfaces,run){
  const previous=new Map(Object.keys(surfaces).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  try{for(const[key,value]of Object.entries(surfaces))Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});const api=await import(`../src/storage.js?storage-test=${++instance}`);await run(api);}
  finally{for(const[key,descriptor]of previous)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
}
const noDatabase={open(){throw securityError();}};
function local(initial={}){const saved=new Map([[storageKey,JSON.stringify(initial)]]);return{saved,getItem(key){return saved.get(key)??null;},setItem(key,value){saved.set(key,String(value));}};}
function indexed(initial=[]){
  const records=new Map(initial.map(doc=>[doc.id,structuredClone(doc)])),failures={};
  const db={transaction(){
    const tx={error:null,objectStore(){return{
      getAll(){const request={};queueMicrotask(()=>{if(failures.read){tx.error=new Error('Read aborted.');tx.onabort?.();}else{request.result=structuredClone([...records.values()]);request.onsuccess?.();}});return request;},
      put(doc){queueMicrotask(()=>{if(failures.write){tx.error=new Error('Write failed.');tx[failures.write==='abort'?'onabort':'onerror']?.();}else{records.set(doc.id,structuredClone(doc));tx.oncomplete?.();}});},
      delete(id){queueMicrotask(()=>{if(failures.delete){tx.error=new Error('Delete failed.');tx[failures.delete==='abort'?'onabort':'onerror']?.();}else{records.delete(id);tx.oncomplete?.();}});}
    };}};return tx;
  }};
  return{records,failures,open(){const request={};queueMicrotask(()=>{request.result=db;request.onsuccess?.();});return request;}};
}

test('IndexedDB saves and deletes complete without touching a fallback library',async()=>{
  const db=indexed(),fallback={getItem(){assert.fail('Local storage must not be read.');},setItem(){assert.fail('Local storage must not be written.');}};
  await mocked({indexedDB:db,localStorage:fallback},async api=>{
    assert.deepEqual(await api.allDocuments(),[]);const doc={id:'scenario:1',name:'first',input:{nums:[1,2]}};
    await api.putDocument(doc);doc.input.nums.push(3);assert.deepEqual(await api.allDocuments(),[{id:'scenario:1',name:'first',input:{nums:[1,2]}}]);
    await api.removeDocument(doc.id);assert.deepEqual(await api.allDocuments(),[]);assert.equal(api.getStorageMode(),'IndexedDB');
  });
});
for(const failure of ['error','abort'])test(`opened IndexedDB ${failure} rejects writes and deletes without silently switching backends`,{timeout:2000},async()=>{
  const db=indexed([{id:'scenario:old'}]);let localAccess=0;
  await mocked({indexedDB:db,localStorage:{getItem(){localAccess++;return'{}';},setItem(){localAccess++;}}},async api=>{
    await api.allDocuments();db.failures.write=failure;await assert.rejects(api.putDocument({id:'scenario:new'}),/Could not save/);
    db.failures.delete=failure;await assert.rejects(api.removeDocument('scenario:old'),/Could not remove/);
    assert.equal(api.getStorageMode(),'IndexedDB');assert.equal(localAccess,0);assert.deepEqual(await api.allDocuments(),[{id:'scenario:old'}]);
  });
});
test('an opened IndexedDB read abort is reported instead of presenting an empty fallback library',async()=>{
  const db=indexed([{id:'scenario:old'}]);db.failures.read=true;
  await mocked({indexedDB:db,localStorage:{getItem(){assert.fail('A read failure must not split the library.');}}},async api=>{await assert.rejects(api.allDocuments(),/Could not read/);assert.equal(api.getStorageMode(),'IndexedDB');});
});
test('local storage fallback preserves existing records while saving and deleting',async()=>{
  const fallback=local({'scenario:old':{id:'scenario:old'}});
  await mocked({indexedDB:noDatabase,localStorage:fallback},async api=>{
    assert.deepEqual(await api.allDocuments(),[{id:'scenario:old'}]);await api.putDocument({id:'scenario:new'});await api.removeDocument('scenario:old');
    assert.deepEqual(await api.allDocuments(),[{id:'scenario:new'}]);assert.equal(api.getStorageMode(),'Local storage fallback');assert.deepEqual(JSON.parse(fallback.saved.get(storageKey)),{'scenario:new':{id:'scenario:new'}});
  });
});
test('memory-only fallback can save and remove when both storage surfaces are denied',async()=>{
  let localReads=0;
  await mocked({indexedDB:noDatabase,localStorage:{getItem(){localReads++;throw securityError();},setItem(){throw securityError();}}},async api=>{
    assert.deepEqual(await api.allDocuments(),[]);assert.equal(api.getStorageMode(),'Session memory only');await api.putDocument({id:'scenario:1'});await api.putDocument({id:'scenario:2'});await api.removeDocument('scenario:1');
    assert.deepEqual(await api.allDocuments(),[{id:'scenario:2'}]);assert.equal(localReads,1);
  });
});
test('losing local-storage permission retains the session library before memory deletion',async()=>{
  const fallback=local({'scenario:1':{id:'scenario:1'},'scenario:2':{id:'scenario:2'}});
  await mocked({indexedDB:noDatabase,localStorage:fallback},async api=>{
    await api.allDocuments();fallback.getItem=()=>{throw securityError();};await api.removeDocument('scenario:1');assert.equal(api.getStorageMode(),'Session memory only');assert.deepEqual(await api.allDocuments(),[{id:'scenario:2'}]);
  });
});
test('local storage quota failure reports the unsaved write and preserves the prior library',async()=>{
  const fallback=local({'scenario:old':{id:'scenario:old'}});
  await mocked({indexedDB:noDatabase,localStorage:fallback},async api=>{
    await api.allDocuments();fallback.setItem=()=>{throw Object.assign(new Error('Full'),{name:'QuotaExceededError'});};await assert.rejects(api.putDocument({id:'scenario:new'}),/storage is full/);assert.deepEqual(await api.allDocuments(),[{id:'scenario:old'}]);assert.equal(api.getStorageMode(),'Local storage fallback');
  });
});
test('a malformed local dictionary safely falls back to a usable memory library',async()=>{
  const fallback=local();fallback.saved.set(storageKey,'5');
  await mocked({indexedDB:noDatabase,localStorage:fallback},async api=>{assert.deepEqual(await api.allDocuments(),[]);await api.putDocument({id:'scenario:1'});assert.deepEqual(await api.allDocuments(),[{id:'scenario:1'}]);await api.removeDocument('scenario:1');assert.deepEqual(await api.allDocuments(),[]);});
});
test('fallback dictionaries treat every document id as a literal key',async()=>{
  await mocked({indexedDB:noDatabase,localStorage:local()},async api=>{await api.allDocuments();await api.putDocument({id:'__proto__',name:'literal'});assert.deepEqual(await api.allDocuments(),[{id:'__proto__',name:'literal'}]);await api.removeDocument('__proto__');assert.deepEqual(await api.allDocuments(),[]);});
});
