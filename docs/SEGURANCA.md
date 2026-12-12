# Varredura de segurança — o que foi encontrado e o que mudou

Varredura feita em 12/12/2026 sobre o workspace inteiro (RevendaPRO, PriceRadar, apihub, aria).

---

## 1. Bypass de autenticação / validação só no frontend

**RevendaPRO** (`revendapro/lic.js`, `revendapro/index.template.html`): a validação do código de ativação (`validarChave`, `aplicarChave`, `podeEditar`, `barreira`) é feita no JavaScript, porque o produto roda offline (abre no navegador, sem servidor, sem instalar). Não há backend nem sessão em lugar nenhum.

**Achado real relacionado:** o segredo que assina as chaves estava hardcoded em `revendapro/lic.js` (`var SEGREDO = 'CMst...'`) e acabou embutido no `revendapro.html` gerado.

**Correção aplicada (exatamente nesses arquivos):**
- `revendapro/.env` (novo) — contém `LIC_SECRET=CMstKdFOl9uWX6U-SseF7Zzw` (mesma chave, para os clientes existentes continuarem válidos).
- `revendapro/.env.example` (novo) — modelo para colocar a chave manualmente.
- `revendapro/.gitignore` (novo) — ignora `.env`.
- `revendapro/lic.js` — `var SEGREDO = null;` + leitura de `process.env.LIC_SECRET` (Node).
- `revendapro/build.js` — lê `.env` e injeta o segredo no HTML no marcador `var SEGREDO = null;`.
- `revendapro/tests/lic.test.js`, `revendapro/tests/ui-lic.test.js` — carregam `.env` antes de require de `lic.js`.
- `revendapro/tools/emitir.js`, `revendapro/tools/mensal.js` — carregam `.env` antes de require de `lic.js`.
- `revendapro/dados/clientes.json` — telefone de teste removido (não é mais persistido).

**Limite honesto:** como o app é offline e o segredo precisava ir junto no HTML para validar chaves no cliente, o segredo continua presente no `revendapro.html` gerado (é a única forma de validar offline). Para tirá-lo de lá, seria necessário o servidor de licenças (ver seção 4).

## 2. SQL Injection

**PriceRadar** (`priceradar/db/repository.py`, `priceradar/webapp/server.py`):
- Todas as consultas usam parâmetros (`?` / `execute(sql, params)`) — nenhuma concatenação de entrada. Nenhuma injeção encontrada.
- Inputs da API são validados: `filter` com whitelist (`FILTERS`), `hours`/`limit` com `int()` + clamp.
- Exceções (não são injeção, são interpolações de constantes/ints): `_migrate` (coluna/declaracao vêm de um dict literal), `stats()` (tabela fixa), `jarvis_documents ... IN ({ids})` (ids são inteiros filtrados).

**RevendaPRO**: não tem banco nem SQL.

## 3. Exposição de secrets

- `revendapro/lic.js`: **encontrado** (segredo `CMstKdFOl9uWX6U-SseF7Zzw`) — corrigido conforme seção 1.
- `priceradar`: já estava correto — `priceradar/config.py` lê de variáveis de ambiente e há `priceradar/.env` + `priceradar/.env.example`.
- `apihub`, `aria`, scripts de shell: nenhum segredo encontrado (padrão `sk-...`, `AKIA...`, `Bearer ...` não presente).
- Chaves de clientes em `revendapro/dados/clientes.json`: removidas os dados pessoais de teste.

## 4. Broken Access Control (IDOR / sessão)

- **RevendaPRO**: sem servidor, sem sessão, sem IDs de URL. Cada aparelho tem seus dados no `localStorage` do próprio navegador. Sem rota com ID.
- **PriceRadar webapp** (`priceradar/webapp/server.py`): API somente leitura (SQLite `mode=ro`). Não há sessão porque não há usuários; não há ID de recurso em rota (os endpoints aceitam apenas `filter`, `hours`, `limit`, todos validados). Nenhum acesso cross-user existe.
- **Recomendação** (quando um servidor real for adicionado, ex.: servidor de licenças da seção 1): toda rota de dado precisa checar a sessão/posse (`request.args`/path id → checar dono da linha antes de devolver) e usar SQL parametrizado. Não há nada para reescrever hoje.

## Arquivos verificados

- RevendaPRO: `revendapro/{core.js, lic.js, build.js, config.json, sim.js, sim-assinatura.js}`, `revendapro/index.template.html`, `revendapro/revendapro.html`, `revendapro/tests/*`, `revendapro/tools/*`, `revendapro/dados/clientes.json`, `revendapro/vendas/*`.
- PriceRadar: `priceradar/db/repository.py`, `priceradar/db/schema.sql`, `priceradar/config.py`, `priceradar/webapp/server.py`.
- Demais: `apihub/**`, `aria/**`, scripts de shell.

## Resultado dos testes

`node tests/core.test.js` (14/14), `node tests/lic.test.js` (12), `node tests/ui.test.js`, `node tests/ui-lic.test.js` (11) e `node sim-assinatura.js` continuam passando.
