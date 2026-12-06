# Bero Náuticos — sistema da oficina

App web para o iPhone (instalado pelo Safari na Tela de Início). Funciona sem internet e guarda os dados só no aparelho.

- **Testes das regras:** `npm test`
- **Rodar no PC:** `node scripts/serve.mjs` e abrir http://localhost:8080 (`?demo` carrega dados de exemplo)
- **Teste visual no tamanho do iPhone 8:** com o servidor rodando, `node scripts/qa.mjs <pasta-das-fotos>`
- **Publicar uma versão nova:** troque `VERSION` em `sw.js` (ex.: `oficina-v2`) antes de enviar, senão o iPhone continua com a versão antiga guardada.

`oficina.html` é a versão antiga, mantida só como referência.
