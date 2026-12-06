import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vendaPorMargem, margemPorVenda, lucroUnit, nivel, qtdSugerida, listaCompras } from '../js/core/pecas.js';

test('venda pela margem sobre o custo', () => {
  assert.equal(vendaPorMargem(10, 40), 14);
  assert.equal(vendaPorMargem(19.9, 35), 26.87);
  assert.equal(vendaPorMargem(0, 40), 0);
});

test('margem a partir da venda', () => {
  assert.equal(margemPorVenda(10, 14), 40);
  assert.equal(margemPorVenda(30, 40), 33.3);
  assert.equal(margemPorVenda(0, 5), null);
});

test('lucro por unidade', () => {
  assert.equal(lucroUnit({ custo: 10, preco: 14 }), 4);
  assert.equal(lucroUnit({ custo: 0.1, preco: 0.3 }), 0.2);
});

test('nível de alerta do estoque', () => {
  assert.equal(nivel({ qtd: 2, vermelho: 2, amarelo: 5 }), 2);
  assert.equal(nivel({ qtd: 4, vermelho: 2, amarelo: 5 }), 1);
  assert.equal(nivel({ qtd: 9, vermelho: 2, amarelo: 5 }), 0);
  assert.equal(nivel({ qtd: 3, vermelho: 2, amarelo: null }), 0);
});

test('quantidade sugerida para comprar', () => {
  assert.equal(qtdSugerida({ qtd: 1, vermelho: 2, amarelo: 5 }), 9);
  assert.equal(qtdSugerida({ qtd: 0, vermelho: 2, amarelo: null }), 6);
  assert.equal(qtdSugerida({ qtd: 9, vermelho: 2, amarelo: 5 }), 1);
});

test('lista de compras agrupa por fornecedor e só pega peças em alerta', () => {
  const pecas = [
    { id: 'a', nome: 'Vela', qtd: 1, vermelho: 2, amarelo: 5, fornecedor: 'Náutica Sul' },
    { id: 'b', nome: 'Rotor', qtd: 10, vermelho: 2, amarelo: 5, fornecedor: 'Náutica Sul' },
    { id: 'c', nome: 'Óleo 2T', qtd: 3, vermelho: 2, amarelo: 4, fornecedor: '' },
    { id: 'd', nome: 'Filtro', qtd: 0, vermelho: 1, amarelo: null, fornecedor: 'náutica sul ' },
  ];
  const l = listaCompras(pecas);
  assert.deepEqual(l.map((g) => g.fornecedor), ['Náutica Sul', 'Sem fornecedor']);
  assert.deepEqual(l[0].itens.map((i) => [i.peca.id, i.qtd]), [['d', 4], ['a', 9]]);
  assert.deepEqual(l[1].itens.map((i) => i.peca.id), ['c']);
});
