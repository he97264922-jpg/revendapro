/* RevendaPRO - regra da licenca no servidor local (puro, testavel)
 *
 * O cliente nao decide mais se o teste acabou: quem calcula e o servidor,
 * com a data efetiva (a maior data ja vista, para tras nunca vale).
 */
'use strict';

var TESTE_DIAS = 30;
var AVISO_A_PARTIR_DO_DIA = 20; // 20o dia do teste -> aviso no painel

function parseISO(s) {
  var p = String(s || '').slice(0, 10).split('-');
  if (p.length !== 3) return null;
  var d = new Date(+p[0], +p[1] - 1, +p[2]);
  return isNaN(d.getTime()) ? null : d;
}

function isoDe(d) {
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}

function hojeISO(d) {
  return isoDe(d || new Date());
}

function somaDias(iso, n) {
  var d = parseISO(iso);
  if (!d) return iso;
  d.setDate(d.getDate() + n);
  return isoDe(d);
}

function diasEntre(a, b) {
  var da = parseISO(a), db = parseISO(b);
  if (!da || !db) return 0;
  return Math.round((db - da) / 86400000);
}

function dataBR(iso) {
  if (!iso) return '';
  var p = String(iso).slice(0, 10).split('-');
  return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso);
}

/* opts:
 *   lojista    -> { trial_ini } ou null
 *   licenca    -> { chave, plano, exp, cod } ou null
 *   validacao  -> resultado de LIC.validarChave(chave, hoje) quando ha chave
 *   hoje       -> data efetiva YYYY-MM-DD (servidor)
 *   adulterado -> true quando o selo do banco nao confere
 */
function calcular(opts) {
  opts = opts || {};
  var hoje = opts.hoje || hojeISO();
  var trialDias = opts.trialDias || TESTE_DIAS;
  var out = {
    estado: 'teste',
    dias: 0,
    exp: null,
    trialIni: null,
    plano: null,
    planoNome: 'Teste',
    cod: null,
    aviso: null,
    modoLeitura: false,
    motivo: null,
    hoje: hoje
  };

  if (opts.adulterado) {
    out.estado = 'bloqueado';
    out.planoNome = 'Bloqueada';
    out.motivo = 'banco_alterado';
    out.modoLeitura = true;
    return out;
  }

  if (!opts.lojista) {
    out.estado = 'sem_lojista';
    out.planoNome = 'Não cadastrada';
    out.dias = trialDias;
    return out;
  }

  out.trialIni = opts.lojista.trial_ini || null;

  if (opts.licenca && opts.licenca.chave) {
    var v = opts.validacao || { ok: false };
    out.exp = v.exp || opts.licenca.exp || null;
    out.plano = v.plano || opts.licenca.plano || null;
    out.planoNome = v.planoNome || (opts.licenca.plano ? String(opts.licenca.plano) : '—');
    out.cod = v.ok ? v.cod : (opts.licenca.cod || null);
    if (v.ok && v.ativo) {
      out.estado = 'ativo';
      out.dias = Math.max(0, +v.dias || 0);
      out.motivo = 'licenca_ativa';
      return out;
    }
    out.estado = 'vencido';
    out.dias = 0;
    out.modoLeitura = true;
    out.motivo = 'licenca_vencida';
    return out;
  }

  if (!out.trialIni) {
    out.estado = 'bloqueado';
    out.planoNome = 'Bloqueada';
    out.motivo = 'sem_data_inicio';
    out.modoLeitura = true;
    return out;
  }

  var usados = diasEntre(out.trialIni, hoje);
  if (usados < 0) usados = 0; // data efetiva nunca volta antes do inicio
  out.dias = Math.max(0, trialDias - usados);
  out.exp = somaDias(out.trialIni, trialDias);

  if (usados >= trialDias) {
    out.estado = 'vencido';
    out.dias = 0;
    out.modoLeitura = true;
    out.motivo = 'teste_encerrado';
    return out;
  }

  out.estado = 'teste';
  out.motivo = 'teste';
  var diaDoTeste = usados + 1; // dia 1 = primeiro dia
  if (diaDoTeste >= AVISO_A_PARTIR_DO_DIA && out.dias > 0) {
    out.aviso = 'Seu período de teste termina em ' + out.dias +
      ' dias. Renove para não perder o acesso ao cadastro.';
  }
  return out;
}

module.exports = {
  TESTE_DIAS: TESTE_DIAS,
  AVISO_A_PARTIR_DO_DIA: AVISO_A_PARTIR_DO_DIA,
  parseISO: parseISO,
  isoDe: isoDe,
  hojeISO: hojeISO,
  somaDias: somaDias,
  diasEntre: diasEntre,
  dataBR: dataBR,
  calcular: calcular
};
