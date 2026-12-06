// Aba Clientes: clientes, seus motores e o histórico de serviços de cada um.
import { brl, uid, dataBR } from '../core/format.js';
import { saldo, totais } from '../core/os.js';
import { nomeMotor, linkWhats } from '../core/texto.js';
import { esc, icon, abrirFolha, fecharFolha, avisar, confirmar, toast, abrirLink } from './dom.js';
import { cartaoOS, novaOS, abrirOS } from './servicos.js';

const MARCAS = ['Yamaha', 'Mercury', 'Suzuki', 'Honda', 'Tohatsu', 'Evinrude', 'Johnson', 'Volvo Penta', 'MWM', 'Mercruiser', 'Sea-Doo', 'Kawasaki'];
let busca = '';

const deve = (db, cid) => db.servicos.filter((o) => o.clienteId === cid && o.status === 'entregue').reduce((t, o) => t + saldo(o), 0);

function desenharLista(el, app) {
  const db = app.db;
  const q = busca.trim().toLowerCase();
  const l = db.clientes
    .filter((c) => {
      if (!q) return true;
      const ms = db.motores.filter((m) => m.clienteId === c.id);
      return [c.nome, c.telefone, ...ms.map((m) => nomeMotor(m) + ' ' + (m.embarcacao || '') + ' ' + (m.serie || ''))].some((x) => (x || '').toLowerCase().includes(q));
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  el.querySelector('#cliLista').innerHTML = l.length ? `<div class="grupo">${l.map((c) => {
    const ms = db.motores.filter((m) => m.clienteId === c.id);
    const dv = deve(db, c.id);
    return `<button type="button" class="linha" data-cli="${c.id}"><span class="meio"><span class="t">${esc(c.nome)}</span><span class="s">${esc(ms.map(nomeMotor).filter(Boolean).join(', ') || c.telefone || 'sem motor cadastrado')}</span></span>${dv > 0 ? `<span class="v pg-aberto">${brl(dv)}<small>devendo</small></span>` : ''}${icon('seta')}</button>`;
  }).join('')}</div>` : `<div class="vazio"><b>${db.clientes.length ? 'Nada encontrado' : 'Nenhum cliente ainda'}</b>${db.clientes.length ? 'Busque por nome, telefone, motor ou nº de série.' : 'Os clientes também podem ser cadastrados ao abrir um serviço.'}</div>`;
}

export function atualizarLista(el, app) { desenharLista(el, app); }

export function render(el, app) {
  el.innerHTML = `<div class="busca">${icon('busca')}<input type="search" id="cBusca" placeholder="Nome, telefone, motor ou série" value="${esc(busca)}" autocomplete="off"></div><div id="cliLista"></div>`;
  desenharLista(el, app);
  el.querySelector('#cBusca').oninput = (e) => { busca = e.target.value; desenharLista(el, app); };
  el.onclick = (e) => { const b = e.target.closest('[data-cli]'); if (b) abrirCliente(app, b.dataset.cli); };
  app.fab('Novo cliente', () => formCliente(app, null, (c) => abrirCliente(app, c.id)));
}

export function abrirCliente(app, id) {
  abrirFolha({
    titulo: () => (app.db.clientes.find((c) => c.id === id) || {}).nome || 'Cliente',
    conteudo(corpo, folha) {
      const db = app.db;
      const c = db.clientes.find((x) => x.id === id);
      if (!c) return fecharFolha(folha);
      const ms = db.motores.filter((m) => m.clienteId === id);
      const oss = db.servicos.filter((o) => o.clienteId === id).sort((a, b) => b.num - a.num);
      const gasto = oss.filter((o) => o.status === 'entregue').reduce((t, o) => t + totais(o).total, 0);
      const dv = deve(db, id);
      corpo.innerHTML = `
        <div class="grupo">
          <div class="linha"><span class="meio"><span class="t" style="font-size:19px">${esc(c.nome)}</span><span class="s">${esc(c.telefone || 'Sem telefone')}</span></span>
            ${c.telefone ? `<button type="button" class="btn-redondo azul" data-ligar aria-label="Ligar">${icon('fone')}</button><button type="button" class="btn-redondo" data-zap aria-label="WhatsApp">${icon('whats')}</button>` : ''}</div>
          ${c.obs ? `<div class="linha"><span class="meio"><span class="s" style="white-space:normal">${esc(c.obs)}</span></span></div>` : ''}
          <div class="linha"><span class="meio"><span class="s">Já gastou na oficina</span></span><span class="v">${brl(gasto)}</span></div>
          ${dv > 0 ? `<div class="linha"><span class="meio"><span class="s">Está devendo</span></span><span class="v pg-aberto">${brl(dv)}</span></div>` : ''}
        </div>
        <div class="botoes"><button type="button" class="btn sec" data-editar>${icon('editar')} Editar dados</button><button type="button" class="btn pri" data-nova>${icon('mais_')} Novo serviço</button></div>

        <div class="bloco-titulo"><h3>Motores</h3><button type="button" class="lnk" data-addmot>Adicionar</button></div>
        ${ms.length ? `<div class="grupo">${ms.map((m) => `<button type="button" class="linha" data-mot="${m.id}"><span class="ic-cx">${icon('motor')}</span><span class="meio"><span class="t">${esc(nomeMotor(m) || 'Motor')}</span><span class="s">${esc([m.embarcacao, m.serie && 'Série ' + m.serie, m.horas && m.horas + ' h'].filter(Boolean).join(' · ') || 'sem detalhes')}</span></span>${icon('seta')}</button>`).join('')}</div>`
          : '<div class="grupo"><div class="vazio">Nenhum motor cadastrado.</div></div>'}

        <div class="bloco-titulo"><h3>Serviços</h3></div>
        ${oss.length ? oss.map((o) => cartaoOS(db, o)).join('') : '<div class="grupo"><div class="vazio">Nenhum serviço ainda.</div></div>'}`;
      corpo.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const d = b.dataset;
        if (d.ligar !== undefined) return abrirLink('tel:' + c.telefone.replace(/[^\d+]/g, ''));
        if (d.zap !== undefined) return abrirLink(linkWhats(c.telefone, `Olá, ${c.nome.split(' ')[0]}! Aqui é da ${db.config.oficina.nome}.`));
        if (d.editar !== undefined) return formCliente(app, id);
        if (d.nova !== undefined) return novaOS(app, id);
        if (d.addmot !== undefined) return formMotor(app, id, null);
        if (d.mot) return formMotor(app, id, d.mot);
        if (d.os) return abrirOS(app, d.os);
      };
    },
  });
}

export function formCliente(app, id, aoSalvar) {
  const db = app.db;
  const c = id ? db.clientes.find((x) => x.id === id) : null;
  const f = abrirFolha({
    titulo: c ? 'Editar cliente' : 'Novo cliente',
    conteudo(corpo) {
      corpo.innerHTML = `
        <div class="campos">
          <label class="campo"><span>Nome</span><input id="cNome" value="${esc(c ? c.nome : '')}" autocomplete="off" autocapitalize="words"></label>
          <label class="campo"><span>Telefone / WhatsApp</span><input id="cFone" type="tel" value="${esc(c ? c.telefone : '')}" placeholder="(79) 99999-9999"></label>
          <label class="campo"><span>Observações</span><textarea id="cObs" placeholder="Ex.: marina onde fica o barco, como prefere pagar">${esc(c ? c.obs : '')}</textarea></label>
        </div>
        <button type="button" class="btn pri largo" style="margin-top:14px" data-ok>${c ? 'Salvar' : 'Cadastrar cliente'}</button>
        ${c ? `<button type="button" class="btn fantasma largo" style="margin-top:8px" data-del>${icon('lixo')} Excluir cliente</button>` : ''}`;
      if (!c) setTimeout(() => corpo.querySelector('#cNome').focus(), 300);
      corpo.onclick = async (e) => {
        if (e.target.closest('[data-del]')) {
          if (db.servicos.some((o) => o.clienteId === c.id)) return avisar('Este cliente tem serviços. Exclua os serviços dele antes.');
          if (!(await confirmar(`Excluir ${c.nome} e os motores dele?`, 'Excluir', true))) return;
          db.clientes = db.clientes.filter((x) => x.id !== c.id);
          db.motores = db.motores.filter((m) => m.clienteId !== c.id);
          app.salvar(); fecharFolha(f); toast('Cliente excluído');
          return;
        }
        if (!e.target.closest('[data-ok]')) return;
        const d = { nome: corpo.querySelector('#cNome').value.trim(), telefone: corpo.querySelector('#cFone').value.trim(), obs: corpo.querySelector('#cObs').value.trim() };
        if (!d.nome) return avisar('Informe o nome do cliente.');
        let alvo = c;
        if (c) Object.assign(c, d);
        else { alvo = { id: uid(), ...d }; db.clientes.push(alvo); }
        app.salvar(); fecharFolha(f); toast(c ? 'Cliente salvo' : 'Cliente cadastrado');
        if (aoSalvar) setTimeout(() => aoSalvar(alvo), 150);
      };
    },
  });
}

export function formMotor(app, clienteId, id, aoSalvar) {
  const db = app.db;
  const m = id ? db.motores.find((x) => x.id === id) : null;
  const oss = m ? db.servicos.filter((o) => o.motorId === m.id).sort((a, b) => b.num - a.num) : [];
  const f = abrirFolha({
    titulo: m ? nomeMotor(m) || 'Motor' : 'Novo motor',
    conteudo(corpo) {
      const val = (k) => esc(m ? m[k] : '');
      corpo.innerHTML = `
        <div class="campos">
          <label class="campo"><span>Embarcação</span><input id="mEmb" value="${val('embarcacao')}" placeholder="Ex.: Lancha Maré Alta, voadeira 6 m"></label>
          <div class="lado">
            <label class="campo"><span>Marca</span><input id="mMarca" list="lMarcas" value="${val('marca')}" placeholder="Yamaha"></label>
            <label class="campo"><span>Modelo</span><input id="mMod" value="${val('modelo')}" placeholder="F40"></label>
          </div>
          <div class="lado tres" style="grid-template-columns:1fr 1fr 1fr">
            <label class="campo"><span>Potência (HP)</span><input id="mHp" inputmode="decimal" value="${val('hp')}"></label>
            <label class="campo"><span>Ano</span><input id="mAno" inputmode="numeric" value="${val('ano')}"></label>
            <label class="campo"><span>Horas</span><input id="mHoras" inputmode="numeric" value="${val('horas')}"></label>
          </div>
          <label class="campo"><span>Nº de série</span><input id="mSerie" value="${val('serie')}" autocapitalize="characters"></label>
          <label class="campo"><span>Observações</span><textarea id="mObs" placeholder="Ex.: 2 tempos, partida elétrica, rabeta longa">${val('obs')}</textarea></label>
        </div>
        <datalist id="lMarcas">${MARCAS.map((x) => `<option value="${x}">`).join('')}</datalist>
        <button type="button" class="btn pri largo" style="margin-top:14px" data-ok>${m ? 'Salvar' : 'Cadastrar motor'}</button>
        ${m ? `<div class="bloco-titulo"><h3>Histórico deste motor</h3></div>
          ${oss.length ? oss.map((o) => `<button type="button" class="linha grupo" style="margin-bottom:8px" data-os="${o.id}"><span class="meio"><span class="t">OS ${String(o.num).padStart(4, '0')} · ${dataBR(o.entregue || o.abertura)}</span><span class="s">${esc(o.feito || o.itens.map((i) => i.nome).join(', ') || 'sem descrição')}</span></span><span class="v">${brl(totais(o).total)}</span></button>`).join('') : '<div class="grupo"><div class="vazio">Nenhum serviço neste motor.</div></div>'}
          <button type="button" class="btn fantasma largo" style="margin-top:8px" data-del>${icon('lixo')} Excluir motor</button>` : ''}`;
      corpo.onclick = async (e) => {
        const os = e.target.closest('[data-os]');
        if (os) return abrirOS(app, os.dataset.os);
        if (e.target.closest('[data-del]')) {
          if (oss.length) return avisar('Este motor tem serviços registrados e não pode ser excluído.');
          if (!(await confirmar('Excluir este motor?', 'Excluir', true))) return;
          db.motores = db.motores.filter((x) => x.id !== m.id);
          app.salvar(); fecharFolha(f);
          return;
        }
        if (!e.target.closest('[data-ok]')) return;
        const g = (s) => corpo.querySelector(s).value.trim();
        const d = { embarcacao: g('#mEmb'), marca: g('#mMarca'), modelo: g('#mMod'), hp: g('#mHp'), ano: g('#mAno'), horas: g('#mHoras'), serie: g('#mSerie'), obs: g('#mObs') };
        if (!d.marca && !d.modelo && !d.embarcacao) return avisar('Preencha pelo menos a marca, o modelo ou a embarcação.');
        let alvo = m;
        if (m) Object.assign(m, d);
        else { alvo = { id: uid(), clienteId, ...d }; db.motores.push(alvo); }
        app.salvar(); fecharFolha(f); toast(m ? 'Motor salvo' : 'Motor cadastrado');
        if (aoSalvar) setTimeout(() => aoSalvar(alvo), 150);
      };
    },
  });
}
