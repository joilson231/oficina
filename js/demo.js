// Dados de exemplo só para testar no PC (abre com ?demo no endereço). Não entra no app do iPhone.
import { uid } from './core/format.js';
import { sincronizarEstoque, proximoNumero } from './core/os.js';

export async function preparar(app) {
  const db = app.db;
  if (db.servicos.length || db.pecas.length) return;
  db.config.oficina = { ...db.config.oficina, telefone: '(79) 99812-3456', endereco: 'Rua da Praia, 120 — Aracaju/SE' };
  db.mao.push(
    { id: uid(), nome: 'Revisão completa', preco: 350 },
    { id: uid(), nome: 'Troca de rotor da bomba d\'água', preco: 120 },
    { id: uid(), nome: 'Regulagem de carburador', preco: 150 },
  );
  const P = (nome, cat, qtd, custo, preco, amarelo, vermelho, fornecedor) => {
    const p = { id: uid(), nome, cat, qtd, custo, preco, margem: Math.round(((preco - custo) / custo) * 1000) / 10, amarelo, vermelho, fornecedor };
    db.pecas.push(p);
    return p;
  };
  const rotor = P('Rotor bomba d\'água Yamaha 40', 'Refrigeração', 6, 48, 79.9, 3, 1, 'Náutica Sul');
  const vela = P('Vela NGK B7HS', 'Ignição', 3, 18, 29, 6, 2, 'Náutica Sul');
  P('Óleo 2T TC-W3 500 ml', 'Lubrificação', 2, 22, 35, 5, 2, 'Distribuidora Atlântico');
  const filtro = P('Filtro de combustível', 'Combustível', 9, 25, 42, 4, 1, 'Distribuidora Atlântico');
  P('Kit reparo carburador', 'Combustível', 0, 65, 110, null, 0, '');
  const C = (nome, telefone) => { const c = { id: uid(), nome, telefone, obs: '' }; db.clientes.push(c); return c; };
  const M = (c, embarcacao, marca, modelo, hp) => { const m = { id: uid(), clienteId: c.id, embarcacao, marca, modelo, hp, serie: 'J' + Math.floor(Math.random() * 1e6), ano: '2019', horas: '420', obs: '' }; db.motores.push(m); return m; };
  const joao = C('João Pescador', '(79) 99999-1234');
  const ana = C('Ana Ribeiro', '(79) 98888-4321');
  const marcos = C('Marcos da Marina', '');
  const mj = M(joao, 'Lancha Maré Alta', 'Yamaha', 'F40', '40');
  const ma = M(ana, 'Voadeira 6 m', 'Mercury', '15 Super', '15');
  const mm = M(marcos, 'Bote', 'Suzuki', 'DF9.9', '9.9');
  const dia = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x; };
  const O = (c, m, status, itens, extra = {}) => {
    const o = { id: uid(), num: proximoNumero(db), clienteId: c.id, motorId: m.id, status, abertura: dia(-6).toISOString(), prevista: '', entrada: 'Veio com hélice e tanque. Não pegava na partida.', feito: 'Troca do rotor da bomba d\'água, limpeza do carburador e troca das velas.', itens, baixas: {}, fotos: [], pagamentos: [], entregue: null, ...extra };
    db.servicos.push(o);
    sincronizarEstoque(db, o, { motivo: 'OS de exemplo' });
    return o;
  };
  O(joao, mj, 'entregue', [
    { tipo: 'mao', nome: 'Revisão completa', qtd: 1, preco: 350, custo: 0 },
    { tipo: 'estoque', pid: rotor.id, nome: rotor.nome, qtd: 1, preco: rotor.preco, custo: rotor.custo },
    { tipo: 'estoque', pid: vela.id, nome: vela.nome, qtd: 2, preco: vela.preco, custo: vela.custo },
  ], { entregue: dia(-2).toISOString(), pagamentos: [{ id: uid(), data: dia(-2).toISOString(), valor: 300, forma: 'pix' }] });
  O(ana, ma, 'andamento', [
    { tipo: 'mao', nome: 'Regulagem de carburador', qtd: 1, preco: 150, custo: 0 },
    { tipo: 'estoque', pid: filtro.id, nome: filtro.nome, qtd: 1, preco: filtro.preco, custo: filtro.custo },
    { tipo: 'avulsa', nome: 'Hélice 13 x 19 usada', qtd: 1, preco: 250, custo: 120 },
  ], { prevista: dia(-1).toLocaleDateString('sv') });
  O(marcos, mm, 'aguardando', [{ tipo: 'mao', nome: 'Troca de rotor da bomba d\'água', qtd: 1, preco: 120, custo: 0 }], { prevista: dia(2).toLocaleDateString('sv'), feito: '' });
  O(joao, mj, 'orcamento', [{ tipo: 'mao', nome: 'Revisão completa', qtd: 1, preco: 350, custo: 0 }], { feito: '' });
  await app.salvar();
}

export async function mostrar(app, qual) {
  const o = app.db.servicos.find((x) => x.status === 'andamento');
  if (qual === 'os' && o) (await import('./ui/os.js')).abrirOS(app, o.id);
  if (qual === 'relatorio') app.ir('mais', 'relatorio');
  if (qual === 'peca') (await import('./ui/estoque.js')).formPeca(app, app.db.pecas[0].id);
  if (qual === 'cliente') (await import('./ui/clientes.js')).abrirCliente(app, app.db.clientes[0].id);
  if (qual === 'compras') (await import('./ui/mais.js')).listaDeCompras(app);
  if (qual === 'nova') (await import('./ui/servicos.js')).novaOS(app);
}
