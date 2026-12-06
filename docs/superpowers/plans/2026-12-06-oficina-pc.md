# Bero Náuticos PC Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Layout para PC, Início sem dinheiro (logo + peças a comprar discreto), aba Financeiro, entregas prometidas em Serviços.
**Architecture:** Mesmo PWA; CSS com `@media (min-width: 900px)`; nova tela `js/ui/financeiro.js`; função pura `prazos` em `js/core/relatorio.js`.
**Tech Stack:** como antes. **Spec:** `docs/superpowers/specs/2026-12-06-oficina-pc-design.md`

## Global Constraints
- Início não mostra nenhum valor em R$ nem nome de cliente.
- Telas no PC testadas em 1366×768; no celular em 375×667, sem rolagem lateral.
- `sw.js` VERSION → `oficina-v2`, com os arquivos novos na lista.

## Review Focus
- Tela do PC parada no Início por horas → nada sensível aparece. Teste: QA confere que o texto do Início não contém "R$".
- Abrir ficha no PC com 2 telas empilhadas (OS → peça) → painéis visíveis e Esc fecha só a de cima. Teste: fluxo no PC.
- Celular com 6 abas → rótulos cabem. Teste: QA 375 px sem rolagem lateral.

### Task 1: `prazos(db, hojeISO)` (core)
- [ ] Teste em `tests/relatorio.test.js`: devolve OS não entregues com `prevista` ≤ hoje+3, em ordem de data, cada uma com `atrasado` (prevista < hoje); ignora entregues e sem data.
- [ ] Ver falhar; implementar; `npm test` verde.

### Task 2: Início, Financeiro, Serviços
- [ ] `inicio.js`: logo grande + nome + telefone; linha discreta "Comprar: …" (abre a lista); aviso discreto de backup.
- [ ] `financeiro.js`: caixa do mês, relatório com navegação de mês, quem está devendo. Aba nova `financeiro` em `app.js`; Mais › Relatório leva à aba.
- [ ] `servicos.js`: faixa de entregas prometidas usando `prazos`.

### Task 3: Layout PC + comportamento de PC
- [ ] CSS ≥ 900 px: menu lateral com logo, conteúdo largo, lista de OS em grade, ficha da OS em 2 colunas, folhas como painel à direita com fundo escurecido, diálogo centralizado, hover.
- [ ] Esc fecha diálogo/folha de cima. Arquivos no PC: `showSaveFilePicker` quando existir, senão download; PDF com opção "Abrir para imprimir". Botão "Instalar como programa" (beforeinstallprompt).
- [ ] QA: cenários em 1366×768 e o fluxo completo no PC; Início sem "R$".

### Task 4: Publicar
- [ ] VERSION `oficina-v2`, push, conferir site.
