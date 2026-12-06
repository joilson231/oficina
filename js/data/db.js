// Guarda tudo no próprio iPhone (IndexedDB): o estado em JSON e as fotos como arquivos.
import { novoDb, uid } from '../core/format.js';

const NOME = 'bero-oficina';
let conexao = null;

function abrir() {
  if (conexao) return conexao;
  conexao = new Promise((ok, erro) => {
    const r = indexedDB.open(NOME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('kv');
      r.result.createObjectStore('fotos');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
  return conexao;
}

async function tx(store, modo, fn) {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const t = db.transaction(store, modo);
    const res = fn(t.objectStore(store));
    t.oncomplete = () => ok(res && 'result' in res ? res.result : undefined);
    t.onerror = () => erro(t.error);
    t.onabort = () => erro(t.error || new Error('Gravação cancelada'));
  });
}

export async function carregar() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* opcional */ }
  const salvo = await tx('kv', 'readonly', (s) => s.get('estado'));
  if (!salvo) return novoDb();
  const base = novoDb();
  return { ...base, ...salvo, config: { ...base.config, ...salvo.config, oficina: { ...base.config.oficina, ...(salvo.config || {}).oficina } } };
}

export const salvar = (db) => tx('kv', 'readwrite', (s) => s.put(db, 'estado'));

export async function salvarFoto(blob) {
  const id = uid();
  await tx('fotos', 'readwrite', (s) => s.put(blob, id));
  return id;
}
export const lerFoto = (id) => tx('fotos', 'readonly', (s) => s.get(id));
export const apagarFoto = (id) => tx('fotos', 'readwrite', (s) => s.delete(id));

export async function todasFotos() {
  const fotos = {};
  await tx('fotos', 'readonly', (s) => {
    const r = s.openCursor();
    r.onsuccess = () => { const c = r.result; if (c) { fotos[c.key] = c.value; c.continue(); } };
  });
  return fotos;
}

export async function substituirTudo(db, fotos) {
  const con = await abrir();
  await new Promise((ok, erro) => {
    const t = con.transaction(['kv', 'fotos'], 'readwrite');
    const f = t.objectStore('fotos');
    f.clear();
    for (const [id, blob] of Object.entries(fotos)) f.put(blob, id);
    t.objectStore('kv').put(db, 'estado');
    t.oncomplete = ok;
    t.onerror = () => erro(t.error);
  });
}
