// Relatório do mês e números do painel inicial.
import { centavos, reais } from './format.js';
import { totais, saldo, STATUS } from './os.js';
import { nivel } from './pecas.js';

const doMes = (iso, ano, mes) => {
  if (!iso) return false;
  const d = new Date(iso);
  return d.getFullYear() === ano && d.getMonth() + 1 === mes;
};

export function aReceber(db) {
  return reais(db.servicos.filter((o) => o.status === 'entregue').reduce((t, o) => t + centavos(saldo(o)), 0));
}

export function relatorioMes(db, ano, mes) {
  const lista = db.servicos.filter((o) => o.status === 'entregue' && doMes(o.entregue, ano, mes))
    .sort((a, b) => b.entregue.localeCompare(a.entregue));
  const soma = { mao: 0, pecas: 0, custo: 0, lucro: 0, total: 0 };
  for (const o of lista) {
    const t = totais(o);
    for (const k in soma) soma[k] += centavos(t[k]);
  }
  let recebido = 0;
  for (const o of db.servicos) for (const p of o.pagamentos) if (doMes(p.data, ano, mes)) recebido += centavos(p.valor);
  const r = {};
  for (const k in soma) r[k] = reais(soma[k]);
  return { ...r, recebido: reais(recebido), aReceber: aReceber(db), lista };
}

export function painel(db, agora = new Date()) {
  const porStatus = Object.fromEntries(STATUS.map((s) => [s.id, 0]));
  for (const o of db.servicos) porStatus[o.status] = (porStatus[o.status] || 0) + 1;
  const temDados = db.servicos.length + db.pecas.length + db.clientes.length > 0;
  const ultimo = db.config.ultimoBackup ? new Date(db.config.ultimoBackup) : null;
  const backupAtrasado = temDados && (!ultimo || agora - ultimo > 7 * 864e5);
  return {
    faturadoMes: relatorioMes(db, agora.getFullYear(), agora.getMonth() + 1).total,
    aReceber: aReceber(db),
    porStatus,
    acabando: db.pecas.filter((p) => nivel(p)).length,
    backupAtrasado,
  };
}

// Entregas prometidas atrasadas ou nos próximos 3 dias (datas no formato AAAA-MM-DD).
export function prazos(db, hojeISO) {
  const d = new Date(hojeISO + 'T12:00:00');
  d.setDate(d.getDate() + 3);
  const limite = d.toLocaleDateString('sv');
  return db.servicos
    .filter((o) => o.status !== 'entregue' && o.prevista && o.prevista <= limite)
    .sort((a, b) => a.prevista.localeCompare(b.prevista))
    .map((os) => ({ os, atrasado: os.prevista < hojeISO }));
}
