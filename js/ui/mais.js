// Aba Mais: relatório, lista de compras, mão de obra, movimentos, backup e dados da oficina.
import { brl, uid, parseNum, dataBR, dataHoraBR, numOS } from '../core/format.js';
import { relatorioMes } from '../core/relatorio.js';
import { totais } from '../core/os.js';
import { listaCompras } from '../core/pecas.js';
import { textoCompras, linkWhats } from '../core/texto.js';
import { montarBackup, validarBackup } from '../core/backup.js';
import { todasFotos, substituirTudo } from '../data/db.js';
import { esc, icon, abrirFolha, fecharFolha, avisar, confirmar, toast, pedirValor, oferecerArquivo, abrirLink, dialogo } from './dom.js';

const VERSAO = '1.0';

export function render(el, app) {
  const db = app.db;
  const ub = db.config.ultimoBackup;
  el.innerHTML = `
    <div class="bloco-titulo"><h3>Dinheiro e estoque</h3></div>
    <div class="grupo">
      <button type="button" class="linha" data-a="relatorio"><span class="ic-cx">${icon('relatorio')}</span><span class="meio"><span class="t">Relatório do mês</span><span class="s">Mão de obra, peças, custo e lucro</span></span>${icon('seta')}</button>
      <button type="button" class="linha" data-a="compras"><span class="ic-cx">${icon('compras')}</span><span class="meio"><span class="t">Lista de compras</span><span class="s">Peças acabando, por fornecedor</span></span>${icon('seta')}</button>
      <button type="button" class="linha" data-a="mao"><span class="ic-cx">${icon('mao')}</span><span class="meio"><span class="t">Tabela de mão de obra</span><span class="s">${db.mao.length} serviço${db.mao.length === 1 ? '' : 's'} com preço</span></span>${icon('seta')}</button>
      <button type="button" class="linha" data-a="hist"><span class="ic-cx">${icon('hist')}</span><span class="meio"><span class="t">Movimentos do estoque</span><span class="s">Entradas e saídas de peças</span></span>${icon('seta')}</button>
    </div>

    <div class="bloco-titulo"><h3>Seus dados</h3></div>
    <div class="grupo">
      <button type="button" class="linha" data-a="backup"><span class="ic-cx">${icon('backup')}</span><span class="meio"><span class="t">Fazer backup</span><span class="s">${ub ? 'Último: ' + dataHoraBR(ub) : 'Nunca feito'}</span></span>${icon('seta')}</button>
      <button type="button" class="linha" data-a="restaurar"><span class="ic-cx">${icon('restaurar')}</span><span class="meio"><span class="t">Restaurar backup</span><span class="s">Trazer os dados de um arquivo</span></span>${icon('seta')}</button>
      <button type="button" class="linha" data-a="oficina"><span class="ic-cx">${icon('oficina')}</span><span class="meio"><span class="t">Dados da oficina</span><span class="s">Saem no PDF · margem padrão</span></span>${icon('seta')}</button>
    </div>
    <input type="file" id="arqBackup" hidden>
    <p class="nota">Tudo fica guardado só neste iPhone. Faça backup toda semana e guarde no Drive: se apagar o app ou trocar de celular, é o backup que traz tudo de volta.</p>
    <p class="nota">Versão ${VERSAO}</p>`;
  el.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    abrir(app, b.dataset.a);
  };
  el.querySelector('#arqBackup').onchange = (e) => restaurar(app, e);
  if (app.filtros.mais) { const a = app.filtros.mais; delete app.filtros.mais; setTimeout(() => abrir(app, a), 0); }
}

function abrir(app, a) {
  if (a === 'relatorio') return relatorio(app);
  if (a === 'compras') return listaDeCompras(app);
  if (a === 'mao') return tabelaMao(app);
  if (a === 'hist') return historico(app);
  if (a === 'backup') return fazerBackup(app);
  if (a === 'restaurar') return document.querySelector('#arqBackup').click();
  if (a === 'oficina') return dadosOficina(app);
}

// ---------- relatório ----------
function relatorio(app) {
  const hoje = new Date();
  let ano = hoje.getFullYear(), mes = hoje.getMonth() + 1;
  abrirFolha({
    titulo: 'Relatório do mês',
    conteudo(corpo) {
      const r = relatorioMes(app.db, ano, mes);
      const mesNome = new Date(ano, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
      const nome = mesNome[0].toUpperCase() + mesNome.slice(1) + ' de ' + ano;
      const pct = (v) => (r.total ? (v / r.total) * 100 : 0);
      corpo.innerHTML = `
        <div class="mes-nav"><button type="button" data-mes="-1" aria-label="Mês anterior">${icon('voltar')}</button><h3>${esc(nome)}</h3><button type="button" data-mes="1" aria-label="Próximo mês">${icon('seta')}</button></div>
        <div class="divisao">
          <div class="rot" style="color:var(--tinta-2);font-size:14px">Total dos serviços entregues</div>
          <div class="num" style="font-size:34px;font-weight:800;color:var(--marinho);margin:2px 0 8px">${brl(r.total)}</div>
          <div class="barra" aria-hidden="true">
            <i style="width:${pct(r.mao)}%;background:var(--marinho)"></i>
            <i style="width:${pct(r.lucro)}%;background:var(--verde)"></i>
            <i style="width:${pct(r.custo)}%;background:#c9bc9c"></i>
          </div>
          <div class="leg">
            <span class="cor" style="background:var(--marinho)"></span><span>Mão de obra</span><b>${brl(r.mao)}</b>
            <span class="cor" style="background:var(--verde)"></span><span>Lucro das peças</span><b>${brl(r.lucro)}</b>
            <span class="cor" style="background:#c9bc9c"></span><span>Custo das peças</span><b>${brl(r.custo)}</b>
            <span></span><span class="sub">dinheiro para repor o estoque</span>
          </div>
          <div class="ganho"><span>Seu ganho<br><small style="font-weight:500;color:var(--tinta-2)">mão de obra + lucro das peças</small></span><b>${brl(r.mao + r.lucro)}</b></div>
        </div>
        <div class="grupo" style="margin-top:12px">
          <div class="linha"><span class="meio"><span class="t">Peças vendidas</span></span><span class="v">${brl(r.pecas)}</span></div>
          <div class="linha"><span class="meio"><span class="t">Recebido neste mês</span><span class="s">Pagamentos com data no mês</span></span><span class="v pg-pago">${brl(r.recebido)}</span></div>
          <div class="linha"><span class="meio"><span class="t">A receber (todos os meses)</span></span><span class="v ${r.aReceber ? 'pg-aberto' : ''}">${brl(r.aReceber)}</span></div>
        </div>
        <div class="bloco-titulo"><h3>Serviços entregues (${r.lista.length})</h3></div>
        ${r.lista.length ? `<div class="grupo">${r.lista.map((o) => {
          const t = totais(o);
          const cli = (app.db.clientes.find((c) => c.id === o.clienteId) || {}).nome || 'Sem cliente';
          return `<button type="button" class="linha" data-os="${o.id}"><span class="meio"><span class="t">${esc(cli)}</span><span class="s">OS ${numOS(o.num)} · ${dataBR(o.entregue)} · M.O. ${brl(t.mao)} · lucro ${brl(t.lucro)}</span></span><span class="v">${brl(t.total)}</span></button>`;
        }).join('')}</div>` : '<div class="grupo"><div class="vazio">Nenhum serviço entregue neste mês.</div></div>'}`;
      corpo.onclick = async (e) => {
        const m = e.target.closest('[data-mes]');
        if (m) {
          mes += +m.dataset.mes;
          if (mes < 1) { mes = 12; ano--; }
          if (mes > 12) { mes = 1; ano++; }
          return this.conteudo(corpo);
        }
        const o = e.target.closest('[data-os]');
        if (o) (await import('./os.js')).abrirOS(app, o.dataset.os);
      };
    },
  });
}

// ---------- lista de compras ----------
export function listaDeCompras(app) {
  const qtds = {};
  abrirFolha({
    titulo: 'Lista de compras',
    conteudo(corpo) {
      const l = listaCompras(app.db.pecas);
      for (const g of l) for (const i of g.itens) if (qtds[i.peca.id] !== undefined) i.qtd = qtds[i.peca.id];
      corpo.innerHTML = l.length ? `
        <p class="nota" style="margin:0 4px 10px">Peças no amarelo ou vermelho. A quantidade sugerida leva o estoque ao dobro do aviso; toque no número para mudar.</p>
        ${l.map((g, gi) => `<div class="bloco-titulo"><h3>${esc(g.fornecedor)}</h3><button type="button" class="lnk" data-enviar="${gi}">Enviar</button></div>
          <div class="grupo">${g.itens.map((i) => `<div class="linha peca n${i.peca.qtd <= i.peca.vermelho ? 2 : 1}"><span class="meio"><span class="t"><i class="marca-nivel"></i>${esc(i.peca.nome)}</span><span class="s">tem ${i.peca.qtd} · custo ${brl(i.peca.custo || 0)}</span></span><button type="button" class="btn sec" style="height:40px;min-width:64px" data-q="${i.peca.id}">${i.qtd}</button></div>`).join('')}</div>`).join('')}
        <button type="button" class="btn pri largo" style="margin-top:16px" data-enviar="todos">${icon('whats')} Enviar lista completa</button>`
        : '<div class="vazio"><b>Nada para comprar</b>Nenhuma peça está no amarelo ou no vermelho.</div>';
      corpo.onclick = async (e) => {
        const q = e.target.closest('[data-q]');
        if (q) {
          const v = await pedirValor('Quantas comprar?', q.textContent.trim(), { inteiro: true });
          if (v === null) return;
          qtds[q.dataset.q] = v;
          return this.conteudo(corpo);
        }
        const env = e.target.closest('[data-enviar]');
        if (!env) return;
        const grupos = env.dataset.enviar === 'todos' ? l : [l[+env.dataset.enviar]];
        const limpos = grupos.map((g) => ({ ...g, itens: g.itens.filter((i) => i.qtd > 0) })).filter((g) => g.itens.length);
        abrirLink(linkWhats('', textoCompras(limpos, app.db.config.oficina.nome)));
      };
    },
  });
}

// ---------- tabela de mão de obra ----------
function tabelaMao(app) {
  abrirFolha({
    titulo: 'Mão de obra',
    conteudo(corpo) {
      const l = [...app.db.mao].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      corpo.innerHTML = `
        ${l.length ? `<div class="grupo">${l.map((m) => `<button type="button" class="linha" data-m="${m.id}"><span class="meio"><span class="t">${esc(m.nome)}</span></span><span class="v">${brl(m.preco)}</span>${icon('seta')}</button>`).join('')}</div>`
          : '<div class="vazio"><b>Nenhum serviço na tabela</b>Cadastre os serviços que você mais faz, com o preço, para lançar rápido na OS.</div>'}
        <div class="bloco-titulo"><h3>Novo serviço na tabela</h3></div>
        <div class="campos">
          <label class="campo"><span>Serviço</span><input id="nNome" placeholder="Ex.: Troca de velas"></label>
          <label class="campo"><span>Preço (R$)</span><input id="nPreco" inputmode="decimal" placeholder="0,00"></label>
        </div>
        <button type="button" class="btn pri largo" style="margin-top:12px" data-add>Adicionar à tabela</button>`;
      corpo.onclick = async (e) => {
        if (e.target.closest('[data-add]')) {
          const nome = corpo.querySelector('#nNome').value.trim();
          const preco = parseNum(corpo.querySelector('#nPreco').value);
          if (!nome || preco === null) return avisar('Preencha o serviço e o preço.');
          app.db.mao.push({ id: uid(), nome, preco });
          app.salvar(); toast('Adicionado à tabela');
          return;
        }
        const b = e.target.closest('[data-m]');
        if (!b) return;
        const m = app.db.mao.find((x) => x.id === b.dataset.m);
        const acao = await dialogo(`${m.nome}\n${brl(m.preco)}`, [
          { txt: 'Excluir', valor: 'del', cls: 'fantasma' },
          { txt: 'Mudar preço', valor: 'preco', cls: 'pri' },
        ]);
        if (acao === 'preco') {
          const v = await pedirValor(`Novo preço de “${m.nome}”`, m.preco);
          if (v === null) return;
          m.preco = v; app.salvar();
        } else if (acao === 'del') {
          if (!(await confirmar(`Tirar “${m.nome}” da tabela? Os serviços já lançados não mudam.`, 'Excluir', true))) return;
          app.db.mao = app.db.mao.filter((x) => x.id !== m.id); app.salvar();
        }
      };
    },
  });
}

// ---------- movimentos ----------
export function historico(app) {
  abrirFolha({
    titulo: 'Movimentos',
    conteudo(corpo) {
      const h = app.db.hist.slice(0, 200);
      corpo.innerHTML = h.length ? `<div class="grupo">${h.map((x) => `<div class="linha"><span class="meio"><span class="t">${esc(x.peca)}</span><span class="s">${esc(x.motivo)} · ${dataHoraBR(x.data)}</span></span><span class="v ${x.delta > 0 ? 'pg-pago' : 'pg-aberto'}">${x.delta > 0 ? '+' : ''}${x.delta}</span></div>`).join('')}</div>${app.db.hist.length > 200 ? '<p class="nota">Mostrando os 200 mais recentes.</p>' : ''}`
        : '<div class="vazio"><b>Nenhum movimento ainda</b>Entradas, saídas e peças usadas em serviços aparecem aqui.</div>';
    },
  });
}

// ---------- dados da oficina ----------
function dadosOficina(app) {
  const of = app.db.config.oficina;
  const f = abrirFolha({
    titulo: 'Dados da oficina',
    conteudo(corpo) {
      corpo.innerHTML = `
        <div class="campos">
          <label class="campo"><span>Nome</span><input id="oNome" value="${esc(of.nome)}"></label>
          <label class="campo"><span>Telefone / WhatsApp</span><input id="oFone" type="tel" value="${esc(of.telefone)}"></label>
          <label class="campo"><span>Endereço</span><input id="oEnd" value="${esc(of.endereco)}"></label>
          <label class="campo"><span>CNPJ ou CPF (opcional)</span><input id="oCnpj" value="${esc(of.cnpj)}" inputmode="numeric"></label>
          <label class="campo"><span>Garantia (sai no rodapé do PDF)</span><textarea id="oGar">${esc(of.garantia)}</textarea></label>
        </div>
        <div class="bloco-titulo"><h3>Estoque</h3></div>
        <div class="campos"><label class="campo"><span>Margem de lucro padrão (%)</span><input id="oMargem" inputmode="decimal" value="${String(app.db.config.margemPadrao).replace('.', ',')}"></label></div>
        <p class="nota">Usada como sugestão ao cadastrar peças novas e peças avulsas.</p>
        <button type="button" class="btn pri largo" style="margin-top:14px" data-ok>Salvar</button>`;
      corpo.querySelector('[data-ok]').onclick = () => {
        const g = (s) => corpo.querySelector(s).value.trim();
        const mg = parseNum(g('#oMargem'));
        if (mg === null) return avisar('A margem precisa ser um número, como 40.');
        Object.assign(of, { nome: g('#oNome') || 'Bero Náuticos', telefone: g('#oFone'), endereco: g('#oEnd'), cnpj: g('#oCnpj'), garantia: g('#oGar') });
        app.db.config.margemPadrao = mg;
        app.salvar(); fecharFolha(f); toast('Dados salvos');
      };
    },
  });
}

// ---------- backup ----------
const paraDataURL = (blob) => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = erro; r.readAsDataURL(blob); });

export async function fazerBackup(app) {
  toast('Preparando backup…');
  try {
    const blobs = await todasFotos();
    const usadas = new Set(app.db.servicos.flatMap((o) => o.fotos));
    const fotos = {};
    for (const [id, b] of Object.entries(blobs)) if (usadas.has(id)) fotos[id] = await paraDataURL(b);
    const conteudo = JSON.stringify(montarBackup(app.db, fotos));
    const nome = `backup-oficina-${new Date().toLocaleDateString('sv')}.json`;
    let file = new File([conteudo], nome, { type: 'application/json' });
    // alguns navegadores só compartilham .json se o tipo for texto
    if (navigator.canShare && !navigator.canShare({ files: [file] })) file = new File([conteudo], nome, { type: 'text/plain' });
    const mb = (file.size / 1048576).toFixed(1).replace('.', ',');
    await oferecerArquivo(file, `Backup pronto (${mb} MB).\nNa próxima tela escolha “Drive” ou “Salvar em Arquivos”.`, () => {
      app.db.config.ultimoBackup = new Date().toISOString();
      app.salvar();
      toast('Backup feito');
    });
  } catch {
    avisar('Não consegui preparar o backup. Tente de novo.');
  }
}

async function restaurar(app, e) {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let b;
  try { b = JSON.parse(await f.text()); } catch { b = null; }
  if (!validarBackup(b)) return avisar('Este arquivo não é um backup deste sistema.');
  const n = b.db.servicos.length, c = b.db.clientes.length, p = b.db.pecas.length;
  if (!(await confirmar(`Backup de ${dataHoraBR(b.criado)}: ${n} serviços, ${c} clientes, ${p} peças.\n\nRestaurar vai SUBSTITUIR tudo o que está no app agora.`, 'Restaurar', true))) return;
  try {
    const fotos = {};
    for (const [id, url] of Object.entries(b.fotos || {})) fotos[id] = await (await fetch(url)).blob();
    await substituirTudo(b.db, fotos);
    location.reload();
  } catch {
    avisar('Não consegui restaurar. Nada foi alterado.');
  }
}
