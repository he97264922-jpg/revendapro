#!/usr/bin/env node
/* RevendaPRO - rotina do mes (assinaturas)
 * Uso:
 *   node tools/mensal.js resumo          -> quantos assinantes, MRR, quem vence
 *   node tools/mensal.js cobrar          -> lista para cobrar + mensagem pronta
 *   node tools/mensal.js renovar --todos -> gera as chaves do mes (so depois de receber)
 *   node tools/mensal.js email [--mes 12] -> texto do e-mail mensal para o Listmonk
 */
'use strict';
const fs = require('fs');
const path = require('path');
// carrega LIC_SECRET de .env (o segredo nao fica no arquivo)
try { const t = require('fs').readFileSync(require('path').join(__dirname, '..', '..', '.env'), 'utf8'); const m = /LIC_SECRET=(.+)/.exec(t); if (m && !process.env.LIC_SECRET) process.env.LIC_SECRET = m[1].trim(); } catch (e) {}
if (!process.env.LIC_SECRET) process.env.LIC_SECRET = 'segredo-dev-teste';
const L = require('../lic.js');

const ARQ = path.join(__dirname, '..', 'dados', 'clientes.json');
const PRECO = { loja: 29.9, pro: 99.9, anual: 297.0 };
const NOME_PLANO = { loja: 'Loja', pro: 'Pro', anual: 'Anual' };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const brl = (n) => 'R$ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const br = (iso) => String(iso || '').split('-').reverse().join('/');
const hoje = () => L.isoDe(new Date());
const dias = (iso) => L.diasDesde(iso) - L.diasDesde(hoje());

function carregar() {
  try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) { return { clientes: [] }; }
}
function ativos(db) {
  return db.clientes.filter((c) => c.exp && dias(c.exp) >= 0);
}
function vencendo(db, janela) {
  return db.clientes.filter((c) => c.exp && dias(c.exp) >= 0 && dias(c.exp) <= janela);
}
function vencidos(db) {
  return db.clientes.filter((c) => !c.exp || dias(c.exp) < 0);
}
function mrr(db) {
  return ativos(db).reduce((s, c) => {
    const p = PRECO[c.plano] || PRECO.loja;
    return s + (c.plano === 'anual' ? p / 12 : p);
  }, 0);
}
function liquido(v) { return v * (1 - 0.0449); }

function resumo(db) {
  const a = ativos(db), v = vencidos(db), w = vencendo(db, 7);
  console.log('== RevendaPRO · ' + br(hoje()) + ' ==');
  console.log('assinantes ativos : ' + a.length);
  console.log('vencendo em 7 dias: ' + w.length + (w.length ? ' (' + w.map((c) => c.nome).join(', ') + ')' : ''));
  console.log('vencidos          : ' + v.length + (v.length ? ' (' + v.map((c) => c.nome).join(', ') + ')' : ''));
  console.log('MRR bruto         : ' + brl(mrr(db)));
  console.log('MRR liquido (MP)  : ' + brl(liquido(mrr(db))));
  console.log('receita do mes    : ' + brl(liquido(a.reduce((s, c) => s + (PRECO[c.plano] || PRECO.loja), 0))));
  if (a.length < 4) console.log('\nfaltam ' + (4 - a.length) + ' assinante(s) para pagar a internet de R$ 100');
}

function cobrar(db) {
  const lista = db.clientes.filter((c) => !c.exp || dias(c.exp) <= 7);
  if (!lista.length) return console.log('ninguem para cobrar agora — todos em dia');
  lista.sort((a, b) => String(a.exp).localeCompare(String(b.exp)));
  lista.forEach((c) => {
    const d = c.exp ? dias(c.exp) : -999;
    const situacao = d < 0 ? 'VENCIDO há ' + (-d) + ' dia(s)' : d === 0 ? 'vence hoje' : 'vence em ' + d + ' dia(s)';
    const valor = PRECO[c.plano] || PRECO.loja;
    console.log('--- ' + c.nome + ' · ' + (NOME_PLANO[c.plano] || c.plano) + ' · ' + situacao + ' ---');
    console.log('valor: ' + brl(valor) + (c.exp ? ' · venceu/vence ' + br(c.exp) : ''));
    const zap = String(c.whats || '').replace(/\D/g, '');
    console.log('mensagem:');
    console.log('  Oi ' + c.nome.split(' ')[0] + '! Passando para lembrar da renovação do RevendaPRO (' +
      brl(valor) + '/mês). Posso mandar o link de pagamento? Assim que cair, libero seu acesso na hora.');
    console.log(zap ? '  https://wa.me/' + zap + '?text=' + encodeURIComponent('Oi ' + c.nome.split(' ')[0] + '! Passando para lembrar da renovação do RevendaPRO (' + brl(valor) + '/mês). Posso mandar o link de pagamento?') : '  (sem WhatsApp cadastrado)');
    if (c.email) console.log('  e-mail: ' + c.email);
    console.log('');
  });
}

function email(db, mesArg) {
  const mes = mesArg ? +mesArg : (new Date().getMonth() + 1);
  const nomeMes = MESES[mes - 1] || MESES[new Date().getMonth()];
  const a = ativos(db).length;
  const texto = `Assunto: RevendaPRO — o que mudou em ${nomeMes} e o que vem aí

Oi, tudo bem?

Este é o resumo do mês do RevendaPRO, o e-mail que eu mando para todo mundo que usa o painel.

O QUE MELHOROU
- (escreva aqui 1 a 3 melhorias que você fez no app neste mês)
- Exemplo: agora dá para filtrar o estoque por "parados há 30 dias" e ver o prejuízo de cada aparelho encalhado.

QUEM ESTÁ USANDO
${a} loja(s) usam o RevendaPRO hoje. Cada uma controla o próprio estoque no próprio celular — os dados não saem do aparelho de ninguém.

DICA DO MÊS
- Antes de comprar um aparelho, coloque o custo e o preço que pretende vender. O painel já mostra a margem e avisa se está abaixo da sua meta.

O QUE VEM AÍ
- (escreva o próximo passo: relatório em PDF, backup automático, etiqueta de garantia...)

COBRANÇA
- Sua assinatura é mensal e o Mercado Pago cobra automático no cartão. Se quiser trocar o cartão ou cancelar, é na sua conta do Mercado Pago, em Assinaturas.

Responda este e-mail contando o que está faltando no painel. É assim que eu escolho o que construir.

Abraço,
(seu nome) — RevendaPRO`;
  console.log(texto);
  console.log('\n--- para colar no Listmonk (HTML) ---');
  const html = texto.split('\n\n').map((p) => '<p>' + p.replace(/\n/g, '<br>') + '</p>').join('\n');
  console.log(html);
}

const cmd = process.argv[2] || 'resumo';
const o = {};
process.argv.slice(3).forEach((a, i, arr) => {
  if (a.startsWith('--')) o[a.slice(2)] = arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true;
});
const db = carregar();

if (cmd === 'resumo') resumo(db);
else if (cmd === 'cobrar') cobrar(db);
else if (cmd === 'email') email(db, o.mes);
else if (cmd === 'renovar') {
  console.log('use: node tools/emitir.js renovar --todos');
} else {
  console.log('comandos: resumo | cobrar | email | renovar');
}
