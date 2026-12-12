const assert = require('assert');
const RP = require('../core.js');

let n = 0;
function t(name, fn) { fn(); n++; console.log('  ok  ' + name); }

const D = (o) => RP.novoAparelho(Object.assign({ modelo: 'X', custo: 1000, preco: 1300, entrada: '2026-01-10' }, o));

t('margem e percentual', () => {
  const d = D({ custo: 1000, preco: 1500 });
  assert.strictEqual(RP.margemAlvo(d), 500);
  assert.strictEqual(RP.margemPct(d), 50);
});

t('dias parado', () => {
  const d = D({ entrada: '2026-01-01' });
  assert.strictEqual(RP.diasParado(d, '2026-01-31'), 30);
  assert.strictEqual(RP.diasParado(D({ entrada: '2026-03-01' }), '2026-01-01'), 0); // nunca negativo
  const vendido = D({ status: 'vendido', venda: { preco: 1400, data: '2026-01-20', forma: 'Pix' } });
  assert.strictEqual(RP.diasParado(vendido, '2026-06-01'), 0);
});

t('lucro da venda e validade', () => {
  const d = D({ custo: 900, status: 'vendido', venda: { preco: 1250, data: '2026-02-03', forma: 'Pix' } });
  assert.strictEqual(RP.lucroVenda(d), 350);
  assert.strictEqual(RP.vendaValida(d), true);
  assert.strictEqual(RP.vendaValida(D({ status: 'vendido', venda: { preco: 0, data: '2026-02-03' } })), false);
  assert.strictEqual(RP.vendaValida(D({ status: 'vendido', venda: null })), false);
});

t('resumo do mes (receita, custo, lucro, ticket, margem)', () => {
  const st = { settings: {}, devices: [
    D({ custo: 1500, status: 'vendido', venda: { preco: 2000, data: '2026-02-05', forma: 'Pix' } }),
    D({ custo: 1400, status: 'vendido', venda: { preco: 1800, data: '2026-02-20', forma: 'Cartão' } }),
    D({ custo: 1000, status: 'vendido', venda: { preco: 1200, data: '2026-01-15', forma: 'Pix' } }), // outro mes
    D({ custo: 900, preco: 1200, entrada: '2026-01-01' }) // em estoque
  ], fiados: [{ valor: 200, pago: false }, { valor: 100, pago: true }] };
  const r = RP.resumo(st, '2026-02', '2026-02-28');
  assert.strictEqual(r.receita, 3800);
  assert.strictEqual(r.custoVendido, 2900);
  assert.strictEqual(r.lucro, 900);
  assert.strictEqual(r.qtdVendida, 2);
  assert.strictEqual(r.ticketMedio, 1900);
  assert.strictEqual(r.margemMediaPct, 31);
  assert.strictEqual(r.estoqueQtd, 1);
  assert.strictEqual(r.estoqueCusto, 900);
  assert.strictEqual(r.lucroPotencial, 300);
  assert.strictEqual(r.fiadoAberto, 200);
  assert.strictEqual(r.parados30, 1);
});

t('resumo vazio nao quebra', () => {
  const r = RP.resumo({ devices: [], fiados: [] }, '2026-02', '2026-02-28');
  assert.strictEqual(r.lucro, 0);
  assert.strictEqual(r.ticketMedio, 0);
  assert.strictEqual(r.margemMediaPct, 0);
});

t('serie de 6 meses', () => {
  const st = { devices: [D({ custo: 1000, status: 'vendido', venda: { preco: 1400, data: '2026-04-10', forma: 'Pix' } })], fiados: [] };
  const s = RP.serieMeses(st, 6, '2026-06-15');
  assert.strictEqual(s.length, 6);
  assert.deepStrictEqual(s.map(x => x.mes), ['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06']);
  assert.strictEqual(s[3].lucro, 400);
  assert.strictEqual(s[5].lucro, 0);
});

t('top modelos ordena por lucro', () => {
  const st = { devices: [
    D({ modelo: 'iPhone 13', custo: 2600, status: 'vendido', venda: { preco: 3000, data: '2026-02-01' } }),
    D({ modelo: 'iPhone 13', custo: 2500, status: 'vendido', venda: { preco: 2900, data: '2026-02-02' } }),
    D({ modelo: 'Moto G54', custo: 800, status: 'vendido', venda: { preco: 1500, data: '2026-02-03' } })
  ] };
  const top = RP.topModelos(st, 2);
  assert.strictEqual(top[0].modelo, 'iPhone 13'); // 400 + 400 = 800 de lucro
  assert.strictEqual(top[0].qtd, 2);
  assert.strictEqual(top[0].lucro, 800);
  assert.strictEqual(top[1].modelo, 'Moto G54'); // 700
});

t('anuncio gerado', () => {
  const txt = RP.gerarAnuncio(D({ modelo: 'iPhone 12 128GB', preco: 2699 }), { loja: 'Cell Prime', garantia: '3 meses' });
  assert.ok(txt.includes('iPhone 12 128GB'));
  assert.ok(txt.includes('R$ 2.699,00'));
  assert.ok(txt.includes('Cell Prime'));
  assert.ok(txt.includes('3 meses'));
});

t('link whatsapp', () => {
  assert.strictEqual(RP.linkWhats('11988887777', 'oi').startsWith('https://wa.me/5511988887777?text=oi'), true);
  assert.strictEqual(RP.linkWhats('5511988887777', 'a').startsWith('https://wa.me/5511988887777'), true);
  assert.strictEqual(RP.linkWhats('', 'a').startsWith('https://wa.me/?text=a'), true);
});

t('mensagem de cobranca', () => {
  const m = RP.mensagemCobranca({ cliente: 'Marcos Silva', valor: 350 }, 'Cell Prime');
  assert.ok(m.includes('Marcos'));
  assert.ok(m.includes('R$ 350,00'));
  assert.ok(m.includes('Cell Prime'));
});

t('validacao de aparelho', () => {
  assert.strictEqual(RP.validarAparelho(D({ modelo: 'iPhone', custo: 100, preco: 200 })).length, 0);
  assert.ok(RP.validarAparelho(D({ modelo: '', })).some(e => /modelo/i.test(e)));
  assert.ok(RP.validarAparelho(D({ custo: 0 })).some(e => /custo/i.test(e)));
  assert.ok(RP.validarAparelho(D({ custo: 1500, preco: 1000 })).some(e => /abaixo do custo/i.test(e)));
  assert.ok(RP.validarAparelho(D({ imei: '123' })).some(e => /IMEI/i.test(e)));
});

t('csv escapa e exporta', () => {
  const st = { devices: [D({ modelo: 'iPhone "13"; 128GB', imei: '350000000000001', custo: 2600, preco: 3299, fornecedor: 'A;B', entrada: '2026-01-05' })] };
  const csv = RP.exportarCSV(st);
  assert.ok(csv.split('\n')[0].startsWith('modelo;imei;custo;preco;entrada'));
  assert.ok(csv.includes('"iPhone ""13""; 128GB"'));
  assert.ok(csv.includes('"A;B"'));
  assert.ok(csv.includes('2600'.replace('.', ',')));
});

t('sanear estado invalido', () => {
  assert.deepStrictEqual(RP.sanearEstado(null).devices, []);
  assert.strictEqual(RP.sanearEstado({ devices: 'x' }).devices.length, 0);
  assert.strictEqual(RP.sanearEstado({ devices: [{ modelo: 'A', custo: '100', preco: '200' }] }).devices[0].custo, 100);
});

t('arredondamento de centavos', () => {
  assert.strictEqual(RP.round2(10.005), 10.01);
  assert.strictEqual(RP.round2(0.1 + 0.2), 0.3);
  assert.strictEqual(RP.brl(1234.5), 'R$ 1.234,50');
  assert.strictEqual(RP.pct(31.04), '31%');
});

console.log('\n' + n + ' testes passaram');
