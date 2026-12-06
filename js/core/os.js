// Ordem de serviço: etapas, totais, pagamentos e a ligação com o estoque.
import { centavos, reais } from './format.js';

export const STATUS = [
  { id: 'orcamento', nome: 'Orçamento' },
  { id: 'aprovado', nome: 'Aprovado' },
  { id: 'andamento', nome: 'Em andamento' },
  { id: 'aguardando', nome: 'Aguardando peça' },
  { id: 'pronto', nome: 'Pronto' },
  { id: 'entregue', nome: 'Entregue' },
];
export const nomeStatus = (id) => (STATUS.find((s) => s.id === id) || {}).nome || id;
export const consome = (status) => status !== 'orcamento';

export function totais(os) {
  let mao = 0, pecas = 0, custo = 0;
  for (const i of os.itens) {
    const v = centavos(i.preco) * i.qtd;
    if (i.tipo === 'mao') mao += v;
    else { pecas += v; custo += centavos(i.custo) * i.qtd; }
  }
  return { mao: reais(mao), pecas: reais(pecas), custo: reais(custo), lucro: reais(pecas - custo), total: reais(mao + pecas) };
}

const pagoC = (os) => os.pagamentos.reduce((t, p) => t + centavos(p.valor), 0);
export const pago = (os) => reais(pagoC(os));
export const saldo = (os) => reais(Math.max(0, centavos(totais(os).total) - pagoC(os)));

export function situacao(os) {
  const p = pagoC(os);
  if (p <= 0) return centavos(totais(os).total) === 0 ? 'pago' : 'aberto';
  return p >= centavos(totais(os).total) ? 'pago' : 'parcial';
}

function usoDesejado(os) {
  const uso = {};
  if (!consome(os.status)) return uso;
  for (const i of os.itens) if (i.tipo === 'estoque' && i.pid) uso[i.pid] = (uso[i.pid] || 0) + i.qtd;
  return uso;
}

function registrar(db, peca, delta, motivo) {
  db.hist.unshift({ data: new Date().toISOString(), peca, delta, motivo });
  if (db.hist.length > 2000) db.hist.length = 2000;
}

// Ajusta o estoque para bater com o que a OS usa agora. Pode ser chamada quantas vezes quiser.
export function sincronizarEstoque(db, os, { motivo = '' } = {}) {
  const quer = usoDesejado(os);
  os.baixas = os.baixas || {};
  const ids = new Set([...Object.keys(quer), ...Object.keys(os.baixas)]);
  const mudancas = [];
  for (const pid of ids) {
    const dif = (quer[pid] || 0) - (os.baixas[pid] || 0);
    if (!dif) continue;
    const p = db.pecas.find((x) => x.id === pid);
    if (!p) { mudancas.push({ pid, p: null, dif }); continue; }
    if (dif > 0 && p.qtd < dif) {
      return { ok: false, erro: `Estoque insuficiente de "${p.nome}": precisa de mais ${dif}, tem ${p.qtd}.` };
    }
    mudancas.push({ pid, p, dif });
  }
  for (const { pid, p, dif } of mudancas) {
    if (p) { p.qtd -= dif; registrar(db, p.nome, -dif, motivo); }
    if (quer[pid]) os.baixas[pid] = quer[pid]; else delete os.baixas[pid];
  }
  return { ok: true };
}

export function liberarEstoque(db, os, motivo) {
  for (const [pid, q] of Object.entries(os.baixas || {})) {
    const p = db.pecas.find((x) => x.id === pid);
    if (p && q) { p.qtd += q; registrar(db, p.nome, q, motivo); }
  }
  os.baixas = {};
}

export function proximoNumero(db) {
  const n = db.config.proxOS || 1;
  db.config.proxOS = n + 1;
  return n;
}
