// Aba Início: o que precisa de atenção hoje.
import { brl, dataBR, numOS } from '../core/format.js';
import { painel, relatorioMes } from '../core/relatorio.js';
import { STATUS, saldo } from '../core/os.js';
import { esc, icon, hoje } from './dom.js';
import { abrirOS, nomeCliente } from './servicos.js';
import { fazerBackup } from './mais.js';

const nomeMes = (d) => d.toLocaleDateString('pt-BR', { month: 'long' });

export function render(el, app) {
  const db = app.db;
  const agora = new Date();
  const p = painel(db, agora);
  const mes = relatorioMes(db, agora.getFullYear(), agora.getMonth() + 1);
  const ultimo = db.config.ultimoBackup;
  const dias = ultimo ? Math.floor((agora - new Date(ultimo)) / 864e5) : null;

  const hj = hoje();
  const prazos = db.servicos
    .filter((o) => o.status !== 'entregue' && o.prevista)
    .sort((a, b) => a.prevista.localeCompare(b.prevista))
    .slice(0, 6);
  const devendo = db.servicos
    .filter((o) => o.status === 'entregue' && saldo(o) > 0)
    .sort((a, b) => saldo(b) - saldo(a))
    .slice(0, 5);

  const etapas = STATUS.filter((s) => s.id !== 'entregue');

  el.innerHTML = `
    ${p.backupAtrasado ? `<div class="aviso">${icon('alerta')}<div class="meio"><b>${dias === null ? 'Você ainda não fez backup' : `Último backup há ${dias} dias`}</b>Seus dados estão só neste iPhone. Salve uma cópia no Drive.</div><button type="button" class="btn azul" data-backup style="height:40px;padding:0 12px">Fazer</button></div>` : ''}
    ${!db.servicos.length ? `<div class="bloco-titulo"><h3>Primeiros passos</h3></div>
    <div class="grupo">
      <button type="button" class="linha" data-ir="mais" data-filtro="oficina"><span class="ic-cx">${icon('oficina')}</span><span class="meio"><span class="t">Dados da oficina</span><span class="s">Telefone e endereço que saem no PDF</span></span>${icon('seta')}</button>
      <button type="button" class="linha" data-ir="mais" data-filtro="mao"><span class="ic-cx">${icon('mao')}</span><span class="meio"><span class="t">Tabela de mão de obra</span><span class="s">Seus preços de serviço</span></span>${icon('seta')}</button>
      <button type="button" class="linha" data-ir="estoque"><span class="ic-cx">${icon('estoque')}</span><span class="meio"><span class="t">Cadastrar peças</span><span class="s">Com custo e margem de lucro</span></span>${icon('seta')}</button>
      <button type="button" class="linha" data-ir="servicos" data-nova><span class="ic-cx">${icon('servicos')}</span><span class="meio"><span class="t">Abrir o primeiro serviço</span><span class="s">Cliente, motor, peças e mão de obra</span></span>${icon('seta')}</button>
    </div>` : ''}
    <div class="caixa">
      <div class="rot">Faturado em ${esc(nomeMes(agora))}</div>
      <div class="grande">${brl(p.faturadoMes)}</div>
      <div class="pares">
        <button type="button" class="par" data-ir="servicos" data-filtro="receber"><b>${brl(p.aReceber)}</b><span>A receber</span></button>
        <button type="button" class="par" data-ir="mais" data-filtro="relatorio"><b>${brl(mes.mao)}</b><span>Mão de obra no mês</span></button>
      </div>
    </div>

    <div class="bloco-titulo"><h3>Na oficina agora</h3></div>
    <div class="grupo">
      ${etapas.map((s) => `<button type="button" class="linha" data-ir="servicos" data-filtro="${s.id}">
        <span class="etiqueta st-${s.id}" style="width:10px;height:10px;padding:0;border-radius:50%"></span>
        <span class="meio"><span class="t">${s.id === 'pronto' ? 'Pronto para entregar' : esc(s.nome)}</span></span>
        <span class="contagem ${p.porStatus[s.id] ? '' : 'zero'}">${p.porStatus[s.id] || 0}</span>${icon('seta')}</button>`).join('')}
      <button type="button" class="linha" data-ir="estoque" data-filtro="acabando">
        <span class="etiqueta" style="width:10px;height:10px;padding:0;border-radius:50%;background:var(--vermelho)"></span>
        <span class="meio"><span class="t">Peças acabando</span></span>
        <span class="contagem ${p.acabando ? '' : 'zero'}">${p.acabando}</span>${icon('seta')}</button>
    </div>

    ${prazos.length ? `<div class="bloco-titulo"><h3>Entregas prometidas</h3></div>
    <div class="grupo">${prazos.map((o) => {
      const atras = o.prevista < hj, hojeMesmo = o.prevista === hj;
      return `<button type="button" class="linha" data-os="${o.id}">
        <span class="ic-cx">${icon('agenda')}</span>
        <span class="meio"><span class="t">${esc(nomeCliente(db, o))}</span><span class="s">OS ${numOS(o.num)}</span></span>
        <span class="v ${atras ? 'atrasado' : ''}">${hojeMesmo ? 'Hoje' : dataBR(o.prevista).slice(0, 5)}<small>${atras ? 'atrasado' : ''}</small></span></button>`;
    }).join('')}</div>` : ''}

    ${devendo.length ? `<div class="bloco-titulo"><h3>Quem está devendo</h3>${devendo.length >= 5 ? '<button type="button" class="lnk" data-ir="servicos" data-filtro="receber">Ver todos</button>' : ''}</div>
    <div class="grupo">${devendo.map((o) => `<button type="button" class="linha" data-os="${o.id}">
        <span class="ic-cx">${icon('dinheiro')}</span>
        <span class="meio"><span class="t">${esc(nomeCliente(db, o))}</span><span class="s">OS ${numOS(o.num)} · entregue ${dataBR(o.entregue)}</span></span>
        <span class="v pg-aberto">${brl(saldo(o))}</span></button>`).join('')}</div>` : ''}

  `;

  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.backup !== undefined) return fazerBackup(app);
    if (b.dataset.os) return abrirOS(app, b.dataset.os);
    if (b.dataset.ir) {
      app.ir(b.dataset.ir, b.dataset.filtro);
      if (b.dataset.nova !== undefined) import('./servicos.js').then((m) => m.novaOS(app));
    }
  };
  app.fab('Novo serviço', () => import('./servicos.js').then((m) => m.novaOS(app)));
}
