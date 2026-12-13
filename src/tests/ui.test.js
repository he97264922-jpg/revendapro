/* Teste de interface: carrega o app num DOM real (jsdom) e verifica o que aparece */
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const htmlPath = path.join(__dirname, '..', '..', 'templates', 'revendapro.html');
if (!fs.existsSync(htmlPath)) {
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, '..', 'build.js')], {
    env: Object.assign({}, process.env, { LIC_SECRET: process.env.LIC_SECRET || 'segredo-dev-teste' }),
    stdio: 'ignore'
  });
}
const html = fs.readFileSync(htmlPath, 'utf8');
const errors = [];
const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'https://local.test/revendapro.html',
  virtualConsole: new (require('jsdom').VirtualConsole)().on('jsdomError', e => errors.push(String(e))),
});
const { window } = dom;
const doc = window.document;

function text(id) { return doc.getElementById(id).textContent.trim(); }

setTimeout(() => {
  try {
    assert.strictEqual(errors.length, 0, 'erros de JS: ' + errors.join(' | '));

    // 1. demo carregou
    assert.ok(doc.getElementById('kLucro').textContent.includes('R$'), 'lucro sem valor');
    assert.notStrictEqual(text('kQtd'), '0', 'nenhuma venda na demo');
    assert.strictEqual(doc.querySelectorAll('#bars .bar').length, 6, 'grafico deveria ter 6 meses');

    // 2. navegacao
    const nav = doc.querySelectorAll('nav a');
    nav[1].dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.strictEqual(doc.getElementById('pg-estoque').hidden, false, 'estoque nao abriu');
    const cards = doc.querySelectorAll('#listaDevs [data-act]');
    assert.ok(cards.length > 0, 'estoque vazio');

    // 3. busca filtra
    const busca = doc.getElementById('busca');
    busca.value = 'iphone';
    busca.dispatchEvent(new window.Event('input', { bubbles: true }));
    const txt = doc.getElementById('listaDevs').textContent.toLowerCase();
    assert.ok(txt.includes('iphone'), 'busca nao filtrou');

    // 4. abrir formulario e validar erro
    doc.getElementById('btnNovo').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.ok(doc.getElementById('mDev').classList.contains('on'), 'form nao abriu');
    doc.getElementById('dSalvar').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.strictEqual(doc.getElementById('dErr').style.display, 'block', 'validacao nao apareceu');
    assert.ok(doc.getElementById('mDev').classList.contains('on'), 'form fechou sozinho no erro');

    // 5. preencher e salvar
    doc.getElementById('dModelo').value = 'Teste Automatizado 64GB';
    doc.getElementById('dCusto').value = '1000';
    doc.getElementById('dPreco').value = '1400';
    doc.getElementById('dCusto').dispatchEvent(new window.Event('input', { bubbles: true }));
    assert.ok(doc.getElementById('dMargem').textContent.includes('R$ 400,00'), 'margem nao calculou');
    doc.getElementById('dSalvar').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.ok(JSON.parse(window.localStorage.getItem('revendapro.v1')).devices.some(d => d.modelo === 'Teste Automatizado 64GB'), 'nao salvou no localStorage');
    assert.ok(!doc.getElementById('mDev').classList.contains('on'), 'form nao fechou ao salvar');

    // 6. fiado: mensagem
    nav[2].dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.ok(doc.getElementById('listaFiado').textContent.includes('Cobrar'), 'aba fiado sem botoes');

    // 7. csv
    const RP = window.RP;
    const st = JSON.parse(window.localStorage.getItem('revendapro.v1'));
    const csv = RP.exportarCSV(st);
    assert.ok(csv.split('\n')[0].includes('imei'));

    console.log('UI: todas as verificacoes passaram (' + st.devices.length + ' aparelhos, lucro ' + text('kLucro') + ')');
    process.exit(0);
  } catch (e) {
    console.error('FALHOU:', e.message);
    process.exit(1);
  }
}, 300);
