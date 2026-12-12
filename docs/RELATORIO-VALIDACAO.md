# Relatório: RevendaPRO — validação e simulação

Data: 12/12/2026 · Tudo abaixo foi medido hoje, no aparelho, não é estimativa de blog.

---

## 1. A ideia em uma frase

Vender um **painel de gestão para loja de celular** (estoque com IMEI, lucro por aparelho, fiado com cobrança no WhatsApp e gerador de anúncio) como **assinatura de R$ 29,90/mês com 7 dias grátis**, cobrada automaticamente pelo Mercado Pago (Plano de assinatura). Detalhes do modelo em `PLANO-ASSINATURA.md`.

Por que essa: é a única em que **eu faço 100% do trabalho** — produto, página, textos, suporte — e você só precisa de uma conta de vendedor para receber. Não depende de estoque, de fornecedor, de entrega, nem de sorte.

---

## 2. Demanda: três fontes independentes

### 2.1 Google Play — apps de controle de estoque/vendas (medido hoje)

| App | Instalações | Avaliações | Nota | Compra no app |
|---|---|---|---|---|
| Controle de Vendas Venda Fácil | 100 mil+ | 23.048 | 4,8 | R$ 5,99 – 230,00 |
| Estoque Fácil 2.0 | 100 mil+ | 9.743 | 4,7 | R$ 0,99 – 179,00 |
| Controle de vendas simples | 50 mil+ | 419 | 4,5 | R$ 7,49 – 21,99 |
| Kontro | 50 mil+ | 344 | 4,8 | R$ 49,90 – 589,99 |
| Revendi (estoque/vendas) | 10 mil+ | 202 | 4,6 | R$ 34,99 – 249,99 |
| Controle de vendas e estoque | 10 mil+ | 298 | 4,6 | R$ 9,99 – 49,90 |
| Controle de Vendas | 10 mil+ | 229 | 4,2 | R$ 7,99 – 69,99 |
| Controle de Estoque e Vendas (My Loja) | 10 mil+ | 581 | 4,8 | R$ 19,99 – 149,99 |
| Controle de Estoque Fácil | 10 mil+ | 770 | 4,8 | R$ 9,99 – 99,99 |
| Balcão: Controle de Estoque | 10+ | — | 4,5 | R$ 24,90 – 149,90 |

**Leitura:** ~340 mil instalações só nos 10 primeiros. Todos cobram por dentro do app, com teto entre R$ 150 e R$ 589. Ninguém baixa um app desses se não tiver loja. O último da lista (Balcão) tem **10 instalações e já cobra R$ 24,90** — ou seja, dá para entrar no mercado cobrando.

### 2.2 YouTube — tamanho do interesse (visualizações reais)

| Vídeo | Views |
|---|---|
| "Planilha de Controle de Estoque no Excel" | 799.374 |
| "O MELHOR SISTEMA GRATUITO PRA SUA LOJA EM 2025" | 352.055 |
| "APLICATIVO de VENDAS Gratuito – controle de vendas e estoque" | 317.286 |
| "Planilha de Vendas e Lucros no Excel – margem individual" | 232.807 |
| "Planilha de Vendas Diárias Gratuita" (short) | 228 mil |

**Leitura:** existe um público gigante procurando exatamente isso no YouTube, de graça, com planilha. É o mesmo público que compra um painel pronto por R$ 47.

### 2.3 Concorrentes pagos do nicho "loja de celular"

- **OkCells** — ERP para loja de celular com controle por IMEI e IA ("IAlice"), "preços escalonados".
- **Controle 360** — R$ 40,00/mês, plano único (R$ 480/ano).
- **MercadoPhone**, **CellMaster**, **ordemfy** — sistemas específicos para loja de celular/assistência.

**Leitura:** o mercado paga **mensalidade de R$ 40** por um sistema (Controle 360). Cobrar R$ 29,90/mês coloca o RevendaPRO **abaixo do concorrente direto** e mantém a comparação fácil: "menos da metade do outro sistema, e com os dados no seu aparelho". Assinatura também é o que o público já entende — todos os apps que ele viu na Play Store cobram por mês.

### 2.4 O que os clientes reclamam (avaliações reais do Venda Fácil)

- "senti falta da foto dos itens na lista de produtos"
- "peca no suporte ao cliente… mandei uma [mensagem]"
- "só seria melhor se pudesse somar tudo no app mesmo"

**Leitura:** o ponto fraco dos líderes é justamente o que o RevendaPRO faz melhor: painel que soma tudo, sem enrolação e sem depender de suporte.

---

## 3. O produto (construído e testado hoje)

Arquivo único `revenda-pro.html` (44 KB), sem instalação, sem conta, sem servidor:

- **Painel**: lucro do mês, receita, ticket, margem média, estoque a custo, lucro potencial, gráfico de 6 meses.
- **Estoque**: entrada com IMEI, custo, preço, fornecedor; alerta de 30/60 dias parado; busca.
- **Venda**: preço real, data, forma de pagamento, cliente; lucro calculado na hora; bloqueia venda abaixo do custo (com confirmação).
- **Fiado**: saldo por cliente + mensagem de cobrança pronta para WhatsApp.
- **Anúncio**: texto de venda gerado por aparelho, com preço, garantia e nome da loja.
- **Backup**: exportação CSV e JSON, restauração.
- **Demonstração**: carrega uma loja com 3 meses de movimento para o cliente ver funcionando.

### Testes executados

| Teste | Resultado |
|---|---|
| 14 testes de cálculo (margem, lucro, mês, fiado, CSV, validação) | **14/14 passaram** |
| Teste de interface em DOM real (jsdom): navegação, busca, formulário, validação, persistência | **passou** |
| Teste no aparelho (Firefox Android, servido por HTTP local) | **abriu, calculou e salvou** |
| Venda registrada no aparelho | lucro do mês foi de R$ 2.764 → **R$ 3.774** (+R$ 1.010), estoque 7 → 6, alerta de parados 4 → 3 |

Bug encontrado e corrigido no caminho: o `<dialog>` nativo do HTML deixa a tela em branco no Firefox Android. Troquei por camada própria (div) e validei de novo no aparelho.

---

## 4. Simulação do negócio

### 4.1 Quanto sobra por mensalidade

- Preço: **R$ 29,90/mês** (plano Loja)
- Mercado Pago: **4,49%** no crédito "na hora" (3,99% em 30 dias), sem taxa fixa
- **Líquido por mês: R$ 28,56**
- Cancelamento simulado: 8%/mês → cliente médio fica **12,5 meses** → **LTV R$ 357**
- Planos Pro (R$ 99,90) e Anual (R$ 297) em `PLANO-ASSINATURA.md`

### 4.2 Cenários de assinatura (simulação, 12 meses)

Hipóteses: 3% das visitas começam o teste, 40% dos testes viram pagantes, 8% cancelam/mês.

| Cenário | Visitas/mês | Novos/mês | Assinantes em 12m | MRR em 12m | Lucro (menos internet) |
|---|---|---|---|---|---|
| Conservador | 800 | 9,6 | 76 | R$ 2.167 | R$ 2.067 |
| Realista | 3.000 | 36 | 285 | R$ 8.126 | R$ 8.026 |
| Bom | 8.000 | 96 | 759 | R$ 21.669 | R$ 21.569 |
| Viral | 25.000 | 300 | 2.371 | R$ 67.717 | R$ 67.617 |

**Custo fixo: R$ 100** (internet do mês) + ~12 min de suporte por cliente. Break-even: **4 assinantes**.
Comparação com a venda única de R$ 47 (líquido R$ 40,28): em 12 meses, um único assinante que fica rende **R$ 342,72** — 8,5x mais. O risco da assinatura é o cancelamento; o número para acompanhar todo mês é a retenção, não a visita.

### 4.3 Simulação da loja do cliente (o que ele vê no painel)

Loja simulada com 6 meses, 82 aparelhos comprados:

- 68 vendidos, 14 em estoque (R$ 20.590 a custo)
- Receita R$ 138.948 · **lucro R$ 26.988 (19,4%)**
- 13,6 vendas/mês · lucro médio **R$ 397 por aparelho**
- Fiado em aberto R$ 5.408 · 10 aparelhos parados há 30+ dias

**Argumento de venda que sai daí:** com lucro médio de R$ 397 por aparelho, **uma** venda com desconto errado (15%) custa R$ 60 — mais que o painel. O produto se paga na primeira venda que ele ajuda a precificar direito.

---

## 5. Riscos (honestos)

1. **Distribuição é o gargalo, não o produto.** Sem conteúdo e sem grupos, ninguém acha. Por isso o kit de anúncios já está pronto (5 posts, 2 roteiros de vídeo, DM e respostas de suporte).
2. **Produto digital é copiável.** A licença por código segura o cliente honesto, não o pirata. A defesa real é suporte + atualizações + relação no WhatsApp.
3. **Cobrança recorrente no Brasil é no cartão.** Pix não funciona em assinatura; para quem só tem Pix, o caminho é plano trimestral/anual pago à mão.
4. **Mercado Pago exige identidade verificada** para criar planos, e pode reter o dinheiro nos primeiros dias (antifraude).
5. **Primeiras vendas são manuais.** As 10 primeiras vêm de conversa em grupo de lojistas, não de anúncio.

---

## 6. O que já está pronto

```
revendapro/
  revendapro.html          ← o produto (63 KB, testado, com licença/assinatura)
  core.js                  ← cálculos (14 testes)
  lic.js                   ← licença HMAC-SHA256 (12 testes)
  tools/emitir.js          ← gerar/renovar códigos de cliente
  tools/mensal.js          ← rotina do mês: MRR, cobrança, e-mail
  tests/                   ← 14 + 12 + 11 + interface = todos verdes
  sim.js                   ← simulação da loja do cliente
  sim-assinatura.js        ← MRR, LTV, churn, break-even
  PLANO-ASSINATURA.md      ← o modelo, o passo a passo do MP e o e-mail mensal
  GUIA-RAPIDO.md           ← guia do comprador (vai junto no produto)
  vendas/pagina-vendas.html← página de vendas da assinatura
  vendas/ANUNCIOS.md       ← 8 peças de divulgação + respostas de suporte
```

Cópias em `Downloads/Buddy/`: `revenda-pro.html`, `REVENDAPRO_RELATORIO.md`, `REVENDAPRO_GUIA.md`, `REVENDAPRO_ANUNCIOS.md`, `REVENDAPRO_PAGINA.html`.

---

## 7. Próximo passo (o único que depende de você)

1. Criar os 3 planos no **Mercado Pago** (Planos de assinatura, ~10 min) e me mandar só os links — passo a passo em `PLANO-ASSINATURA.md`, seção 4.
2. Testar com o seu cartão: assinar o plano Loja, eu gero a chave, você ativa no celular e cancela a assinatura de teste depois.
3. Publicar a página de vendas e mandar os primeiros posts nos grupos. Eu escrevo, você envia.
