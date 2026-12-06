// Aba Início: vitrine da oficina. Pode ficar na tela à vista dos clientes, então não mostra valores nem nomes.
import { listaCompras } from '../core/pecas.js';
import { painel } from '../core/relatorio.js';
import { esc, LOGO } from './dom.js';

export function render(el, app) {
  const db = app.db;
  const of = db.config.oficina;
  const comprar = listaCompras(db.pecas).flatMap((g) => g.itens.map((i) => i.peca.nome));
  const backupAtrasado = painel(db, new Date()).backupAtrasado;

  el.innerHTML = `
    <section class="vitrine">
      <div class="vitrine-marca">
        <div class="vitrine-logo">${LOGO}</div>
        <h2>${esc(of.nome || 'Bero Náuticos')}</h2>
        <div class="vitrine-traco" aria-hidden="true"></div>
        ${of.telefone ? `<p class="vitrine-fone">${esc(of.telefone)}</p>` : ''}
      </div>
      <svg class="vitrine-ondas" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 30 Q 75 10 150 30 T 300 30 T 450 30 T 600 30 T 750 30 T 900 30 T 1050 30 T 1200 30" />
        <path d="M0 46 Q 75 26 150 46 T 300 46 T 450 46 T 600 46 T 750 46 T 900 46 T 1050 46 T 1200 46" />
      </svg>
      <div class="vitrine-rodape">
        ${comprar.length ? `<button type="button" class="discreto" data-compras>Comprar: ${esc(comprar.slice(0, 6).join(' · '))}${comprar.length > 6 ? ` e mais ${comprar.length - 6}` : ''}</button>` : ''}
        ${backupAtrasado ? '<button type="button" class="discreto" data-backup><i class="ponto-ambar"></i>Backup pendente</button>' : ''}
      </div>
    </section>`;

  el.onclick = async (e) => {
    if (e.target.closest('[data-compras]')) return (await import('./mais.js')).listaDeCompras(app);
    if (e.target.closest('[data-backup]')) return (await import('./mais.js')).fazerBackup(app);
  };
}
