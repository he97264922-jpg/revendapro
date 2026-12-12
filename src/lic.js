/* RevendaPRO - licencas (puro, testavel)
 * Roda no navegador (window.RPLIC) e no Node (module.exports).
 * Chave: RP1-XXXX-XXXX-XXXX-XXXX-XXXX  (20 caracteres uteis)
 *   8 chars = codigo do cliente (20 bits) + plano (3) + validade (15)
 *  12 chars = assinatura HMAC-SHA256 truncada (56 bits)
 *
 * O segredo NAO fica mais no arquivo: em Node ele vem de LIC_SECRET (variavel
 * de ambiente, carregada de .env pelo harness de testes), e no build o
 * build.js injeta ele no HTML gerado (substituindo o marcador abaixo).
 * Quem souber abrir o codigo pode gerar chaves; serve para licenca honesta
 * (cliente que paga), nao para impedir pirataria. Ver PLANO-ASSINATURA.md.
 */
(function (root) {
  'use strict';

  var SEGREDO = null; // preenchido por env (Node) ou pelo build
  if (typeof process !== 'undefined' && process.env && process.env.LIC_SECRET) {
    SEGREDO = process.env.LIC_SECRET;
  }
  var BASE_DIAS = '2026-01-01';
  var B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford: sem I, L, O, U
  var PLANOS = [
    { id: 'loja', nome: 'Loja', preco: 29.90 },
    { id: 'pro', nome: 'Pro', preco: 99.90 },
    { id: 'anual', nome: 'Anual', preco: 297.00 }
  ];

  /* ---------------- bytes ---------------- */
  function utf8(s) {
    var out = [], i, c;
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0xd800 || c >= 0xe000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else { // par surrogate
        i++;
        c = 0x10000 + (((c & 0x3ff) << 10) | (s.charCodeAt(i) & 0x3ff));
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
    }
    return new Uint8Array(out);
  }

  function bytesToB32(bytes) {
    var bits = '', i, out = '';
    for (i = 0; i < bytes.length; i++) bits += ('00000000' + bytes[i].toString(2)).slice(-8);
    while (bits.length % 5) bits += '0';
    for (i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
    return out;
  }

  // le n caracteres base32 e devolve os primeiros nbytes bytes (bits extras ignorados)
  function b32ToBytes(str, nbytes) {
    var bits = '', i, out = [];
    for (i = 0; i < str.length; i++) {
      var v = B32.indexOf(str[i]);
      if (v < 0) return null;
      bits += ('00000' + v.toString(2)).slice(-5);
    }
    bits = bits.slice(0, nbytes * 8);
    if (bits.length < nbytes * 8) return null;
    for (i = 0; i < bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
    return new Uint8Array(out);
  }

  /* ---------------- SHA-256 / HMAC ---------------- */
  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

  function sha256(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length;
    var total = ((l + 9 + 63) >> 6) << 6;
    var m = new Uint8Array(total);
    m.set(bytes);
    m[l] = 0x80;
    var bits = l * 8;
    m[total - 1] = bits & 0xff;
    m[total - 2] = (bits >>> 8) & 0xff;
    m[total - 3] = (bits >>> 16) & 0xff;
    m[total - 4] = (bits >>> 24) & 0xff;
    var w = new Int32Array(64), i, t;
    for (i = 0; i < total; i += 64) {
      for (t = 0; t < 16; t++) {
        w[t] = (m[i + t * 4] << 24) | (m[i + t * 4 + 1] << 16) | (m[i + t * 4 + 2] << 8) | m[i + t * 4 + 3];
      }
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = new Uint8Array(32);
    for (i = 0; i < 8; i++) {
      out[i * 4] = (H[i] >>> 24) & 0xff;
      out[i * 4 + 1] = (H[i] >>> 16) & 0xff;
      out[i * 4 + 2] = (H[i] >>> 8) & 0xff;
      out[i * 4 + 3] = H[i] & 0xff;
    }
    return out;
  }

  function concat(a, b) {
    var o = new Uint8Array(a.length + b.length);
    o.set(a); o.set(b, a.length);
    return o;
  }

  function hmacSha256(keyBytes, msgBytes) {
    var k = keyBytes.length > 64 ? sha256(keyBytes) : keyBytes;
    var ipad = new Uint8Array(64), opad = new Uint8Array(64), i;
    for (i = 0; i < 64; i++) {
      ipad[i] = (k[i] || 0) ^ 0x36;
      opad[i] = (k[i] || 0) ^ 0x5c;
    }
    return sha256(concat(opad, sha256(concat(ipad, msgBytes))));
  }

  /* ---------------- datas ---------------- */
  function parseISO(s) {
    var p = String(s || '').slice(0, 10).split('-');
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }
  function isoDe(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function diasDesde(s) {
    var a = parseISO(BASE_DIAS), b = parseISO(s);
    if (!a || !b) return 0;
    return Math.round((b - a) / 86400000);
  }
  function isoDeDias(n) {
    var d = parseISO(BASE_DIAS);
    d.setDate(d.getDate() + n);
    return isoDe(d);
  }

  /* ---------------- chave ---------------- */
  function normalizar(chave) {
    var s = String(chave || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    s = s.replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V');
    if (s.indexOf('RP1') === 0) s = s.slice(3);
    return s;
  }
  function formatar(corpo) {
    var g = [], i;
    for (i = 0; i < corpo.length; i += 4) g.push(corpo.slice(i, i + 4));
    return 'RP1-' + g.join('-');
  }

  function gerarChave(opts) {
    opts = opts || {};
    var cod = opts.cod != null ? (+opts.cod & 0xfffff) : Math.floor(Math.random() * 0xfffff);
    var plano = 0, i;
    for (i = 0; i < PLANOS.length; i++) if (PLANOS[i].id === opts.plano) plano = i;
    var exp = diasDesde(opts.exp);
    if (exp < 0) exp = 0;
    if (exp > 0x7fff) exp = 0x7fff;
    var bits = ('00000000000000000000' + cod.toString(2)).slice(-20) +
               ('000' + plano.toString(2)).slice(-3) +
               ('000000000000000' + exp.toString(2)).slice(-15) + '00';
    var corpo = new Uint8Array(5), i2;
    for (i2 = 0; i2 < 5; i2++) corpo[i2] = parseInt(bits.slice(i2 * 8, i2 * 8 + 8), 2);
    var sig = hmacSha256(utf8(SEGREDO), corpo).slice(0, 7);
    return formatar(bytesToB32(corpo) + bytesToB32(sig));
  }

  // devolve {ok, cod, plano, planoNome, exp, motivo}
  function validarChave(chave, hojeISO) {
    var s = normalizar(chave);
    if (s.length !== 20) return { ok: false, motivo: 'chave incompleta' };
    var corpo = b32ToBytes(s.slice(0, 8), 5);
    var sig = b32ToBytes(s.slice(8, 20), 7);
    if (!corpo || !sig) return { ok: false, motivo: 'chave invalida' };
    var esperado = hmacSha256(utf8(SEGREDO), corpo).slice(0, 7);
    var igual = 0, i;
    for (i = 0; i < 7; i++) igual |= esperado[i] ^ sig[i];
    if (igual !== 0) return { ok: false, motivo: 'chave nao confere' };

    var bits = '';
    for (i = 0; i < 5; i++) bits += ('00000000' + corpo[i].toString(2)).slice(-8);
    var cod = parseInt(bits.slice(0, 20), 2);
    var plano = parseInt(bits.slice(20, 23), 2);
    var exp = isoDeDias(parseInt(bits.slice(23, 38), 2));
    var hoje = hojeISO || isoDe(new Date());
    var p = PLANOS[plano] || { id: 'loja', nome: 'Loja', preco: 0 };
    var ativo = diasDesde(hoje) <= diasDesde(exp);
    return {
      ok: true, cod: cod, plano: p.id, planoNome: p.nome, exp: exp,
      ativo: ativo, dias: diasDesde(exp) - diasDesde(hoje),
      motivo: ativo ? 'ativo' : 'vencida em ' + exp.split('-').reverse().join('/')
    };
  }

  function codigoCurto(cod) {
    var corpo = new Uint8Array(5);
    var bits = ('00000000000000000000' + (cod & 0xfffff).toString(2)).slice(-20) + '000' + '000000000000000' + '00';
    for (var i = 0; i < 5; i++) corpo[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
    return bytesToB32(corpo).slice(0, 4);
  }

  var RPLIC = {
    SEGREDO: SEGREDO,
    PLANOS: PLANOS,
    sha256: sha256, hmacSha256: hmacSha256,
    utf8: utf8, bytesToB32: bytesToB32, b32ToBytes: b32ToBytes,
    normalizar: normalizar, formatar: formatar,
    gerarChave: gerarChave, validarChave: validarChave,
    codigoCurto: codigoCurto,
    parseISO: parseISO, isoDe: isoDe, diasDesde: diasDesde, isoDeDias: isoDeDias
  };

  root.RPLIC = RPLIC;
  if (typeof module !== 'undefined' && module.exports) module.exports = RPLIC;
})(typeof window !== 'undefined' ? window : globalThis);
