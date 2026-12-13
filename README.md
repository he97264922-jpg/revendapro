# RevendaPRO

RevendaPRO é um painel de gestão para revendedores de celulares: estoque por IMEI/modelo, custo, preço de venda, margem, lucro do mês, fiado com cobrança no WhatsApp, alerta de aparelhos parados e gerador de anúncios.

O produto é **100% local**: roda como um servidor Node dentro do próprio celular (Termux), em `http://127.0.0.1:8090`, com banco **SQLite** em uma pasta acessível do aparelho. Não existe sincronização, nuvem, GitHub ou telemetria. O navegador só mostra a tela; quem guarda e valida o teste/licença é o servidor.

O teste é de **30 dias**, começa no cadastro da loja e é controlado pelo servidor (`last_seen` + maior data já vista + selo HMAC), para que voltar a data do aparelho não devolva dias. Do 20º dia em diante aparece o aviso:

> Seu período de teste termina em X dias. Renove para não perder o acesso ao cadastro.

Depois do teste (ou do vencimento da assinatura), o painel entra em **modo leitura**: vê e exporta tudo, não cadastra nem altera. Nada é apagado.

## Estrutura

```
.
├── src/                  # código do servidor e da interface
│   ├── servidor.js       # servidor HTTP local + SQLite + selo de data
│   ├── licenca.js        # regra pura do teste de 30 dias (testável)
│   ├── lic.js            # geração/validação da chave HMAC
│   ├── core.js           # motor de cálculo do painel
│   ├── build.js          # gera o HTML servido e a versão offline
│   ├── tests/            # core, licença, interface, servidor e interface+servidor
│   └── tools/            # emissão de códigos e rotina mensal
├── templates/            # index.template.html e builds gerados
├── docs/                 # plano, guia, segurança, anúncios, validação
└── requirements.txt
```

## Como rodar (no celular, Termux)

Requisitos: Node.js 22.5 ou maior (usa `node:sqlite`) e Termux com acesso a `/sdcard`.

```bash
# 1) arquivos do app (esta pasta copiada para ~/revendapro)
# 2) segredo da licença no arquivo .env (nunca versionado)
#    LIC_SECRET=...
# 3) gerar o HTML servido
node src/build.js
# 4) ligar
node src/servidor.js
```

O banco fica em `Download/Buddy/revendapro/dados/revendapro.db` (com fallback para `src/dados/revendapro.db`). O backup pelo botão do app cria uma cópia em `dados/backups/`.

Para ligar junto com o celular (Termux:Boot), criar `~/.termux/boot/revendapro.sh`:

```sh
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock 2>/dev/null
cd $HOME/revendapro && nohup node servidor.js >> servidor.log 2>&1 &
```

## Testes

```bash
npm install jsdom
node src/tests/core.test.js
node src/tests/lic.test.js
node src/tests/ui.test.js
node src/tests/ui-lic.test.js
node src/tests/servidor.test.js
node src/tests/ui-servidor.test.js
```

- `servidor.test.js` sobe o servidor real em porta aleatória e cobre: cadastro do lojista, teste de 30 dias, aviso do dia 20, modo leitura, ativação, backup, selo adulterado e relógio atrasado.
- `ui-servidor.test.js` abre a interface em jsdom contra o servidor real e cobre o fluxo completo no navegador.

## API local (somente 127.0.0.1)

| Rota | Método | O que faz |
|---|---|---|
| `/api/saude` | GET | versão, caminho do banco, dias de teste |
| `/api/estado` | GET | lojista, licença calculada, data efetiva do servidor |
| `/api/registrar` | POST | cadastra a loja e grava `trial_ini` (uma única vez) |
| `/api/ativar` | POST | valida a chave e grava a licença |
| `/api/dados` | GET/PUT | lê/grava o estado do painel (bloqueado em modo leitura) |
| `/api/backup` | POST | copia o `.db` para `dados/backups/` |

## Segurança

- O segredo `LIC_SECRET` fica em `.env`, fora do controle de versão, e **não** é incluído no HTML servido.
- A versão offline (`revendapro.html`) ainda embute o segredo para funcionar sem servidor; ela é contingência e **não deve ser publicada**.
- Nenhuma rota abre para a rede: o servidor escuta só em `127.0.0.1`.
- Todo SQL é parametrizado.

Detalhes em [docs/SEGURANCA.md](docs/SEGURANCA.md).
