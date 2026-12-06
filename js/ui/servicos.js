// Aba Serviços: lista das ordens de serviço e abertura de uma nova.
import { brl, dataBR, numOS, uid } from '../core/format.js';
import { STATUS, nomeStatus, totais, saldo, situacao, proximoNumero } from '../core/os.js';
import { prazos } from '../core/relatorio.js';
import { nomeMotor } from '../core/texto.js';
import { esc, icon, hoje, abrirFolha, fecharFolha } from './dom.js';
import { abrirOS } from './os.js';

export { abrirOS };

export const nomeCliente = (db, o) => (db.clientes.find((c) => c.id === o.clienteId) || {}).nome || 'Sem cliente';
export const motorDe = (db, o) => db.motores.find((m) => m.id === o.motorId);

const FILTROS = [
  { id: 'abertos', nome: 'Na oficina', f: (o) => o.status !== 'entregue' },
  ...STATUS.filter((s) => s.id !== 'entregue').map((s) => ({ id: s.id, nome: s.id === 'pronto' ? 'Prontos' : s.nome, f: (o) => o.status === s.id })),
  { id: 'receber', nome: 'A receber', f: (o) => o.status === 'entregue' && saldo(o) > 0 },
  { id: 'entregue', nome: 'Entregues', f: (o) => o.status === 'entregue' },
  { id: 'todos', nome: 'Todos', f: () => true },
];

let filtro = 'abertos';
let busca = '';

export function cartaoOS(db, o) {
  const m = motorDe(db, o);
  const t = totais(o);
  const sit = situacao(o);
  const hj = hoje();
  const atras = o.status !== 'entregue' && o.prevista && o.prevista < hj;
  const pg = o.status === 'entregue' || o.pagamentos.length
    ? `<span class="pg-${sit}">${sit === 'pago' ? 'Pago' : sit === 'parcial' ? `Falta ${brl(saldo(o))}` : 'Não pago'}</span>` : '';
  const quando = o.status === 'entregue' ? `Entregue ${dataBR(o.entregue)}`
    : o.prevista ? `<span class="${atras ? 'atrasado' : ''}">Entrega ${o.prevista === hj ? 'hoje' : dataBR(o.prevista).slice(0, 5)}</span>` : `Aberta ${dataBR(o.abertura).slice(0, 5)}`;
  return `<button type="button" class="os-cartao" data-os="${o.id}" style="--cor:var(--st-${o.status})">
    <div class="l1"><span class="nro">${numOS(o.num)}</span><span class="cli">${esc(nomeCliente(db, o))}</span><span class="etiqueta st-${o.status}">${esc(nomeStatus(o.status))}</span></div>
    <div class="mot">${m ? esc(nomeMotor(m) + (m.embarcacao ? ' · ' + m.embarcacao : '')) : 'Motor não informado'}</div>
    <div class="l3"><span>${quando}</span>${pg}<span class="tot">${brl(t.total)}</span></div>
  </button>`;
}

function lista(app) {
  const db = app.db;
  const f = FILTROS.find((x) => x.id === filtro) || FILTROS[0];
  const q = busca.trim().toLowerCase();
  return db.servicos
    .filter(f.f)
    .filter((o) => {
      if (!q) return true;
      const m = motorDe(db, o);
      return [nomeCliente(db, o), numOS(o.num), String(o.num), m && nomeMotor(m), m && m.embarcacao, m && m.serie, o.feito]
        .some((x) => x && String(x).toLowerCase().includes(q));
    })
    .sort((a, b) => b.num - a.num);
}

function desenharLista(el, app) {
  const l = lista(app);
  el.querySelector('#osLista').innerHTML = l.length ? l.map((o) => cartaoOS(app.db, o)).join('')
    : `<div class="vazio"><b>${busca ? 'Nada encontrado' : 'Nenhum serviço aqui'}</b>${busca ? 'Tente outro nome, motor ou número.' : 'Toque em “Novo serviço” para abrir uma ordem.'}</div>`;
}

export function atualizarLista(el, app) { desenharLista(el, app); }

export function render(el, app) {
  if (app.filtros.servicos) { filtro = app.filtros.servicos; busca = ''; delete app.filtros.servicos; }
  const db = app.db;
  const pz = prazos(db, hoje());
  el.innerHTML = `
    ${pz.length ? `<div class="prazos"><div class="prazos-tit">${icon('agenda')}Entregas prometidas</div><div class="prazos-lista">${pz.map(({ os, atrasado }) => `<button type="button" class="prazo ${atrasado ? 'atrasado' : ''}" data-os="${os.id}"><b>${os.prevista === hoje() ? 'Hoje' : dataBR(os.prevista).slice(0, 5)}</b><span>${esc(nomeCliente(db, os))}</span><small>${atrasado ? 'atrasado' : esc(nomeStatus(os.status))}</small></button>`).join('')}</div></div>` : ''}
    <div class="busca">${icon('busca')}<input type="search" id="osBusca" placeholder="Cliente, motor ou nº da OS" value="${esc(busca)}" autocomplete="off"></div>
    <div class="chips" role="tablist">${FILTROS.map((x) => {
      const n = db.servicos.filter(x.f).length;
      return `<button type="button" class="chip ${x.id === filtro ? 'on' : ''}" data-f="${x.id}">${esc(x.nome)}${x.id !== 'todos' ? `<span class="n">${n}</span>` : ''}</button>`;
    }).join('')}</div>
    <div id="osLista"></div>`;
  desenharLista(el, app);
  const ativo = el.querySelector('.chip.on');
  if (ativo && !document.body.classList.contains('com-folha')) ativo.parentElement.scrollLeft = ativo.offsetLeft - 40;
  el.querySelector('#osBusca').oninput = (e) => { busca = e.target.value; desenharLista(el, app); };
  el.onclick = (e) => {
    const c = e.target.closest('[data-f]');
    if (c) { filtro = c.dataset.f; return render(el, app); }
    const o = e.target.closest('[data-os]');
    if (o) abrirOS(app, o.dataset.os);
  };
  app.fab('Novo serviço', () => novaOS(app));
}

// ---------- abrir serviço novo: cliente → motor → OS ----------
export function novaOS(app, clienteId) {
  if (clienteId) return escolherMotor(app, clienteId, []);
  let q = '';
  const folhaCli = abrirFolha({
    titulo: 'Novo serviço',
    conteudo(corpo) {
      const db = app.db;
      const clientes = [...db.clientes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      corpo.innerHTML = `
        <div class="bloco-titulo"><h3>De quem é o motor?</h3></div>
        <button type="button" class="btn pri largo" data-novo>${icon('mais_')} Cliente novo</button>
        <div class="busca" style="margin-top:12px">${icon('busca')}<input type="search" id="cliBusca" placeholder="Buscar cliente" value="${esc(q)}" autocomplete="off"></div>
        <div class="grupo" id="cliLista"></div>`;
      const desenhar = () => {
        const l = clientes.filter((c) => (c.nome + ' ' + c.telefone).toLowerCase().includes(q.toLowerCase()));
        corpo.querySelector('#cliLista').innerHTML = l.length ? l.map((c) => {
          const nm = db.motores.filter((m) => m.clienteId === c.id).length;
          return `<button type="button" class="linha" data-cli="${c.id}"><span class="meio"><span class="t">${esc(c.nome)}</span><span class="s">${esc(c.telefone || 'sem telefone')} · ${nm} motor${nm === 1 ? '' : 'es'}</span></span>${icon('seta')}</button>`;
        }).join('') : `<div class="vazio">${clientes.length ? 'Nenhum cliente com esse nome.' : 'Nenhum cliente cadastrado ainda.'}</div>`;
      };
      desenhar();
      corpo.querySelector('#cliBusca').oninput = (e) => { q = e.target.value; desenhar(); };
      corpo.onclick = async (e) => {
        if (e.target.closest('[data-novo]')) {
          const { formCliente } = await import('./clientes.js');
          return formCliente(app, null, (c) => escolherMotor(app, c.id, [folhaCli]));
        }
        const b = e.target.closest('[data-cli]');
        if (b) escolherMotor(app, b.dataset.cli, [folhaCli]);
      };
    },
  });
}

function escolherMotor(app, clienteId, anteriores) {
  const db = app.db;
  const criar = (motorId) => {
    const o = {
      id: uid(), num: proximoNumero(db), clienteId, motorId, status: 'orcamento',
      abertura: new Date().toISOString(), prevista: '', entrada: '', feito: '',
      itens: [], baixas: {}, fotos: [], pagamentos: [], entregue: null,
    };
    db.servicos.push(o);
    app.salvar();
    for (const f of [...anteriores, folhaMot]) if (f) fecharFolha(f);
    setTimeout(() => abrirOS(app, o.id), 120);
  };
  const folhaMot = abrirFolha({
    titulo: 'Qual motor?',
    conteudo(corpo) {
      const ms = db.motores.filter((m) => m.clienteId === clienteId);
      corpo.innerHTML = `
        <div class="bloco-titulo"><h3>${esc((db.clientes.find((c) => c.id === clienteId) || {}).nome || '')}</h3></div>
        ${ms.length ? `<div class="grupo">${ms.map((m) => `<button type="button" class="linha" data-mot="${m.id}"><span class="ic-cx">${icon('motor')}</span><span class="meio"><span class="t">${esc(nomeMotor(m) || 'Motor')}</span><span class="s">${esc([m.embarcacao, m.serie && 'Série ' + m.serie].filter(Boolean).join(' · ') || ' ')}</span></span>${icon('seta')}</button>`).join('')}</div>` : ''}
        <div class="botoes"><button type="button" class="btn pri inteiro" data-novo>${icon('mais_')} Cadastrar motor</button>
        <button type="button" class="btn sec inteiro" data-sem>Continuar sem motor</button></div>`;
      corpo.onclick = async (e) => {
        if (e.target.closest('[data-novo]')) {
          const { formMotor } = await import('./clientes.js');
          return formMotor(app, clienteId, null, (m) => criar(m.id));
        }
        if (e.target.closest('[data-sem]')) return criar(null);
        const b = e.target.closest('[data-mot]');
        if (b) criar(b.dataset.mot);
      };
    },
  });
}
