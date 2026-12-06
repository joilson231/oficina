// Ponto de partida: carrega os dados do aparelho, desenha as abas e mantém tudo salvo.
import { carregar, salvar } from './data/db.js';
import { $, esc, icon, LOGO, toast, avisar, atualizarFolhas, fecharTodas, fecharFolha, folhaNoTopo } from './ui/dom.js';
import { nivel } from './core/pecas.js';
import * as inicio from './ui/inicio.js';
import * as servicos from './ui/servicos.js';
import * as estoque from './ui/estoque.js';
import * as clientes from './ui/clientes.js';
import * as financeiro from './ui/financeiro.js';
import * as mais from './ui/mais.js';

const ABAS = [
  { id: 'inicio', nome: 'Início', tela: inicio },
  { id: 'servicos', nome: 'Serviços', tela: servicos },
  { id: 'estoque', nome: 'Estoque', tela: estoque },
  { id: 'clientes', nome: 'Clientes', tela: clientes },
  { id: 'financeiro', nome: 'Financeiro', tela: financeiro },
  { id: 'mais', nome: 'Mais', tela: mais },
];

export const app = {
  db: null,
  aba: 'inicio',
  filtros: {}, // filtro inicial pedido por outra tela, ex.: { servicos: 'aguardando' }
  async salvar() {
    try {
      await salvar(app.db);
    } catch (e) {
      avisar('Não consegui salvar no aparelho. Verifique se o aparelho tem espaço livre e faça um backup.');
    }
    app.render();
  },
  // Para campos de texto: grava sem redesenhar (o teclado não some).
  salvarQuieto() {
    clearTimeout(app._t);
    app._t = setTimeout(() => salvar(app.db).catch(() => avisar('Não consegui salvar no aparelho.')), 350);
  },
  render() {
    const a = ABAS.find((x) => x.id === app.aba);
    $('#tituloAba').textContent = a.nome;
    document.body.dataset.aba = a.id;
    const fab = $('#fab');
    fab.hidden = true;
    fab.onclick = null;
    const ativo = document.activeElement;
    const manterFoco = ativo && ativo.closest && ativo.closest('#tela') && ativo.matches('input');
    if (!manterFoco) a.tela.render($('#tela'), app);
    else if (a.tela.atualizarLista) a.tela.atualizarLista($('#tela'), app);
    desenharAbas();
    atualizarFolhas();
  },
  ir(aba, filtro) {
    fecharTodas();
    if (filtro !== undefined) app.filtros[aba] = filtro;
    app.aba = aba;
    history.replaceState(null, '', '#' + aba);
    window.scrollTo(0, 0);
    app.render();
  },
  fab(txt, fn) {
    const fab = $('#fab');
    fab.innerHTML = icon('mais_') + `<span>${txt}</span>`;
    fab.onclick = fn;
    fab.hidden = false;
  },
};

function desenharAbas() {
  const acabando = app.db.pecas.filter((p) => nivel(p) === 2).length;
  $('#abas').innerHTML = `<div class="abas-marca">${LOGO}<b>${esc(app.db.config.oficina.nome || 'Bero Náuticos')}</b></div>` + ABAS.map((a) => `<button type="button" data-aba="${a.id}" class="${a.id === app.aba ? 'on' : ''}" aria-current="${a.id === app.aba ? 'page' : 'false'}">
    ${icon(a.id)}<span>${a.nome}</span>${a.id === 'estoque' && acabando ? `<i class="bolinha">${acabando}</i>` : ''}</button>`).join('');
}

// No PC: Esc fecha o diálogo ou a tela de cima.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const dialogos = document.querySelectorAll('.dialogo');
  if (dialogos.length) return dialogos[dialogos.length - 1].querySelector('.dialogo-botoes button').click();
  if (folhaNoTopo()) fecharFolha();
});

$('#abas').addEventListener('click', (e) => {
  const b = e.target.closest('[data-aba]');
  if (b) app.ir(b.dataset.aba);
});

// O iPhone pode fechar o app quando ele vai para o fundo: grava na hora.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && app.db) { clearTimeout(app._t); salvar(app.db).catch(() => {}); }
});

async function iniciar() {
  $('#marca').innerHTML = LOGO;
  try {
    app.db = await carregar();
  } catch (e) {
    $('#tela').innerHTML = '<div class="vazio"><b>Não foi possível abrir os dados.</b>Feche o app e abra de novo. Se continuar, restaure um backup em Mais.</div>';
    return;
  }
  const h = location.hash.slice(1);
  if (ABAS.some((a) => a.id === h)) app.aba = h;
  const demo = new URLSearchParams(location.search).get('demo');
  if (demo !== null) await (await import('./demo.js')).preparar(app, demo);
  app.render();
  if (demo !== null) (await import('./demo.js')).mostrar(app, demo);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const jaTinha = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw && nw.addEventListener('statechange', () => {
          if (nw.state === 'activated' && jaTinha) toast('App atualizado. Feche e abra para ver a versão nova.');
        });
      });
    }).catch(() => {});
  }
}

iniciar();
