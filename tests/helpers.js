import { novoDb } from '../js/core/format.js';

export function dbExemplo() {
  const db = novoDb();
  db.pecas.push(
    { id: 'p1', nome: 'Rotor bomba d\'água', cat: 'Refrigeração', qtd: 5, custo: 12, preco: 19.9, margem: 65.8, fornecedor: '', amarelo: 3, vermelho: 1 },
    { id: 'p2', nome: 'Vela NGK', cat: 'Ignição', qtd: 2, custo: 20, preco: 30, margem: 50, fornecedor: '', amarelo: null, vermelho: 0 },
  );
  db.clientes.push({ id: 'c1', nome: 'João Pescador', telefone: '(79) 99999-1234', obs: '' });
  db.motores.push({ id: 'm1', clienteId: 'c1', embarcacao: 'Lancha Maré', marca: 'Yamaha', modelo: 'F40', hp: '40', serie: 'X123', ano: '2018', horas: '350', obs: '' });
  return db;
}

export function osExemplo(extra = {}) {
  return {
    id: 'o1', num: 1, clienteId: 'c1', motorId: 'm1', status: 'orcamento', abertura: '2026-12-01T10:00:00.000Z',
    prevista: '', entrada: '', feito: '',
    itens: [
      { tipo: 'mao', nome: 'Revisão geral', qtd: 1, preco: 150, custo: 0 },
      { tipo: 'estoque', pid: 'p1', nome: 'Rotor bomba d\'água', qtd: 3, preco: 19.9, custo: 12 },
      { tipo: 'avulsa', nome: 'Parafuso', qtd: 1, preco: 0.1, custo: 0 },
      { tipo: 'avulsa', nome: 'Arruela', qtd: 1, preco: 0.2, custo: 0 },
    ],
    baixas: {}, fotos: [], pagamentos: [], entregue: null,
    ...extra,
  };
}
