// Regras das peças do estoque: margem, lucro, alertas e lista de compras.
import { centavos, reais } from './format.js';

// Margem = quanto se ganha sobre o custo (markup). Venda = custo × (1 + margem/100).
export const vendaPorMargem = (custo, margem) => reais(Math.round(centavos(custo) * (100 + (+margem || 0)) / 100));

export function margemPorVenda(custo, venda) {
  const c = centavos(custo);
  if (!c) return null;
  return Math.round(((centavos(venda) - c) / c) * 1000) / 10;
}

export const lucroUnit = (p) => reais(centavos(p.preco) - centavos(p.custo));

export function nivel(p) {
  if (p.qtd <= p.vermelho) return 2;
  if (p.amarelo !== null && p.amarelo !== undefined && p.amarelo !== '' && p.qtd <= p.amarelo) return 1;
  return 0;
}

export function qtdSugerida(p) {
  const base = p.amarelo !== null && p.amarelo !== undefined && p.amarelo !== '' ? +p.amarelo : +p.vermelho + 1;
  return Math.max(1, 2 * base - p.qtd);
}

export function listaCompras(pecas) {
  const grupos = new Map();
  for (const p of pecas) {
    if (!nivel(p)) continue;
    const nome = (p.fornecedor || '').trim();
    const chave = nome.toLowerCase();
    if (!grupos.has(chave)) grupos.set(chave, { fornecedor: nome || 'Sem fornecedor', itens: [] });
    grupos.get(chave).itens.push({ peca: p, qtd: qtdSugerida(p) });
  }
  const lista = [...grupos.entries()]
    .sort(([a], [b]) => (a === '') - (b === '') || a.localeCompare(b, 'pt-BR'))
    .map(([, g]) => g);
  for (const g of lista) g.itens.sort((a, b) => nivel(b.peca) - nivel(a.peca) || a.peca.nome.localeCompare(b.peca.nome, 'pt-BR'));
  return lista;
}
