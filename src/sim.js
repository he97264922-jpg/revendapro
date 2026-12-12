/* Simulacao da loja + simulacao do negocio (produto digital)
 * Roda com: node sim.js
 */
const RP = require('./core.js');

/* ---------- 1. gerador de loja (mesma logica do demo) ---------- */
function gerarLoja(seed, dias) {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const catalogo = [
    ['iPhone 11 64GB', 1450, 1899], ['iPhone 11 128GB', 1650, 2150],
    ['iPhone 12 64GB', 1900, 2450], ['iPhone 12 128GB', 2100, 2699],
    ['iPhone 13 128GB', 2650, 3299], ['iPhone 13 256GB', 2950, 3699],
    ['iPhone 14 128GB', 3400, 4199], ['iPhone XR 64GB', 1100, 1499],
    ['Galaxy S21 128GB', 1350, 1799], ['Galaxy S22 128GB', 1750, 2299],
    ['Galaxy A54 128GB', 1100, 1449], ['Galaxy A34 128GB', 900, 1199],
    ['Moto G84 256GB', 950, 1249], ['Moto G54 128GB', 750, 999],
    ['Redmi Note 12 128GB', 800, 1099], ['Poco X5 256GB', 1050, 1399],
    ['Galaxy S20 FE 128GB', 1200, 1599], ['iPhone SE 2020 64GB', 950, 1299]
  ];
  const forn = ['Atacado Center', 'Particular', 'Troca', 'Leilão', 'Fornecedor SP'];
  const cli = ['Marcos', 'Julia', 'Rafael', 'Camila', 'Antônio', 'Bruna', 'Diego', 'Patrícia', 'Lucas', 'Fernanda'];
  const forms = ['Pix', 'Pix', 'Pix', 'Cartão', 'Cartão', 'Dinheiro', 'Fiado', 'Troca'];
  const hoje = new Date();
  const iso = (diasAtras) => {
    const d = new Date(hoje.getTime() - diasAtras * 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const st = RP.estadoInicial();
  const compras = Math.round(dias / 92 * 41);
  for (let k = 0; k < compras; k++) {
    const it = pick(catalogo);
    const entradaDias = Math.floor(rnd() * dias);
    const dev = RP.novoAparelho({
      modelo: it[0],
      custo: it[1] + Math.round((rnd() * 120 - 60) / 10) * 10,
      preco: it[2] + Math.round((rnd() * 160 - 80) / 10) * 10,
      imei: String(350000000000000 + Math.floor(rnd() * 899999999999)),
      entrada: iso(entradaDias),
      fornecedor: pick(forn)
    });
    if (entradaDias > 4 && rnd() < 0.86) {
      const diasVenda = Math.max(2, Math.floor(entradaDias * (0.25 + rnd() * 0.55)));
      const precoVenda = dev.preco - Math.round((rnd() * 150) / 10) * 10;
      const forma = pick(forms);
      dev.status = 'vendido';
      dev.venda = {
        preco: Math.max(dev.custo + 80, precoVenda),
        data: iso(Math.max(0, entradaDias - diasVenda)),
        forma,
        cliente: pick(cli)
      };
      if (forma === 'Fiado' && rnd() < 0.55) {
        st.fiados.push({ id: 'f' + k, cliente: dev.venda.cliente, valor: dev.venda.preco, data: dev.venda.data, pago: rnd() < 0.4 });
      }
    }
    st.devices.push(dev);
  }
  return st;
}

/* ---------- 2. rodar 6 meses ---------- */
const dias = 183;
const st = gerarLoja(7, dias);
const hoje = RP.todayISO();
const meses = RP.serieMeses(st, 6, hoje);
const r = RP.resumo(st, hoje.slice(0, 7), hoje);

// invariantes
const devs = st.devices;
const vendidos = devs.filter(d => d.status === 'vendido');
const emEstoque = devs.filter(d => d.status !== 'vendido');
console.assert(vendidos.length + emEstoque.length === devs.length, 'conjunto estoque+vendidos != total');
console.assert(devs.every(d => d.status !== 'vendido' || (d.venda && d.venda.preco > 0 && d.venda.data)), 'venda sem dados');
console.assert(devs.every(d => d.custo > 0), 'aparelho sem custo');
console.assert(devs.every(d => !d.venda || RP.parseISO(d.venda.data) >= RP.parseISO(d.entrada)), 'venda antes da entrada');

const totalReceita = meses.reduce((s, m) => s + m.receita, 0);
const totalLucro = meses.reduce((s, m) => s + m.lucro, 0);
const totalQtd = meses.reduce((s, m) => s + m.qtd, 0);
const mesesAtivos = meses.filter(m => m.qtd > 0).length;

console.log('=== SIMULACAO: loja de celular, 6 meses ===');
console.log('aparelhos comprados ....: ' + devs.length);
console.log('vendidos ...............: ' + vendidos.length);
console.log('em estoque hoje ........: ' + emEstoque.length + ' (' + RP.brl(r.estoqueCusto) + ' a custo)');
console.log('receita 6 meses ........: ' + RP.brl(totalReceita));
console.log('lucro 6 meses ..........: ' + RP.brl(totalLucro) + '  (' + RP.pct(totalLucro / totalReceita * 100) + ' da receita)');
console.log('vendas .................: ' + totalQtd + '  (' + (totalQtd / mesesAtivos).toFixed(1) + '/mes)');
console.log('lucro medio por venda ..: ' + RP.brl(totalLucro / totalQtd));
console.log('lucro medio por mes ....: ' + RP.brl(totalLucro / mesesAtivos));
console.log('');
console.log('mes      vendas   receita        lucro');
meses.forEach(m => {
  console.log(m.mes + '   ' + String(m.qtd).padStart(6) + '   ' + RP.brl(m.receita).padStart(12) + '   ' + RP.brl(m.lucro).padStart(11));
});
console.log('');
console.log('giro do estoque ........: ' + (totalQtd / Math.max(1, emEstoque.length)).toFixed(1) + ' vendas por aparelho em estoque (6m)');
console.log('capital medio parado ...: ' + RP.brl(r.estoqueCusto));
console.log('fiado em aberto ........: ' + RP.brl(r.fiadoAberto));
console.log('parados 30+ / 60+ ......: ' + r.parados30 + ' / ' + r.parados60);

/* ---------- 3. o negocio do produto ---------- */
const PRECO = 47.0;
const KIWIFY = 0.0899, KIWIFY_FIXO = 2.49;
const liquido = PRECO - (PRECO * KIWIFY + KIWIFY_FIXO);

function cenario(nome, meses_, visitasMes, convPagina, convCompra) {
  const vendasMes = visitasMes * convPagina * convCompra;
  const bruto = vendasMes * PRECO;
  const liq = vendasMes * liquido;
  console.log(
    nome.padEnd(12) +
    ' | visitas/mes ' + String(Math.round(visitasMes)).padStart(6) +
    ' | vendas/mes ' + vendasMes.toFixed(1).padStart(5) +
    ' | bruto/mes ' + RP.brl(bruto).padStart(10) +
    ' | liquido/mes ' + RP.brl(liq).padStart(10) +
    ' | 6 meses ' + RP.brl(liq * 6).padStart(11)
  );
  return { vendasMes, bruto, liq };
}

console.log('\n=== SIMULACAO: venda do produto (R$ ' + PRECO.toFixed(2).replace('.', ',') + ', Kiwify 8,99% + R$ 2,49) ===');
console.log('liquido por venda ......: ' + RP.brl(liquido));
console.log('vendas para pagar 1 mes de internet (R$ 100): ' + Math.ceil(100 / liquido));
console.log('');
cenario('conservador', 6, 800, 0.04, 0.02);
cenario('realista', 6, 3000, 0.05, 0.025);
cenario('bom', 6, 8000, 0.06, 0.03);
cenario('viral', 6, 25000, 0.05, 0.025);

/* ---------- 4. valor para o lojista (justifica o preco) ---------- */
const lucroMedioVenda = totalLucro / totalQtd;
console.log('\n=== VALOR PARA O LOJISTA ===');
console.log('lucro medio por aparelho vendido .......: ' + RP.brl(lucroMedioVenda));
console.log('1 venda que ele deixa de errar no preco .: ' + RP.brl(lucroMedioVenda * 0.15) + ' (15% de desconto evitado)');
console.log('preco do produto .......................: ' + RP.brl(PRECO));
console.log('paga-se com ............................: ' + (PRECO / (lucroMedioVenda * 0.15)).toFixed(2) + ' venda nao-errada');
console.log('economia de tempo (30 min/semana x R$ 30/h): ' + RP.brl(65) + '/mes');
