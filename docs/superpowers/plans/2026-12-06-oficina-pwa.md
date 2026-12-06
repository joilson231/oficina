# Bero Náuticos PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar o `oficina.html` num app web instalável no iPhone (PWA) com painel, clientes/motores, OS com etapas, fotos, pagamentos, margem/lucro, lista de compras, relatório, PDF/WhatsApp e backup.

**Architecture:** Site estático em módulos ES sem build. Regras de negócio puras em `js/core/` (testadas com `node --test`), persistência em `js/data/db.js` (IndexedDB: um registro com o estado JSON + store de fotos), telas em `js/ui/`. Service worker cache-first para funcionar offline.

**Tech Stack:** HTML/CSS/JS puros, IndexedDB, Service Worker, Web Share API, canvas → PDF próprio. Testes: `node --test` (Node 26). QA visual: Edge headless em 375×667.

**Spec:** `docs/superpowers/specs/2026-12-06-oficina-pwa-design.md`

## Global Constraints
- iPhone 8 / iOS 16.7 Safari standalone; layout desenhado para 375×667; alvos de toque ≥ 44 px; `env(safe-area-inset-*)`.
- Sem dependências externas, sem rede em tempo de execução (tudo em cache).
- Sem desconto em lugar nenhum. Sem lembrete de revisão.
- Custo e lucro nunca aparecem no PDF nem no texto do WhatsApp.
- Textos da interface em português do Brasil; dinheiro em `R$ 1.234,56`.
- Cores: marinho `#14284b`, marinho escuro `#0e1d38`, creme `#f5eedc`; logo atual do `oficina.html`.
- `oficina.html` não é alterado.

## Review Focus
- App recarregado pelo iOS no meio de uma OS (trocou pro WhatsApp/câmera) → nada perdido: toda alteração grava na hora. Teste: `sincronizarEstoque` é idempotente (chamar 2× não baixa 2×).
- Mudar etapa Em andamento → Orçamento → Em andamento → estoque volta e sai de novo uma vez só, com histórico. Teste em `os.test.js`.
- Peça excluída do estoque que ainda está numa OS → OS continua abrindo, totais corretos, devolução ignorada sem erro. Teste em `os.test.js`.
- Preços com centavos (0,1 + 0,2; 3 × 19,90) → totais exatos. Teste em `os.test.js` (`totais`).
- Backup de outra coisa/corrompido → recusado sem apagar dados atuais. Teste em `backup.test.js`.

---

### Task 1: Núcleo de regras (core) com testes

**Files:**
- Create: `package.json` (`{"type":"module","scripts":{"test":"node --test tests/"}}`), `.gitignore`
- Create: `js/core/format.js`, `js/core/pecas.js`, `js/core/os.js`, `js/core/relatorio.js`, `js/core/texto.js`, `js/core/backup.js`
- Test: `tests/pecas.test.js`, `tests/os.test.js`, `tests/relatorio.test.js`, `tests/texto.test.js`, `tests/backup.test.js`

**Interfaces (Produces):**
- Modelo do estado `db`:
  `{versao:2, config:{oficina:{nome,telefone,endereco,cnpj,garantia}, margemPadrao:40, proxOS:1, ultimoBackup:null|ISO}, clientes:[{id,nome,telefone,obs}], motores:[{id,clienteId,embarcacao,marca,modelo,hp,serie,ano,horas,obs}], pecas:[{id,nome,cat,qtd,custo,preco,margem,fornecedor,amarelo|null,vermelho}], mao:[{id,nome,preco}], servicos:[OS], hist:[{data:ISO,peca,delta,motivo}]}`
  OS: `{id,num,clienteId,motorId,status,abertura:ISO,prevista:'YYYY-MM-DD'|'',entrada,feito,itens:[{tipo:'mao'|'estoque'|'avulsa',nome,qtd,preco,custo,pid?}],baixas:{[pid]:qtd},fotos:[fotoId],pagamentos:[{id,data:ISO,valor,forma:'pix'|'dinheiro'|'cartao'}],entregue:ISO|null}`
- `format.js`: `brl(n)->string`, `dataBR(iso)->'dd/mm/aaaa'`, `uid()->string [a-z0-9]`, `centavos(n)->int`, `novoDb()->db`
- `pecas.js`: `vendaPorMargem(custo,margem)->number` (2 casas), `margemPorVenda(custo,venda)->number|null` (1 casa; null se custo 0), `lucroUnit(p)`, `nivel(p)->0|1|2`, `qtdSugerida(p)->int`, `listaCompras(pecas)->[{fornecedor,itens:[{peca,qtd}]}]`
- `os.js`: `STATUS` (array `{id,nome}` na ordem orcamento, aprovado, andamento, aguardando, pronto, entregue), `consome(status)->bool`, `totais(os)->{mao,pecas,custo,lucro,total}`, `pago(os)`, `saldo(os)`, `situacao(os)->'pago'|'parcial'|'aberto'`, `sincronizarEstoque(db,os,{motivo})->{ok:true}|{ok:false,erro:string}`, `liberarEstoque(db,os,motivo)`, `proximoNumero(db)->int` (incrementa `config.proxOS`)
- `relatorio.js`: `relatorioMes(db,ano,mes)->{mao,pecas,custo,lucro,total,recebido,aReceber,lista:[OS]}`, `painel(db,agora)->{faturadoMes,aReceber,porStatus:{[id]:n},acabando:n,backupAtrasado:bool}`
- `texto.js`: `textoOS(db,os)->string`, `linkWhats(telefone,texto)->url`, `textoCompras(lista,oficinaNome)->string`
- `backup.js`: `validarBackup(obj)->bool`, `montarBackup(db,fotos:{[id]:dataURL})->obj`

- [ ] **Step 1: Escrever os testes**
  - `vendaPorMargem(10,40)===14`; `margemPorVenda(10,14)===40`; `margemPorVenda(0,5)===null`.
  - `nivel({qtd:2,vermelho:2,amarelo:5})===2`, `qtd:4 → 1`, `qtd:9 → 0`, `amarelo:null, qtd:3, vermelho:2 → 0`.
  - `listaCompras` só inclui nível ≥1, agrupa por fornecedor (vazio → "Sem fornecedor"); `qtdSugerida({qtd:1,vermelho:2,amarelo:5})===9` (alvo = 2×(amarelo ?? vermelho+1), menos qtd, mínimo 1).
  - `totais` de OS com mão 150, estoque 3×19,90 (custo 12), avulsa 0,1+0,2 (custo 0) → `{mao:150,pecas:59.7+0.3,custo:36,lucro:24,total:210}` exatos (via centavos).
  - `sincronizarEstoque`: em `orcamento` não baixa; muda p/ `andamento` → baixa 3 e grava `hist` com delta −3; chamar de novo não muda; voltar p/ `orcamento` devolve +3; estoque insuficiente fora do orçamento → `{ok:false}` e nada muda; peça excluída → ignora sem erro.
  - `situacao`: sem pagamento `aberto`, parcial `parcial`, igual ao total `pago`.
  - `relatorioMes` usa `entregue` para valores e `pagamentos[].data` para `recebido`; `aReceber` = soma de saldos de OS entregues.
  - `textoOS` contém nome do cliente, itens e total; NÃO contém o custo (ex. string "12,00" de custo não aparece quando o preço é diferente).
  - `validarBackup` recusa `{}`, `null`, objeto sem `servicos`, ids fora de `[a-z0-9]`; aceita `montarBackup(novoDb(),{})`.
- [ ] **Step 2:** `npm test` → falha (módulos inexistentes).
- [ ] **Step 3:** Implementar os módulos com as assinaturas acima. Dinheiro sempre somado em centavos inteiros.
- [ ] **Step 4:** `npm test` → todos passam.

### Task 2: Persistência e casca do app (PWA)

**Files:**
- Create: `js/data/db.js`, `index.html`, `css/app.css`, `js/app.js`, `js/ui/dom.js`, `manifest.webmanifest`, `sw.js`, `scripts/serve.mjs`, `scripts/icons.mjs`, `icons/icon-180.png`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/logo.svg`

**Interfaces:**
- `db.js`: `carregar()->Promise<db>`, `salvar(db)->Promise` (grava `estado`), `salvarFoto(blob)->Promise<id>`, `lerFoto(id)->Promise<Blob|null>`, `apagarFoto(id)`, `todasFotos()->Promise<{[id]:Blob}>`, `substituirTudo(db,fotos)`; `navigator.storage.persist()` na abertura.
- `dom.js`: `h(html)`, `esc(v)`, `$`, `toast(msg)`, `confirmar(msg)->Promise<bool>`, `folha(titulo, conteudo)` (tela sobreposta com "‹ Voltar"), `compartilharArquivo(file, titulo)` (Web Share com arquivos; senão download).
- `app.js`: `estado` global, `persistir()` (salva e re-renderiza), roteamento por abas `inicio|servicos|estoque|clientes|mais` via hash, registra o SW.
- Ícones gerados renderizando `icons/logo.svg` com Edge headless (`--screenshot`).

- [ ] **Step 1:** Servir com `node scripts/serve.mjs 8080` e abrir em Edge headless 375×667 → casca com cabeçalho, abas embaixo, sem erros no console.
- [ ] **Step 2:** Verificar `manifest` (display standalone, ícones), `apple-touch-icon`, `apple-mobile-web-app-capable`, `theme-color`; SW com `VERSION='oficina-v1'` e lista de arquivos completa (conferir com script que cada arquivo listado existe).

### Task 3: Telas — Estoque, Clientes, Serviços (OS), Início, Mais

**Files:**
- Create: `js/ui/estoque.js`, `js/ui/clientes.js`, `js/ui/servicos.js`, `js/ui/os.js`, `js/ui/inicio.js`, `js/ui/mais.js`, `js/ui/documento.js`, `js/core/pdf.js`
- Test: `tests/pdf.test.js`

**Interfaces:**
- Cada tela: `render(el, estado, app)`.
- `pdf.js`: `pdfDeJpegs(paginas:[{jpeg:Uint8Array,largura,altura}])->Uint8Array` (A4 595×842 pt, uma imagem por página, DCTDecode).
- `documento.js`: `gerarPDF(db,os)->Promise<File>` desenha A4 em canvas (logo, dados da oficina, cliente, motor, itens, total, pagamentos, garantia) e usa `pdfDeJpegs`.

- [ ] **Step 1:** Teste `pdf.test.js`: saída começa com `%PDF-1.4`, termina com `%%EOF`, contém `/Count 2` para duas páginas e a `xref` aponta para offsets corretos (ler offset do objeto 1 e conferir `1 0 obj`).
- [ ] **Step 2:** Implementar `pdf.js`; `npm test` passa.
- [ ] **Step 3:** Implementar as telas conforme a spec (itens 1–13). OS grava a cada alteração e chama `sincronizarEstoque`; ao mudar para `entregue` grava `entregue`; fotos comprimidas a 1280 px JPEG 0,7.
- [ ] **Step 4:** QA visual: screenshots em Edge headless 375×667 de cada aba e da OS com dados de exemplo (semente só em `?demo`), sem overflow horizontal (checar `document.documentElement.scrollWidth<=375`).

### Task 4: Publicação

- [ ] **Step 1:** `git init`, commit, criar repo público `joilson231/oficina` com `gh`, ativar GitHub Pages (main, raiz) — só após confirmação do dono.
- [ ] **Step 2:** Abrir a URL publicada e conferir que carrega.
