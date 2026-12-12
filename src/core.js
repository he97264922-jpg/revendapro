/* RevendaPRO - nucleo de calculo (puro, testavel)
 * Sem dependencias. Roda no navegador (window.RP) e no Node (module.exports).
 */
(function (root) {
  'use strict';

  var MS_DAY = 86400000;

  function todayISO(d) {
    d = d || new Date();
    var tz = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tz).toISOString().slice(0, 10);
  }

  function parseISO(s) {
    if (!s) return null;
    var p = String(s).slice(0, 10).split('-');
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }

  function diasEntre(a, b) {
    var da = parseISO(a), db = parseISO(b);
    if (!da || !db) return 0;
    return Math.round((db - da) / MS_DAY);
  }

  function round2(n) { return Math.round((+n || 0) * 100) / 100; }

  function brl(n) {
    n = +n || 0;
    return 'R$ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function pct(n) {
    return (Math.round((+n || 0) * 10) / 10).toString().replace('.', ',') + '%';
  }

  // ---------- aparelho ----------
  function novoAparelho(o) {
    o = o || {};
    return {
      id: o.id || ('d' + Math.random().toString(36).slice(2, 9)),
      modelo: (o.modelo || '').trim(),
      imei: (o.imei || '').replace(/\D/g, ''),
      custo: round2(o.custo),
      preco: round2(o.preco),
      entrada: o.entrada || todayISO(),
      fornecedor: (o.fornecedor || '').trim(),
      status: o.status === 'vendido' ? 'vendido' : 'estoque',
      venda: o.venda || null // {preco, data, forma, cliente}
    };
  }

  function margemAlvo(dev) { return round2((+dev.preco || 0) - (+dev.custo || 0)); }

  function margemPct(dev) {
    var c = +dev.custo || 0;
    if (c <= 0) return 0;
    return Math.round((margemAlvo(dev) / c) * 1000) / 10;
  }

  function diasParado(dev, hoje) {
    if (!dev || dev.status === 'vendido') return 0;
    return Math.max(0, diasEntre(dev.entrada, hoje || todayISO()));
  }

  function lucroVenda(dev) {
    if (!dev || dev.status !== 'vendido' || !dev.venda) return 0;
    return round2((+dev.venda.preco || 0) - (+dev.custo || 0));
  }

  function vendaValida(dev) {
    if (!dev || dev.status !== 'vendido' || !dev.venda) return false;
    return +dev.venda.preco > 0 && !!parseISO(dev.venda.data);
  }

  // ---------- resumo ----------
  function mesDe(iso) { return String(iso || '').slice(0, 7); }

  function resumo(state, mes, hoje) {
    mes = mes || todayISO().slice(0, 7);
    hoje = hoje || todayISO();
    var devs = state.devices || [];
    var vendidos = devs.filter(function (d) { return vendaValida(d) && mesDe(d.venda.data) === mes; });
    var receita = 0, custo = 0;
    vendidos.forEach(function (d) { receita += +d.venda.preco || 0; custo += +d.custo || 0; });
    var estoque = devs.filter(function (d) { return d.status !== 'vendido'; });
    var estoqueCusto = 0, estoquePreco = 0, parados30 = 0, parados60 = 0;
    estoque.forEach(function (d) {
      estoqueCusto += +d.custo || 0;
      estoquePreco += +d.preco || 0;
      var dias = diasParado(d, hoje);
      if (dias >= 30) parados30++;
      if (dias >= 60) parados60++;
    });
    var fiadoAberto = (state.fiados || []).filter(function (f) { return !f.pago; })
      .reduce(function (s, f) { return s + (+f.valor || 0); }, 0);

    return {
      mes: mes,
      qtdVendida: vendidos.length,
      receita: round2(receita),
      custoVendido: round2(custo),
      lucro: round2(receita - custo),
      ticketMedio: vendidos.length ? round2(receita / vendidos.length) : 0,
      margemMediaPct: custo > 0 ? Math.round(((receita - custo) / custo) * 1000) / 10 : 0,
      estoqueQtd: estoque.length,
      estoqueCusto: round2(estoqueCusto),
      estoquePreco: round2(estoquePreco),
      lucroPotencial: round2(estoquePreco - estoqueCusto),
      parados30: parados30,
      parados60: parados60,
      fiadoAberto: round2(fiadoAberto),
      vendidos: vendidos
    };
  }

  function serieMeses(state, n, hoje) {
    n = n || 6;
    hoje = hoje || todayISO();
    var base = parseISO(hoje);
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(base.getFullYear(), base.getMonth() - i, 1);
      var m = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      var r = resumo(state, m, hoje);
      out.push({ mes: m, lucro: r.lucro, receita: r.receita, qtd: r.qtdVendida });
    }
    return out;
  }

  function topModelos(state, n) {
    n = n || 3;
    var m = {};
    (state.devices || []).forEach(function (d) {
      if (!vendaValida(d)) return;
      var k = d.modelo || 'Sem nome';
      if (!m[k]) m[k] = { modelo: k, qtd: 0, lucro: 0 };
      m[k].qtd++;
      m[k].lucro = round2(m[k].lucro + lucroVenda(d));
    });
    return Object.keys(m).map(function (k) { return m[k]; })
      .sort(function (a, b) { return b.lucro - a.lucro; }).slice(0, n);
  }

  // ---------- anuncio ----------
  function gerarAnuncio(dev, opts) {
    opts = opts || {};
    var loja = (opts.loja || '').trim();
    var garantia = opts.garantia || '3 meses';
    var linhas = [];
    linhas.push('📱 ' + (dev.modelo || 'Celular') + ' — ' + brl(dev.preco));
    linhas.push('');
    linhas.push('✅ Usado, revisado e funcionando 100%');
    linhas.push('🔋 Bateria testada • 📷 Câmeras ok • 🔓 Desbloqueado');
    linhas.push('🛡️ Garantia de ' + garantia);
    linhas.push('');
    linhas.push('💳 Aceito cartão, Pix e troca com volta');
    if (loja) linhas.push('📍 ' + loja);
    linhas.push('');
    linhas.push('Chama no WhatsApp e garanta o seu 👇');
    return linhas.join('\n');
  }

  function linkWhats(telefone, texto) {
    var t = String(telefone || '').replace(/\D/g, '');
    if (t && t.length <= 11) t = '55' + t;
    return 'https://wa.me/' + t + '?text=' + encodeURIComponent(texto || '');
  }

  function mensagemCobranca(fiado, loja) {
    var nome = (fiado.cliente || '').split(' ')[0] || 'amigo(a)';
    var v = brl(fiado.valor);
    return 'Oi ' + nome + ', tudo bem? Passando pra lembrar do saldo de ' + v +
      ' do seu aparelho' + (loja ? ' aqui na ' + loja : '') +
      '. Se quiser, mando o Pix. Obrigado! 🙏';
  }

  function mensagemProntaEntrega(dev, loja) {
    var n = (dev.cliente || '').split(' ')[0] || '';
    return 'Oi ' + (n || 'tudo bem') + '! Seu ' + (dev.modelo || 'aparelho') +
      ' já está pronto pra retirada' + (loja ? ' na ' + loja : '') + '. Pode vir buscar quando quiser. 📱✅';
  }

  // ---------- validacao ----------
  function validarAparelho(dev) {
    var erros = [];
    if (!dev.modelo || dev.modelo.length < 2) erros.push('Informe o modelo do aparelho.');
    if (+dev.custo <= 0) erros.push('O custo precisa ser maior que zero.');
    if (+dev.preco <= 0) erros.push('O preço de venda precisa ser maior que zero.');
    if (+dev.preco > 0 && +dev.custo > 0 && +dev.preco < +dev.custo) erros.push('Preço abaixo do custo: você perderia dinheiro.');
    if (dev.imei && dev.imei.length !== 15) erros.push('IMEI deve ter 15 dígitos (ou deixe em branco).');
    return erros;
  }

  // ---------- backup ----------
  function csvEscape(v) {
    var s = v == null ? '' : String(v);
    if (/[";\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function exportarCSV(state) {
    var head = ['modelo', 'imei', 'custo', 'preco', 'entrada', 'fornecedor', 'status', 'venda_preco', 'venda_data', 'venda_forma', 'lucro'];
    var linhas = [head.join(';')];
    (state.devices || []).forEach(function (d) {
      linhas.push([
        d.modelo, d.imei, String(d.custo).replace('.', ','), String(d.preco).replace('.', ','),
        d.entrada, d.fornecedor, d.status,
        d.venda ? String(d.venda.preco).replace('.', ',') : '',
        d.venda ? d.venda.data : '',
        d.venda ? d.venda.forma : '',
        d.status === 'vendido' ? String(lucroVenda(d)).replace('.', ',') : ''
      ].map(csvEscape).join(';'));
    });
    return linhas.join('\n');
  }

  function estadoInicial() {
    return { version: 1, settings: { loja: 'Minha Loja', garantia: '3 meses', metaMargem: 20 }, devices: [], fiados: [], lic: null };
  }

  function sanearLic(l) {
    if (!l || typeof l !== 'object') return null;
    return {
      trialIni: typeof l.trialIni === 'string' ? l.trialIni.slice(0, 10) : null,
      maiorData: typeof l.maiorData === 'string' ? l.maiorData.slice(0, 10) : null,
      chave: typeof l.chave === 'string' ? l.chave : null,
      exp: typeof l.exp === 'string' ? l.exp.slice(0, 10) : null,
      plano: typeof l.plano === 'string' ? l.plano : null,
      cod: typeof l.cod === 'number' ? l.cod : null,
      ativadaEm: typeof l.ativadaEm === 'string' ? l.ativadaEm.slice(0, 10) : null
    };
  }

  function sanearEstado(s) {
    if (!s || typeof s !== 'object') return estadoInicial();
    var base = estadoInicial();
    base.settings = Object.assign(base.settings, s.settings || {});
    base.devices = Array.isArray(s.devices) ? s.devices.map(novoAparelho) : [];
    base.fiados = Array.isArray(s.fiados) ? s.fiados : [];
    base.lic = sanearLic(s.lic);
    return base;
  }

  var RP = {
    MS_DAY: MS_DAY,
    todayISO: todayISO, parseISO: parseISO, diasEntre: diasEntre,
    round2: round2, brl: brl, pct: pct,
    novoAparelho: novoAparelho, margemAlvo: margemAlvo, margemPct: margemPct,
    diasParado: diasParado, lucroVenda: lucroVenda, vendaValida: vendaValida,
    resumo: resumo, serieMeses: serieMeses, topModelos: topModelos,
    gerarAnuncio: gerarAnuncio, linkWhats: linkWhats,
    mensagemCobranca: mensagemCobranca, mensagemProntaEntrega: mensagemProntaEntrega,
    validarAparelho: validarAparelho, exportarCSV: exportarCSV,
    estadoInicial: estadoInicial, sanearEstado: sanearEstado, sanearLic: sanearLic
  };

  root.RP = RP;
  if (typeof module !== 'undefined' && module.exports) module.exports = RP;
})(typeof window !== 'undefined' ? window : globalThis);
