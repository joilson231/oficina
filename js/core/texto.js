// Textos prontos para mandar pelo WhatsApp. Nunca mostram custo nem lucro.
import { brl, dataBR, numOS } from './format.js';
import { totais, pago, saldo } from './os.js';

export const nomeMotor = (m) => (m ? [m.marca, m.modelo].filter(Boolean).join(' ') + (m.hp ? ` ${m.hp} HP` : '') : '');

export function textoOS(db, os) {
  const of = db.config.oficina;
  const cli = db.clientes.find((c) => c.id === os.clienteId);
  const mot = db.motores.find((m) => m.id === os.motorId);
  const t = totais(os);
  const titulo = os.status === 'orcamento' ? 'Orçamento' : 'Ordem de serviço';
  const L = [`*${of.nome}*`, `${titulo} nº ${numOS(os.num)}`, ''];
  if (cli) L.push(`Cliente: ${cli.nome}`);
  if (mot) L.push(`Motor: ${nomeMotor(mot)}${mot.embarcacao ? ` (${mot.embarcacao})` : ''}`);
  if (os.feito && os.feito.trim()) L.push('', `Serviço: ${os.feito.trim()}`);
  L.push('');
  for (const i of os.itens) L.push(`• ${i.qtd}x ${i.nome} — ${brl(i.preco * i.qtd)}`);
  L.push('', `*Total: ${brl(t.total)}*`);
  if (os.pagamentos.length) L.push(`Pago: ${brl(pago(os))}`, `Falta: ${brl(saldo(os))}`);
  if (os.status === 'entregue' && os.entregue) L.push(`Entregue em ${dataBR(os.entregue)}`);
  else if (os.prevista) L.push(`Previsão de entrega: ${dataBR(os.prevista)}`);
  if (of.telefone) L.push('', of.telefone);
  return L.join('\n');
}

export function linkWhats(telefone, texto) {
  let n = String(telefone || '').replace(/\D/g, '');
  if (n && !(n.startsWith('55') && n.length >= 12)) n = '55' + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}

export function textoCompras(lista, oficinaNome) {
  const L = [`*${oficinaNome} — lista de compras*`];
  for (const g of lista) {
    L.push('', `*${g.fornecedor}*`);
    for (const i of g.itens) L.push(`• ${i.qtd}x ${i.peca.nome}`);
  }
  return L.join('\n');
}
