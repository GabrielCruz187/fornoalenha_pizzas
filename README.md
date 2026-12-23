# Forno a Lenha — Painel de Pedidos

Protótipo de painel interno para lançamento rápido de pedidos delivery, com
impressão automática de comanda térmica. Frontend puro (React + Vite +
TypeScript + Tailwind), sem backend — todos os dados ficam em `localStorage`
do navegador.

## Rodando localmente

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`.

## Páginas

- **Novo Pedido** — lançamento rápido: itens do cardápio, cliente, entrega,
  pagamento e observações. Ao confirmar, abre a **prévia do ticket da cozinha**
  e, só então, o diálogo de impressão (formatado para impressora térmica de
  80mm). Também aceita:
  - pedido **agendado** (entra na fila da cozinha 40 min antes do horário);
  - pedido **fiado** (a receber);
  - **cliente conhecido** pelo telefone: preenche nome e endereço, mostra o
    ticket médio e oferece "Repetir último pedido" com os preços de hoje;
  - **anotações fixas** por cliente ("sem cebola", "portão azul");
  - taxa de entrega por **bairro**;
  - edição de pedido já lançado (o ticket sai marcado "PEDIDO ALTERADO").
- **Cozinha** — quadro A fazer / Preparando / Prontos, com tempo de espera,
  destaque para atrasados e lista de pedidos agendados.
- **Entregas** — cadastro de entregadores, atribuição por pedido, taxas do
  dia por entregador e impressão da folha de rota.
- **Pedidos** — histórico com filtro por status e período, busca, reimpressão,
  WhatsApp pronto para o cliente, edição e cancelamento.
- **Cardápio** — itens (preço fixo, pizza por tamanho ou variações), tabela
  de preços das pizzas, itens **esgotados** e taxas por bairro.
- **Dashboard** — pedidos, faturamento, ticket médio, formas de pagamento,
  produtos mais pedidos e mapa de calor de horários de pico.
- **Fechamento de Caixa** — recebimentos do dia por forma de pagamento,
  fiados a receber (com baixa), troco inicial, sangrias e conferência do
  dinheiro da gaveta, com impressão em A4.

## Atalhos de teclado

`Alt+1…7` navega entre as páginas, `/` busca no cardápio, `Enter` na busca
adiciona o primeiro resultado, `Ctrl+Enter` confirma o pedido ou imprime na
prévia, e `?` mostra a lista completa.

## Sobre a impressão automática

Sem um backend ou serviço local rodando na máquina da cozinha, o navegador
não consegue mandar direto pra impressora sem *algum* tipo de confirmação.
Este protótipo abre o diálogo de impressão do navegador automaticamente,
já pronto — falta só clicar em "Imprimir" (ou apertar Enter).

Se no futuro a máquina do balcão rodar Chrome em modo kiosk com a flag
`--kiosk-printing`, a impressão passa a sair direto, sem diálogo nenhum,
sem precisar mudar nada no código.

## Persistência

Os dados (pedidos, cardápio, contador de numeração) ficam salvos no
`localStorage` do navegador daquele computador. Limpar os dados do site ou
trocar de navegador/máquina apaga o histórico — não há sincronização entre
dispositivos neste protótipo.
