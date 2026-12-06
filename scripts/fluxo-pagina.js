// Roteiro de uso real, executado dentro da página pelo qa.mjs (cenário "fluxo").
(async () => {
  const log = [];
  const ok = (c, m) => { if (!c) throw new Error('FALHOU: ' + m); log.push('ok  ' + m); };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const clica = async (sel, txt) => {
    const els = [...document.querySelectorAll(sel)].filter((e) => !txt || e.textContent.includes(txt));
    const el = els[els.length - 1];
    if (!el) throw new Error('não achei ' + sel + ' ' + (txt || ''));
    el.click();
    await espera(380);
  };
  const digita = async (sel, v) => {
    const el = [...document.querySelectorAll(sel)].pop();
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await espera(40);
  };
  const { app } = await import('./js/app.js');
  const { totais, saldo } = await import('./js/core/os.js');

  // cadastro de peça com margem
  await clica('.abas [data-aba=estoque]');
  await clica('#fab');
  await digita('#fNome', 'Rotor teste');
  await digita('#fCusto', '10');
  await digita('#fMargem', '40');
  ok(document.querySelector('#fPreco').value === '14,00', 'custo 10 + margem 40% = venda 14,00');
  await digita('#fPreco', '15');
  ok(document.querySelector('#fMargem').value === '50', 'mudar a venda para 15 ajusta a margem para 50%');
  await digita('#fPreco', '14');
  await digita('#fQtd', '5');
  await digita('#fVm', '1');
  await clica('[data-ok]');
  const p = app.db.pecas.find((x) => x.nome === 'Rotor teste');
  ok(p && p.qtd === 5 && p.preco === 14 && p.custo === 10, 'peça cadastrada com 5 unidades');

  // botões + e − do estoque
  await clica('[data-mais]');
  ok(p.qtd === 6 && app.db.hist[0].delta === 1, 'botão + soma e registra movimento');
  await clica('[data-menos]');
  ok(p.qtd === 5, 'botão − tira');

  // tabela de mão de obra
  await clica('.abas [data-aba=mais]');
  await clica('[data-a=mao]');
  await digita('#nNome', 'Revisão');
  await digita('#nPreco', '200');
  await clica('[data-add]');
  ok(app.db.mao.length === 1 && app.db.mao[0].preco === 200, 'mão de obra na tabela');
  await clica('.folha.aberta [data-fechar]');

  // novo serviço com cliente e motor novos
  await clica('.abas [data-aba=servicos]');
  await clica('#fab');
  await clica('[data-novo]');
  await digita('#cNome', 'Cliente Teste');
  await digita('#cFone', '79 99999-0000');
  await clica('[data-ok]');
  await espera(300);
  await clica('[data-novo]', 'Cadastrar motor');
  await digita('#mMarca', 'Yamaha');
  await digita('#mMod', 'F40');
  await clica('[data-ok]');
  await espera(600);
  const o = app.db.servicos[0];
  ok(o && o.num === 1 && o.status === 'orcamento', 'OS 0001 criada como orçamento');
  ok(document.querySelector('.folha.aberta:last-of-type h2').textContent === 'OS 0001', 'ficha da OS aberta');

  // itens
  await clica('[data-add=mao]');
  await clica('[data-m]');
  await clica('[data-add=estoque]');
  await clica('[data-p]');
  document.querySelector('.dialogo input').value = '2';
  await clica('.dialogo-botoes button', 'OK');
  await espera(300);
  ok(o.itens.length === 2, 'mão de obra e peça lançadas');
  ok(p.qtd === 5, 'orçamento não tira do estoque');

  // texto digitado é guardado
  const feito = [...document.querySelectorAll('[data-campo=feito]')].pop();
  feito.value = 'Troca do rotor';
  feito.dispatchEvent(new Event('input', { bubbles: true }));
  await espera(500);
  ok(o.feito === 'Troca do rotor', 'campo “o que foi feito” guardado');

  // etapas e estoque
  await clica('[data-st=aprovado]');
  ok(p.qtd === 3 && o.status === 'aprovado', 'aprovar tira 2 do estoque');
  await clica('[data-st=orcamento]');
  ok(p.qtd === 5, 'voltar para orçamento devolve');
  await clica('[data-st=andamento]');
  ok(p.qtd === 3, 'em andamento tira de novo');
  const n = o.itens.findIndex((i) => i.tipo === 'estoque');
  await clica(`[data-mais="${n}"]`);
  await clica(`[data-mais="${n}"]`);
  await clica(`[data-mais="${n}"]`);
  ok(o.itens[n].qtd === 5 && p.qtd === 0, 'aumentar a quantidade tira do estoque');
  await clica(`[data-mais="${n}"]`);
  ok(document.querySelector('.dialogo') && /insuficiente/.test(document.querySelector('.dialogo').textContent), 'sem estoque: avisa');
  await clica('.dialogo-botoes button', 'Entendi');
  ok(o.itens[n].qtd === 5 && p.qtd === 0, 'sem estoque: nada muda');
  await clica(`[data-menos="${n}"]`);
  await clica(`[data-menos="${n}"]`);
  await clica(`[data-menos="${n}"]`);
  ok(p.qtd === 3, 'diminuir devolve');

  // entregar + pagamento parcial
  await clica('[data-st=entregue]');
  await clica('.dialogo-botoes button', 'Entregar');
  await espera(300);
  ok(o.status === 'entregue' && o.entregue, 'OS entregue com data');
  await clica('.dialogo-botoes button', 'Registrar');
  await espera(400);
  await digita('#pgValor', '100');
  await clica('[data-forma=dinheiro]');
  await clica('[data-ok]', 'Registrar pagamento');
  await espera(300);
  ok(o.pagamentos.length === 1 && o.pagamentos[0].valor === 100 && o.pagamentos[0].forma === 'dinheiro', 'pagamento de 100 em dinheiro');
  ok(totais(o).total === 228 && saldo(o) === 128, 'total 228, falta 128');

  // relatório separa o dinheiro
  const { relatorioMes } = await import('./js/core/relatorio.js');
  const d = new Date();
  const r = relatorioMes(app.db, d.getFullYear(), d.getMonth() + 1);
  ok(r.mao === 200 && r.pecas === 28 && r.custo === 20 && r.lucro === 8 && r.recebido === 100, 'relatório: M.O. 200, custo 20, lucro 8');

  // painel
  await clica('.folha.aberta [data-fechar]');
  p.vermelho = 3; await app.salvar(); // deixa a peça no vermelho
  await clica('.abas [data-aba=inicio]');
  ok(!/R\$/.test(document.querySelector('#tela').innerText) && document.querySelector('#tela').innerText.includes('Comprar'), 'Início sem valores, com a peça a comprar discreta');
  await clica('.abas [data-aba=financeiro]');
  ok(document.querySelector('#tela').textContent.includes('Cliente Teste') && /R\$\s128,00/.test(document.querySelector('#tela').textContent), 'Financeiro mostra quem está devendo');

  // Esc fecha a tela de cima
  await clica('.abas [data-aba=estoque]');
  await clica('[data-editar]');
  ok(document.querySelectorAll('.folha.aberta').length === 1, 'ficha da peça aberta');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  await espera(350);
  ok(document.querySelectorAll('.folha.aberta').length === 0, 'Esc fecha a tela');
  await clica('.abas [data-aba=inicio]');

  // gravado no aparelho
  await espera(600);
  const { carregar } = await import('./js/data/db.js');
  const db2 = await carregar();
  ok(db2.servicos.length === 1 && db2.servicos[0].pagamentos.length === 1 && db2.servicos[0].feito === 'Troca do rotor', 'tudo gravado no armazenamento do aparelho');

  // excluir OS não entregue devolve peças
  await clica('.abas [data-aba=servicos]');
  await clica('#fab');
  await clica('[data-cli]');
  await clica('[data-mot]');
  await espera(500);
  const o2 = app.db.servicos.find((x) => x.num === 2);
  await clica('[data-add=estoque]');
  await clica('[data-p]');
  document.querySelector('.dialogo input').value = '1';
  await clica('.dialogo-botoes button', 'OK');
  await clica('[data-st=andamento]');
  ok(p.qtd === 2, 'OS 0002 tirou 1');
  await clica('[data-excluir]');
  await clica('.dialogo-botoes button', 'Excluir');
  await espera(400);
  ok(!app.db.servicos.includes(o2) && p.qtd === 3, 'excluir OS em andamento devolve a peça');

  // backup → restaurar (com uma foto)
  const { montarBackup, validarBackup } = await import('./js/core/backup.js');
  const dbm = await import('./js/data/db.js');
  const cv = document.createElement('canvas'); cv.width = 20; cv.height = 20;
  const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg'));
  const fid = await dbm.salvarFoto(blob);
  app.db.servicos[0].fotos.push(fid);
  await app.salvar();
  const fr = await new Promise((r) => { const x = new FileReader(); x.onload = () => r(x.result); x.readAsDataURL(blob); });
  const texto = JSON.stringify(montarBackup(app.db, { [fid]: fr }));
  const b = JSON.parse(texto);
  ok(validarBackup(b), 'backup gerado é válido');
  await dbm.substituirTudo({ ...b.db, pecas: [] }, {});
  ok((await dbm.carregar()).pecas.length === 0, 'dados trocados (simula outro aparelho)');
  const fotos = {};
  for (const [id, url] of Object.entries(b.fotos)) fotos[id] = await (await fetch(url)).blob();
  await dbm.substituirTudo(b.db, fotos);
  const volta = await dbm.carregar();
  ok(volta.pecas.length === 1 && volta.servicos.length === 1 && (await dbm.lerFoto(fid)).size === blob.size, 'restaurar traz peças, serviços e fotos de volta');
  return log.join('\n');
})()
