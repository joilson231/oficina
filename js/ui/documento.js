// Desenha o orçamento / ordem de serviço em folhas A4 e devolve um arquivo PDF.
import { brl, dataBR, numOS } from '../core/format.js';
import { totais, pago, saldo } from '../core/os.js';
import { nomeMotor } from '../core/texto.js';
import { pdfDeJpegs } from '../core/pdf.js';

const W = 1190, H = 1684, M = 72; // A4 em 2x
const MARINHO = '#14284b', CREME = '#f5eedc', TINTA = '#1b2436', CINZA = '#5b6478', LINHA = '#ddd3bb', BOIA = '#e4572e';
const FONTE = '-apple-system, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif';

// Logo desenhada com caminhos (sem imagem SVG, que pode travar o canvas no Safari).
function desenharLogo(ctx, x, y, alt) {
  const k = alt / 80;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = CREME;
  for (const d of ['M12 10Q14 3 26 3H42Q54 4 54 16V28Q54 32 48 32H16Q10 32 11 24Z', 'M27 33H41L39 58H30Z', 'M41 36H52V50H41Z', 'M18 56H46V60H18Z', 'M26 62H40Q48 66 40 71H26Q18 66 26 62ZM30 70H37L34 79Z']) ctx.fill(new Path2D(d));
  ctx.beginPath(); ctx.ellipse(17, 60, 3, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(17, 73, 3, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = MARINHO; ctx.lineWidth = 3;
  ctx.stroke(new Path2D('M13 23H53'));
  ctx.strokeStyle = CREME;
  ctx.stroke(new Path2D('M17 66H25'));
  ctx.restore();
}

function quebrar(ctx, texto, largura) {
  const linhas = [];
  for (const par of String(texto || '').split('\n')) {
    let atual = '';
    for (const palavra of par.split(/\s+/)) {
      const teste = atual ? atual + ' ' + palavra : palavra;
      if (ctx.measureText(teste).width > largura && atual) { linhas.push(atual); atual = palavra; } else atual = teste;
    }
    linhas.push(atual);
  }
  return linhas;
}

export async function gerarPDF(db, os) {
  const of = db.config.oficina;
  const cli = db.clientes.find((c) => c.id === os.clienteId);
  const mot = db.motores.find((m) => m.id === os.motorId);
  const t = totais(os);
  const titulo = os.status === 'orcamento' ? 'Orçamento' : 'Ordem de serviço';

  const paginas = [];
  let cv, ctx, y;
  const f = (peso, tam) => `${peso} ${tam}px ${FONTE}`;

  const novaPagina = (primeira) => {
    cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';
    if (primeira) {
      ctx.fillStyle = MARINHO; ctx.fillRect(0, 0, W, 230);
      desenharLogo(ctx, M, 50, 130);
      ctx.fillStyle = CREME;
      ctx.font = f(700, 50); ctx.fillText(of.nome || 'Bero Náuticos', M + 136, 112);
      ctx.font = f(400, 24);
      const info = [of.telefone, of.endereco, of.cnpj && 'CNPJ/CPF ' + of.cnpj].filter(Boolean);
      info.slice(0, 3).forEach((l, i) => ctx.fillText(l, M + 136, 152 + i * 30));
      ctx.textAlign = 'right';
      ctx.font = f(600, 26); ctx.fillText(titulo, W - M, 96);
      ctx.font = f(800, 54); ctx.fillText('nº ' + numOS(os.num), W - M, 154);
      ctx.font = f(400, 22); ctx.fillText(dataBR(new Date().toISOString()), W - M, 190);
      ctx.textAlign = 'left';
      ctx.fillStyle = BOIA; ctx.fillRect(0, 230, W, 8);
      y = 300;
    } else {
      ctx.fillStyle = MARINHO; ctx.fillRect(0, 0, W, 16);
      ctx.fillStyle = CINZA; ctx.font = f(600, 22);
      ctx.fillText(`${of.nome} · ${titulo} nº ${numOS(os.num)} (continuação)`, M, 70);
      y = 120;
    }
  };
  const fimPagina = () => paginas.push(cv);
  const garantir = (h) => { if (y + h > H - 110) { fimPagina(); novaPagina(false); } };

  const rotulo = (txt, x, yy) => { ctx.fillStyle = CINZA; ctx.font = f(600, 20); ctx.fillText(txt, x, yy); };
  const texto = (txt, x, yy, peso = 400, tam = 26, cor = TINTA) => { ctx.fillStyle = cor; ctx.font = f(peso, tam); ctx.fillText(txt, x, yy); };

  novaPagina(true);

  // cliente e motor
  const col2 = W / 2 + 10;
  rotulo('Cliente', M, y); rotulo('Motor', col2, y);
  y += 36;
  texto(cli ? cli.nome : '—', M, y, 700, 30);
  texto(mot ? nomeMotor(mot) || '—' : '—', col2, y, 700, 30);
  y += 34;
  if (cli && cli.telefone) texto(cli.telefone, M, y, 400, 24, CINZA);
  const detMot = mot ? [mot.embarcacao, mot.serie && 'Série ' + mot.serie, mot.ano && 'Ano ' + mot.ano].filter(Boolean).join(' · ') : '';
  if (detMot) { ctx.font = f(400, 24); texto(quebrar(ctx, detMot, W - M - col2)[0], col2, y, 400, 24, CINZA); }
  y += 50;

  const blocoTexto = (rot, conteudo) => {
    if (!conteudo || !conteudo.trim()) return;
    garantir(90);
    rotulo(rot, M, y); y += 36;
    ctx.font = f(400, 25);
    for (const l of quebrar(ctx, conteudo.trim(), W - 2 * M)) { garantir(36); texto(l, M, y, 400, 25); y += 36; }
    y += 18;
  };
  blocoTexto('Situação na entrada', os.entrada);
  blocoTexto(os.status === 'orcamento' ? 'Serviço a fazer' : 'Serviço realizado', os.feito);

  // tabela
  const cQtd = W - M - 430, cUnit = W - M - 200, cTot = W - M;
  const cabecalho = () => {
    ctx.fillStyle = '#f3eee1'; ctx.fillRect(M, y, W - 2 * M, 50);
    ctx.fillStyle = CINZA; ctx.font = f(700, 21);
    ctx.fillText('Descrição', M + 16, y + 33);
    ctx.textAlign = 'right';
    ctx.fillText('Qtd', cQtd, y + 33); ctx.fillText('Unitário', cUnit, y + 33); ctx.fillText('Total', cTot - 16, y + 33);
    ctx.textAlign = 'left';
    y += 50;
  };
  garantir(120);
  cabecalho();
  for (const i of os.itens) {
    ctx.font = f(400, 25);
    const linhas = quebrar(ctx, i.nome, cQtd - 80 - M - 16);
    const h = 22 + linhas.length * 32;
    if (y + h > H - 110) { fimPagina(); novaPagina(false); cabecalho(); }
    linhas.forEach((l, k) => texto(l, M + 16, y + 40 + k * 32, 400, 25));
    ctx.textAlign = 'right';
    texto(String(i.qtd), cQtd, y + 40, 400, 25);
    texto(brl(i.preco), cUnit, y + 40, 400, 25);
    texto(brl(i.preco * i.qtd), cTot - 16, y + 40, 600, 25);
    ctx.textAlign = 'left';
    y += h;
    ctx.fillStyle = LINHA; ctx.fillRect(M, y, W - 2 * M, 2);
  }
  if (!os.itens.length) { texto('Nenhum item lançado.', M + 16, y + 40, 400, 25, CINZA); y += 60; }

  // totais
  y += 50;
  garantir(260);
  const xr = W - M - 16, xl = W - M - 470;
  const linhaTot = (rot, val, peso = 400, tam = 25, cor = TINTA) => {
    texto(rot, xl, y, peso, tam, cor);
    ctx.textAlign = 'right'; texto(val, xr, y, peso === 400 ? 600 : peso, tam, cor); ctx.textAlign = 'left';
    y += tam + 16;
  };
  if (t.mao && t.pecas) { linhaTot('Mão de obra', brl(t.mao), 400, 24, CINZA); linhaTot('Peças', brl(t.pecas), 400, 24, CINZA); }
  ctx.fillStyle = MARINHO; ctx.fillRect(xl - 20, y - 8, W - M - xl + 20, 74);
  ctx.fillStyle = CREME; ctx.font = f(600, 26); ctx.fillText('Total', xl, y + 40);
  ctx.textAlign = 'right'; ctx.font = f(800, 38); ctx.fillText(brl(t.total), xr, y + 43); ctx.textAlign = 'left';
  y += 100;
  if (os.pagamentos.length) {
    linhaTot('Pago', brl(pago(os)), 400, 24, CINZA);
    linhaTot('Falta pagar', brl(saldo(os)), 700, 26, saldo(os) ? '#b3261e' : '#2f7d4f');
  }
  if (os.status === 'entregue' && os.entregue) linhaTot('Entregue em', dataBR(os.entregue), 400, 24, CINZA);
  else if (os.prevista) linhaTot('Previsão de entrega', dataBR(os.prevista), 400, 24, CINZA);

  // garantia e assinatura
  y += 30;
  if (of.garantia) {
    ctx.font = f(400, 22);
    const g = quebrar(ctx, of.garantia, W - 2 * M);
    garantir(g.length * 30 + 170);
    g.forEach((l) => { texto(l, M, y, 400, 22, CINZA); y += 30; });
  } else garantir(170);
  y += 90;
  ctx.fillStyle = TINTA; ctx.fillRect(M, y, 520, 2);
  texto('Assinatura do cliente', M, y + 32, 400, 21, CINZA);
  fimPagina();

  // rodapé com número da página
  paginas.forEach((c, i) => {
    const g = c.getContext('2d');
    g.fillStyle = CINZA; g.font = f(400, 19); g.textAlign = 'center';
    g.fillText(`${of.nome} · página ${i + 1} de ${paginas.length}`, W / 2, H - 50);
  });

  const jpegs = [];
  for (const c of paginas) {
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9));
    jpegs.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), largura: W, altura: H });
  }
  const nome = `${titulo === 'Orçamento' ? 'Orcamento' : 'OS'}-${numOS(os.num)}${cli ? '-' + cli.nome.split(' ')[0].normalize('NFD').replace(/[^\w]/g, '') : ''}.pdf`;
  return new File([pdfDeJpegs(jpegs)], nome, { type: 'application/pdf' });
}
