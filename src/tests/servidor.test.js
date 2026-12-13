/* Teste de integração do servidor local: trial de 30 dias, aviso do dia 20,
 * modo leitura, ativação, selo e relógio atrasado. */
'use strict';
const assert = require('assert');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

process.env.LIC_SECRET = process.env.LIC_SECRET || 'segredo-dev-teste';
const L = require('../lic.js');

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'revenda-servidor-'));
const DB = path.join(DIR, 'revendapro.db');
const DB2 = path.join(DIR, 'revendapro2.db');
const SERVIDOR = path.join(__dirname, '..', 'servidor.js');

let proc = null;
let porta = 0;
let base = '';

function esperar(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function iniciar(dia, db) {
  porta = 19000 + Math.floor(Math.random() * 800);
  base = 'http://127.0.0.1:' + porta;
  proc = spawn(process.execPath, [SERVIDOR], {
    env: Object.assign({}, process.env, {
      PORT: String(porta),
      REVENDA_DB: db || DB,
      REVENDA_HOJE: dia,
      LIC_SECRET: process.env.LIC_SECRET
    }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let saida = '';
  await new Promise((resolve, reject) => {
    const limite = setTimeout(() => reject(new Error('timeout ao subir: ' + saida)), 8000);
    proc.stdout.on('data', (d) => {
      saida += d.toString();
      if (saida.includes('no ar')) { clearTimeout(limite); resolve(); }
    });
    proc.stderr.on('data', (d) => { saida += d.toString(); });
    proc.on('exit', (code) => {
      clearTimeout(limite);
      reject(new Error('servidor saiu (' + code + '): ' + saida));
    });
  });
  // espera o /api/saude
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(base + '/api/saude');
      if (r.ok) return;
    } catch (e) { /* ainda subindo */ }
    await esperar(50);
  }
  throw new Error('servidor não respondeu em ' + base);
}

async function parar() {
  if (!proc) return;
  const p = proc;
  proc = null;
  p.removeAllListeners('exit');
  p.kill('SIGTERM');
  await new Promise((r) => { p.once('exit', r); setTimeout(r, 1500); });
}

async function req(metodo, rota, corpo) {
  const opts = { method: metodo, headers: {} };
  if (corpo !== undefined) {
    opts.headers['content-type'] = 'application/json';
    opts.body = JSON.stringify(corpo);
  }
  const r = await fetch(base + rota, opts);
  let j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  return { status: r.status, body: j };
}
const get = (rota) => req('GET', rota);
const post = (rota, corpo) => req('POST', rota, corpo);
const put = (rota, corpo) => req('PUT', rota, corpo);

let ok = 0;
function t(nome) { ok++; console.log('  ok  ' + nome); }

(async () => {
  try {
    /* ---------------- dia 1: cadastro e início do teste ---------------- */
    await iniciar('2026-01-01');
    let r = await get('/api/saude');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.trialDias, 30);
    t('servidor sobe e responde /api/saude');

    r = await get('/api/estado');
    assert.strictEqual(r.body.lojista, null);
    assert.strictEqual(r.body.licenca.estado, 'sem_lojista');
    assert.strictEqual(r.body.licenca.modoLeitura, false);
    t('instalação nova fica sem lojista e sem bloquear o cadastro');

    r = await put('/api/dados', { estado: { version: 1, devices: [], fiados: [] } });
    assert.strictEqual(r.status, 403);
    t('não grava dados antes de cadastrar a loja');

    r = await post('/api/registrar', { loja: 'Cell Prime', responsavel: 'Henrique', whatsapp: '11999998888' });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.lojista.nome_loja, 'Cell Prime');
    assert.strictEqual(r.body.lojista.trial_ini, '2026-01-01');
    assert.strictEqual(r.body.licenca.estado, 'teste');
    assert.strictEqual(r.body.licenca.dias, 30);
    assert.strictEqual(r.body.licenca.exp, '2026-01-31');
    assert.strictEqual(r.body.licenca.modoLeitura, false);
    assert.strictEqual(r.body.licenca.aviso, null);
    t('cadastro salva a data de início e libera 30 dias');

    const dados = { version: 1, settings: { loja: 'Cell Prime' }, devices: [{ id: 'd1', modelo: 'iPhone 11' }], fiados: [] };
    r = await put('/api/dados', { estado: dados });
    assert.strictEqual(r.status, 200);
    r = await get('/api/dados');
    assert.strictEqual(r.body.estado.settings.loja, 'Cell Prime');
    assert.strictEqual(r.body.estado.devices.length, 1);
    t('dados são gravados e lidos do SQLite');

    r = await post('/api/registrar', { loja: 'Outra' });
    assert.strictEqual(r.status, 409);
    t('não cadastra uma segunda loja por cima');

    r = await post('/api/backup');
    assert.strictEqual(r.status, 200);
    assert.ok(fs.existsSync(r.body.caminho), 'backup não foi criado');
    t('backup do .db cria cópia na pasta backups');

    /* ---------------- dia 20: aviso ---------------- */
    await parar();
    await iniciar('2026-01-20');
    r = await get('/api/estado');
    assert.strictEqual(r.body.licenca.estado, 'teste');
    assert.strictEqual(r.body.licenca.dias, 11);
    assert.strictEqual(
      r.body.licenca.aviso,
      'Seu período de teste termina em 11 dias. Renove para não perder o acesso ao cadastro.'
    );
    t('no 20º dia o aviso aparece com o texto exato');
    r = await put('/api/dados', { estado: dados });
    assert.strictEqual(r.status, 200);
    t('durante o teste ainda pode cadastrar/alterar');

    /* ---------------- dia 31: modo leitura ---------------- */
    await parar();
    await iniciar('2026-01-31');
    r = await get('/api/estado');
    assert.strictEqual(r.body.licenca.estado, 'vencido');
    assert.strictEqual(r.body.licenca.motivo, 'teste_encerrado');
    assert.strictEqual(r.body.licenca.modoLeitura, true);
    t('depois dos 30 dias o teste vence e entra em modo leitura');

    r = await put('/api/dados', { estado: dados });
    assert.strictEqual(r.status, 403);
    assert.strictEqual(r.body.modoLeitura, true);
    t('modo leitura bloqueia gravação no servidor');

    r = await post('/api/registrar', { loja: 'Nova' });
    assert.strictEqual(r.status, 409); // já existe; o importante é não criar outro
    t('cadastro continua bloqueado');

    /* ---------------- ativação ---------------- */
    const chave = L.gerarChave({ cod: 12345, plano: 'loja', exp: '2026-03-31' });
    r = await post('/api/ativar', { chave });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.licenca.estado, 'ativo');
    assert.strictEqual(r.body.licenca.plano, 'loja');
    assert.strictEqual(r.body.licenca.exp, '2026-03-31');
    assert.strictEqual(r.body.licenca.modoLeitura, false);
    t('chave válida ativa a licença e sai do modo leitura');

    r = await put('/api/dados', { estado: dados });
    assert.strictEqual(r.status, 200);
    t('depois de ativar, volta a salvar');

    r = await post('/api/ativar', { chave: 'RP1-ZZZZ-ZZZZ-ZZZZ-ZZZZ-ZZZZ' });
    assert.strictEqual(r.status, 400);
    t('chave inválida é recusada pelo servidor');

    /* ---------------- adulteração do banco ---------------- */
    await parar();
    const db = new DatabaseSync(DB);
    db.exec("UPDATE lojista SET trial_ini = '2026-01-20' WHERE id = 1");
    db.close();
    await iniciar('2026-02-01');
    r = await get('/api/estado');
    assert.strictEqual(r.body.adulterado, true);
    assert.strictEqual(r.body.licenca.estado, 'bloqueado');
    assert.strictEqual(r.body.licenca.modoLeitura, true);
    t('alterar a data de início direto no banco quebra o selo e bloqueia');

    /* ---------------- relógio atrasado ---------------- */
    await parar();
    await iniciar('2026-01-10', DB2);
    r = await post('/api/registrar', { loja: 'Loja Teste' });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.lojista.trial_ini, '2026-01-10');
    await parar();

    await iniciar('2026-01-05', DB2); // aparelho voltou 5 dias
    r = await get('/api/estado');
    assert.strictEqual(r.body.servidor.relogio, 'atrasado');
    assert.strictEqual(r.body.servidor.hoje, '2026-01-10'); // data efetiva, não a do aparelho
    assert.strictEqual(r.body.licenca.dias, 30); // não ganhou dias voltando o relógio
    t('voltar a data do aparelho não aumenta o teste (data efetiva do servidor)');

    console.log('\n' + ok + ' verificações do servidor local passaram');
  } finally {
    await parar();
    try { fs.rmSync(DIR, { recursive: true, force: true }); } catch (e) {}
  }
  process.exit(0);
})().catch((e) => {
  console.error('FALHOU:', e.message);
  process.exit(1);
});
