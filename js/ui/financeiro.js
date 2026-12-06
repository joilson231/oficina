// Aba Financeiro: tudo que envolve dinheiro (fica fora do Início, que pode ficar à vista dos clientes).
import { brl, dataBR, numOS } from '../core/format.js';
import { relatorioMes } from '../core/relatorio.js';
import { totais, saldo } from '../core/os.js';
import { esc, icon } from './dom.js';

let ano = new Date().getFullYear();
let mes = new Date().getMonth() + 1;

const cliNome = (db, o) => (db.clientes.find((c) => c.id === o.clienteId) || {}).nome || 'Sem cliente';

export function render(el, app) {
  const db = app.db;
  const r = relatorioMes(db, ano, mes);
  const mesNome = new Date(ano, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
  const nome = mesNome[0].toUpperCase() + mesNome.slice(1) + ' de ' + ano;
  const pct = (v) => (r.total ? (v / r.total) * 100 : 0);
  const devendo = db.servicos.filter((o) => o.status === 'entregue' && saldo(o) > 0).sort((a, b) => saldo(b) - saldo(a));

  el.innerHTML = `
    <div class="mes-nav"><button type="button" data-mes="-1" aria-label="Mês anterior">${icon('voltar')}</button><h3>${esc(nome)}</h3><button type="button" data-mes="1" aria-label="Próximo mês">${icon('seta')}</button></div>
    <div class="fin-grid">
      <div class="fin-a">
        <div class="divisao">
          <div style="color:var(--tinta-2);font-size:14px">Total dos serviços entregues</div>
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

        <div class="bloco-titulo"><h3>Serviços entregues no mês (${r.lista.length})</h3></div>
        ${r.lista.length ? `<div class="grupo">${r.lista.map((o) => {
          const t = totais(o);
          return `<button type="button" class="linha" data-os="${o.id}"><span class="meio"><span class="t">${esc(cliNome(db, o))}</span><span class="s">OS ${numOS(o.num)} · ${dataBR(o.entregue)} · M.O. ${brl(t.mao)} · lucro ${brl(t.lucro)}</span></span><span class="v">${brl(t.total)}</span></button>`;
        }).join('')}</div>` : '<div class="grupo"><div class="vazio">Nenhum serviço entregue neste mês.</div></div>'}
      </div>

      <div class="fin-b">
        <div class="grupo">
          <div class="linha"><span class="meio"><span class="t">Recebido no mês</span><span class="s">Pagamentos com data no mês</span></span><span class="v pg-pago">${brl(r.recebido)}</span></div>
          <div class="linha"><span class="meio"><span class="t">Peças vendidas no mês</span></span><span class="v">${brl(r.pecas)}</span></div>
          <div class="linha"><span class="meio"><span class="t">A receber</span><span class="s">Todos os meses</span></span><span class="v ${r.aReceber ? 'pg-aberto' : ''}">${brl(r.aReceber)}</span></div>
        </div>

        <div class="bloco-titulo"><h3>Quem está devendo</h3></div>
        ${devendo.length ? `<div class="grupo">${devendo.map((o) => `<button type="button" class="linha" data-os="${o.id}">
            <span class="ic-cx">${icon('dinheiro')}</span>
            <span class="meio"><span class="t">${esc(cliNome(db, o))}</span><span class="s">OS ${numOS(o.num)} · entregue ${dataBR(o.entregue)}</span></span>
            <span class="v pg-aberto">${brl(saldo(o))}</span></button>`).join('')}</div>`
          : '<div class="grupo"><div class="vazio">Ninguém está devendo.</div></div>'}
      </div>
    </div>`;

  el.onclick = async (e) => {
    const m = e.target.closest('[data-mes]');
    if (m) {
      mes += +m.dataset.mes;
      if (mes < 1) { mes = 12; ano--; }
      if (mes > 12) { mes = 1; ano++; }
      return render(el, app);
    }
    const o = e.target.closest('[data-os]');
    if (o) (await import('./os.js')).abrirOS(app, o.dataset.os);
  };
}
