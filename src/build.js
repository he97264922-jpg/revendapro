const fs = require('fs');
const path = require('path');
const dir = __dirname; // src/ when inside revendapro-repo, project root otherwise
const outDir = fs.existsSync(path.join(dir, 'templates'))
  ? path.join(dir, 'templates')
  : (fs.existsSync(path.join(dir, '..', 'templates')) ? path.join(dir, '..', 'templates') : dir);

const core = fs.readFileSync(path.join(dir, 'core.js'), 'utf8');
const lic = fs.readFileSync(path.join(dir, 'lic.js'), 'utf8');
let html = fs.readFileSync(path.join(outDir, 'index.template.html'), 'utf8');

let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8')); } catch (e) {}

const padrao = {
  linkAssinatura: '',
  whatsSuporte: '',
  emailSuporte: '',
  versao: '2.0'
};
const c = Object.assign({}, padrao, cfg);

if (!html.includes('/*CORE*/')) throw new Error('marcador /*CORE*/ nao encontrado');
if (!html.includes('/*LIC*/')) throw new Error('marcador /*LIC*/ nao encontrado');

html = html.replace('/*CORE*/', core);
html = html.replace('/*LIC*/', lic);
html = html.replace(/__LINK_ASSINATURA__/g, String(c.linkAssinatura || ''));
html = html.replace(/__WHATS_SUPORTE__/g, String(c.whatsSuporte || ''));
html = html.replace(/__EMAIL_SUPORTE__/g, String(c.emailSuporte || ''));
html = html.replace(/__VERSAO__/g, String(c.versao || '2.0'));

const marker = 'var SEGREDO = null;';
if (!html.includes(marker)) throw new Error('marcador de segredo nao encontrado');

// 1) versao off-line (arquivo unico): leva o segredo para validar chave no aparelho
const envPath = fs.existsSync(path.join(dir, '.env')) ? path.join(dir, '.env') : path.join(dir, '..', '.env');
let secret = process.env.LIC_SECRET || '';
try {
  const env = fs.readFileSync(envPath, 'utf8');
  const m = /^\s*LIC_SECRET\s*=\s*(.+)\s*$/m.exec(env);
  if (m) secret = m[1].trim();
} catch (e) {}
if (!secret) {
  try {
    const antigo = fs.readFileSync(path.join(outDir, 'revendapro.html'), 'utf8');
    const m = /var SEGREDO = '([^']+)'/.exec(antigo);
    if (m) secret = m[1];
  } catch (e) {}
}
if (!secret) throw new Error('LIC_SECRET nao encontrado (crie .env ou rode uma vez com o HTML gerado)');

const offline = html.replace(marker, "var SEGREDO = '" + secret + "';")
  .replace(/__MODO_SERVIDOR__/g, 'false');
const offPath = path.join(outDir, 'revendapro.html');
fs.writeFileSync(offPath, offline);
console.log('ok ->', offPath, (fs.statSync(offPath).size / 1024).toFixed(1) + ' KB');

// 2) versao do servidor local: sem segredo no HTML; quem valida a chave e o servidor
const srvPath = path.join(outDir, 'revendapro-servidor.html');
fs.writeFileSync(srvPath, html.replace(/__MODO_SERVIDOR__/g, 'true'));
console.log('ok ->', srvPath, (fs.statSync(srvPath).size / 1024).toFixed(1) + ' KB');
