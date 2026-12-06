import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pdfDeJpegs } from '../js/core/pdf.js';

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);

test('PDF com duas páginas tem cabeçalho, contagem e fim corretos', () => {
  const bytes = pdfDeJpegs([{ jpeg, largura: 1190, altura: 1684 }, { jpeg, largura: 1190, altura: 1684 }]);
  const txt = Buffer.from(bytes).toString('latin1');
  assert.ok(txt.startsWith('%PDF-1.4'));
  assert.ok(txt.trimEnd().endsWith('%%EOF'));
  assert.match(txt, /\/Count 2/);
  assert.match(txt, /\/MediaBox \[0 0 595 842\]/);
  assert.equal((txt.match(/\/Subtype \/Image/g) || []).length, 2);
});

test('a tabela xref aponta para o lugar certo de cada objeto', () => {
  const bytes = pdfDeJpegs([{ jpeg, largura: 100, altura: 100 }]);
  const txt = Buffer.from(bytes).toString('latin1');
  const xref = +txt.match(/startxref\s+(\d+)/)[1];
  assert.equal(txt.slice(xref, xref + 4), 'xref');
  const linhas = txt.slice(xref).split('\n');
  const n = +linhas[1].split(' ')[1];
  for (let i = 1; i < n; i++) {
    const off = +linhas[2 + i].slice(0, 10);
    assert.equal(txt.slice(off, off + `${i} 0 obj`.length), `${i} 0 obj`);
  }
});

test('a imagem JPEG vai intacta para dentro do PDF', () => {
  const bytes = pdfDeJpegs([{ jpeg, largura: 10, altura: 10 }]);
  const txt = Buffer.from(bytes).toString('latin1');
  assert.ok(txt.includes(Buffer.from(jpeg).toString('latin1')));
  assert.match(txt, /\/Length 9/);
});
