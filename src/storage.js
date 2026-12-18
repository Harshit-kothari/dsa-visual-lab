import { validatePackInput } from './trace.js';
const DB_NAME = 'dsa-visual-lab-v1';
const STORAGE_KEY = 'dsa-visual-lab-backup-v1';
// Local Wi-Fi over HTTP can provide getRandomValues without randomUUID.
export function scenarioId(random = globalThis.crypto) {
  if (random.randomUUID) return 'scenario:' + random.randomUUID();
  const bytes = random.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  return 'scenario:' + [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
export const BACKUP_KIND = 'dsa-visual-lab-backup';
export const CONTRIBUTION_KIND = 'dsa-visual-lab-contribution';
let dbPromise;
let storageMode = 'IndexedDB';
let memory = Object.create(null);

function snapshot(data) { return Object.assign(Object.create(null), structuredClone(data)); }
function localDocuments() {
  const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Stored library is not a document dictionary.');
  return snapshot(data);
}

async function database() {
  if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('documents', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Storage upgrade is blocked by another tab.'));
  });
  return dbPromise;
}

export async function allDocuments() {
  let db;
  try {
    db = await database();
  } catch {
    return readFallback();
  }
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('documents');
      const request = tx.objectStore('documents').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      tx.onabort = () => reject(tx.error || new Error('Storage read aborted.'));
    });
  } catch {
    throw new Error('Could not read the saved library. Reload the application before saving new items; existing data has not been replaced.');
  }
}

function readFallback() {
  if (storageMode === 'Session memory only') return Object.values(memory);
  try {
    const data = localDocuments();
    memory = snapshot(data);
    storageMode = 'Local storage fallback';
    return Object.values(data);
  } catch {
    storageMode = 'Session memory only';
    return Object.values(memory);
  }
}

function putFallback(document) {
  const saved = structuredClone(document);
  if (storageMode === 'Session memory only') { memory[document.id] = saved; return; }
  let data;
  try {
    data = localDocuments();
    data[document.id] = saved;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    memory = snapshot(data);
    storageMode = 'Local storage fallback';
  } catch (error) {
    if (error?.name === 'QuotaExceededError') throw new Error('Device storage is full. Export a backup and remove unneeded saved scenarios.');
    // Preserve the last readable library if access changes during this session.
    if (data) memory = snapshot(data);
    memory[document.id] = saved;
    storageMode = 'Session memory only';
  }
}

function removeFallback(id) {
  if (storageMode === 'Session memory only') { delete memory[id]; return; }
  let data;
  try {
    data = localDocuments();
    delete data[id];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    memory = snapshot(data);
    storageMode = 'Local storage fallback';
  } catch (error) {
    if (error?.name === 'QuotaExceededError') throw new Error('Could not remove this item from device storage. Export a backup before clearing anything.');
    if (data) memory = snapshot(data);
    delete memory[id];
    storageMode = 'Session memory only';
  }
}

export async function putDocument(document) {
  let db;
  try { db = await database(); } catch { return putFallback(document); }
  // Once IndexedDB opens, operation failures must not create a second library.
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction('documents', 'readwrite');
      tx.objectStore('documents').put(structuredClone(document));
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Storage write aborted.'));
    });
  } catch {
    throw new Error('Could not save. Device storage may be full; export a backup before clearing anything.');
  }
}

export async function removeDocument(id) {
  let db;
  try { db = await database(); } catch { return removeFallback(id); }
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction('documents', 'readwrite');
      tx.objectStore('documents').delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Storage delete aborted.'));
    });
  } catch {
    throw new Error('Could not remove this item from device storage. Export a backup before clearing anything.');
  }
}

export const getStorageMode = () => storageMode;

export function exportBackup(documents, contribution = false) {
  return { kind: contribution ? CONTRIBUTION_KIND : BACKUP_KIND, schemaVersion: 1, exportedAt: new Date().toISOString(), documents: structuredClone(documents.filter(doc => contribution ? doc.type === 'scenario' : true)) };
}

export function validateBackup(payload, registry, validateInput) {
  if (!payload || ![BACKUP_KIND, CONTRIBUTION_KIND].includes(payload.kind) || payload.schemaVersion !== 1 || !Array.isArray(payload.documents)) throw new Error('Choose a DSA Visual Lab backup or contribution file (schema version 1).');
  if (payload.documents.length > 500) throw new Error('Import at most 500 saved items at a time.');
  const docs = structuredClone(payload.documents);
  const ids = new Set();
  for (const doc of docs) {
    if (!doc || !['scenario', 'progress', 'settings'].includes(doc.type) || typeof doc.id !== 'string' || doc.id.length > 200 || ids.has(doc.id)) throw new Error('Invalid or duplicate saved item.');
    ids.add(doc.id);
    if (payload.kind === CONTRIBUTION_KIND && doc.type !== 'scenario') throw new Error('Community files may contain scenarios only.');
    if (doc.type === 'scenario' || doc.type === 'progress') {
      const pack = registry.get(doc.problemId);
      if (!pack) throw new Error(`Unknown problem: ${doc.problemId}. Update the application before importing this file.`);
      if (doc.type === 'scenario') {
        if (!pack.approaches.some(item => item.id === doc.approachId)) throw new Error('This contribution needs an approach that is not bundled in this release.');
        validateInput(doc.input);
        validatePackInput(pack, doc.input);
        if ((doc.schemaVersion !== undefined && doc.schemaVersion !== 1) || (doc.runnerVersion !== undefined && doc.runnerVersion !== 1)) throw new Error('This contribution uses an unsupported model version. Update the application before importing it.');
        if (typeof doc.name !== 'string' || doc.name.length > 160 || typeof (doc.notes ?? '') !== 'string' || (doc.notes?.length || 0) > 20000) throw new Error('A scenario name or note exceeds its size limit.');
        if (doc.createdAt !== undefined && (typeof doc.createdAt !== 'string' || !Number.isFinite(Date.parse(doc.createdAt)))) throw new Error('A saved scenario has an invalid creation date.');
      }
      if (doc.answers && (typeof doc.answers !== 'object' || Array.isArray(doc.answers) || Object.values(doc.answers).some(v => typeof v !== 'string' || v.length > 10000))) throw new Error('Invalid questionnaire answers.');
    }
    if (doc.type === 'settings' && (typeof doc.repository !== 'string' || !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(doc.repository))) throw new Error('Settings must use a public GitHub repository URL.');
  }
  return docs;
}
