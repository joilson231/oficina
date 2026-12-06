// Aba Estoque: peças com custo, margem, venda, lucro e alertas.
import { brl, uid, parseNum } from '../core/format.js';
import { nivel, lucroUnit } from '../core/pecas.js';
import { esc, icon, abrirFolha, fecharFolha, avisar, confirmar, toast, ehPC } from './dom.js';
import { ligarMargem } from './os.js';

let busca = '';
let soAcabando = false;

const NIVEL_TXT = ['', 'Atenção', 'Acabando'];

function lista(app) {
  const q = busca.trim().toLowerCase();
  return app.db.pecas
    .filter((p) => (p.nome + ' ' + (p.cat || '') + ' ' + (p.fornecedor || '')).toLowerCase().includes(q))
    .filter((p) => !soAcabando || nivel(p))
    .sort((a, b) => nivel(b) - nivel(a) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

function linhaPeca(p) {
  const n = nivel(p);
  return `<div class="linha peca n${n}">
    <button type="button" class="meio" data-editar="${p.id}" style="background:none;border:0;text-align:left;padding:0;min-width:0">
      <span class="t" style="display:block">${n ? '<i class="marca-nivel"></i>' : ''}${esc(p.nome)}</span>
      <span class="s" style="display:block">${brl(p.preco)} · lucro ${brl(lucroUnit(p))}${p.cat ? ' · ' + esc(p.cat) : ''}</span>
    </button>
    <div class="passo">
      <button type="button" data-menos="${p.id}" aria-label="Tirar uma">${icon('menos')}</button>
      <span class="qtd" aria-label="${p.qtd} em estoque${n ? ', ' + NIVEL_TXT[n] : ''}">${p.qtd}</span>
      <button type="button" data-mais="${p.id}" aria-label="Pôr uma">${icon('mais_')}</button>
    </div>
  </div>`;
}

function desenharLista(el, app) {
  const l = lista(app);
  el.querySelector('#pecas').innerHTML = l.length ? `<div class="grupo">${l.map(linhaPeca).join('')}</div>`
    : `<div class="vazio"><b>${app.db.pecas.length ? 'Nada encontrado' : 'Nenhuma peça cadastrada'}</b>${app.db.pecas.length ? '' : 'Toque em “Nova peça” para começar.'}</div>`;
}

export function atualizarLista(el, app) { desenharLista(el, app); }

export function render(el, app) {
  if (app.filtros.estoque) { soAcabando = app.filtros.estoque === 'acabando'; busca = ''; delete app.filtros.estoque; }
  const db = app.db;
  const acabando = db.pecas.filter((p) => nivel(p)).length;
  const valor = db.pecas.reduce((t, p) => t + Math.max(0, p.qtd) * (p.custo || 0), 0);
  el.innerHTML = `
    <div class="acoes-topo">
      <button type="button" class="btn sec" data-compras>${icon('compras')} Lista de compras</button>
      <button type="button" class="btn sec" data-hist>${icon('hist')} Movimentos</button>
    </div>
    <div class="busca">${icon('busca')}<input type="search" id="pBusca" placeholder="Peça, categoria ou fornecedor" value="${esc(busca)}" autocomplete="off"></div>
    <div class="chips">
      <button type="button" class="chip ${soAcabando ? '' : 'on'}" data-todas>Todas<span class="n">${db.pecas.length}</span></button>
      <button type="button" class="chip ${soAcabando ? 'on' : ''}" data-acabando>Acabando<span class="n">${acabando}</span></button>
    </div>
    <div id="pecas"></div>
    ${db.pecas.length ? `<p class="nota">Estoque parado vale ${brl(valor)} pelo preço de custo. ${ehPC() ? 'Clique' : 'Toque'} no nome da peça para editar.</p>` : ''}`;
  desenharLista(el, app);
  el.querySelector('#pBusca').oninput = (e) => { busca = e.target.value; desenharLista(el, app); };
  el.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.todas !== undefined) { soAcabando = false; return render(el, app); }
    if (d.acabando !== undefined) { soAcabando = true; return render(el, app); }
    if (d.compras !== undefined) return (await import('./mais.js')).listaDeCompras(app);
    if (d.hist !== undefined) return (await import('./mais.js')).historico(app);
    if (d.editar) return formPeca(app, d.editar);
    const id = d.mais || d.menos;
    if (id) {
      const p = db.pecas.find((x) => x.id === id);
      if (d.menos && p.qtd <= 0) return;
      const delta = d.mais ? 1 : -1;
      p.qtd += delta;
      db.hist.unshift({ data: new Date().toISOString(), peca: p.nome, delta, motivo: delta > 0 ? 'Entrada' : 'Saída' });
      app.salvar();
    }
  };
  app.fab('Nova peça', () => formPeca(app, null));
}

export function formPeca(app, id) {
  const db = app.db;
  const p = id ? db.pecas.find((x) => x.id === id) : null;
  const v = (n) => (n === null || n === undefined || n === '' ? '' : String(n).replace('.', ','));
  const din = (n) => (n === null || n === undefined || n === '' ? '' : (+n).toFixed(2).replace('.', ','));
  const cats = [...new Set(db.pecas.map((x) => x.cat).filter(Boolean))].sort();
  const forns = [...new Set(db.pecas.map((x) => x.fornecedor).filter(Boolean))].sort();
  const f = abrirFolha({
    titulo: p ? 'Editar peça' : 'Nova peça',
    conteudo(corpo) {
      corpo.innerHTML = `
        <div class="campos">
          <label class="campo"><span>Nome</span><input id="fNome" value="${esc(p ? p.nome : '')}" placeholder="Ex.: Rotor da bomba d'água Yamaha 40"></label>
          <div class="lado">
            <label class="campo"><span>Categoria</span><input id="fCat" list="lCats" value="${esc(p ? p.cat : '')}" placeholder="Ex.: Ignição"></label>
            <label class="campo"><span>Fornecedor</span><input id="fForn" list="lForns" value="${esc(p ? p.fornecedor : '')}" placeholder="Opcional"></label>
          </div>
        </div>
        <datalist id="lCats">${cats.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
        <datalist id="lForns">${forns.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>

        <div class="bloco-titulo"><h3>Preço</h3></div>
        <div class="campos">
          <div class="lado">
            <label class="campo"><span>Seu custo (R$)</span><input id="fCusto" inputmode="decimal" value="${din(p ? p.custo : '')}" placeholder="0,00"></label>
            <label class="campo"><span>Margem de lucro (%)</span><input id="fMargem" inputmode="decimal" value="${v(p ? p.margem : db.config.margemPadrao)}"></label>
          </div>
          <label class="campo"><span>Preço de venda (R$)</span><input id="fPreco" inputmode="decimal" value="${din(p ? p.preco : '')}" placeholder="0,00" class="num" style="font-size:22px;font-weight:700"></label>
          <div class="lucro-calc"><span>Lucro por peça</span><b id="fLucro"></b></div>
        </div>
        <p class="nota">Digite o custo e a margem que o preço de venda é calculado. Se mudar o preço, a margem se ajusta.</p>

        <div class="bloco-titulo"><h3>Estoque</h3></div>
        <div class="campos">
          <label class="campo"><span>Quantidade em estoque</span><input id="fQtd" inputmode="numeric" value="${p ? p.qtd : ''}" placeholder="0"></label>
          <div class="lado">
            <label class="campo"><span>Amarelo com (opcional)</span><input id="fAm" inputmode="numeric" value="${p && p.amarelo !== null ? p.amarelo : ''}" placeholder="—"></label>
            <label class="campo"><span>Vermelho com</span><input id="fVm" inputmode="numeric" value="${p ? p.vermelho : '1'}"></label>
          </div>
        </div>
        <p class="nota">Amarelo avisa que está ficando pouco; vermelho, que está acabando. As duas entram na lista de compras.</p>
        <button type="button" class="btn pri largo" style="margin-top:14px" data-ok>${p ? 'Salvar alterações' : 'Cadastrar peça'}</button>
        ${p ? `<button type="button" class="btn fantasma largo" style="margin-top:8px" data-del>${icon('lixo')} Excluir peça</button>` : ''}`;
      ligarMargem(corpo, '#fCusto', '#fMargem', '#fPreco', '#fLucro');
      corpo.onclick = async (e) => {
        if (e.target.closest('[data-del]')) {
          const emUso = db.servicos.some((o) => o.status !== 'entregue' && (o.baixas || {})[p.id]);
          if (!(await confirmar(`Excluir a peça “${p.nome}”?${emUso ? '\nEla está em serviços abertos; se for tirada de lá, não volta ao estoque.' : ''}`, 'Excluir', true))) return;
          db.pecas = db.pecas.filter((x) => x.id !== p.id);
          app.salvar(); fecharFolha(f); toast('Peça excluída');
          return;
        }
        if (!e.target.closest('[data-ok]')) return;
        const g = (s) => corpo.querySelector(s).value;
        const d = {
          nome: g('#fNome').trim(), cat: g('#fCat').trim(), fornecedor: g('#fForn').trim(),
          custo: parseNum(g('#fCusto')) ?? 0, margem: parseNum(g('#fMargem')), preco: parseNum(g('#fPreco')),
          qtd: g('#fQtd').trim() === '' ? 0 : parseNum(g('#fQtd')),
          amarelo: g('#fAm').trim() === '' ? null : parseNum(g('#fAm')),
          vermelho: g('#fVm').trim() === '' ? 0 : parseNum(g('#fVm')),
        };
        if (!d.nome) return avisar('Dê um nome para a peça.');
        if (d.preco === null) return avisar('Informe o preço de venda (ou o custo e a margem).');
        if (d.qtd === null || !Number.isInteger(d.qtd)) return avisar('A quantidade precisa ser um número inteiro.');
        if (d.vermelho === null || (d.amarelo !== null && !Number.isInteger(d.amarelo))) return avisar('Os avisos de amarelo e vermelho precisam ser números inteiros.');
        if (d.amarelo !== null && d.amarelo <= d.vermelho) return avisar('O número do amarelo precisa ser maior que o do vermelho.');
        if (p) {
          const dif = d.qtd - p.qtd;
          Object.assign(p, d);
          if (dif) db.hist.unshift({ data: new Date().toISOString(), peca: p.nome, delta: dif, motivo: 'Ajuste' });
        } else {
          db.pecas.push({ id: uid(), ...d });
          if (d.qtd) db.hist.unshift({ data: new Date().toISOString(), peca: d.nome, delta: d.qtd, motivo: 'Cadastro' });
        }
        app.salvar(); fecharFolha(f); toast(p ? 'Peça salva' : 'Peça cadastrada');
      };
    },
  });
}
