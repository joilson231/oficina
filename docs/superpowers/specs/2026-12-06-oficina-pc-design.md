# Bero Náuticos — versão para PC (design curto)

## Por quê
O pai do dono achou arriscado deixar o sistema só no celular. O sistema vai rodar num PC **dentro da oficina**, com a tela que pode ficar ligada à vista dos clientes. Nada de dinheiro pode aparecer na tela inicial.

## O que muda (aprovado em 2026-12-06)
- **Mesmo app, mesmo link**, com layout próprio para tela grande (≥ 900 px): menu lateral no lugar das abas de baixo, conteúdo largo, ficha da OS em duas colunas, telas por cima viram painel lateral, diálogos centralizados, tecla Esc fecha. Instalável pelo Edge/Chrome como programa. Celular continua funcionando (dados separados).
- **Início:** só uma logo bonita da oficina e, bem discreto, as peças a comprar. Sem valores, sem nomes de clientes.
- **Nova aba Financeiro:** faturado no mês, a receber, mão de obra, lucro e custo das peças (relatório do mês com navegação) e "Quem está devendo".
- **Aba Serviços:** ganha no topo as entregas prometidas (atrasadas / próximas).
- **Backup e PDF no PC:** salvar arquivo escolhendo a pasta (ex.: pasta do Google Drive) quando o navegador permitir; senão, baixar. PDF pode ser aberto para imprimir.

## Abordagens
1. **Layout responsivo no mesmo app — escolhida.** Um código só, tudo que já foi testado continua valendo.
2. Programa separado só para PC — rejeitada: duplicaria o código sem ganho.

## Decisões do construtor
- Aviso de backup atrasado fica no Início, pequeno e discreto (não é dado sensível; protege contra perda de dados, que é a preocupação do pai).
- Botão "Novo serviço" sai do Início (tela de vitrine); continua em Serviços.
- "Primeiros passos" sai do Início; as abas vazias já orientam.
- Botão "Instalar como programa" aparece em Mais quando o navegador oferecer.
