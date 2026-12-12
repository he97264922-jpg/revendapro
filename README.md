# RevendaPRO

RevendaPRO é um painel de gestão para revendedores de celulares (estoque por IMEI/modelo, custo, preço de venda, margem, lucro por mês, fiado com cobrança no WhatsApp, alerta de aparelhos parados e gerador de anúncios). Foi feito para abrir no navegador do celular (Firefox Android), funcionar off-line, sem instalar nada e sem servidor: o arquivo único carrega todos os dados no aparelho do cliente.

O produto virou uma **assinatura mensal** (R$ 29,90, com 7 dias grátis) cobrada pelo Mercado Pago. Os detalhes do modelo, do passo a passo da criação dos planos no Mercado Pago e do calendário do e-mail mensal estão em [docs/PLANO-ASSINATURA.md](docs/PLANO-ASSINATURA.md).

## Estrutura

```
.
├── .gitignore
├── README.md
├── requirements.txt
├── src/          # código fonte (cálculos, licença, simulações, ferramentas de emissão)
├── templates/    # arquivos HTML (template, build final e página de vendas)
├── docs/        # documentação (RELATORIO-VALIDACAO, GUIA-RAPIDO, PLANO-ASSINATURA, SEGURANCA, ANUNCIOS)
```

- `src/` — `core.js` (motor de cálculo), `lic.js` (licença HMAC-SHA256, segredo vindo de `.env`/build), `build.js` (gera `templates/revendapro.html` a partir do template), `sim.js` e `sim-assinatura.js` (simulações), `tests/` (testes), `tools/` (`emitir.js` gera/renova códigos de cliente; `mensal.js` rotina do mês: MRR, cobrança, e-mail).
- `templates/` — `index.template.html` (template da interface), `revendapro.html` (build final, 1 arquivo só), `vendas/pagina-vendas.html` (página de vendas da assinatura).
- `docs/` — `RELATORIO-VALIDACAO.md` (dossiê de validação), `GUIA-RAPIDO.md` (guia do comprador), `PLANO-ASSINATURA.md` (modelo da assinatura, passo a passo do Mercado Pago e calendário do e-mail mensal), `SEGURANCA.md` (varredura de segurança) e `ANUNCIOS.md`.

Arquivos excluídos de propósito: `.env` (segredo da licença), `.env.example`, `*.db`, `node_modules`, pastas `__pycache__`/venv.

## Como rodar

Requisitos: Node.js (o projeto é CommonJS, sem build).

```bash
# testes de cálculo, licença e interface (o teste de interface usa jsdom)
npm install jsdom
node src/tests/core.test.js
node src/tests/lic.test.js
node src/tests/ui.test.js
node src/tests/ui-lic.test.js
```

```bash
# regenerar o HTML final a partir do template (usa .env se existir)
node src/build.js
```

Os scripts de emissão de licenças (em `src/tools/`) leem o segredo de `.env` (ou de um segredo de teste, se não existir):

```bash
node src/tools/emitir.js novo --nome "Cell Prime" --plano loja --meses 1
node src/tools/emitir.js renovar --todos
node src/tools/mensal.js resumo
```

## Segurança

A varredura completa está em [docs/SEGURANCA.md](docs/SEGURANCA.md).
