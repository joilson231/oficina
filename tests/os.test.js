import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATUS, consome, totais, pago, saldo, situacao, sincronizarEstoque, liberarEstoque, proximoNumero } from '../js/core/os.js';
import { dbExemplo, osExemplo } from './helpers.js';

test('etapas na ordem certa', () => {
  assert.deepEqual(STATUS.map((s) => s.id), ['orcamento', 'aprovado', 'andamento', 'aguardando', 'pronto', 'entregue']);
  assert.equal(consome('orcamento'), false);
  assert.ok(STATUS.slice(1).every((s) => consome(s.id)));
});

test('totais separam mão de obra, peças, custo e lucro, com centavos exatos', () => {
  const t = totais(osExemplo());
  assert.deepEqual(t, { mao: 150, pecas: 60, custo: 36, lucro: 24, total: 210 });
});

test('totais com 3 x 19,90 e 0,1 + 0,2', () => {
  const t = totais({ itens: [{ tipo: 'avulsa', qtd: 3, preco: 19.9, custo: 0 }, { tipo: 'avulsa', qtd: 1, preco: 0.1, custo: 0 }, { tipo: 'avulsa', qtd: 1, preco: 0.2, custo: 0 }] });
  assert.equal(t.total, 60);
  assert.equal(t.pecas, 60);
});

test('situação do pagamento', () => {
  const os = osExemplo();
  assert.equal(situacao(os), 'aberto');
  os.pagamentos.push({ id: 'x', data: '2026-12-02T10:00:00.000Z', valor: 100, forma: 'pix' });
  assert.equal(pago(os), 100);
  assert.equal(saldo(os), 110);
  assert.equal(situacao(os), 'parcial');
  os.pagamentos.push({ id: 'y', data: '2026-12-02T10:00:00.000Z', valor: 110, forma: 'dinheiro' });
  assert.equal(situacao(os), 'pago');
  assert.equal(saldo(os), 0);
});

test('orçamento não tira peça do estoque', () => {
  const db = dbExemplo(), os = osExemplo();
  assert.deepEqual(sincronizarEstoque(db, os, { motivo: 'OS #1' }), { ok: true });
  assert.equal(db.pecas[0].qtd, 5);
  assert.equal(db.hist.length, 0);
});

test('sair do orçamento baixa o estoque uma vez só, voltar devolve', () => {
  const db = dbExemplo(), os = osExemplo({ status: 'andamento' });
  sincronizarEstoque(db, os, { motivo: 'OS #1' });
  assert.equal(db.pecas[0].qtd, 2);
  assert.deepEqual(os.baixas, { p1: 3 });
  assert.equal(db.hist[0].delta, -3);
  assert.equal(db.hist[0].motivo, 'OS #1');
  sincronizarEstoque(db, os, { motivo: 'OS #1' });
  assert.equal(db.pecas[0].qtd, 2);
  assert.equal(db.hist.length, 1);
  os.status = 'orcamento';
  sincronizarEstoque(db, os, { motivo: 'OS #1' });
  assert.equal(db.pecas[0].qtd, 5);
  assert.equal(db.hist[0].delta, 3);
  os.status = 'aprovado';
  sincronizarEstoque(db, os, { motivo: 'OS #1' });
  assert.equal(db.pecas[0].qtd, 2);
  assert.equal(db.hist.length, 3);
});

test('mudar a quantidade de um item ajusta só a diferença', () => {
  const db = dbExemplo(), os = osExemplo({ status: 'andamento' });
  sincronizarEstoque(db, os, {});
  os.itens[1].qtd = 4;
  sincronizarEstoque(db, os, {});
  assert.equal(db.pecas[0].qtd, 1);
  os.itens.splice(1, 1);
  sincronizarEstoque(db, os, {});
  assert.equal(db.pecas[0].qtd, 5);
  assert.deepEqual(os.baixas, {});
});

test('estoque insuficiente fora do orçamento bloqueia e não muda nada', () => {
  const db = dbExemplo(), os = osExemplo({ status: 'andamento' });
  os.itens[1].qtd = 6;
  const r = sincronizarEstoque(db, os, {});
  assert.equal(r.ok, false);
  assert.match(r.erro, /Rotor/);
  assert.equal(db.pecas[0].qtd, 5);
  assert.deepEqual(os.baixas, {});
  assert.equal(db.hist.length, 0);
});

test('peça excluída do estoque não quebra a OS', () => {
  const db = dbExemplo(), os = osExemplo({ status: 'andamento' });
  sincronizarEstoque(db, os, {});
  db.pecas = db.pecas.filter((p) => p.id !== 'p1');
  os.status = 'orcamento';
  assert.deepEqual(sincronizarEstoque(db, os, {}), { ok: true });
  assert.deepEqual(os.baixas, {});
  assert.equal(totais(os).total, 210);
});

test('liberar estoque devolve tudo (excluir OS)', () => {
  const db = dbExemplo(), os = osExemplo({ status: 'pronto' });
  sincronizarEstoque(db, os, {});
  liberarEstoque(db, os, 'OS #1 excluída');
  assert.equal(db.pecas[0].qtd, 5);
  assert.equal(db.hist[0].motivo, 'OS #1 excluída');
});

test('número da OS é sequencial', () => {
  const db = dbExemplo();
  assert.equal(proximoNumero(db), 1);
  assert.equal(proximoNumero(db), 2);
  assert.equal(db.config.proxOS, 3);
});
