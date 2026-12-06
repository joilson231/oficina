# Bero Náuticos — sistema da oficina como app no iPhone (design)

## Por quê
A oficina de motores náuticos não tem PC; o dono usa só o iPhone 8 (iOS 16.7) e hoje guarda tudo de cabeça.
Ele quer um sistema com cara profissional, que lembre as coisas por ele e abra como um app (ícone na Tela de Início),
no mesmo modelo do app Rastro (site no GitHub Pages instalado pelo Safari).

## Metas
- Abrir como app pelo ícone, em tela cheia, funcionando sem internet.
- Visual profissional, feito para o dedo (cartões, botões grandes, abas embaixo), mantendo azul-marinho/creme e a logo.
- Painel que mostra o que precisa de atenção: serviços por etapa, quem deve, peças acabando, faturado no mês.
- Separar o dinheiro em: mão de obra, custo das peças (repor estoque) e lucro das peças.

## Não-metas / proibido
- **Sem desconto** (removido a pedido do dono).
- **Sem lembrete de revisão** (recusado).
- Sem login, sem servidor, sem sincronizar entre aparelhos (um usuário, um celular).
- Cliente nunca vê custo nem lucro (PDF e WhatsApp mostram só preço de venda).

## Restrições
- iPhone 8 / iOS 16.7, Safari, app web instalado (standalone). Tela 375×667.
- Dados só no aparelho (IndexedDB). Código público no GitHub (repo `oficina` na conta joilson231), dados nunca.
- Sem build e sem dependências: HTML, CSS e JS puros (módulos ES).

## Abordagens consideradas
1. **App web instalável (PWA) no GitHub Pages — escolhida.** Grátis, sem manutenção, offline, ícone na tela; o dono já conhece pelo Rastro.
2. Arquivo HTML aberto no iPhone — rejeitada: no iOS abrir arquivo local é ruim e os dados se perdem facilmente.
3. Site com banco na nuvem — rejeitada: um usuário só, não precisa sincronizar; acrescentaria login e custo.

## O que o app faz
Abas embaixo: **Início · Serviços · Estoque · Clientes · Mais**.

1. **Início (painel):** faturado no mês, a receber, contagem por etapa (em andamento, aguardando peça, pronto p/ entregar), peças acabando, aviso de backup atrasado (>7 dias ou nunca, com dados). Cada linha leva à lista filtrada.
2. **Clientes e motores:** cliente (nome, telefone/WhatsApp, observações) com vários motores (embarcação, marca, modelo, HP, nº de série, ano, horas, obs). Tela do cliente mostra motores e histórico de serviços; botão WhatsApp.
3. **Ordem de serviço (OS) numerada** (#0001…) com etapas: Orçamento → Aprovado → Em andamento → Aguardando peça → Pronto → Entregue. Campos: cliente, motor, data prometida, "o que veio junto / como chegou", o que foi feito, itens, fotos, pagamentos. Salva sozinha a cada alteração (no iPhone o app pode ser recarregado ao trocar para o WhatsApp).
4. **Itens da OS:** mão de obra (da tabela), peça do estoque, peça avulsa (com custo). Quantidade e preço editáveis.
5. **Estoque e a OS:** peças do estoque só saem do estoque quando a OS sai de "Orçamento"; voltar para Orçamento ou excluir a OS (não entregue) devolve. Tudo vai para o histórico. Sem estoque suficiente fora do Orçamento → bloqueia com aviso.
6. **Fotos** pela câmera/galeria, reduzidas (lado maior 1280 px, JPEG) e guardadas na OS.
7. **Pagamentos:** vários por OS (data, valor, Pix/dinheiro/cartão). Situação: pago / parcial / em aberto. Lista "A receber" = OS entregues com saldo.
8. **Orçamento/OS para o cliente:** texto pronto para WhatsApp e PDF com logo e dados da oficina, compartilhado pela tela de compartilhar do iPhone.
9. **Estoque:** nome, categoria, quantidade, custo, margem % (sobre o custo), preço de venda, fornecedor, alertas amarelo/vermelho. Custo+margem calculam a venda; mudar a venda recalcula a margem. Lucro por peça visível. Botões +/−, histórico.
10. **Lista de compras:** peças em alerta agrupadas por fornecedor, quantidade sugerida editável, enviar por WhatsApp/compartilhar.
11. **Relatório do mês** (OS entregues no mês): mão de obra, peças vendidas, custo das peças, lucro das peças, total; recebido no mês (pelos pagamentos); a receber.
12. **Mais:** relatório, lista de compras, tabela de mão de obra, histórico do estoque, backup, dados da oficina (nome, telefone, endereço, CNPJ opcional, texto de garantia para o PDF) e margem padrão.
13. **Backup:** gera um arquivo .json (com fotos) e abre a tela de compartilhar para o dono salvar no Drive; restaurar a partir do arquivo. Registra a data do último backup.

## Decisões do construtor (calls)
- Margem = markup sobre o custo: venda = custo × (1 + margem/100). Padrão 40%, ajustável.
- Mês do relatório = data de entrega da OS; "recebido" = data do pagamento.
- PDF gerado no próprio app (desenho em canvas embutido num PDF simples), sem biblioteca externa.
- Não migra o formato antigo do `oficina.html` (nunca foi usado); o arquivo antigo fica intocado.
- Ícone gerado a partir da logo atual.
- Atualizações: trocar VERSION no `sw.js` a cada publicação.
