# RevendaPRO — plano de assinatura (como cobrar todo mês)

Atualizado em 12/12/2026. Este documento substitui a ideia de vender o painel uma vez por R$ 47.

---

## 1. A decisão, em uma frase

O RevendaPRO passa a ser **R$ 29,90 por mês**, com **7 dias grátis**, cobrado automaticamente pelo **Mercado Pago** (Plano de assinatura). O cliente cancela quando quiser na conta dele, e o painel nunca apaga os dados dele.

Por que não mais R$ 47 uma vez:

| | R$ 47 uma vez (Kiwify) | R$ 29,90/mês (Mercado Pago) |
|---|---|---|
| Você recebe por cliente | R$ 40,28 uma vez (8,99% + R$ 2,49) | R$ 28,56 por mês |
| Cliente fica 3 meses | R$ 40,28 | R$ 85,68 |
| Cliente fica 12 meses | R$ 40,28 | R$ 342,72 |
| Precisa vender de novo todo mês | sim, do zero | não: a receita continua |
| 20 clientes valem | R$ 805,60 (uma vez) | R$ 571,20 **por mês** |
| Custo de manter | zero | internet + ~12 min de suporte por cliente |

Com 8% de cancelamento ao mês, o cliente médio fica **12,5 meses** e vale **R$ 357** para você. É 8,8x o que a venda única rendia. A conta está em `sim-assinatura.js` e roda com `node sim-assinatura.js`.

---

## 2. Preço e planos

Três planos, o do meio é o que a maioria escolhe. O "Plano 100" que você citou é o **Pro**, arredondado para R$ 99,90 (preço de mercado: acima do Controle 360, que cobra R$ 40/mês, e longe de OkCells, que é enterprise).

| Plano | Preço | Para quem | O que inclui |
|---|---|---|---|
| **Loja** | **R$ 29,90/mês** | uma loja, um celular | painel completo, 7 dias grátis, atualizações, e-mail mensal, suporte por WhatsApp |
| **Pro — "Plano 100"** | **R$ 99,90/mês** | quem tem 2–3 lojas ou trabalha com sócio | tudo do Loja em até 3 aparelhos/lojas, backup guiado, suporte prioritário, relatório do mês em PDF |
| **Anual** | **R$ 297,00/ano** | cliente fiel que quer economizar | 10 meses pagos, 12 de acesso (equivale a R$ 24,75/mês) |

Regras que valem para os três:

- **7 dias grátis**, sem cartão antes do fim do teste (o Mercado Pago só cobra no 8º dia).
- **Sem fidelidade**: cancelou, não é cobrado de novo.
- **Vencido não apaga nada**: o painel vira modo leitura (vê tudo, exporta tudo, não cadastra).
- Preço de lançamento com **30 primeiros clientes** travado em R$ 29,90 "para sempre" — é o argumento para vender rápido no começo.

Por que R$ 29,90 e não R$ 19,90: o concorrente direto (Controle 360) cobra R$ 40/mês. R$ 29,90 fica claramente mais barato sem parecer produto fraco, e o break-even da sua internet (R$ 100) cai para **4 assinantes**.

Por que não R$ 100 no plano de entrada: em cidade média, R$ 100/mês é o que o lojista paga de internet. O primeiro plano tem que ser menor que uma conta pequena. Os R$ 100 entram no Pro, para quem já tem mais de uma loja.

---

## 3. Números da simulação (com hipóteses explícitas)

Hipóteses: 3% das visitas na página começam o teste, 40% dos testes viram assinantes, 8% cancelam por mês, taxa do Mercado Pago 4,49% (crédito "na hora"; 3,99% se receber em 30 dias).

| Visitas/mês | Testes | Novos/mês | Assinantes em 12 meses | MRR em 12 meses | Lucro (menos R$ 100 de internet) |
|---|---|---|---|---|---|
| 800 | 24 | 9,6 | 76 | R$ 2.167 | R$ 2.067 |
| 3.000 | 90 | 36 | 285 | R$ 8.126 | R$ 8.026 |
| 8.000 | 240 | 96 | 759 | R$ 21.669 | R$ 21.569 |
| 25.000 | 750 | 300 | 2.371 | R$ 67.717 | R$ 67.617 |

O que isso quer dizer de verdade:

- Com **800 visitas por mês** (um post bom por semana em grupo de lojistas + stories), em um ano são ~76 assinantes e R$ 2.167/mês. Não é "renda infinita": é uma conta de luz e um salário pequeno, mas é recorrente e cresce.
- O número que importa no começo não é visita, é **retenção**. Se o cancelamento for 15% ao mês em vez de 8%, o cliente médio cai para 6,7 meses e o LTV para R$ 191. Continua valendo mais que a venda única.
- Break-even da sua internet: **4 assinantes**. Break-even do tempo de suporte (12 min/cliente/mês a R$ 25/h = R$ 5): já está dentro dos R$ 28,56 líquidos.

Cenário ruim (taxa cheia de 6,99%): o Loja ainda rende R$ 27,81/mês. A margem aguenta.

---

## 4. Mercado Pago: o que VOCÊ faz (eu não posso entrar na sua conta)

O plano de assinatura é criado dentro da sua conta do Mercado Pago, sem programar nada. Leva ~10 minutos. **Você digita, você confirma.**

Pré-requisito: identidade verificada e aprovada na conta (Documento + selfie). Se ainda não estiver, o Mercado Pago pede nesse momento.

1. Abra o app do Mercado Pago → menu → **Planos de assinatura** (ou "Cobranças recorrentes").
2. Toque em **Criar plano**.
3. Preencha:
   - **Nome do plano:** `RevendaPRO — Loja`
   - **Valor:** `29,90`
   - **Frequência:** mensal
   - **Dia da cobrança:** `10` (ou o dia que preferir, de 1 a 28 — nunca 29, 30 ou 31)
   - **Teste grátis:** `7` dias
   - **Duração:** ilimitada (a opção "número de cobranças" existe, mas não use: no mensal o limite é 99)
   - **Site de retorno (redirect):** o link da sua página de obrigado, ex. `https://SEUSITE.com/obrigado` (ou o link do grupo de WhatsApp, se não tiver site)
4. Salve e **copie o link do plano** (algo como `https://mpago.la/xxxxxx`).
5. Repita para `RevendaPRO — Pro` (99,90) e `RevendaPRO — Anual` (297,00/ano).
6. Me mande só os **links** (não a senha, não o código). Eu coloco no app e na página de vendas.

O que o Mercado Pago faz sozinho, sem você:

- cobra no cartão (crédito ou saldo MP; **Pix não funciona** em cobrança recorrente),
- tenta de novo quando o cartão falha e avisa o cliente,
- deixa o cliente trocar o cartão ou cancelar na conta dele,
- te avisa por e-mail de cada pagamento.

Taxa: **4,49%** do valor, se você receber na hora; **3,99%** se receber em 30 dias. Em R$ 29,90 isso é R$ 1,34 — sobram **R$ 28,56** por cliente/mês.

Atenção: no plano de assinatura o cliente assina **antes** de receber o arquivo. O link do plano é o "checkout". Depois do primeiro pagamento, o Mercado Pago te avisa e você manda o arquivo + a chave (passo 5).

---

## 5. Como a licença funciona (já está dentro do app)

O app agora tem uma camada de plano, pronta e testada:

- **Ao abrir pela primeira vez:** 7 dias de teste, contados no próprio aparelho. Uma faixa azul no topo mostra "Teste grátis: X dia(s)" com o botão "Assinar".
- **Ao pagar:** você manda um **código** (ou um link com o código). O cliente abre **Mais → Meu plano → Já paguei: ativar licença**, cola o código e pronto. O código vale 30–35 dias.
- **Código do formato:** `RP1-8EQW-01F0-MV6D-X4S4-YFCG`. O cliente pode digitar tudo junto, minúsculo, com O no lugar de 0 — o app arruma. Código adulterado não passa.
- **5 dias antes de vencer:** faixa azul "Renova em X dias" com botão.
- **Venceu:** faixa vermelha, o painel fica em **modo leitura** (vê tudo, exporta, não cadastra nem vende). Nada é apagado.
- **Data do celular atrasada** (tentativa de burlar): o app bloqueia a edição e pede para ajustar a data.
- **Link com código:** `revendapro.html#k=RP1-...` ativa sozinho quando o cliente abre. É o que você manda no WhatsApp.

Suas ferramentas (rodam aqui no Linux, sem internet):

```bash
node tools/emitir.js novo --nome "Cell Prime" --plano loja --meses 1 --whats 5511999999999
node tools/emitir.js renovar --nome "Cell Prime" --meses 1
node tools/emitir.js renovar --todos --meses 1     # quem vence em até 5 dias
node tools/emitir.js listar
node tools/emitir.js mensagem --nome "Cell Prime"
node tools/mensal.js resumo      # assinantes, MRR, quem vence
node tools/mensal.js cobrar      # quem cobrar + mensagem pronta
node tools/mensal.js email       # e-mail do mês pronto para o Listmonk
```

Os clientes ficam em `dados/clientes.json` (nome, plano, WhatsApp, e-mail, validade, histórico de chaves).

**Limite honesto:** o segredo que assina os códigos vai dentro do arquivo. Quem abrir o código-fonte consegue gerar códigos. Isso não protege contra pirataria — protege contra o cliente que simplesmente "esqueceu" de renovar. Para esse público (loja pequena, relação por WhatsApp), é o suficiente e é melhor que DRM que quebra o app do cliente pagante.

---

## 6. Rotina do mês (30 minutos)

**Dia 1**
1. `node tools/mensal.js resumo` — vê ativos, vencendo, MRR.
2. `node tools/mensal.js cobrar` — lista de quem está para vencer, com mensagem pronta e link do WhatsApp.
3. Confere no app do Mercado Pago quem pagou (Assinaturas → status).
4. `node tools/emitir.js renovar --nome "..."` para cada pagamento confirmado. Manda o código no WhatsApp.
5. Roda `node tools/mensal.js email`, ajusta as 3 linhas de novidade e agenda no Listmonk para o dia 5.

**Dia 5** — e-mail mensal vai para a lista de assinantes (modelo abaixo).

**Dia 28** — confere quemcancelou no Mercado Pago, anota o motivo (uma linha), e vê se algum pedido de suporte virou melhoria. Se sim, entra no e-mail do mês seguinte.

**Toda semana** — 1 post em grupo de lojistas + 1 story. É o que alimenta o topo do funil; sem isso a tabela da seção 3 não acontece.

O que eu (assistente) faço nessa rotina: gero os códigos, escrevo o e-mail, monto os posts, atualizo o app, e te aviso no dia 1 e no dia 28. O que só você faz: entrar na sua conta do Mercado Pago, receber e conferir o dinheiro, e decidir preço/promoção.

---

## 7. E-mail mensal para os assinantes (Listmonk)

O Listmonk já está instalado nesta máquina em `http://127.0.0.1:9000`. Falta só o SMTP (sua senha de app do Gmail — você digita, eu não vejo).

Formato do e-mail: 5 blocos curtos, sempre na mesma ordem. Cliente de app pequeno não lê textão; lê "o que mudou" e "tem novidade pra mim".

1. **O que melhorou** — 1 a 3 melhorias reais do mês (com print).
2. **Quem está usando** — número de lojas (prova social) e o lembrete de que os dados ficam no aparelho.
3. **Dica do mês** — uma dica de venda/gestão que funciona sem o app (gera gratidão).
4. **O que vem aí** — o próximo passo, para o cliente sentir que a assinatura tem direção.
5. **Cobrança** — uma linha: "mensal no cartão pelo Mercado Pago, cancela quando quiser".

Calendário dos primeiros 12 e-mails (assunto + melhoria que precisa existir no app):

| Mês | Assunto | Precisa ter no app |
|---|---|---|
| 1 | "Seu painel está no ar — comece por aqui" | guia de 5 minutos, demo |
| 2 | "Agora o painel avisa o que está parado há 30 dias" | alerta de parados (já tem) |
| 3 | "Chegou o relatório do mês em PDF" | exportar PDF (a fazer) |
| 4 | "Backup automático: nunca mais perca uma venda" | backup com lembrete (a fazer) |
| 5 | "Quanto você deixou de lucrar este mês?" | comparativo meta × realizado (a fazer) |
| 6 | "Etiqueta de garantia pronta para imprimir" | gerador de etiqueta (a fazer) |
| 7 | "Duas lojas no mesmo painel (plano Pro)" | multi-loja (a fazer) |
| 8 | "O aparelho que mais dá lucro na sua loja" | ranking por modelo (já tem top modelos) |
| 9 | "Fiado: a mensagem que faz o cliente pagar" | modelos de cobrança (já tem) |
| 10 | "Seu estoque vale quanto?" | valor do estoque (já tem) |
| 11 | "Black Friday: 3 meses por R$ 59,90" | — (promoção) |
| 12 | "O ano da sua loja em números" | resumo anual (a fazer) |

Regra de ouro: **não prometa no e-mail o que o app ainda não faz.** O calendário acima é a lista de construção — cada e-mail é o anúncio de uma melhoria que já entrou.

Modelo pronto (o comando `node tools/mensal.js email` gera este texto e o HTML para colar no Listmonk):

```
Assunto: RevendaPRO — o que mudou em dezembro e o que vem aí

Oi, tudo bem?

Este é o resumo do mês do RevendaPRO, o e-mail que eu mando para todo mundo que usa o painel.

O QUE MELHOROU
- Agora dá para filtrar o estoque por "parados há 30 dias" e ver quanto cada aparelho encalhado já custou.

QUEM ESTÁ USANDO
N loja(s) usam o RevendaPRO hoje. Cada uma controla o próprio estoque no próprio celular — os dados não saem do aparelho de ninguém.

DICA DO MÊS
- Antes de comprar um aparelho, cadastre o custo e o preço que pretende vender. O painel mostra a margem e avisa se está abaixo da sua meta.

O QUE VEM AÍ
- Relatório do mês em PDF, para você mandar no grupo da loja.

COBRANÇA
- Sua assinatura é mensal e o Mercado Pago cobra automático no cartão. Para trocar o cartão ou cancelar, é na sua conta do Mercado Pago, em Assinaturas.

Responda este e-mail contando o que está faltando no painel. É assim que eu escolho o que construir.

Abraço,
(nome) — RevendaPRO
```

Passos para o Listmonk (quando você tiver o SMTP):

1. Listmonk → **Lists** → criar lista `assinantes-revendapro`.
2. **Subscribers** → importar CSV com `email,nome` (o `tools/mensal.js` não exporta ainda; eu gero o CSV a partir de `dados/clientes.json`).
3. **Campaigns** → nova campanha, colar o assunto e o HTML, escolher a lista, agendar para o dia 5 às 9h.
4. **Settings → SMTP**: host `smtp.gmail.com`, porta 587, seu e-mail, senha de app. Você digita.

Enquanto o SMTP não estiver pronto, o e-mail sai pelo seu Gmail normal (cópia oculta) — pior, mas funciona desde o primeiro cliente.

---

## 8. Checklist de lançamento (7 dias)

| Dia | O que | Quem |
|---|---|---|
| 1 | Criar os 3 planos no Mercado Pago e mandar os links | você |
| 1 | Colocar os links no app (`config.json`) e na página de vendas; rebuild | eu |
| 2 | Testar o fluxo inteiro: assinar o plano Loja com o seu cartão, receber, gerar chave, ativar no celular | você paga, eu gero e testo |
| 2 | Cancelar a assinatura de teste no Mercado Pago (não deixar cobrando) | você |
| 3 | Publicar a página de vendas (link na bio, grupos, status) | eu preparo, você publica |
| 3 | Mandar o primeiro post nos 3 grupos de lojistas | você |
| 4-7 | Responder interessado, mandar demo, fechar os 3 primeiros | nós dois |
| 7 | Primeiro e-mail mensal para os assinantes | eu escrevo, você envia |

Meta do primeiro mês: **3 assinantes** (R$ 85,68 líquidos, quase a internet). Meta do terceiro mês: **15 assinantes** (R$ 428/mês).

---

## 9. Riscos, em ordem de gravidade

1. **Ninguém quer mais um app de estoque.** O mercado já tem 10 apps no Google Play com 340 mil instalações. A diferença do RevendaPRO é ser um arquivo que abre sem instalar, off-line, com os dados no aparelho e sem cadastro. Se o cliente não entender isso em 10 segundos na página, não converte. Por isso o teste de 7 dias: ele vê o painel com o estoque dele antes de pagar.
2. **Cancelamento alto no 2º mês.** É o padrão de app de gestão: todo mundo testa, poucos usam. Antídoto: o e-mail do dia 5 com uma dica que faz o cliente abrir o app, e o alerta de aparelho parado (o painel avisa, ele volta).
3. **Cobrança no cartão é barreira no Brasil.** Pix não funciona em assinatura. Parte dos lojistas só tem Pix. Solução: plano trimestral/anual no Pix, feito à mão (você recebe, eu gero a chave de 90/365 dias).
4. **Mercado Pago pode reter o dinheiro** nos primeiros dias (análise antifraude). Não conte com o dinheiro no dia 1.
5. **A chave não impede pirataria.** Ver seção 5. Se um dia o produto escalar, o próximo passo é uma licença online (servidor), que custa hospedagem — hoje não vale.
6. **Você é o suporte.** 12 min/cliente/mês é a média; no começo é mais. O guia rápido e as respostas prontas (`vendas/ANUNCIOS.md`, seção 8) cortam metade.

---

## 10. O que falta construir (ordem de valor)

1. **Relatório do mês em PDF** (mês 3 do e-mail) — é o que o lojista manda para o sócio; aumenta percepção de valor.
2. **Backup com lembrete** — semanal, com um toque; resolve a maior reclamação dos concorrentes ("perdi tudo").
3. **Multi-loja no plano Pro** — justifica os R$ 99,90.
4. **Etiqueta de garantia** — barato de fazer, muito visível na loja física.
5. **Tela de "quanto deixei de lucrar"** — compara a margem real com a meta; é o número que dói.

Cada um desses é um e-mail mensal. O produto e o e-mail crescem juntos — é assim que a assinatura se sustenta.
