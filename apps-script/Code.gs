/* =========================================================================
   CAMPO — Gestão Agrícola · API em Google Apps Script
   -------------------------------------------------------------------------
   Este arquivo fica DENTRO da Google Planilha (Extensões → Apps Script).
   Ele transforma a planilha no banco de dados do sistema:
   - uma aba por cadastro (fazendas, talhoes, ordens, movimentacoes…);
   - aba "usuarios" com as chaves de acesso e o perfil de cada pessoa;
   - aba "config" com configurações compartilhadas.

   Regras aplicadas AQUI (no servidor), além das regras do sistema:
   - toda gravação acontece sob trava (LockService): duas pessoas não
     gravam ao mesmo tempo;
   - movimentações de estoque não podem ser alteradas nem excluídas;
   - saída e reserva só são aceitas se o lote tiver saldo disponível,
     calculado na própria planilha no momento da gravação;
   - auditoria não pode ser alterada nem excluída;
   - somente o perfil Proprietário exclui registros e altera dados da empresa.

   Instalação: veja o README do projeto (seção "Banco de dados no Google Planilhas").
   ========================================================================= */

var COLECOES = [
  'fazendas', 'unidades', 'safras', 'culturas', 'talhoes', 'planejamento',
  'fornecedores', 'produtos', 'lotes', 'movimentacoes', 'compras',
  'ordens', 'caderno', 'compatibilidade', 'testesCalda',
  'analises', 'adubacoes', 'receituarios',
  'maquinas', 'implementos', 'manutencoes', 'abastecimentos', 'funcionarios', 'tarefas',
  'lancamentos', 'orcamento',
  'armazens', 'colheitas', 'contratos',
  'documentos', 'auditoria'
];
var IMUTAVEIS = ['movimentacoes', 'auditoria'];
var PERFIS = ['Proprietário', 'Gerente'];

/* ---------------- instalação ---------------- */
/** Execute esta função UMA vez pelo editor (botão ▶ Executar). */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  COLECOES.forEach(function (c) { garantirAba_(ss, c, ['id']); });
  var cfg = garantirAba_(ss, 'config', ['chave', 'valor']);
  if (cfg.getLastRow() < 2) {
    cfg.getRange(2, 1, 3, 2).setValues([
      ['safraAtiva', JSON.stringify('')],
      ['saldoInicialCaixa', JSON.stringify(0)],
      ['empresa', JSON.stringify({ nome: ss.getName(), cnpj: '', unidadeArea: 'ha' })]
    ]);
    cfg.getRange(2, 1, 1, 2).getValues(); // força gravação
  }
  setConfig_('rev', 1);
  var us = garantirAba_(ss, 'usuarios', ['nome', 'perfil', 'chave', 'ativo']);
  if (us.getLastRow() < 2) {
    var chave = novaChave_();
    us.getRange(2, 1, 1, 4).setValues([['Proprietário', 'Proprietário', chave, 'sim']]);
    Logger.log('Chave de acesso do Proprietário: ' + chave);
  } else {
    Logger.log('Usuários já cadastrados. Consulte a aba "usuarios".');
  }
  var padrao = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (padrao && ss.getSheets().length > 1 && padrao.getLastRow() === 0) ss.deleteSheet(padrao);
  return 'ok';
}

/** Gera uma chave para um novo usuário (rode e copie do registro de execução). */
function gerarChave() { var k = novaChave_(); Logger.log(k); return k; }

function garantirAba_(ss, nome, cab) {
  var sh = ss.getSheetByName(nome);
  if (!sh) sh = ss.insertSheet(nome);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, cab.length).setValues([cab]);
    sh.setFrozenRows(1);
  }
  // texto puro: impede o Sheets de converter datas e códigos
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).setNumberFormat('@');
  return sh;
}
function novaChave_() {
  var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
  for (var i = 0; i < 10; i++) s += a.charAt(Math.floor(Math.random() * a.length));
  return s;
}

/* ---------------- HTTP ---------------- */
function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    if (p.action === 'ping') return json_({ ok: true, sistema: 'Campo — Gestão Agrícola', rev: getConfig_('rev') || 0 });
    var u = autenticar_(p.key);
    if (p.action === 'rev') return json_({ ok: true, rev: getConfig_('rev') || 0 });
    if (p.action === 'load') return json_({ ok: true, user: u, data: lerTudo_(), config: lerConfig_(), rev: getConfig_('rev') || 0 });
    return json_({ ok: false, erro: 'Ação desconhecida.' });
  } catch (err) { return json_({ ok: false, erro: String(err.message || err) }); }
}

/* Corpo (text/plain com JSON): { key, ops: [ {t:'up', c, r} | {t:'del', c, id} | {t:'cfg', k, v} ] } */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var u = autenticar_(body.key);
    if (!lock.tryLock(20000)) return json_({ ok: false, erro: 'Planilha ocupada. Tente novamente em instantes.' });
    var r = aplicar_(body.ops || [], u);
    return json_(r);
  } catch (err) {
    return json_({ ok: false, erro: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------------- autenticação ---------------- */
function autenticar_(key) {
  if (!key) throw new Error('Informe a chave de acesso.');
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('usuarios');
  if (!sh) throw new Error('Planilha não configurada. Execute setup() no Apps Script.');
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][2]).trim() === String(key).trim()) {
      if (String(v[i][3]).toLowerCase() === 'não' || String(v[i][3]).toLowerCase() === 'nao') throw new Error('Acesso desativado para este usuário.');
      var perfil = PERFIS.indexOf(String(v[i][1])) >= 0 ? String(v[i][1]) : 'Gerente';
      return { nome: String(v[i][0]), perfil: perfil };
    }
  }
  throw new Error('Chave de acesso inválida.');
}

/* ---------------- leitura ---------------- */
function lerAba_(nome) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nome);
  if (!sh) return { sh: null, cab: ['id'], rows: [] };
  var v = sh.getDataRange().getValues();
  var cab = (v[0] || ['id']).map(String);
  var rows = [];
  for (var i = 1; i < v.length; i++) {
    if (v[i].join('') === '') continue;
    var o = {};
    for (var j = 0; j < cab.length; j++) {
      if (!cab[j]) continue;
      var x = v[i][j];
      if (x === '' || x === null) continue;               // vazio = campo ausente
      if (typeof x === 'string') {
        var t = x.trim();
        if ((t.charAt(0) === '[' || t.charAt(0) === '{') && t.length > 1) { try { x = JSON.parse(t); } catch (ignore) {} }
        else if (/^-?\d+(\.\d+)?$/.test(t) && !/^0\d/.test(t) && NUMERICOS_[cab[j]]) x = Number(t);
        else if (t === 'true' || t === 'false') x = t === 'true';
      }
      if (x instanceof Date) x = Utilities.formatDate(x, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      o[cab[j]] = x;
    }
    if (o.id != null) { o.id = String(o.id); rows.push(o); }
  }
  return { sh: sh, cab: cab, rows: rows };
}
/* Campos numéricos: convertidos quando alguém digita o valor como texto na planilha */
var NUMERICOS_ = {};
['areaTotal', 'areaProdutiva', 'area', 'metaProdutividade', 'custoPlanejado', 'estoqueMinimo', 'custoMedio', 'carenciaDias', 'reentradaHoras',
  'qtd', 'areaPlanejada', 'areaRealizada', 'volumeCalda', 'ph', 'mo', 'p', 'k', 'v', 'dose', 'ano', 'horimetro', 'custo', 'litros', 'valor',
  'valorPlanejado', 'capacidadeSc', 'producaoSc', 'umidade', 'qtdSc', 'preco'].forEach(function (k) { NUMERICOS_[k] = true; });

function lerTudo_() {
  var d = {};
  COLECOES.forEach(function (c) { d[c] = lerAba_(c).rows; });
  return d;
}
function lerConfig_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('config');
  var o = {};
  if (!sh) return o;
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) { if (!v[i][0]) continue; try { o[v[i][0]] = JSON.parse(v[i][1]); } catch (e) { o[v[i][0]] = v[i][1]; } }
  return o;
}
function getConfig_(k) { return lerConfig_()[k]; }
function setConfig_(k, val) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('config');
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (v[i][0] === k) { sh.getRange(i + 1, 2).setValue(JSON.stringify(val)); return; }
  sh.appendRow([k, JSON.stringify(val)]);
}

/* ---------------- gravação em lote (tudo ou nada) ---------------- */
function aplicar_(ops, u) {
  var abas = {}, mudou = {}, cfg = [];
  var aba = function (c) {
    if (COLECOES.indexOf(c) < 0) throw new Error('Coleção desconhecida: ' + c);
    if (!abas[c]) { abas[c] = lerAba_(c); abas[c].idx = {}; abas[c].rows.forEach(function (r, i) { abas[c].idx[r.id] = i; }); }
    return abas[c];
  };
  // 1) valida e aplica em memória
  for (var n = 0; n < ops.length; n++) {
    var op = ops[n];
    if (op.t === 'cfg') {
      if (op.k === 'empresa' && u.perfil !== 'Proprietário') throw new Error('Somente o proprietário altera os dados da empresa.');
      if (['safraAtiva', 'saldoInicialCaixa', 'empresa'].indexOf(op.k) < 0) throw new Error('Configuração não permitida: ' + op.k);
      cfg.push(op); continue;
    }
    var A = aba(op.c);
    if (op.t === 'del') {
      if (IMUTAVEIS.indexOf(op.c) >= 0) throw new Error('Registros de ' + op.c + ' não podem ser excluídos.');
      if (u.perfil !== 'Proprietário') throw new Error('Somente o proprietário pode excluir registros.');
      if (A.idx[op.id] == null) continue;
      if (op.c === 'ordens' && A.rows[A.idx[op.id]].status !== 'Planejada') throw new Error('Somente ordens planejadas podem ser excluídas.');
      A.rows.splice(A.idx[op.id], 1);
      A.idx = {}; A.rows.forEach(function (r, i) { A.idx[r.id] = i; });
      mudou[op.c] = true; continue;
    }
    if (op.t !== 'up' || !op.r || op.r.id == null) throw new Error('Operação inválida.');
    var r = op.r; r.id = String(r.id);
    var existe = A.idx[r.id] != null;
    if (existe && IMUTAVEIS.indexOf(op.c) >= 0) {
      if (JSON.stringify(normal_(A.rows[A.idx[r.id]])) === JSON.stringify(normal_(r))) continue; // idêntico: ignora
      throw new Error('Registros de ' + op.c + ' não podem ser alterados.');
    }
    if (op.c === 'movimentacoes') validarMov_(r, aba('movimentacoes').rows);
    if (existe) A.rows[A.idx[r.id]] = r; else { A.idx[r.id] = A.rows.length; A.rows.push(r); }
    mudou[op.c] = true;
  }
  // 2) grava as abas alteradas
  Object.keys(mudou).forEach(function (c) { gravarAba_(c, abas[c]); });
  cfg.forEach(function (op) { setConfig_(op.k, op.v); });
  var rev = (Number(getConfig_('rev')) || 0) + 1;
  setConfig_('rev', rev);
  return { ok: true, rev: rev };
}
function normal_(o) { var x = {}; Object.keys(o).sort().forEach(function (k) { if (o[k] !== '' && o[k] != null) x[k] = typeof o[k] === 'number' ? Math.round(o[k] * 1e6) / 1e6 : o[k]; }); return x; }

/* Saldo do lote calculado na própria planilha */
function validarMov_(m, movs) {
  var q = Number(m.qtd) || 0;
  if (!m.loteId) throw new Error('Movimentação sem lote.');
  if (m.tipo !== 'Saída' && m.tipo !== 'Reserva') return;
  var fis = 0, res = 0;
  movs.forEach(function (x) {
    if (x.loteId !== m.loteId || x.id === m.id) return;
    var v = Number(x.qtd) || 0;
    if (x.tipo === 'Entrada' || x.tipo === 'Devolução' || x.tipo === 'Ajuste') fis += v;
    if (x.tipo === 'Saída') fis -= v;
    if (x.tipo === 'Reserva') res += v;
    if (x.tipo === 'Liberação de reserva') res -= v;
  });
  var disp = Math.round((fis - res) * 100) / 100;
  if (q > disp + 0.001) throw new Error('Saldo insuficiente no lote (disponível na planilha: ' + disp + '). Outra pessoa pode ter usado o estoque. Atualize a tela.');
}

function gravarAba_(c, A) {
  var cab = A.cab.slice();
  A.rows.forEach(function (r) { Object.keys(r).forEach(function (k) { if (cab.indexOf(k) < 0) cab.push(k); }); });
  var linhas = [cab].concat(A.rows.map(function (r) {
    return cab.map(function (k) {
      var v = r[k];
      if (v === undefined || v === null) return '';
      if (typeof v === 'object') return JSON.stringify(v);
      return v;
    });
  }));
  var sh = A.sh || SpreadsheetApp.getActiveSpreadsheet().insertSheet(c);
  var ultLin = Math.max(sh.getLastRow(), 1), ultCol = Math.max(sh.getLastColumn(), 1);
  if (sh.getMaxColumns() < cab.length) sh.insertColumnsAfter(sh.getMaxColumns(), cab.length - sh.getMaxColumns());
  if (sh.getMaxRows() < linhas.length) sh.insertRowsAfter(sh.getMaxRows(), linhas.length - sh.getMaxRows());
  sh.getRange(1, 1, Math.max(ultLin, linhas.length), Math.max(ultCol, cab.length)).clearContent();
  var rg = sh.getRange(1, 1, linhas.length, cab.length);
  rg.setNumberFormat('@');
  rg.setValues(linhas);
}
