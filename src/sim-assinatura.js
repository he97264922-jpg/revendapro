#!/usr/bin/env node
/* RevendaPRO - simulacao do negocio de assinatura
 * Uso: node sim-assinatura.js [--json]
 * Todos os numeros saem de hipoteses explicitas, para trocar e rodar de novo.
 */
'use strict';

const PRECO = { loja: 29.9, pro: 99.9, anual: 297.0 };
const TAXA_MP = 0.0449;          // credito "na hora" na pagina oficial de assinaturas do MP
const TAXA_MP_STRESS = 0.0699;   // cenario ruim (taxa cheia/parcelado/antifraude)
const CHURN_MES = 0.08;          // 8% ao mes (conservador para app de nicho com uso diario)
const TRIAL_DIAS = 7;
const CONV_TRIAL = 0.40;         // 40% de quem testa 7 dias vira assinante
const VISITA_TRIAL = 0.03;       // 3% das visitas na pagina comecam o teste
const INTERNET = 100;            // conta de internet do mes (custo fixo)
const TEMPO_SUPORTE_MIN = 12;    // minutos por cliente/mes
const VALOR_HORA = 25;           // quanto vale a hora do trabalho

const brl = (n) => 'R$ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const pct = (n) => (n * 100).toFixed(1).replace('.', ',') + '%';

function liquido(preco, taxa) { return preco * (1 - taxa); }

function cenario(visitas, preco, opts) {
  opts = opts || {};
  const churn = opts.churn != null ? opts.churn : CHURN_MES;
  const conv = opts.conv || CONV_TRIAL;
  const vt = opts.vt || VISITA_TRIAL;
  const taxa = opts.taxa != null ? opts.taxa : TAXA_MP;
  const novos = visitas * vt * conv;
  const liq = liquido(preco, taxa);
  const ltv = liq / churn;
  const mesesMedios = 1 / churn;
  const suporte = (TEMPO_SUPORTE_MIN / 60) * VALOR_HORA;
  const margemCliente = liq - suporte;
  return {
    visitas, preco, taxa, novos, liq, ltv, mesesMedios,
    margemCliente,
    clientes12m: Array.from({ length: 12 }, (_, i) => {
      // coorte de novos por mes com churn composto
      let n = 0;
      for (let m = 0; m <= i; m++) n += novos * Math.pow(1 - churn, i - m);
      return n;
    }),
  };
}

function tabela() {
  const linhas = [];
  [800, 3000, 8000, 25000].forEach((v) => {
    const c = cenario(v, PRECO.loja);
    const mrr12 = c.clientes12m[11] * c.liq;
    linhas.push({
      visitas: v,
      testes: Math.round(v * VISITA_TRIAL),
      novos: +c.novos.toFixed(1),
      clientes12m: Math.round(c.clientes12m[11]),
      mrr12: mrr12,
      lucro12: mrr12 - INTERNET,
      ltv: c.ltv,
      payback: c.liq > 0 ? 'imediato' : '—',
    });
  });
  return linhas;
}

function main() {
  const json = process.argv.includes('--json');
  const c = cenario(3000, PRECO.loja);
  const out = {
    preco: PRECO,
    taxa: TAXA_MP,
    churn: CHURN_MES,
    conversao: CONV_TRIAL,
    liquidoLoja: +liquido(PRECO.loja, TAXA_MP).toFixed(2),
    ltvLoja: +c.ltv.toFixed(2),
    mesesMedios: +c.mesesMedios.toFixed(1),
    breakEvenInternet: Math.ceil(INTERNET / liquido(PRECO.loja, TAXA_MP)),
    tabela: tabela(),
    planos: Object.keys(PRECO).map((id) => {
      const liq = liquido(PRECO[id], TAXA_MP);
      const churnPlano = id === 'anual' ? 0.45 : CHURN_MES; // anual renova ou nao 1x por ano
      return {
        id, preco: PRECO[id], liquido: +liq.toFixed(2),
        ltv: +(liq / churnPlano).toFixed(2),
        breakEven: Math.ceil(INTERNET / liq),
        liquidoStress: +liquido(PRECO[id], TAXA_MP_STRESS).toFixed(2),
      };
    }),
  };
  if (json) return console.log(JSON.stringify(out, null, 1));

  console.log('=== RevendaPRO · assinatura ===\n');
  console.log('preco do plano Loja: ' + brl(PRECO.loja) + '/mes');
  console.log('taxa Mercado Pago (credito na hora): ' + pct(TAXA_MP) + ' -> liquido ' + brl(out.liquidoLoja) + '/mes');
  console.log('churn ' + pct(CHURN_MES) + '/mes -> tempo medio ' + out.mesesMedios.toFixed(1) + ' meses, LTV ' + brl(out.ltvLoja));
  console.log('para pagar a internet de ' + brl(INTERNET) + ': ' + out.breakEvenInternet + ' assinantes\n');

  console.log('visitas/mes | testes | novos/mes | assinantes em 12m | MRR em 12m | lucro (menos internet)');
  out.tabela.forEach((l) => {
    console.log(
      String(l.visitas).padStart(11) + ' |' + String(l.testes).padStart(7) + ' |' +
      String(l.novos).padStart(10) + ' |' + String(l.clientes12m).padStart(18) + ' |' +
      l.mrr12.toFixed(0).padStart(10) + ' | ' + l.lucro12.toFixed(0).padStart(6)
    );
  });
  console.log('\nplanos (liquido e LTV com churn de ' + pct(CHURN_MES) + '):');
  out.planos.forEach((p) => {
    console.log('  ' + (p.id + '      ').slice(0, 6) + brl(p.preco).padStart(9) + '  liquido ' +
      brl(p.liquido).padStart(9) + '  LTV ' + brl(p.ltv).padStart(10) +
      '  break-even ' + p.breakEven + ' clientes');
  });
  console.log('\ncenario de taxa ruim (' + pct(TAXA_MP_STRESS) + '): Loja liquido ' + brl(out.planos[0].liquidoStress) + '/mes');
  console.log('venda unica R$ 47 no Kiwify (8,99% + R$ 2,49): liquido ' + brl(47 * (1 - 0.0899) - 2.49) + ' uma vez');
}

main();
