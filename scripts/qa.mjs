// Testa o app no Edge sem janela, com a tela de um iPhone 8 (375×667): tira fotos e mostra erros.
// Uso: node scripts/qa.mjs <pasta-saida> [cenario...]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = 'http://localhost:8080/';
const saida = process.argv[2];
const so = process.argv.slice(3);
mkdirSync(saida, { recursive: true });

const C = [
  { nome: '01-inicio', url: '?demo' },
  { nome: '02-servicos', url: '?demo#servicos' },
  { nome: '03-os', url: '?demo=os', esperar: 900 },
  { nome: '04-os-baixo', url: '?demo=os', esperar: 900, js: "document.querySelector('.folha-corpo').scrollTop=900" },
  { nome: '05-os-fim', url: '?demo=os', esperar: 900, js: "document.querySelector('.folha-corpo').scrollTop=99999" },
  { nome: '06-estoque', url: '?demo#estoque' },
  { nome: '07-peca', url: '?demo=peca', esperar: 900 },
  { nome: '08-clientes', url: '?demo#clientes' },
  { nome: '09-cliente', url: '?demo=cliente', esperar: 900 },
  { nome: '10-mais', url: '?demo#mais' },
  { nome: '11-relatorio', url: '?demo=relatorio', esperar: 900 },
  { nome: '12-compras', url: '?demo=compras', esperar: 900 },
  { nome: '13-nova', url: '?demo=nova', esperar: 900 },
  { nome: '14-vazio', url: '' },
  { nome: '15-pdf', url: '?demo', esperar: 600, pdf: true },
  { nome: '16-fluxo', url: '', esperar: 800, fluxo: true },
].filter((c) => !so.length || so.some((s) => c.nome.includes(s)));

const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

async function rodar(c, porta) {
  const perfil = join(tmpdir(), 'oficina-qa-' + porta);
  rmSync(perfil, { recursive: true, force: true });
  const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`, '--window-size=375,667', 'about:blank'], { stdio: 'ignore' });
  let alvo;
  for (let i = 0; i < 50 && !alvo; i++) {
    await dorme(200);
    try { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json()).find((t) => t.type === 'page'); } catch { /* ainda subindo */ }
  }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pend = new Map();
  const erros = [];
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') erros.push('EXCEÇÃO: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) erros.push('console.' + m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') erros.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  const cmd = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await cmd('Runtime.enable'); await cmd('Log.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
  await cmd('Emulation.setTouchEmulationEnabled', { enabled: true });
  await cmd('Page.navigate', { url: BASE + c.url });
  await dorme(c.esperar || 700);
  if (c.js) { await cmd('Runtime.evaluate', { expression: c.js }); await dorme(300); }
  if (c.fluxo) {
    const r = await cmd('Runtime.evaluate', { expression: readFileSync(new URL('./fluxo-pagina.js', import.meta.url), 'utf8'), awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) erros.push(r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails));
    else console.log(r.result.result.value);
  }
  if (c.pdf) {
    const r = await cmd('Runtime.evaluate', {
      expression: `(async()=>{const {app}=await import('./js/app.js');const {gerarPDF}=await import('./js/ui/documento.js');const o=app.db.servicos.find(x=>x.status==='entregue');const f=await gerarPDF(app.db,o);const b=new Uint8Array(await f.arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return f.name+'|'+btoa(s);})()`,
      awaitPromise: true, returnByValue: true,
    });
    const v = r.result.result.value || '';
    const [nome, b64] = v.split('|');
    if (b64) writeFileSync(join(saida, nome), Buffer.from(b64, 'base64'));
    else erros.push('PDF falhou: ' + JSON.stringify(r.result));
  }
  const larg = await cmd('Runtime.evaluate', { expression: 'Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll(".folha-corpo")].map(e=>e.scrollWidth))', returnByValue: true });
  const w = larg.result.result.value;
  if (w > 375) erros.push(`ROLAGEM LATERAL: largura ${w}px`);
  const shot = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(saida, c.nome + '.png'), Buffer.from(shot.result.data, 'base64'));
  ws.close();
  edge.kill();
  await dorme(300);
  return erros;
}

let porta = 9400;
let falhas = 0;
for (const c of C) {
  const e = await rodar(c, porta++);
  console.log(`${e.length ? '✖' : '✔'} ${c.nome}${e.length ? '\n   ' + e.join('\n   ') : ''}`);
  falhas += e.length;
}
process.exit(falhas ? 1 : 0);
