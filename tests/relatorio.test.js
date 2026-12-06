import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relatorioMes, painel, prazos } from '../js/core/relatorio.js';
import { dbExemplo, osExemplo } from './helpers.js';

function dbComOS() {
  const db = dbExemplo();
  db.servicos.push(
    osExemplo({ id: 'a', num: 1, status: 'entregue', entregue: '2026-12-05T15:00:00.000Z',
      pagamentos: [{ id: 'q', data: '2026-11-30T15:00:00.000Z', valor: 50, forma: 'pix' }, { id: 'r', data: '2026-12-05T15:00:00.000Z', valor: 100, forma: 'pix' }] }),
    osExemplo({ id: 'b', num: 2, status: 'entregue', entregue: '2026-11-20T15:00:00.000Z', pagamentos: [] }),
    osExemplo({ id: 'c', num: 3, status: 'andamento' }),
    osExemplo({ id: 'd', num: 4, status: 'aguardando' }),
    osExemplo({ id: 'e', num: 5, status: 'pronto' }),
  );
  return db;
}

test('relatório do mês usa a data de entrega para valores e a de pagamento para recebido', () => {
  const r = relatorioMes(dbComOS(), 2026, 12);
  assert.equal(r.mao, 150);
  assert.equal(r.pecas, 60);
  assert.equal(r.custo, 36);
  assert.equal(r.lucro, 24);
  assert.equal(r.total, 210);
  assert.equal(r.recebido, 100);
  assert.equal(r.aReceber, 60 + 210);
  assert.deepEqual(r.lista.map((o) => o.id), ['a']);
});

test('relatório de novembro', () => {
  const r = relatorioMes(dbComOS(), 2026, 11);
  assert.equal(r.total, 210);
  assert.equal(r.recebido, 50);
});

test('painel conta etapas, peças acabando e faturado do mês', () => {
  const db = dbComOS();
  const p = painel(db, new Date('2026-12-06T12:00:00Z'));
  assert.equal(p.faturadoMes, 210);
  assert.equal(p.aReceber, 270);
  assert.equal(p.porStatus.andamento, 1);
  assert.equal(p.porStatus.aguardando, 1);
  assert.equal(p.porStatus.pronto, 1);
  assert.equal(p.porStatus.entregue, 2);
  assert.equal(p.acabando, 0);
  assert.equal(p.backupAtrasado, true);
});

test('backup em dia não avisa; sem dados não avisa', () => {
  const db = dbComOS();
  db.config.ultimoBackup = '2026-12-01T12:00:00.000Z';
  assert.equal(painel(db, new Date('2026-12-06T12:00:00Z')).backupAtrasado, false);
  assert.equal(painel(db, new Date('2026-12-09T12:00:00Z')).backupAtrasado, true);
  const vazio = dbExemplo();
  vazio.pecas = []; vazio.clientes = []; vazio.motores = [];
  assert.equal(painel(vazio, new Date()).backupAtrasado, false);
});

test('painel conta peças em alerta', () => {
  const db = dbExemplo();
  db.pecas[0].qtd = 1;
  assert.equal(painel(db, new Date()).acabando, 1);
});

test('prazos: entregas atrasadas e dos próximos 3 dias, em ordem', () => {
  const db = dbExemplo();
  db.servicos.push(
    osExemplo({ id: 'a', status: 'andamento', prevista: '2026-12-04' }),
    osExemplo({ id: 'b', status: 'pronto', prevista: '2026-12-09' }),
    osExemplo({ id: 'c', status: 'aprovado', prevista: '2026-12-10' }),
    osExemplo({ id: 'd', status: 'entregue', prevista: '2026-12-01', entregue: '2026-12-02T10:00:00.000Z' }),
    osExemplo({ id: 'e', status: 'orcamento', prevista: '' }),
    osExemplo({ id: 'f', status: 'aguardando', prevista: '2026-12-06' }),
  );
  const p = prazos(db, '2026-12-06');
  assert.deepEqual(p.map((x) => [x.os.id, x.atrasado]), [['a', true], ['f', false], ['b', false]]);
});
