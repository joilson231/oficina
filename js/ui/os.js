// Ficha da ordem de serviço: etapas, cliente, itens, valores, pagamentos, fotos e envio.
import { brl, dataBR, numOS, uid, parseNum } from '../core/format.js';
import { STATUS, nomeStatus, totais, saldo, situacao, sincronizarEstoque, liberarEstoque } from '../core/os.js';
import { vendaPorMargem, margemPorVenda } from '../core/pecas.js';
import { textoOS, linkWhats, nomeMotor } from '../core/texto.js';
import { salvarFoto, lerFoto, apagarFoto } from '../data/db.js';
import { esc, icon, hoje, abrirFolha, fecharFolha, avisar, confirmar, pedirValor, toast, abrirLink, oferecerArquivo, dialogo } from './dom.js';

const FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão' };
const TIPOS = { mao: 'Mão de obra', estoque: 'Peça do estoque', avulsa: 'Peça avulsa' };
const urls = new Map(); // fotoId → objectURL
let verLucro = false; // fica fechado: a tela pode estar à vista do cliente

const acha = (app, id) => app.db.servicos.find((o) => o.id === id);
const cliente = (db, o) => db.clientes.find((c) => c.id === o.clienteId);
const motor = (db, o) => db.motores.find((m) => m.id === o.motorId);
const motivo = (db, o) => `OS ${numOS(o.num)} · ${(cliente(db, o) || {}).nome || 'sem cliente'}`;

async function urlFoto(id) {
  if (urls.has(id)) return urls.get(id);
  const b = await lerFoto(id);
  if (!b) return null;
  const u = URL.createObjectURL(b);
  urls.set(id, u);
  return u;
}

// Muda algo que mexe no estoque; se faltar peça, desfaz e avisa.
function aplicar(app, o, mudar, desfazer) {
  mudar();
  const r = sincronizarEstoque(app.db, o, { motivo: motivo(app.db, o) });
  if (!r.ok) {
    desfazer();
    avisar(r.erro + '\n\nDê entrada da peça no Estoque ou lance como peça avulsa.');
    return false;
  }
  app.salvar();
  return true;
}

export function abrirOS(app, id) {
  abrirFolha({
    titulo: () => { const o = acha(app, id); return o ? `OS ${numOS(o.num)}` : 'Serviço'; },
    conteudo: (corpo, folha) => desenhar(app, id, corpo, folha),
  });
}

function desenhar(app, id, corpo, folha) {
  const db = app.db;
  const o = acha(app, id);
  if (!o) { fecharFolha(folha); return; }
  const c = cliente(db, o), m = motor(db, o), t = totais(o);
  const iAtual = STATUS.findIndex((s) => s.id === o.status);
  const sit = situacao(o);

  corpo.innerHTML = `<div class="os-cols"><div class="os-col">
  <div class="os-cab">
    <div class="faixa">
      <div class="nro-g"><small>OS</small> ${numOS(o.num)}</div>
      <span class="etiqueta st-${o.status}">${esc(nomeStatus(o.status))}</span>
      <span class="furo" aria-hidden="true"></span>
    </div>
    <div class="trilho" role="group" aria-label="Etapa do serviço">
      ${STATUS.map((s, i) => `<button type="button" data-st="${s.id}" style="--cor:var(--st-${s.id})" class="${i < iAtual ? 'feito' : i === iAtual ? 'atual' : ''}" aria-pressed="${i === iAtual}"><span class="bola"></span>${esc(s.nome)}</button>`).join('')}
    </div>
    <div class="os-cliente">
      <button type="button" class="meio" data-cli style="background:none;border:0;text-align:left;padding:0">
        <div class="t">${esc(c ? c.nome : 'Sem cliente')}</div>
        <div class="s">${m ? esc(nomeMotor(m) + (m.embarcacao ? ' · ' + m.embarcacao : '') + (m.serie ? ' · Série ' + m.serie : '')) : 'Motor não informado'}</div>
      </button>
      ${c && c.telefone ? `<button type="button" class="btn-redondo" data-zap aria-label="Mandar no WhatsApp">${icon('whats')}</button>` : ''}
    </div>
  </div>

  <div class="bloco-titulo"><h3>Serviço</h3></div>
  <div class="campos">
    <div class="lado">
      <label class="campo"><span>Aberta em</span><input value="${dataBR(o.abertura)}" readonly tabindex="-1"></label>
      <label class="campo"><span>${o.status === 'entregue' ? 'Entregue em' : 'Entrega prometida'}</span>${o.status === 'entregue'
        ? `<input value="${dataBR(o.entregue)}" readonly tabindex="-1">`
        : `<input type="date" data-campo="prevista" value="${esc(o.prevista)}">`}</label>
    </div>
    <label class="campo"><span>Como chegou / o que veio junto</span><textarea data-campo="entrada" placeholder="Ex.: veio com hélice e tanque; não pegava na partida">${esc(o.entrada)}</textarea></label>
    <label class="campo"><span>O que foi feito</span><textarea data-campo="feito" placeholder="Ex.: troca do rotor da bomba d'água e revisão do carburador">${esc(o.feito)}</textarea></label>
  </div>

  <div class="bloco-titulo"><h3>Peças e mão de obra</h3></div>
  <div class="grupo">${o.itens.length ? o.itens.map((i, n) => `
    <div class="item">
      <div><div class="t">${esc(i.nome)}</div><div class="tipo">${TIPOS[i.tipo]}</div></div>
      <button type="button" class="preco-btn" data-preco="${n}">${brl(i.preco * i.qtd)}<small>${i.qtd > 1 ? `${i.qtd} × ${brl(i.preco)}` : 'tocar p/ mudar'}</small></button>
      <div class="ctrl">
        <div class="passo"><button type="button" data-menos="${n}" aria-label="Diminuir">${icon('menos')}</button><span class="qtd">${i.qtd}</span><button type="button" data-mais="${n}" aria-label="Aumentar">${icon('mais_')}</button></div>
        <button type="button" class="remover" data-rem="${n}">${icon('lixo')}Remover</button>
      </div>
    </div>`).join('') : '<div class="vazio">Nada lançado ainda.</div>'}
  </div>
  <div class="add-itens">
    <button type="button" data-add="mao">${icon('mao')}Mão de obra</button>
    <button type="button" data-add="estoque">${icon('estoque')}Peça do estoque</button>
    <button type="button" data-add="avulsa">${icon('mais_')}Peça avulsa</button>
  </div>

  </div><div class="os-col">
  <div class="somas">
    <div class="ln"><span>Mão de obra</span><b>${brl(t.mao)}</b></div>
    <div class="ln"><span>Peças</span><b>${brl(t.pecas)}</b></div>
    <div class="ln tot"><span>Total</span><b>${brl(t.total)}</b></div>
    ${t.pecas ? `<details class="so-voce"${verLucro ? ' open' : ''}><summary>Ver custo e lucro</summary>
      <div class="ln"><span>Custo das peças</span><b>${brl(t.custo)}</b></div>
      <div class="ln"><span>Lucro das peças</span><b class="lucro-pos">${brl(t.lucro)}</b></div></details>` : ''}
  </div>

  <div class="bloco-titulo"><h3>Pagamento</h3><span class="pg-${sit}" style="font-weight:700">${t.total ? (sit === 'pago' ? 'Pago' : sit === 'parcial' ? 'Parcial' : 'Em aberto') : ''}</span></div>
  <div class="grupo">
    ${o.pagamentos.map((p) => `<button type="button" class="linha" data-pag="${p.id}"><span class="ic-cx">${icon('dinheiro')}</span><span class="meio"><span class="t">${FORMAS[p.forma] || p.forma}</span><span class="s">${dataBR(p.data)}</span></span><span class="v">${brl(p.valor)}</span></button>`).join('')}
    <div class="linha"><span class="meio"><span class="t">${o.pagamentos.length ? 'Falta receber' : 'Nada recebido ainda'}</span></span><span class="v ${saldo(o) ? 'pg-aberto' : 'pg-pago'}">${brl(saldo(o))}</span></div>
  </div>
  ${saldo(o) > 0 ? `<button type="button" class="btn azul largo" style="margin-top:10px" data-pagar>${icon('dinheiro')} Registrar pagamento</button>` : ''}

  <div class="bloco-titulo"><h3>Fotos</h3></div>
  <div class="fotos" id="fotos">
    ${o.fotos.map((f) => `<button type="button" data-foto="${f}" aria-label="Ver foto"><img alt=""></button>`).join('')}
    <label class="add" role="button" tabindex="0">${icon('camera')}Adicionar<input type="file" accept="image/*" hidden data-arquivo></label>
  </div>

  <div class="bloco-titulo"><h3>Enviar ao cliente</h3></div>
  <div class="botoes">
    <button type="button" class="btn verde" data-zap>${icon('whats')} WhatsApp</button>
    <button type="button" class="btn sec" data-pdf>${icon('pdf')} PDF</button>
  </div>
  <p class="nota">O cliente recebe só os preços de venda. Custo e lucro não aparecem.</p>
  <div class="sep"></div>
  <button type="button" class="btn fantasma largo" data-excluir>${icon('lixo')} Excluir este serviço</button>
  </div></div>`;

  const det = corpo.querySelector('details.so-voce');
  if (det) det.ontoggle = () => { verLucro = det.open; };

  // miniaturas
  corpo.querySelectorAll('[data-foto]').forEach(async (b) => {
    const u = await urlFoto(b.dataset.foto);
    if (u) b.querySelector('img').src = u;
  });

  // campos de texto: grava sem redesenhar
  corpo.querySelectorAll('[data-campo]').forEach((inp) => {
    inp.addEventListener('input', () => { o[inp.dataset.campo] = inp.value; app.salvarQuieto(); });
    if (inp.type === 'date') inp.addEventListener('change', () => { o.prevista = inp.value; app.salvar(); });
  });

  corpo.querySelector('[data-arquivo]').onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    toast('Guardando foto…');
    try {
      const blob = await reduzirFoto(f);
      const fid = await salvarFoto(blob);
      o.fotos.push(fid);
      app.salvar();
      toast('Foto guardada');
    } catch {
      avisar('Não consegui ler essa foto. Tente tirar de novo.');
    }
  };

  corpo.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.st) return mudarEtapa(app, o, d.st);
    if (d.cli !== undefined && c) { const { abrirCliente } = await import('./clientes.js'); return abrirCliente(app, c.id); }
    if (d.zap !== undefined) return abrirLink(linkWhats(c && c.telefone, textoOS(db, o)));
    if (d.pdf !== undefined) return pdf(app, o);
    if (d.add) return adicionar(app, o, d.add);
    if (d.preco) {
      const i = o.itens[+d.preco];
      const v = await pedirValor(`Preço de “${i.nome}” (cada)`, i.preco);
      if (v === null) return;
      i.preco = v;
      return app.salvar();
    }
    if (d.mais || d.menos) {
      const i = o.itens[+(d.mais || d.menos)];
      const antes = i.qtd;
      const novo = antes + (d.mais ? 1 : -1);
      if (novo < 1) return;
      return aplicar(app, o, () => { i.qtd = novo; }, () => { i.qtd = antes; });
    }
    if (d.rem) {
      const n = +d.rem, i = o.itens[n];
      if (!(await confirmar(`Remover “${i.nome}” deste serviço?${i.tipo === 'estoque' && o.baixas[i.pid] ? '\nA peça volta para o estoque.' : ''}`, 'Remover', true))) return;
      return aplicar(app, o, () => o.itens.splice(n, 1), () => o.itens.splice(n, 0, i));
    }
    if (d.pagar !== undefined) return registrarPagamento(app, o);
    if (d.pag) {
      const p = o.pagamentos.find((x) => x.id === d.pag);
      if (!(await confirmar(`Apagar o pagamento de ${brl(p.valor)} (${FORMAS[p.forma]}, ${dataBR(p.data)})?`, 'Apagar', true))) return;
      o.pagamentos = o.pagamentos.filter((x) => x.id !== d.pag);
      return app.salvar();
    }
    if (d.foto) return verFoto(app, o, d.foto);
    if (d.excluir !== undefined) return excluir(app, o, folha);
  };
  corpo.querySelector('#fotos .add').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') e.currentTarget.querySelector('input').click(); };
}

async function mudarEtapa(app, o, novo) {
  if (novo === o.status) return;
  const antes = o.status, entregueAntes = o.entregue;
  if (novo === 'entregue') {
    if (!o.itens.length) return avisar('Lance pelo menos um item antes de entregar.');
    if (!(await confirmar(`Marcar a OS ${numOS(o.num)} como entregue?`, 'Entregar'))) return;
  }
  const ok = aplicar(app, o,
    () => { o.status = novo; o.entregue = novo === 'entregue' ? new Date().toISOString() : null; },
    () => { o.status = antes; o.entregue = entregueAntes; });
  if (!ok) return;
  toast(`Etapa: ${nomeStatus(novo)}`);
  if (novo === 'entregue' && saldo(o) > 0) {
    const sim = await confirmar(`Falta receber ${brl(saldo(o))}. Registrar o pagamento agora?`, 'Registrar');
    if (sim) registrarPagamento(app, o);
  }
}

function registrarPagamento(app, o) {
  let forma = 'pix';
  const f = abrirFolha({
    titulo: 'Pagamento',
    conteudo(corpo) {
      corpo.innerHTML = `
        <div class="campos">
          <label class="campo"><span>Valor recebido (R$)</span><input id="pgValor" inputmode="decimal" value="${saldo(o).toFixed(2).replace('.', ',')}" class="num" style="font-size:26px;font-weight:700"></label>
          <div class="campo"><span>Forma</span><div class="opcoes">${Object.entries(FORMAS).map(([k, v]) => `<button type="button" data-forma="${k}" class="${k === forma ? 'on' : ''}">${v}</button>`).join('')}</div></div>
          <label class="campo"><span>Data</span><input type="date" id="pgData" value="${hoje()}"></label>
        </div>
        <p class="nota">Falta receber ${brl(saldo(o))} de ${brl(totais(o).total)}.</p>
        <button type="button" class="btn pri largo" style="margin-top:14px" data-ok>Registrar pagamento</button>`;
      corpo.onclick = (e) => {
        const fb = e.target.closest('[data-forma]');
        if (fb) {
          forma = fb.dataset.forma;
          corpo.querySelectorAll('[data-forma]').forEach((x) => x.classList.toggle('on', x === fb));
          return;
        }
        if (!e.target.closest('[data-ok]')) return;
        const v = parseNum(corpo.querySelector('#pgValor').value);
        if (!v) return avisar('Digite o valor recebido, como 150,00.');
        const dia = corpo.querySelector('#pgData').value || hoje();
        o.pagamentos.push({ id: uid(), data: new Date(dia + 'T12:00:00').toISOString(), valor: v, forma });
        app.salvar();
        fecharFolha(f);
        toast(saldo(o) > 0 ? `Registrado. Falta ${brl(saldo(o))}` : 'Pago por completo');
      };
    },
  });
}

// ---------- adicionar itens ----------
function adicionar(app, o, tipo) {
  if (tipo === 'mao') return addMao(app, o);
  if (tipo === 'estoque') return addEstoque(app, o);
  return addAvulsa(app, o);
}

function addMao(app, o) {
  const f = abrirFolha({
    titulo: 'Mão de obra',
    conteudo(corpo) {
      const lista = [...app.db.mao].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      corpo.innerHTML = `
        ${lista.length ? `<div class="bloco-titulo"><h3>Da sua tabela</h3></div><div class="grupo">${lista.map((m) => `<button type="button" class="linha" data-m="${m.id}"><span class="meio"><span class="t">${esc(m.nome)}</span></span><span class="v">${brl(m.preco)}</span></button>`).join('')}</div>`
          : '<div class="vazio"><b>Sua tabela de mão de obra está vazia</b>Lance abaixo ou cadastre os preços em Mais › Tabela de mão de obra.</div>'}
        <div class="bloco-titulo"><h3>Outro serviço</h3></div>
        <div class="campos">
          <label class="campo"><span>Descrição</span><input id="mNome" placeholder="Ex.: Regulagem do carburador"></label>
          <label class="campo"><span>Preço (R$)</span><input id="mPreco" inputmode="decimal" placeholder="0,00"></label>
          <label class="campo" style="display:flex;align-items:center;gap:10px"><input type="checkbox" id="mSalvar" style="width:22px;height:22px"><span style="margin:0">Guardar na tabela para usar de novo</span></label>
        </div>
        <button type="button" class="btn pri largo" style="margin-top:12px" data-outro>Adicionar</button>`;
      corpo.onclick = (e) => {
        const b = e.target.closest('[data-m]');
        if (b) {
          const m = app.db.mao.find((x) => x.id === b.dataset.m);
          o.itens.push({ tipo: 'mao', nome: m.nome, qtd: 1, preco: m.preco, custo: 0 });
          app.salvar(); fecharFolha(f); toast('Adicionado');
          return;
        }
        if (!e.target.closest('[data-outro]')) return;
        const nome = corpo.querySelector('#mNome').value.trim();
        const preco = parseNum(corpo.querySelector('#mPreco').value);
        if (!nome || preco === null) return avisar('Preencha a descrição e o preço.');
        o.itens.push({ tipo: 'mao', nome, qtd: 1, preco, custo: 0 });
        if (corpo.querySelector('#mSalvar').checked) app.db.mao.push({ id: uid(), nome, preco });
        app.salvar(); fecharFolha(f); toast('Adicionado');
      };
    },
  });
}

function addEstoque(app, o) {
  let q = '';
  const f = abrirFolha({
    titulo: 'Peça do estoque',
    conteudo(corpo) {
      corpo.innerHTML = `<div class="busca">${icon('busca')}<input type="search" id="pBusca" placeholder="Buscar peça" autocomplete="off" value="${esc(q)}"></div><div class="grupo" id="pLista"></div>
        <p class="nota">${o.status === 'orcamento' ? 'Enquanto for orçamento a peça não sai do estoque. Sai quando o serviço for aprovado.' : 'A peça sai do estoque assim que for adicionada.'}</p>`;
      const desenhar = () => {
        const l = app.db.pecas.filter((p) => (p.nome + ' ' + (p.cat || '')).toLowerCase().includes(q.toLowerCase()))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
        corpo.querySelector('#pLista').innerHTML = l.length ? l.map((p) => `<button type="button" class="linha" data-p="${p.id}"><span class="meio"><span class="t">${esc(p.nome)}</span><span class="s">${p.qtd} em estoque${p.cat ? ' · ' + esc(p.cat) : ''}</span></span><span class="v">${brl(p.preco)}</span></button>`).join('')
          : `<div class="vazio">${app.db.pecas.length ? 'Nenhuma peça com esse nome.' : 'O estoque está vazio. Cadastre peças na aba Estoque ou use “Peça avulsa”.'}</div>`;
      };
      desenhar();
      corpo.querySelector('#pBusca').oninput = (e) => { q = e.target.value; desenhar(); };
      corpo.onclick = async (e) => {
        const b = e.target.closest('[data-p]');
        if (!b) return;
        const p = app.db.pecas.find((x) => x.id === b.dataset.p);
        const qtd = await pedirValor(`Quantas unidades de “${p.nome}”? (tem ${p.qtd})`, 1, { inteiro: true });
        if (!qtd) return;
        const item = { tipo: 'estoque', pid: p.id, nome: p.nome, qtd, preco: p.preco, custo: p.custo || 0 };
        const ok = aplicar(app, o, () => o.itens.push(item), () => o.itens.splice(o.itens.indexOf(item), 1));
        if (ok) { fecharFolha(f); toast('Adicionado'); }
      };
    },
  });
}

function addAvulsa(app, o) {
  const margem = app.db.config.margemPadrao;
  const f = abrirFolha({
    titulo: 'Peça avulsa',
    conteudo(corpo) {
      corpo.innerHTML = `
        <p class="nota" style="margin:0 4px 10px">Para peça usada ou comprada só para este serviço. Não mexe no estoque.</p>
        <div class="campos">
          <label class="campo"><span>Nome da peça</span><input id="aNome" placeholder="Ex.: Hélice 13 x 19 usada"></label>
          <div class="lado">
            <label class="campo"><span>Quantidade</span><input id="aQtd" inputmode="numeric" value="1"></label>
            <label class="campo"><span>Custo (R$)</span><input id="aCusto" inputmode="decimal" placeholder="0,00"></label>
          </div>
          <div class="lado">
            <label class="campo"><span>Margem (%)</span><input id="aMargem" inputmode="decimal" value="${margem}"></label>
            <label class="campo"><span>Preço de venda (R$)</span><input id="aPreco" inputmode="decimal" placeholder="0,00"></label>
          </div>
          <div class="lucro-calc"><span>Lucro nesta peça</span><b id="aLucro">${brl(0)}</b></div>
        </div>
        <button type="button" class="btn pri largo" style="margin-top:12px" data-ok>Adicionar</button>`;
      ligarMargem(corpo, '#aCusto', '#aMargem', '#aPreco', '#aLucro', '#aQtd');
      corpo.querySelector('[data-ok]').onclick = () => {
        const nome = corpo.querySelector('#aNome').value.trim();
        const qtd = parseNum(corpo.querySelector('#aQtd').value);
        const custo = parseNum(corpo.querySelector('#aCusto').value) ?? 0;
        const preco = parseNum(corpo.querySelector('#aPreco').value);
        if (!nome || !qtd || !Number.isInteger(qtd) || preco === null) return avisar('Preencha o nome, a quantidade e o preço de venda.');
        o.itens.push({ tipo: 'avulsa', nome, qtd, preco, custo });
        app.salvar(); fecharFolha(f); toast('Adicionado');
      };
    },
  });
}

// Liga custo ↔ margem ↔ venda e mostra o lucro. Usado também no cadastro de peça.
export function ligarMargem(raiz, sCusto, sMargem, sPreco, sLucro, sQtd) {
  const c = raiz.querySelector(sCusto), m = raiz.querySelector(sMargem), p = raiz.querySelector(sPreco), l = raiz.querySelector(sLucro);
  const fmt = (n) => String(n).replace('.', ',');
  const lucro = () => {
    const custo = parseNum(c.value) ?? 0, preco = parseNum(p.value) ?? 0;
    const q = sQtd ? (parseNum(raiz.querySelector(sQtd).value) || 1) : 1;
    const v = (preco - custo) * q;
    l.textContent = brl(v) + (sQtd && q > 1 ? ` (${q} un.)` : '');
    l.classList.toggle('neg', v < 0);
  };
  const porMargem = () => {
    const custo = parseNum(c.value), mg = parseNum(m.value);
    if (custo !== null && mg !== null) p.value = vendaPorMargem(custo, mg).toFixed(2).replace('.', ',');
    lucro();
  };
  c.addEventListener('input', porMargem);
  m.addEventListener('input', porMargem);
  p.addEventListener('input', () => {
    const custo = parseNum(c.value), preco = parseNum(p.value);
    const mg = custo !== null && preco !== null ? margemPorVenda(custo, preco) : null;
    if (mg !== null) m.value = fmt(mg);
    lucro();
  });
  if (sQtd) raiz.querySelector(sQtd).addEventListener('input', lucro);
  lucro();
}

// ---------- fotos ----------
async function reduzirFoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = url; });
    const max = 1280, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.naturalWidth * k);
    cv.height = Math.round(img.naturalHeight * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return await new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error('foto'))), 'image/jpeg', 0.72));
  } finally {
    URL.revokeObjectURL(url);
  }
}

function verFoto(app, o, fid) {
  const f = abrirFolha({
    titulo: 'Foto',
    conteudo(corpo) {
      corpo.innerHTML = `<img class="foto-grande" alt="Foto do serviço"><button type="button" class="btn fantasma largo" style="margin-top:12px" data-apagar>${icon('lixo')} Apagar foto</button>`;
      urlFoto(fid).then((u) => { if (u) corpo.querySelector('img').src = u; });
      corpo.querySelector('[data-apagar]').onclick = async () => {
        if (!(await confirmar('Apagar esta foto?', 'Apagar', true))) return;
        o.fotos = o.fotos.filter((x) => x !== fid);
        await apagarFoto(fid).catch(() => {});
        app.salvar();
        fecharFolha(f);
      };
    },
  });
}

// ---------- PDF, excluir ----------
async function pdf(app, o) {
  toast('Gerando PDF…');
  try {
    const { gerarPDF } = await import('./documento.js');
    const file = await gerarPDF(app.db, o);
    await oferecerArquivo(file, `PDF da OS ${numOS(o.num)} pronto.`);
  } catch (e) {
    avisar('Não consegui gerar o PDF. Tente de novo.');
  }
}

async function excluir(app, o, folha) {
  const entregue = o.status === 'entregue';
  const msg = entregue
    ? `Excluir a OS ${numOS(o.num)}, que já foi entregue?\nAs peças NÃO voltam para o estoque e os valores saem do relatório.`
    : `Excluir a OS ${numOS(o.num)}?${Object.keys(o.baixas || {}).length ? '\nAs peças dela voltam para o estoque.' : ''}`;
  const r = await dialogo(msg, [{ txt: 'Cancelar', valor: false, cls: 'sec' }, { txt: 'Excluir', valor: true, cls: 'perigo' }]);
  if (!r) return;
  if (!entregue) liberarEstoque(app.db, o, `OS ${numOS(o.num)} excluída`);
  for (const fid of o.fotos) apagarFoto(fid).catch(() => {});
  app.db.servicos = app.db.servicos.filter((x) => x.id !== o.id);
  fecharFolha(folha);
  app.salvar();
  toast('Serviço excluído');
}

