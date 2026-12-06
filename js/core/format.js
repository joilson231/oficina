// Formatação e utilidades sem dependência de navegador.

const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const centavos = (n) => Math.round((+n || 0) * 100);
export const reais = (c) => c / 100;
export const brl = (n) => fmtBRL.format(+n || 0);

// "19,90" → 19.9 ; "1.234,50" → 1234.5 ; vazio, texto ou negativo → null
export function parseNum(txt) {
  let s = String(txt ?? '').trim();
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (!/^\d*\.?\d+$/.test(s)) return null;
  return parseFloat(s);
}

export function dataBR(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function dataHoraBR(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return dataBR(iso) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const numOS = (n) => String(n).padStart(4, '0');

export function novoDb() {
  return {
    versao: 2,
    config: {
      oficina: { nome: 'Bero Náuticos', telefone: '', endereco: '', cnpj: '', garantia: 'Garantia de 90 dias para mão de obra.' },
      margemPadrao: 40,
      proxOS: 1,
      ultimoBackup: null,
    },
    clientes: [],
    motores: [],
    pecas: [],
    mao: [],
    servicos: [],
    hist: [],
  };
}
