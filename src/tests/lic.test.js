/* Testes da licenca (Node) */
'use strict';
const assert = require('assert');
const crypto = require('crypto');
// carrega o segredo de .env (mesma carga do build); sem .env usa um segredo de teste
try { const t = require('fs').readFileSync(require('path').join(__dirname, '..', '..', '.env'), 'utf8'); const m = /LIC_SECRET=(.+)/.exec(t); if (m) process.env.LIC_SECRET = m[1].trim(); } catch (e) {}
if (!process.env.LIC_SECRET) process.env.LIC_SECRET = 'segredo-dev-teste';
const L = require('../lic.js');

let ok = 0;
function t(nome, fn) { fn(); ok++; console.log('  ok  ' + nome); }

t('sha256 bate com o node', () => {
  ['', 'abc', 'RevendaPRO', 'chave com acentuação ãé', 'x'.repeat(200)].forEach((s) => {
    const a = Buffer.from(L.sha256(Buffer.from(s, 'utf8'))).toString('hex');
    const b = crypto.createHash('sha256').update(s, 'utf8').digest('hex');
    assert.strictEqual(a, b, 'sha256 de ' + JSON.stringify(s));
  });
});

t('hmac-sha256 bate com o node', () => {
  for (let i = 0; i < 20; i++) {
    const key = crypto.randomBytes(1 + (i * 7) % 90);
    const msg = crypto.randomBytes(i * 3);
    const a = Buffer.from(L.hmacSha256(new Uint8Array(key), new Uint8Array(msg))).toString('hex');
    const b = crypto.createHmac('sha256', key).update(msg).digest('hex');
    assert.strictEqual(a, b);
  }
});

t('base32 ida e volta', () => {
  for (let n = 1; n <= 8; n++) {
    const bytes = new Uint8Array(n).map((_, i) => (i * 37 + n * 11) & 255);
    const enc = L.bytesToB32(bytes);
    const dec = L.b32ToBytes(enc, n);
    assert.deepStrictEqual(Array.from(dec), Array.from(bytes), 'n=' + n);
  }
});

t('gera chave no formato RP1-XXXX-...', () => {
  const k = L.gerarChave({ cod: 12345, plano: 'loja', exp: '2027-01-31' });
  assert.match(k, /^RP1(-[0-9A-Z]{4}){5}$/);
  assert.strictEqual(k.length, 3 + 20 + 5);
});

t('chave valida e le plano/validade', () => {
  const k = L.gerarChave({ cod: 98765, plano: 'pro', exp: '2027-03-15' });
  const v = L.validarChave(k, '2026-12-12');
  assert.strictEqual(v.ok, true);
  assert.strictEqual(v.cod, 98765);
  assert.strictEqual(v.plano, 'pro');
  assert.strictEqual(v.exp, '2027-03-15');
  assert.strictEqual(v.ativo, true);
  assert.strictEqual(v.dias, L.diasDesde('2027-03-15') - L.diasDesde('2026-12-12'));
});

t('chave vencida nao fica ativa', () => {
  const k = L.gerarChave({ cod: 5, plano: 'loja', exp: '2026-12-01' });
  const v = L.validarChave(k, '2026-12-12');
  assert.strictEqual(v.ok, true);
  assert.strictEqual(v.ativo, false);
  assert.match(v.motivo, /vencida/);
});

t('aceita digitacao bagunçada (minuscula, sem traço, O por 0)', () => {
  const k = L.gerarChave({ cod: 777, plano: 'loja', exp: '2027-06-30' });
  const sujo = k.toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o');
  assert.strictEqual(L.validarChave(sujo, '2026-12-12').ok, true);
});

t('recusa chave adulterada', () => {
  const k = L.gerarChave({ cod: 42, plano: 'loja', exp: '2027-06-30' });
  const chars = k.replace(/[^0-9A-Z]/g, '').split('');
  let quebradas = 0;
  for (let i = 5; i < chars.length; i++) {
    const copia = chars.slice();
    copia[i] = copia[i] === 'Z' ? 'Y' : 'Z';
    const outra = L.formatar(copia.join(''));
    if (L.validarChave(outra, '2026-12-12').ok) quebradas++;
  }
  assert.strictEqual(quebradas, 0);
});

t('recusa lixo e chave curta', () => {
  ['', 'RP1', 'RP1-ABCD', 'oi tudo bem', 'RP1-ZZZZ-ZZZZ-ZZZZ-ZZZZ-ZZZZ'].forEach((k) => {
    assert.strictEqual(L.validarChave(k, '2026-12-12').ok, false, JSON.stringify(k));
  });
});

t('mesmo codigo gera mesma chave (deterministica)', () => {
  const a = L.gerarChave({ cod: 1000, plano: 'loja', exp: '2027-01-31' });
  const b = L.gerarChave({ cod: 1000, plano: 'loja', exp: '2027-01-31' });
  assert.strictEqual(a, b);
});

t('codigo curto do cliente e estavel', () => {
  assert.strictEqual(L.codigoCurto(12345), L.codigoCurto(12345));
  assert.notStrictEqual(L.codigoCurto(12345), L.codigoCurto(12346));
  assert.strictEqual(L.codigoCurto(12345).length, 4);
});

t('planos e precos definidos', () => {
  assert.deepStrictEqual(L.PLANOS.map((p) => p.id), ['loja', 'pro', 'anual']);
  assert.strictEqual(L.PLANOS[0].preco, 29.9);
});

console.log('\n' + ok + ' testes de licenca passaram');
