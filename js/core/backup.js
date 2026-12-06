// Formato do arquivo de backup e sua validação (ids vão para atributos HTML).
export const APP = 'bero-oficina';
const ID = /^[a-z0-9]+$/;
const LISTAS = ['clientes', 'motores', 'pecas', 'mao', 'servicos', 'hist'];

export function montarBackup(db, fotos) {
  return { app: APP, versao: 2, criado: new Date().toISOString(), db, fotos };
}

export function validarBackup(b) {
  if (!b || typeof b !== 'object' || b.app !== APP) return false;
  const db = b.db;
  if (!db || typeof db !== 'object' || !db.config || typeof db.config !== 'object') return false;
  if (!LISTAS.every((k) => Array.isArray(db[k]))) return false;
  const comId = [...db.clientes, ...db.motores, ...db.pecas, ...db.mao, ...db.servicos];
  if (!comId.every((x) => x && ID.test(x.id))) return false;
  for (const o of db.servicos) {
    if (!Array.isArray(o.itens) || !Array.isArray(o.pagamentos) || !Array.isArray(o.fotos)) return false;
    if (!o.pagamentos.every((p) => ID.test(p.id)) || !o.fotos.every((f) => ID.test(f))) return false;
  }
  const fotos = b.fotos || {};
  if (typeof fotos !== 'object') return false;
  return Object.entries(fotos).every(([k, v]) => ID.test(k) && typeof v === 'string' && v.startsWith('data:image/'));
}
