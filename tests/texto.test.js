import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textoOS, linkWhats, textoCompras } from '../js/core/texto.js';
import { listaCompras } from '../js/core/pecas.js';
import { dbExemplo, osExemplo } from './helpers.js';

test('texto da OS para o cliente tem cliente, itens e total, sem custo', () => {
  const db = dbExemplo();
  db.config.oficina.nome = 'Bero Náuticos';
  const t = textoOS(db, osExemplo({ feito: 'Troca do rotor' }));
  assert.match(t, /Bero Náuticos/);
  assert.match(t, /Orçamento nº 0001/);
  assert.match(t, /João Pescador/);
  assert.match(t, /Yamaha F40/);
  assert.match(t, /3x Rotor bomba d'água/);
  assert.match(t, /R\$\s?59,70/);
  assert.match(t, /Troca do rotor/);
  assert.match(t, /\*Total: R\$\s?210,00\*/);
  assert.doesNotMatch(t, /12,00/);
  assert.doesNotMatch(t, /custo|lucro/i);
});

test('texto de OS entregue mostra pago e saldo', () => {
  const db = dbExemplo();
  const t = textoOS(db, osExemplo({ status: 'entregue', entregue: '2026-12-05T15:00:00.000Z', pagamentos: [{ id: 'a', data: '2026-12-05T15:00:00.000Z', valor: 100, forma: 'pix' }] }));
  assert.match(t, /Ordem de serviço nº 0001/);
  assert.match(t, /Pago: R\$\s?100,00/);
  assert.match(t, /Falta: R\$\s?110,00/);
});

test('link do WhatsApp com DDI 55 e texto codificado', () => {
  assert.equal(linkWhats('(79) 99999-1234', 'Olá João'), 'https://wa.me/5579999991234?text=Ol%C3%A1%20Jo%C3%A3o');
  assert.equal(linkWhats('+55 79 99999-1234', 'a'), 'https://wa.me/5579999991234?text=a');
  assert.equal(linkWhats('', 'a'), 'https://wa.me/?text=a');
});

test('texto da lista de compras', () => {
  const l = listaCompras([{ id: 'a', nome: 'Vela', qtd: 1, vermelho: 2, amarelo: 5, fornecedor: 'Náutica Sul' }]);
  const t = textoCompras(l, 'Bero Náuticos');
  assert.match(t, /Bero Náuticos/);
  assert.match(t, /Náutica Sul/);
  assert.match(t, /9x Vela/);
});
