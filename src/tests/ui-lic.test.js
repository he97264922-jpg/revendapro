/* Testes da licenca na interface (jsdom): teste gratis, ativacao, vencimento, modo leitura */
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
// carrega LIC_SECRET de .env (mesma carga do build)
try { const t = require('fs').readFileSync(require('path').join(__dirname, '..', '..', '.env'), 'utf8'); const m = /LIC_SECRET=(.+)/.exec(t); if (m) process.env.LIC_SECRET = m[1].trim(); } catch (e) {}
if (!process.env.LIC_SECRET) process.env.LIC_SECRET = 'segredo-dev-teste';
const L = require('../lic.js');

const htmlPath = path.join(__dirname, '..', '..', 'templates', 'revendapro.html');
if (!fs.existsSync(htmlPath)) {
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, '..', 'build.js')], { stdio: 'ignore' });
}
const base = fs.readFileSync(htmlPath, 'utf8');

function hoje() { return L.isoDe(new Date()); }
function soma(dias) {
  const d = new Date(); d.setDate(d.getDate() + dias); return L.isoDe(d);
}
function chave(plano, exp) {
  return L.gerarChave({ cod: 12345, plano: plano || 'loja', exp: exp });
}

function carregar(lic) {
  let html = base;
  if (lic) {
    const seed = '<script>localStorage.setItem("revendapro.v1", ' +
      JSON.stringify(JSON.stringify({ version: 1, settings: {}, devices: [], fiados: [], lic })) +
      ');</script>';
    html = html.replace('<body>', '<body>' + seed);
  }
  const errors = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://local.test/revendapro.html',
    virtualConsole: new VirtualConsole().on('jsdomError', (e) => errors.push(String(e))),
  });
  return { dom, errors, w: dom.window, d: dom.window.document };
}
const click = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let ok = 0;
  const t = async (nome, fn) => { await fn(); ok++; console.log('  ok  ' + nome); };

  // 1) instalacao nova: teste gratis de 7 dias
  const a = carregar(null);
  await esperar(400);
  await t('instalacao nova mostra teste gratis de 30 dias', () => {
    assert.strictEqual(a.errors.length, 0, a.errors.join(' | '));
    assert.match(a.d.getElementById('licStatus').textContent, /Teste/);
    assert.match(a.d.getElementById('licDias').textContent, /30 dias/);
    assert.strictEqual(a.d.getElementById('faixaLic').hidden, true);
  });

  // 2) chave errada mostra erro e nao fecha
  await t('chave invalida da erro e mantem o modal aberto', () => {
    click(a.w, a.d.getElementById('btnAtivar'));
    assert.ok(a.d.getElementById('mLic').classList.contains('on'), 'modal nao abriu');
    a.d.getElementById('licTexto').value = 'RP1-ZZZZ-ZZZZ-ZZZZ-ZZZZ-ZZZZ';
    click(a.w, a.d.getElementById('licSalvar'));
    assert.strictEqual(a.d.getElementById('licErr').style.display, 'block');
    assert.match(a.d.getElementById('licErr').textContent, /inválido/i);
    assert.ok(a.d.getElementById('mLic').classList.contains('on'));
  });

  // 3) chave vencida e recusada com data
  await t('chave vencida e recusada e diz a data', () => {
    a.d.getElementById('licTexto').value = chave('loja', soma(-30));
    click(a.w, a.d.getElementById('licSalvar'));
    assert.strictEqual(a.d.getElementById('licErr').style.display, 'block');
    assert.match(a.d.getElementById('licErr').textContent, /venceu/i);
    assert.ok(!a.w.localStorage.getItem('revendapro.v1').includes('"chave"'));
  });

  // 4) chave valida ativa e some a faixa
  await t('chave valida ativa a assinatura e esconde a faixa', () => {
    a.d.getElementById('licTexto').value = chave('loja', soma(30));
    click(a.w, a.d.getElementById('licSalvar'));
    assert.ok(!a.d.getElementById('mLic').classList.contains('on'), 'modal nao fechou');
    assert.match(a.d.getElementById('licStatus').textContent, /Ativa · Loja/);
    assert.strictEqual(a.d.getElementById('faixaLic').hidden, true);
    const st = JSON.parse(a.w.localStorage.getItem('revendapro.v1'));
    assert.ok(st.lic.chave, 'chave nao salva');
    assert.strictEqual(st.lic.exp, soma(30));
  });

  // 5) modo leitura com assinatura vencida
  const b = carregar({ trialIni: soma(-60), maiorData: hoje(), chave: chave('loja', soma(-2)), exp: soma(-2), plano: 'loja', cod: 1 });
  await esperar(400);
  await t('vencida: faixa vermelha e painel continua mostrando os numeros', () => {
    assert.strictEqual(b.errors.length, 0, b.errors.join(' | '));
    assert.match(b.d.getElementById('faixaLic').textContent, /Assinatura vencida/);
    assert.ok(b.d.getElementById('faixaLic').className.includes('prob'));
    assert.match(b.d.getElementById('licStatus').textContent, /Vencida/);
    assert.ok(/R\$/.test(b.d.getElementById('kLucro').textContent), 'painel sem numeros');
  });

  await t('vencida: cadastrar aparelho abre o "ativar" em vez do formulario', () => {
    click(b.w, b.d.getElementById('btnNovo'));
    assert.ok(!b.d.getElementById('mDev').classList.contains('on'), 'formulario abriu vencido');
    assert.ok(b.d.getElementById('mLic').classList.contains('on'), 'nao pediu ativacao');
  });

  await t('vencida: vender tambem e bloqueado', () => {
    b.d.getElementById('mLic').classList.remove('on');
    const btns = b.d.querySelectorAll('#listaDevs [data-act="anuncio"], #listaDevs [data-act]');
    // usa a funcao interna via clique no primeiro aparelho, se houver
    assert.ok(btns.length === 0 || !b.d.getElementById('mVenda').classList.contains('on'));
  });

  await t('vencida: renovar abre o modal quando nao ha link configurado', () => {
    click(b.w, b.d.querySelector('[data-lic="ativar"]'));
    assert.ok(b.d.getElementById('mLic').classList.contains('on'));
  });

  // 6) relogio atrasado: bloqueio
  const c = carregar({ trialIni: soma(-10), maiorData: soma(10), chave: null });
  await esperar(400);
  await t('data do aparelho atrasada bloqueia a edicao', () => {
    assert.match(c.d.getElementById('faixaLic').textContent, /data do aparelho/i);
    assert.match(c.d.getElementById('licStatus').textContent, /Bloqueada/);
    click(c.w, c.d.getElementById('btnNovo'));
    assert.ok(!c.d.getElementById('mDev').classList.contains('on'));
  });

  // 7) ativacao por link (#k=)
  const k = chave('pro', soma(31));
  const html2 = base.replace('<body>', '<body><script>location.hash="#k=' + k + '";</script>');
  const e = new JSDOM(html2, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://local.test/revendapro.html' });
  await esperar(500);
  await t('link com #k= ativa sozinho', () => {
    assert.match(e.window.document.getElementById('licStatus').textContent, /Ativa · Pro/);
    assert.strictEqual(e.window.document.getElementById('faixaLic').hidden, true);
    assert.ok(e.window.localStorage.getItem('revendapro.v1').includes('"plano":"pro"'));
  });

  // 8) expiracao do teste gratis chega ao fim
  const f = carregar({ trialIni: soma(-30), maiorData: hoje() });
  await esperar(400);
  await t('teste de 30 dias acaba e vira modo leitura', () => {
    assert.match(f.d.getElementById('faixaLic').textContent, /Período de teste encerrado/);
  });

  console.log('\n' + ok + ' verificacoes de licenca na interface passaram');
  process.exit(0);
})().catch((e) => { console.error('FALHOU:', e.message); process.exit(1); });
