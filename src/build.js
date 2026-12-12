const fs = require('fs');
const path = require('path');
const dir = __dirname;                 // src/
const templatesDir = path.join(dir, '..', 'templates');
const core = fs.readFileSync(path.join(dir, 'core.js'), 'utf8');
const lic = fs.readFileSync(path.join(dir, 'lic.js'), 'utf8');
let html = fs.readFileSync(path.join(templatesDir, 'index.template.html'), 'utf8');

let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8')); } catch (e) {}

const padrao = {
  linkAssinatura: '',
  whatsSuporte: '',
  emailSuporte: '',
  versao: '1.1'
};
const c = Object.assign({}, padrao, cfg);

if (!html.includes('/*CORE*/')) throw new Error('marcador /*CORE*/ nao encontrado');
if (!html.includes('/*LIC*/')) throw new Error('marcador /*LIC*/ nao encontrado');

html = html.replace('/*CORE*/', core);
html = html.replace('/*LIC*/', lic);
html = html.replace(/__LINK_ASSINATURA__/g, String(c.linkAssinatura || ''));
html = html.replace(/__WHATS_SUPORTE__/g, String(c.whatsSuporte || ''));
html = html.replace(/__EMAIL_SUPORTE__/g, String(c.emailSuporte || ''));
html = html.replace(/__VERSAO__/g, String(c.versao || '1.1'));

// injeta o segredo (seja de .env, senao do HTML gerado que ja tem)
const envPath = path.join(dir, '..', '.env');
let secret = '';
try { secret = fs.readFileSync(envPath, 'utf8').split('=')[1].trim(); } catch (e) {}
if (!secret) {
  const antigo = fs.readFileSync(path.join(templatesDir, 'revendapro.html'), 'utf8');
  const m = /var SEGREDO = '([^']+)'/.exec(antigo);
  if (m) secret = m[1];
}
if (!secret) throw new Error('LIC_SECRET nao encontrado (crie .env ou rode uma vez com o HTML gerado)');
const marker = 'var SEGREDO = null;';
if (!html.includes(marker)) throw new Error('marcador de segredo nao encontrado');
html = html.replace(marker, "var SEGREDO = '" + secret + "';");

const out = path.join(templatesDir, 'revendapro.html');
fs.writeFileSync(out, html);
const kb = (fs.statSync(out).size / 1024).toFixed(1);
console.log('ok ->', out, kb + ' KB');
