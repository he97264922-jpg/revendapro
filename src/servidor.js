/* RevendaPRO - servidor local (127.0.0.1)
 *
 * Guarda lojista, teste de 30 dias, licenca e dados num banco SQLite em pasta
 * acessivel do celular. A validade e calculada aqui, com a maior data ja vista:
 * voltar a data do aparelho nao aumenta o teste.
 *
 * Rodar: node servidor.js
 * Teste: REVENDA_DB=/tmp/revenda.db PORT=8091 node servidor.js
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync, backup } = require('node:sqlite');
const LICENCA = require('./licenca.js');

const VERSAO = '2.0';
const PORTA = parseInt(process.env.PORT || '8090', 10);
const HOJE_FIXO = /^\d{4}-\d{2}-\d{2}$/.test(String(process.env.REVENDA_HOJE || ''))
  ? String(process.env.REVENDA_HOJE) : null;

/* ---------------------------------------------------------------- segredo */
const REGRAS_ENV = {
  LIC_SECRET: /^\s*LIC_SECRET\s*=\s*(.+)\s*$/m,
  SELO_SECRET: /^\s*SELO_SECRET\s*=\s*(.+)\s*$/m
};
function lerSegredo(nome) {
  nome = nome || 'LIC_SECRET';
  if (process.env[nome]) return process.env[nome].trim();
  const envs = [path.join(__dirname, '.env'), path.join(__dirname, '..', '.env')];
  for (const p of envs) {
    try {
      const env = fs.readFileSync(p, 'utf8');
      const m = REGRAS_ENV[nome].exec(env);
      if (m) return m[1].trim();
    } catch (e) { /* tenta o próximo */ }
  }
  if (nome === 'LIC_SECRET') {
    throw new Error('LIC_SECRET não encontrado: crie o arquivo .env na pasta do servidor.');
  }
  return null;
}
const SEGREDO = lerSegredo('LIC_SECRET');
process.env.LIC_SECRET = SEGREDO; // lic.js lê no require
// A chave do selo de data é separada da chave que assina as licenças: trocar a
// LIC_SECRET não invalida o banco (e o selo pode ser trocado sem invalidar chaves).
const SEGREDO_SELO = lerSegredo('SELO_SECRET') || SEGREDO;
const LIC = require('./lic.js');

/* ------------------------------------------------------------------- banco */
function escolherBanco() {
  const candidatos = [];
  if (process.env.REVENDA_DB) candidatos.push(process.env.REVENDA_DB);
  candidatos.push('/sdcard/Download/Buddy/revendapro/dados/revendapro.db');
  candidatos.push(path.join(__dirname, 'dados', 'revendapro.db'));
  for (const p of candidatos) {
    try {
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.accessSync(path.dirname(p), fs.constants.W_OK);
      return p;
    } catch (e) { /* tenta o próximo */ }
  }
  throw new Error('Nenhuma pasta gravável para o banco de dados.');
}

const DB_PATH = escolherBanco();
const TRAVA_PATH = DB_PATH.replace(/\.db$/i, '') + '.trava.json';
function acharHtml() {
  const tentativas = [
    path.join(__dirname, 'templates', 'revendapro-servidor.html'),
    path.join(__dirname, '..', 'templates', 'revendapro-servidor.html'),
    path.join(__dirname, 'revendapro-servidor.html')
  ];
  for (const p of tentativas) { try { fs.accessSync(p, fs.constants.R_OK); return p; } catch (e) {} }
  return tentativas[0];
}
const HTML_PATH = acharHtml();

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA busy_timeout = 3000');
db.exec('PRAGMA foreign_keys = ON');
db.exec(`CREATE TABLE IF NOT EXISTS meta (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
)`);
db.exec(`CREATE TABLE IF NOT EXISTS lojista (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  nome_loja TEXT NOT NULL,
  responsavel TEXT,
  whatsapp TEXT,
  criado_em TEXT NOT NULL,
  trial_ini TEXT NOT NULL
)`);
db.exec(`CREATE TABLE IF NOT EXISTS licenca (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  chave TEXT,
  plano TEXT,
  exp TEXT,
  cod INTEGER,
  ativada_em TEXT,
  atualizada_em TEXT
)`);
db.exec(`CREATE TABLE IF NOT EXISTS dados (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  json TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
)`);

/* ------------------------------------------------------------------- meta */
function metaGet(chave) {
  const r = db.prepare('SELECT valor FROM meta WHERE chave = ?').get(chave);
  return r ? String(r.valor) : null;
}
function metaSet(chave, valor) {
  db.prepare(`INSERT INTO meta (chave, valor) VALUES (?, ?)
              ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor`).run(chave, String(valor));
}
function getLojista() {
  return db.prepare('SELECT * FROM lojista WHERE id = 1').get() || null;
}
function getLicenca() {
  return db.prepare('SELECT * FROM licenca WHERE id = 1').get() || null;
}
function getDados() {
  const r = db.prepare('SELECT json, atualizado_em FROM dados WHERE id = 1').get();
  if (!r) return { estado: null, atualizado_em: null };
  try {
    return { estado: JSON.parse(r.json), atualizado_em: r.atualizado_em };
  } catch (e) {
    return { estado: null, atualizado_em: r.atualizado_em, erro: 'json inválido no banco' };
  }
}

/* --------------------------------------------------------- selo / relógio */
function seloBanco(loja, lic, ultimo, maior) {
  return crypto.createHmac('sha256', SEGREDO_SELO).update(JSON.stringify({
    v: 1,
    trial: loja ? loja.trial_ini : null,
    loja: loja ? loja.nome_loja : null,
    chave: lic ? lic.chave : null,
    exp: lic ? lic.exp : null,
    ultimo: ultimo || null,
    maior: maior || null
  })).digest('hex');
}
function seloTrava(ultimo, maior) {
  return crypto.createHmac('sha256', SEGREDO_SELO).update(JSON.stringify({
    v: 1, db: DB_PATH, ultimo: ultimo || null, maior: maior || null
  })).digest('hex');
}
function atualizarSelo() {
  const loja = getLojista(), lic = getLicenca();
  metaSet('selo', seloBanco(loja, lic, metaGet('ultimo_visto'), metaGet('maior_data')));
}
function verificarSelo() {
  const loja = getLojista(), lic = getLicenca();
  const salvo = metaGet('selo');
  if (!salvo) {
    if (!loja && !lic) { atualizarSelo(); return false; }
    return true; // banco com dados e sem selo = não veio daqui
  }
  return salvo !== seloBanco(loja, lic, metaGet('ultimo_visto'), metaGet('maior_data'));
}
let ADULTERADO = verificarSelo();

function escreverTrava(ultimo, maior) {
  try {
    const dados = { v: 1, ultimo: ultimo || null, maior: maior || null };
    dados.selo = seloTrava(dados.ultimo, dados.maior);
    const tmp = TRAVA_PATH + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(dados), { mode: 0o600 });
    fs.renameSync(tmp, TRAVA_PATH);
  } catch (e) { /* a trava principal continua no banco */ }
}
function lerTrava() {
  try {
    const j = JSON.parse(fs.readFileSync(TRAVA_PATH, 'utf8'));
    if (!j || j.selo !== seloTrava(j.ultimo, j.maior)) return null;
    return j;
  } catch (e) { return null; }
}

function hojeAgora() {
  if (HOJE_FIXO) return HOJE_FIXO;
  return LICENCA.hojeISO(new Date());
}
function agoraISO() { return new Date().toISOString(); }

function adotarTrava() {
  const t = lerTrava();
  if (!t || ADULTERADO) return;
  let mudou = false;
  const maiorAtual = metaGet('maior_data');
  if (t.maior && (!maiorAtual || LICENCA.diasEntre(maiorAtual, t.maior) > 0)) {
    metaSet('maior_data', t.maior);
    mudou = true;
  }
  const ultimoAtual = metaGet('ultimo_visto');
  if (t.ultimo && (!ultimoAtual || String(t.ultimo) > String(ultimoAtual))) {
    metaSet('ultimo_visto', t.ultimo);
    mudou = true;
  }
  if (mudou) atualizarSelo();
}

let ultimaTrava = 0;
function tocarData() {
  const hoje = hojeAgora();
  if (ADULTERADO) {
    const maior = metaGet('maior_data') || hoje;
    return {
      hoje: LICENCA.diasEntre(maior, hoje) > 0 ? hoje : maior,
      relogio: LICENCA.diasEntre(hoje, maior) > 1 ? 'atrasado' : 'ok'
    };
  }

  let maior = metaGet('maior_data');
  if (!maior || LICENCA.diasEntre(maior, hoje) > 0) maior = hoje;
  const agora = agoraISO();
  const ultimo = metaGet('ultimo_visto');
  const velho = !ultimo || isNaN(new Date(ultimo).getTime()) ||
    (Date.now() - new Date(ultimo).getTime()) > 60000;

  let mudou = false;
  if (metaGet('maior_data') !== maior) { metaSet('maior_data', maior); mudou = true; }
  if (velho) { metaSet('ultimo_visto', agora); mudou = true; }

  if (mudou) {
    atualizarSelo();
    if (Date.now() - ultimaTrava > 60000) {
      escreverTrava(agora, maior);
      ultimaTrava = Date.now();
    }
  }

  return {
    hoje: maior,
    relogio: LICENCA.diasEntre(hoje, maior) > 1 ? 'atrasado' : 'ok'
  };
}

/* ---------------------------------------------------------------- estado */
function estadoAtual() {
  if (verificarSelo()) ADULTERADO = true;
  const info = tocarData();
  const loja = getLojista();
  const lic = getLicenca();
  let validacao = null;
  if (lic && lic.chave) {
    try { validacao = LIC.validarChave(lic.chave, info.hoje); }
    catch (e) { validacao = { ok: false, motivo: 'erro ao validar' }; }
  }
  const licenca = LICENCA.calcular({
    lojista: loja,
    licenca: lic,
    validacao: validacao,
    hoje: info.hoje,
    adulterado: ADULTERADO,
    trialDias: LICENCA.TESTE_DIAS
  });

  return {
    servidor: {
      ok: true,
      versao: VERSAO,
      hora: agoraISO(),
      hoje: info.hoje,
      relogio: info.relogio,
      db: DB_PATH,
      trialDias: LICENCA.TESTE_DIAS
    },
    lojista: loja ? {
      nome_loja: loja.nome_loja,
      responsavel: loja.responsavel || '',
      whatsapp: loja.whatsapp || '',
      criado_em: loja.criado_em,
      trial_ini: loja.trial_ini
    } : null,
    licenca: licenca,
    adulterado: ADULTERADO
  };
}

/* ------------------------------------------------------------------ HTTP */
function json(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  res.end(body);
}
function html(res) {
  let body;
  try {
    body = fs.readFileSync(HTML_PATH);
  } catch (e) {
    return json(res, 500, { erro: 'HTML do servidor não encontrado. Rode: node build.js' });
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  res.end(body);
}
function erroHttp(status, msg) {
  const e = new Error(msg);
  e.status = status;
  return e;
}
function lerCorpo(req, limite) {
  limite = limite || 5000000;
  return new Promise(function (resolve, reject) {
    let n = 0;
    const partes = [];
    req.on('data', function (c) {
      n += c.length;
      if (n > limite) {
        req.destroy();
        reject(erroHttp(413, 'Conteúdo grande demais.'));
        return;
      }
      partes.push(c);
    });
    req.on('end', function () {
      if (!partes.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(partes).toString('utf8'))); }
      catch (e) { reject(erroHttp(400, 'JSON inválido.')); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async function (req, res) {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    const rota = url.pathname;
    const metodo = req.method || 'GET';

    if (rota === '/api/saude' && metodo === 'GET') {
      return json(res, 200, {
        ok: true, versao: VERSAO, db: DB_PATH, trialDias: LICENCA.TESTE_DIAS
      });
    }

    if (rota === '/api/estado' && metodo === 'GET') {
      return json(res, 200, estadoAtual());
    }

    if (rota === '/api/registrar' && metodo === 'POST') {
      const st = estadoAtual();
      if (st.adulterado) return json(res, 423, { erro: 'Banco de dados alterado. Fale com o suporte.', estado: st });
      if (st.lojista) return json(res, 409, { erro: 'Esta loja já foi cadastrada.', estado: st });
      if (st.licenca.modoLeitura) return json(res, 403, { erro: 'Cadastro bloqueado.', estado: st });

      const body = await lerCorpo(req);
      const loja = String(body.loja || '').trim().slice(0, 80);
      const resp = String(body.responsavel || '').trim().slice(0, 80);
      const zap = String(body.whatsapp || '').replace(/\D/g, '').slice(0, 15);
      if (loja.length < 2) return json(res, 400, { erro: 'Informe o nome da loja.' });

      const info = tocarData();
      db.prepare(`INSERT INTO lojista (id, nome_loja, responsavel, whatsapp, criado_em, trial_ini)
                  VALUES (1, ?, ?, ?, ?, ?)`).run(loja, resp, zap, agoraISO(), info.hoje);
      atualizarSelo();
      return json(res, 200, estadoAtual());
    }

    if (rota === '/api/ativar' && metodo === 'POST') {
      const st = estadoAtual();
      if (st.adulterado) return json(res, 423, { erro: 'Banco de dados alterado. Fale com o suporte.', estado: st });
      const body = await lerCorpo(req);
      const chave = String(body.chave || '').trim();
      if (!chave) return json(res, 400, { erro: 'Cole o código da licença.' });

      const info = tocarData();
      const v = LIC.validarChave(chave, info.hoje);
      if (!v.ok) return json(res, 400, { erro: 'Código inválido. Confira se copiou completo.' });
      if (!v.ativo) {
        return json(res, 400, { erro: 'Esse código venceu em ' + LICENCA.dataBR(v.exp) + '. Peça o código novo ao suporte.' });
      }
      const s = LIC.normalizar(chave);
      const fmt = s.length === 20 ? LIC.formatar(s) : chave.toUpperCase();
      db.prepare(`INSERT INTO licenca (id, chave, plano, exp, cod, ativada_em, atualizada_em)
                  VALUES (1, ?, ?, ?, ?, ?, ?)
                  ON CONFLICT(id) DO UPDATE SET
                    chave = excluded.chave, plano = excluded.plano, exp = excluded.exp,
                    cod = excluded.cod, ativada_em = excluded.ativada_em,
                    atualizada_em = excluded.atualizada_em`)
        .run(fmt, v.plano, v.exp, v.cod, info.hoje, agoraISO());
      atualizarSelo();
      return json(res, 200, estadoAtual());
    }

    if (rota === '/api/dados' && metodo === 'GET') {
      return json(res, 200, getDados());
    }

    if (rota === '/api/dados' && metodo === 'PUT') {
      const st = estadoAtual();
      if (!st.lojista) return json(res, 403, { erro: 'Cadastre a loja primeiro.', estado: st });
      if (st.licenca.modoLeitura) {
        return json(res, 403, { erro: 'Modo leitura: não é possível salvar alterações.', modoLeitura: true });
      }
      const body = await lerCorpo(req);
      if (!body.estado || typeof body.estado !== 'object') {
        return json(res, 400, { erro: 'Estado inválido.' });
      }
      const txt = JSON.stringify(body.estado);
      if (Buffer.byteLength(txt) > 5000000) {
        return json(res, 413, { erro: 'Os dados passaram do limite de 5 MB.' });
      }
      db.prepare(`INSERT INTO dados (id, json, atualizado_em) VALUES (1, ?, ?)
                  ON CONFLICT(id) DO UPDATE SET json = excluded.json, atualizado_em = excluded.atualizado_em`)
        .run(txt, agoraISO());
      return json(res, 200, { ok: true, atualizado_em: agoraISO() });
    }

    if (rota === '/api/backup' && metodo === 'POST') {
      const dir = path.join(path.dirname(DB_PATH), 'backups');
      fs.mkdirSync(dir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 17);
      const destino = path.join(dir, 'revendapro-' + stamp + '.db');
      try {
        await backup(db, destino);
      } catch (e) {
        db.exec('PRAGMA wal_checkpoint(FULL)');
        fs.copyFileSync(DB_PATH, destino);
      }
      return json(res, 200, { ok: true, caminho: destino });
    }

    if (metodo === 'GET' && (rota === '/' || rota === '/index.html' || rota === '/revendapro.html')) {
      return html(res);
    }

    if (metodo === 'GET' && rota === '/favicon.ico') {
      res.writeHead(204); return res.end();
    }

    return json(res, 404, { erro: 'Não encontrado.' });
  } catch (e) {
    if (!e.status) console.error('[revendapro]', e && e.stack ? e.stack : e);
    return json(res, e.status || 500, { erro: e.message || 'Erro interno.' });
  }
});

server.listen(PORTA, '127.0.0.1', function () {
  console.log('RevendaPRO no ar em http://127.0.0.1:' + PORTA + '/');
  console.log('Banco: ' + DB_PATH + (ADULTERADO ? '  [SELO INVÁLIDO]' : ''));
  if (HOJE_FIXO) console.log('Data de teste fixa: ' + HOJE_FIXO);
  adotarTrava();
});

function encerrar() {
  try { db.close(); } catch (e) { /* já fechado */ }
  process.exit(0);
}
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);

module.exports = { server: server, DB_PATH: DB_PATH };
