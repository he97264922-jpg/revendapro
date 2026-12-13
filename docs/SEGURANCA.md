# Varredura de segurança — o que foi encontrado e o que mudou

Varredura feita em 12/12/2026 sobre o workspace inteiro (RevendaPRO, PriceRadar, apihub, aria).

---

## 1. Bypass de autenticação / validação só no frontend

**RevendaPRO** (`revendapro/lic.js`, `revendapro/index.template.html`): a validação do código de ativação (`validarChave`, `aplicarChave`, `podeEditar`, `barreira`) é feita no JavaScript, porque o produto roda offline (abre no navegador, sem servidor, sem instalar). Não há backend nem sessão em lugar nenhum.

**Achado real relacionado:** o segredo que assina as chaves estava hardcoded em `revendapro/lic.js` e acabou embutido no `revendapro.html` gerado. O valor não é documentado aqui.

**Correção aplicada (exatamente nesses arquivos):**
- `revendapro/.env` (novo, fora do controle de versão) — contém `LIC_SECRET` (mesma chave, para os clientes existentes continuarem válidos). O valor nunca é escrito em documento, print ou repositório.
- `revendapro/.env.example` (novo) — modelo para colocar a chave manualmente.
- `revendapro/.gitignore` (novo) — ignora `.env`.
- `revendapro/lic.js` — `var SEGREDO = null;` + leitura de `process.env.LIC_SECRET` (Node).
- `revendapro/build.js` — lê `.env` e injeta o segredo no HTML no marcador `var SEGREDO = null;`.
- `revendapro/tests/lic.test.js`, `revendapro/tests/ui-lic.test.js` — carregam `.env` antes de require de `lic.js`.
- `revendapro/tools/emitir.js`, `revendapro/tools/mensal.js` — carregam `.env` antes de require de `lic.js`.
- `revendapro/dados/clientes.json` — telefone de teste removido (não é mais persistido).

**Limite honesto e correção de arquitetura:** a versão offline (`revendapro.html`) ainda leva o segredo dentro do arquivo, porque é a única forma de validar a chave sem servidor. Por isso o produto passou a rodar com **servidor local** (`servidor.js`, `127.0.0.1:8090`): o build servido (`revendapro-servidor.html`) **não contém o segredo** — quem valida a chave e o prazo do teste é o Node, lendo `LIC_SECRET` do `.env`. A versão offline fica apenas como contingência e **não deve ser publicada**.

## 2. SQL Injection

**PriceRadar** (`priceradar/db/repository.py`, `priceradar/webapp/server.py`):
- Todas as consultas usam parâmetros (`?` / `execute(sql, params)`) — nenhuma concatenação de entrada. Nenhuma injeção encontrada.
- Inputs da API são validados: `filter` com whitelist (`FILTERS`), `hours`/`limit` com `int()` + clamp.
- Exceções (não são injeção, são interpolações de constantes/ints): `_migrate` (coluna/declaracao vêm de um dict literal), `stats()` (tabela fixa), `jarvis_documents ... IN ({ids})` (ids são inteiros filtrados).

**RevendaPRO**: agora tem SQLite local (`node:sqlite`) no servidor. A chave do selo de data é `SELO_SECRET`, separada de `LIC_SECRET`: trocar a chave que assina as licenças não invalida o banco, e trocar o selo não invalida chaves já emitidas. Todas as consultas usam parâmetros (`?`); nenhuma concatenação de entrada. As rotas só existem em `127.0.0.1` e o servidor não expõe arquivos fora do HTML do app.

## 3. Exposição de secrets

- `revendapro/lic.js`: **encontrado** (segredo hardcoded) — corrigido conforme seção 1; valor não documentado.
- `priceradar`: já estava correto — `priceradar/config.py` lê de variáveis de ambiente e há `priceradar/.env` + `priceradar/.env.example`.
- `apihub`, `aria`, scripts de shell: nenhum segredo encontrado (padrão `sk-...`, `AKIA...`, `Bearer ...` não presente).
- Chaves de clientes em `revendapro/dados/clientes.json`: removidas os dados pessoais de teste.

## 4. Broken Access Control (IDOR / sessão)

- **RevendaPRO**: servidor local em `127.0.0.1` (sem rede externa), uma única loja por instalação, sem login. Não há ID de recurso vindo do cliente: as rotas `/api/estado`, `/api/dados` e `/api/backup` operam sempre na linha `id = 1`. A proteção contra troca de data/banco é um selo HMAC gravado no SQLite e numa trava fora dele.
- **Superfície nova a vigiar:** qualquer processo no aparelho pode chamar `127.0.0.1:8090`. Não há dado de terceiros no servidor e o app não abre porta para a rede; ainda assim, não colocar o servidor em `0.0.0.0` nem atrás de proxy.
- **PriceRadar webapp** (`priceradar/webapp/server.py`): API somente leitura (SQLite `mode=ro`). Não há sessão porque não há usuários; não há ID de recurso em rota (os endpoints aceitam apenas `filter`, `hours`, `limit`, todos validados). Nenhum acesso cross-user existe.
- **Recomendação** (quando um servidor real for adicionado, ex.: servidor de licenças da seção 1): toda rota de dado precisa checar a sessão/posse (`request.args`/path id → checar dono da linha antes de devolver) e usar SQL parametrizado. Não há nada para reescrever hoje.

## Arquivos verificados

- RevendaPRO: `revendapro/{core.js, lic.js, build.js, config.json, sim.js, sim-assinatura.js}`, `revendapro/index.template.html`, `revendapro/revendapro.html`, `revendapro/tests/*`, `revendapro/tools/*`, `revendapro/dados/clientes.json`, `revendapro/vendas/*`.
- PriceRadar: `priceradar/db/repository.py`, `priceradar/db/schema.sql`, `priceradar/config.py`, `priceradar/webapp/server.py`.
- Demais: `apihub/**`, `aria/**`, scripts de shell.

## Resultado dos testes

`node tests/core.test.js` (14/14), `node tests/lic.test.js` (12), `node tests/ui.test.js`, `node tests/ui-lic.test.js` (11) e `node sim-assinatura.js` continuam passando.
