// Pequenas ferramentas de tela: escapar texto, ícones, folhas (telas por cima), avisos e compartilhar.

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const hoje = () => new Date().toLocaleDateString('sv'); // AAAA-MM-DD local

const P = {
  inicio: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  servicos: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  estoque: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  clientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2"/>',
  mais: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  mais_: '<path d="M12 5v14M5 12h14"/>',
  voltar: '<path d="M15 5l-7 7 7 7"/>',
  seta: '<path d="M9 5l7 7-7 7"/>',
  whats: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/>',
  fone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  pdf: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  lixo: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  busca: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  backup: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
  restaurar: '<path d="M12 21V9M7 14l5-5 5 5"/><path d="M4 7V4h16v3"/>',
  relatorio: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  compras: '<path d="M3 4h2l2.5 11h11L21 7H7"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  mao: '<path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V10M10 9.5V4a1.5 1.5 0 0 1 3 0v6M13 9.5V5a1.5 1.5 0 0 1 3 0v6M16 10a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3 14.5a1.5 1.5 0 0 1 2.4-1.8L7 14"/>',
  hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  oficina: '<path d="M3 21V9l9-6 9 6v12"/><path d="M8 21v-7h8v7"/>',
  alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  menos: '<path d="M5 12h14"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  financeiro: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
  dinheiro: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  motor: '<path d="M7 3h8a3 3 0 0 1 3 3v4H6V5a2 2 0 0 1 1-2zM10 10h4l-.5 8h-3zM8 18h8M11 18v3h2"/>',
  agenda: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
};
export const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

export const LOGO = `<svg viewBox="0 0 64 80" aria-hidden="true" fill="currentColor"><path d="M12 10Q14 3 26 3H42Q54 4 54 16V28Q54 32 48 32H16Q10 32 11 24Z"/><path d="M13 23H53" stroke="var(--logo-corte,#14284b)" stroke-width="3"/><path d="M27 33H41L39 58H30Z"/><path d="M41 36H52V50H41Z"/><path d="M18 56H46V60H18Z"/><path d="M26 62H40Q48 66 40 71H26Q18 66 26 62ZM30 70H37L34 79Z"/><ellipse cx="17" cy="60" rx="3" ry="8"/><ellipse cx="17" cy="73" rx="3" ry="7"/><path d="M17 66H25" stroke="var(--logo-corte,#14284b)" stroke-width="3"/></svg>`;

// ---------- avisos ----------
let toastTimer;
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  t.classList.remove('sai');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.add('sai'); setTimeout(() => { t.hidden = true; }, 250); }, 2600);
}

// Caixa de diálogo. botoes: [{txt, valor, cls}]
export function dialogo(msg, botoes, extraHtml = '') {
  return new Promise((ok) => {
    const d = document.createElement('div');
    d.className = 'dialogo';
    d.innerHTML = `<div class="dialogo-caixa" role="alertdialog" aria-modal="true"><p>${esc(msg).replace(/\n/g, '<br>')}</p>${extraHtml}<div class="dialogo-botoes">${botoes.map((b, i) => `<button type="button" class="btn ${b.cls || ''}" data-i="${i}">${esc(b.txt)}</button>`).join('')}</div></div>`;
    document.body.appendChild(d);
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const r = botoes[+b.dataset.i];
      d.remove();
      ok(typeof r.valor === 'function' ? r.valor(d) : r.valor);
    });
    const campo = d.querySelector('input');
    if (campo) {
      campo.focus();
      campo.select();
      campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') d.querySelector('.dialogo-botoes button:last-child').click(); });
    } else {
      const ultimo = d.querySelector('.dialogo-botoes button:last-child');
      if (ultimo) ultimo.focus();
    }
  });
}
// Pede um número (aceita vírgula). Retorna number ou null se cancelar.
export async function pedirValor(msg, inicial = '', { inteiro = false } = {}) {
  const v = inicial === '' || inicial === null ? '' : (typeof inicial === 'number' && !inteiro ? inicial.toFixed(2) : String(inicial)).replace('.', ',');
  for (;;) {
    const r = await dialogo(msg, [
      { txt: 'Cancelar', valor: null, cls: 'sec' },
      { txt: 'OK', valor: (d) => d.querySelector('input').value, cls: 'pri' },
    ], `<input class="dialogo-campo" inputmode="${inteiro ? 'numeric' : 'decimal'}" value="${esc(v)}" enterkeyhint="done">`);
    if (r === null) return null;
    const { parseNum } = await import('../core/format.js');
    const n = parseNum(r);
    if (n !== null && (!inteiro || Number.isInteger(n))) return n;
    await avisar(inteiro ? 'Digite um número inteiro, como 2.' : 'Digite um valor, como 19,90.');
  }
}

export const avisar = (msg) => dialogo(msg, [{ txt: 'Entendi', valor: true, cls: 'pri' }]);
export const confirmar = (msg, sim = 'Confirmar', perigo = false) =>
  dialogo(msg, [{ txt: 'Cancelar', valor: false, cls: 'sec' }, { txt: sim, valor: true, cls: perigo ? 'perigo' : 'pri' }]);

// Computador (mouse) ou celular/tablet (toque)?
export const ehPC = () => matchMedia('(pointer: fine)').matches && !/iPhone|iPad|Android/i.test(navigator.userAgent);

function baixar(file) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// No PC: janela "Salvar como" para escolher a pasta (ex.: Google Drive); se o navegador não tiver, baixa.
async function salvarComo(file) {
  if (!window.showSaveFilePicker) { baixar(file); return true; }
  const ext = file.name.split('.').pop();
  try {
    const h = await window.showSaveFilePicker({
      suggestedName: file.name,
      types: [{ description: ext === 'pdf' ? 'PDF' : 'Backup', accept: { [file.type || 'application/octet-stream']: ['.' + ext] } }],
    });
    const w = await h.createWritable();
    await w.write(file);
    await w.close();
    return true;
  } catch (e) {
    if (e && e.name === 'AbortError') return false;
    baixar(file);
    return true;
  }
}

// Compartilhar exige um toque "fresco" no iPhone: por isso o arquivo é preparado antes e o botão vem depois.
export async function oferecerArquivo(file, titulo, aoCompartilhar) {
  if (ehPC()) {
    const botoes = [{ txt: 'Cancelar', valor: null, cls: 'sec' }];
    if (file.type === 'application/pdf') botoes.push({ txt: 'Abrir para imprimir', valor: 'abrir', cls: 'sec' });
    botoes.push({ txt: 'Salvar…', valor: 'salvar', cls: 'pri' });
    const acao = await dialogo(titulo, botoes);
    if (!acao) return false;
    if (acao === 'abrir') {
      const u = URL.createObjectURL(file);
      window.open(u, '_blank');
      setTimeout(() => URL.revokeObjectURL(u), 60000);
      return true;
    }
    const ok = await salvarComo(file);
    if (ok && aoCompartilhar) aoCompartilhar();
    return ok;
  }
  const podeShare = navigator.canShare && navigator.canShare({ files: [file] });
  const acao = await dialogo(titulo, [
    { txt: 'Cancelar', valor: null, cls: 'sec' },
    { txt: podeShare ? 'Compartilhar' : 'Baixar arquivo', valor: podeShare ? 'share' : 'baixar', cls: 'pri' },
  ]);
  if (!acao) return false;
  if (acao === 'share') {
    try {
      await navigator.share({ files: [file], title: file.name });
      if (aoCompartilhar) aoCompartilhar();
      return true;
    } catch (e) {
      if (e && e.name === 'AbortError') return false;
    }
  }
  baixar(file);
  if (aoCompartilhar) aoCompartilhar();
  return true;
}

export function abrirLink(url) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// ---------- folhas (telas que sobem por cima) ----------
const pilha = [];

// conteudo(corpo, folha) desenha a folha; é chamado de novo em atualizarFolhas().
export function abrirFolha({ titulo, conteudo, acao, aoFechar }) {
  const el = document.createElement('section');
  el.className = 'folha';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<header class="folha-topo"><button type="button" class="topo-btn" data-fechar>${icon('voltar')}<span>Voltar</span></button><h2></h2><div class="folha-acao"></div></header><div class="folha-corpo"></div>`;
  const f = { el, titulo, conteudo, acao, aoFechar, corpo: el.querySelector('.folha-corpo') };
  el.querySelector('[data-fechar]').onclick = () => fecharFolha(f);
  pilha.push(f);
  document.body.appendChild(el);
  document.body.classList.add('com-folha');
  desenharFolha(f);
  requestAnimationFrame(() => el.classList.add('aberta'));
  return f;
}

function desenharFolha(f) {
  f.el.querySelector('h2').textContent = typeof f.titulo === 'function' ? f.titulo() : f.titulo;
  const a = f.el.querySelector('.folha-acao');
  a.innerHTML = '';
  if (f.acao) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'topo-btn forte';
    b.textContent = f.acao.txt;
    b.onclick = f.acao.fn;
    a.appendChild(b);
  }
  const rolagem = f.corpo.scrollTop;
  f.conteudo(f.corpo, f);
  f.corpo.scrollTop = rolagem;
}

export function fecharFolha(f = pilha[pilha.length - 1]) {
  const i = pilha.indexOf(f);
  if (i < 0) return;
  pilha.splice(i, 1);
  f.el.classList.remove('aberta');
  f.el.classList.add('fechando');
  setTimeout(() => f.el.remove(), 260);
  if (!pilha.length) document.body.classList.remove('com-folha');
  if (f.aoFechar) f.aoFechar();
}

export function fecharTodas() { while (pilha.length) fecharFolha(); }

export function atualizarFolhas() {
  for (const f of pilha) {
    if (f.el.contains(document.activeElement) && document.activeElement.matches('input,textarea,select')) continue;
    desenharFolha(f);
  }
}
export const folhaNoTopo = () => pilha[pilha.length - 1];
