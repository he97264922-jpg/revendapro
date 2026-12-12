#!/usr/bin/env node
/* RevendaPRO - emissor de licencas (vendedor)
 * Uso:
 *   node tools/emitir.js novo --nome "Cell Prime" [--plano loja|pro|anual] [--meses 1] [--whats 55...] [--email ...]
 *   node tools/emitir.js renovar --nome "Cell Prime" [--meses 1]
 *   node tools/emitir.js renovar --todos [--meses 1]        (todo mundo que vence ate hoje + 5 dias)
 *   node tools/emitir.js listar
 *   node tools/emitir.js mensagem --nome "Cell Prime"
 *   node tools/emitir.js teste --dias 7                     (chave de teste, nao registra)
 */
'use strict';
const fs = require('fs');
const path = require('path');
// carrega LIC_SECRET de .env (o segredo nao fica no arquivo)
try { const t = require('fs').readFileSync(require('path').join(__dirname, '..', '..', '.env'), 'utf8'); const m = /LIC_SECRET=(.+)/.exec(t); if (m && !process.env.LIC_SECRET) process.env.LIC_SECRET = m[1].trim(); } catch (e) {}
if (!process.env.LIC_SECRET) process.env.LIC_SECRET = 'segredo-dev-teste';
const L = require('../lic.js');

const DIR = path.join(__dirname, '..', 'dados');
const ARQ = path.join(DIR, 'clientes.json');

function hoje() { return L.isoDe(new Date()); }
function somaDias(iso, n) {
  const d = L.parseISO(iso);
  d.setDate(d.getDate() + n);
  return L.isoDe(d);
}
function maisMeses(iso, meses) {
  const d = L.parseISO(iso);
  const dia = d.getDate();
  d.setMonth(d.getMonth() + meses);
  if (d.getDate() < dia) d.setDate(0);
  return L.isoDe(d);
}
function br(iso) { return iso.split('-').reverse().join('/'); }

function carregar() {
  try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) { return { clientes: [] }; }
}
function salvar(db) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(ARQ, JSON.stringify(db, null, 1));
}
function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      if (argv[i + 1] && !argv[i + 1].startsWith('--')) { o[k] = argv[++i]; } else { o[k] = true; }
    } else o._.push(a);
  }
  return o;
}
function achar(db, nome) {
  const n = String(nome || '').toLowerCase();
  return db.clientes.filter((c) => c.nome.toLowerCase() === n)[0];
}
function mensagem(c, chave, exp) {
  return 'Oi ' + c.nome.split(' ')[0] + '! Sua assinatura do RevendaPRO está liberada até ' + br(exp) + '.\n\n' +
    'Código: ' + chave + '\n\n' +
    'Para ativar: abra o painel > Mais > Meu plano > "Ativar licença" e cole o código.\n' +
    'Qualquer dúvida me chama por aqui.';
}

function emitir(c, meses) {
  const base = c.exp && c.exp >= hoje() ? c.exp : hoje();
  const exp = maisMeses(base, meses);
  const chave = L.gerarChave({ cod: c.cod, plano: c.plano, exp: exp });
  c.exp = exp;
  c.chave = chave;
  c.historico = c.historico || [];
  c.historico.push({ geradaEm: hoje(), chave: chave, exp: exp });
  return chave;
}

function main() {
  const cmd = process.argv[2];
  const o = args(process.argv.slice(3));
  const db = carregar();

  if (cmd === 'novo') {
    if (!o.nome) return erro('faltou --nome');
    if (achar(db, o.nome)) return erro('já existe cliente com esse nome (use renovar)');
    const usados = db.clientes.map((c) => c.cod);
    let cod = Math.floor(Math.random() * 0xfffff);
    while (usados.indexOf(cod) >= 0) cod = Math.floor(Math.random() * 0xfffff);
    const c = {
      cod: cod,
      nome: String(o.nome),
      plano: o.plano || 'loja',
      whats: o.whats || '',
      email: o.email || '',
      criadoEm: hoje(),
      exp: null,
      historico: []
    };
    const meses = +(o.meses || 1);
    const chave = emitir(c, meses);
    db.clientes.push(c);
    salvar(db);
    console.log('cliente: ' + c.nome + '  (código ' + L.codigoCurto(cod) + ')');
    console.log('plano:   ' + c.plano + ' · ' + meses + ' mês(es)');
    console.log('validade:' + ' ' + br(c.exp));
    console.log('chave:   ' + chave);
    console.log('\n--- mensagem ---\n' + mensagem(c, chave, c.exp));
    return;
  }

  if (cmd === 'renovar') {
    let lista;
    if (o.todos) {
      const limite = somaDias(hoje(), 5);
      lista = db.clientes.filter((c) => !c.exp || c.exp <= limite);
    } else {
      const c = achar(db, o.nome);
      if (!c) return erro('cliente não encontrado: ' + o.nome);
      lista = [c];
    }
    if (!lista.length) return console.log('nenhum cliente para renovar agora');
    const meses = +(o.meses || 1);
    lista.forEach((c) => {
      const chave = emitir(c, meses);
      console.log('== ' + c.nome + ' · válida até ' + br(c.exp) + ' ==');
      console.log('chave: ' + chave);
      console.log(mensagem(c, chave, c.exp) + '\n');
    });
    salvar(db);
    return;
  }

  if (cmd === 'listar') {
    if (!db.clientes.length) return console.log('nenhum cliente ainda');
    const h = hoje();
    db.clientes.slice().sort((a, b) => String(a.exp).localeCompare(String(b.exp))).forEach((c) => {
      const dias = c.exp ? L.diasDesde(c.exp) - L.diasDesde(h) : -999;
      const st = dias < 0 ? 'VENCIDO há ' + (-dias) + 'd' : dias <= 5 ? 'vence em ' + dias + 'd' : 'ok';
      console.log(
        (c.nome + '                    ').slice(0, 20) +
        (c.plano + '      ').slice(0, 7) +
        (c.exp ? br(c.exp) : '—') + '  ' + st
      );
    });
    return;
  }

  if (cmd === 'mensagem') {
    const c = achar(db, o.nome);
    if (!c) return erro('cliente não encontrado: ' + o.nome);
    if (!c.chave) return erro('sem chave gerada');
    console.log(mensagem(c, c.chave, c.exp));
    return;
  }

  if (cmd === 'teste') {
    const dias = +(o.dias || 7);
    const exp = somaDias(hoje(), dias);
    const chave = L.gerarChave({ cod: 424242 & 0xfffff, plano: o.plano || 'loja', exp: exp });
    const v = L.validarChave(chave, hoje());
    console.log('chave de teste: ' + chave);
    console.log('validade: ' + br(exp) + ' (' + dias + ' dias) · plano ' + v.planoNome + ' · ativa=' + v.ativo);
    return;
  }

  console.log('comandos: novo | renovar | listar | mensagem | teste');
  console.log('exemplo: node tools/emitir.js novo --nome "Cell Prime" --meses 1');
}

function erro(m) { console.error('erro: ' + m); process.exitCode = 1; }

main();
