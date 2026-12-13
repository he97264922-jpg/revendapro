/* Teste da interface no modo servidor local (jsdom + servidor real).
 * Cobre: onboarding, cadastro do lojista, teste de 30 dias, gravação no
 * SQLite e modo leitura depois do vencimento. */
'use strict';
const assert = require('assert');
const { JSDOM, VirtualConsole } = require('jsdom');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.LIC_SECRET = process.env.LIC_SECRET || 'segredo-dev-teste';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'revenda-ui-srv-'));
const DB = path.join(DIR, 'revendapro.db');
const SERVIDOR = path.join(__dirname, '..', 'servidor.js');
const HTML = fs.readFileSync(path.join(__dirname, '..', '..', 'templates', 'revendapro-servidor.html'), 'utf8');
let proc = null;
let porta = 0;
let base = '';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
async function ate(fn, nome, limite) {
  limite = limite || 6000;
  const t0 = Date.now();
  while (Date.now() - t0 < limite) {
    try { if (fn()) return; } catch (e) { /* ainda não */ }
    await esperar(60);
  }
  throw new Error('tempo esgotado esperando: ' + nome);
}

async function iniciar(dia) {
  porta = 18800 + Math.floor(Math.random() * 400);
  base = 'http://127.0.0.1:' + porta;
  proc = spawn(process.execPath, [SERVIDOR], {
    env: Object.assign({}, process.env, {
      PORT: String(porta), REVENDA_DB: DB, REVENDA_HOJE: dia,
      LIC_SECRET: process.env.LIC_SECRET
    }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let saida = '';
  await new Promise((resolve, reject) => {
    const limite = setTimeout(() => reject(new Error('timeout: ' + saida)), 8000);
    proc.stdout.on('data', (d) => {
      saida += d.toString();
      if (saida.includes('no ar')) { clearTimeout(limite); resolve(); }
    });
    proc.stderr.on('data', (d) => { saida += d.toString(); });
    proc.on('exit', (c) => { clearTimeout(limite); reject(new Error('saiu ' + c + ': ' + saida)); });
  });
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(base + '/api/saude'); if (r.ok) return; } catch (e) {}
    await esperar(50);
  }
  throw new Error('servidor não respondeu');
}
async function parar() {
  if (!proc) return;
  const p = proc; proc = null;
  p.removeAllListeners('exit');
  p.kill('SIGTERM');
  await new Promise((r) => { p.once('exit', r); setTimeout(r, 1500); });
}

function abrir() {
  const erros = [];
  const dom = new JSDOM(HTML, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: base + '/',
    virtualConsole: new VirtualConsole().on('jsdomError', (e) => erros.push(String(e))),
    beforeParse(window) {
      // o app roda no mesmo servidor; aqui o fetch do Node faz o papel do navegador
      window.fetch = (u, o) => fetch(new URL(u, base + '/').toString(), o);
    }
  });
  return { dom, w: dom.window, d: dom.window.document, erros };
}
const click = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

let ok = 0;
function t(nome) { ok++; console.log('  ok  ' + nome); }

(async () => {
  try {
    await iniciar('2026-01-01');
    const a = abrir();
    await ate(() => a.d.getElementById('mLoja').classList.contains('on'), 'modal de cadastro');
    assert.strictEqual(a.erros.length, 0, a.erros.join(' | '));
    assert.match(a.d.getElementById('srvStatus').textContent, /conectado/);
    t('modo servidor abre o cadastro da loja e mostra o servidor conectado');

    a.d.getElementById('oLoja').value = 'Cell Prime';
    a.d.getElementById('oResp').value = 'Henrique';
    a.d.getElementById('oZap').value = '11999998888';
    click(a.w, a.d.getElementById('oSalvar'));
    await ate(() => !a.d.getElementById('mLoja').classList.contains('on'), 'cadastro concluído');
    await ate(() => /30 dias/.test(a.d.getElementById('licDias').textContent), '30 dias');
    assert.match(a.d.getElementById('licStatus').textContent, /Teste/);
    assert.strictEqual(a.d.getElementById('faixaLic').hidden, true, 'aviso não deve aparecer no dia 1');
    t('cadastro inicia o teste de 30 dias e não mostra aviso antes do dia 20');

    // cadastrar um aparelho e conferir que foi para o SQLite pelo servidor
    click(a.w, a.d.getElementById('btnNovo'));
    assert.ok(a.d.getElementById('mDev').classList.contains('on'), 'formulário não abriu');
    a.d.getElementById('dModelo').value = 'iPhone 11 64GB';
    a.d.getElementById('dCusto').value = '1500';
    a.d.getElementById('dPreco').value = '1999';
    click(a.w, a.d.getElementById('dSalvar'));
    await esperar(900);
    const r = await fetch(base + '/api/dados');
    const j = await r.json();
    assert.ok(j.estado, 'servidor sem dados');
    assert.ok(j.estado.devices.some((d) => d.modelo === 'iPhone 11 64GB'), 'aparelho não foi salvo no servidor');
    t('aparelho cadastrado é gravado no banco SQLite pelo servidor');

    await parar();
    await iniciar('2026-02-05'); // 35 dias depois do início
    const b = abrir();
    await ate(() => /Vencida/.test(b.d.getElementById('licStatus').textContent), 'vencido');
    assert.match(b.d.getElementById('faixaLic').textContent, /Período de teste encerrado/);
    assert.strictEqual(b.d.getElementById('faixaLic').hidden, false);
    click(b.w, b.d.getElementById('btnNovo'));
    assert.ok(!b.d.getElementById('mDev').classList.contains('on'), 'formulário abriu no modo leitura');
    assert.ok(b.d.getElementById('mLic').classList.contains('on'), 'não pediu ativação');
    t('depois de 30 dias o painel fica em modo leitura e bloqueia novo cadastro');

    console.log('\n' + ok + ' verificações da interface no servidor passaram');
  } finally {
    await parar();
    try { fs.rmSync(DIR, { recursive: true, force: true }); } catch (e) {}
  }
  process.exit(0);
})().catch((e) => {
  console.error('FALHOU:', e.message);
  process.exit(1);
});
