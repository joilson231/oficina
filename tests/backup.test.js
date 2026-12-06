import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarBackup, montarBackup } from '../js/core/backup.js';
import { novoDb, uid, brl, dataBR, parseNum } from '../js/core/format.js';
import { dbExemplo } from './helpers.js';

test('backup válido é aceito', () => {
  assert.equal(validarBackup(montarBackup(novoDb(), {})), true);
  assert.equal(validarBackup(montarBackup(dbExemplo(), { f1: 'data:image/jpeg;base64,AAAA' })), true);
});

test('backup inválido é recusado', () => {
  assert.equal(validarBackup(null), false);
  assert.equal(validarBackup({}), false);
  assert.equal(validarBackup('texto'), false);
  const b = montarBackup(dbExemplo(), {});
  delete b.db.servicos;
  assert.equal(validarBackup(b), false);
  const c = montarBackup(dbExemplo(), {});
  c.db.pecas[0].id = '"><img src=x>';
  assert.equal(validarBackup(c), false);
  const d = montarBackup(dbExemplo(), { 'x"': 'data:image/jpeg;base64,AA' });
  assert.equal(validarBackup(d), false);
  const e = montarBackup(dbExemplo(), { f1: 'javascript:alert(1)' });
  assert.equal(validarBackup(e), false);
});

test('backup do sistema antigo (oficina.html) é recusado com formato reconhecível', () => {
  assert.equal(validarBackup({ pecas: [], mao: [], servicos: [], hist: [] }), false);
});

test('entende números digitados no padrão brasileiro', () => {
  assert.equal(parseNum('19,90'), 19.9);
  assert.equal(parseNum('1.234,50'), 1234.5);
  assert.equal(parseNum(' 40 '), 40);
  assert.equal(parseNum('12.5'), 12.5);
  assert.equal(parseNum(''), null);
  assert.equal(parseNum('abc'), null);
  assert.equal(parseNum('-3'), null);
});

test('formatação', () => {
  assert.match(brl(1234.5), /^R\$\s1\.234,50$/);
  assert.equal(dataBR('2026-12-05T15:00:00.000Z').length, 10);
  assert.match(uid(), /^[a-z0-9]+$/);
});
