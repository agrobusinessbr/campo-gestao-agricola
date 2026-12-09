/* =========================================================================
   CAMPO — Gestão Agrícola · API em Google Apps Script
   -------------------------------------------------------------------------
   Este arquivo fica DENTRO da Google Planilha (Extensões → Apps Script).
   Ele transforma a planilha no banco de dados do sistema:
   - uma aba por cadastro (fazendas, talhoes, ordens, movimentacoes…);
   - aba "usuarios" com login, perfil e senha (criptografada) de cada pessoa;
   - aba "sessoes" com os acessos ativos (expiram em 30 dias);
   - aba "config" com configurações compartilhadas.

   Regras aplicadas AQUI (no servidor), além das regras do sistema:
   - toda gravação acontece sob trava (LockService): duas pessoas não
     gravam ao mesmo tempo;
   - movimentações de estoque não podem ser alteradas nem excluídas;
   - saída e reserva só são aceitas se o lote tiver saldo disponível,
     calculado na própria planilha no momento da gravação;
   - auditoria não pode ser alterada nem excluída;
   - somente o perfil Proprietário exclui registros, altera dados da empresa
     e gerencia usuários;
   - senhas guardadas apenas como hash com sal; 5 tentativas erradas
     bloqueiam o usuário por 10 minutos.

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
  garantirAba_(ss, 'sessoes', CAB_SESSOES);
  var us = garantirAba_(ss, 'usuarios', CAB_USUARIOS);
  var lista = lerUsuarios_();
  if (!lista.length) {
    var prov = novaChave_();
    lista.push(novoUsuario_({ nome: 'Proprietário', usuario: 'admin', perfil: 'Proprietário', ativo: 'sim' }, prov));
    gravarUsuarios_(lista);
    Logger.log('Acesso inicial — usuário: admin · senha provisória: ' + prov + ' (o sistema pede uma senha nova no primeiro acesso)');
  } else {
    Logger.log('Usuários já cadastrados. Gerencie pelo sistema em Administração → Usuários e acesso.');
  }
  var padrao = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (padrao && ss.getSheets().length > 1 && padrao.getLastRow() === 0) ss.deleteSheet(padrao);
  return 'ok';
}

/** Recuperação: gera uma senha provisória nova para o usuário "admin" (veja no registro de execução). */
function redefinirSenhaAdmin() {
  var lista = lerUsuarios_(), u = null;
  lista.forEach(function (x) { if (x.usuario === 'admin') u = x; });
  if (!u) { u = { nome: 'Proprietário', usuario: 'admin', perfil: 'Proprietário', ativo: 'sim' }; lista.push(u); }
  var prov = novaChave_();
  definirSenha_(u, prov, true); u.ativo = 'sim';
  gravarUsuarios_(lista);
  CacheService.getScriptCache().remove('falhas_admin');
  Logger.log('Usuário: admin · senha provisória: ' + prov);
}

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

/* Corpo (text/plain com JSON):
   { action:'login', usuario, senha }            → { token, user }
   { action:'logout', key }
   { action:'senha', key, atual, nova }          → troca a própria senha
   { action:'usuarios', key }                    → lista (Proprietário)
   { action:'salvarUsuario', key, u }            → cria/edita (Proprietário)
   { key, ops: [ {t:'up', c, r} | {t:'del', c, id} | {t:'cfg', k, v} ] } */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!lock.tryLock(20000)) return json_({ ok: false, erro: 'Planilha ocupada. Tente novamente em instantes.' });
    if (body.action === 'login') return json_(login_(body.usuario, body.senha));
    var u = autenticar_(body.key);
    if (body.action === 'logout') { encerrarSessao_(body.key); return json_({ ok: true }); }
    if (body.action === 'senha') return json_(trocarSenha_(u, body.atual, body.nova));
    if (body.action === 'usuarios') return json_({ ok: true, usuarios: listarUsuarios_(u) });
    if (body.action === 'salvarUsuario') return json_(salvarUsuario_(u, body.u || {}));
    if (u.trocarSenha) throw new Error('Defina uma nova senha antes de continuar.');
    var r = aplicar_(body.ops || [], u);
    return json_(r);
  } catch (err) {
    return json_({ ok: false, erro: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------------- usuários, senhas e sessões ---------------- */
var CAB_USUARIOS = ['nome', 'usuario', 'perfil', 'ativo', 'trocar_senha', 'sal', 'senha_hash'];
var CAB_SESSOES = ['token', 'usuario', 'criado', 'expira'];
var DIAS_SESSAO = 30, MAX_FALHAS = 5, BLOQUEIO_SEG = 600;

function hash_(sal, senha) {
  var h = sal + '|' + senha;
  for (var i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h, Utilities.Charset.UTF_8));
  return h;
}
function definirSenha_(u, senha, provisoria) {
  u.sal = Utilities.getUuid(); u.senha_hash = hash_(u.sal, senha); u.trocar_senha = provisoria ? 'sim' : 'não';
}
function novoUsuario_(dados, senha) { var u = { nome: dados.nome, usuario: dados.usuario, perfil: dados.perfil, ativo: dados.ativo || 'sim' }; definirSenha_(u, senha, true); return u; }
function normUsuario_(x) { return String(x || '').trim().toLowerCase(); }
function ativo_(u) { var a = String(u.ativo || '').toLowerCase(); return a !== 'não' && a !== 'nao' && a !== 'n'; }

/* Lê a aba "usuarios"; converte automaticamente o formato antigo (chave de acesso) */
function lerUsuarios_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('usuarios');
  if (!sh) throw new Error('Planilha não configurada. Execute setup() no Apps Script.');
  var v = sh.getDataRange().getValues(), cab = (v[0] || []).map(String), lista = [];
  for (var i = 1; i < v.length; i++) { if (v[i].join('') === '') continue; var o = {}; cab.forEach(function (k, j) { o[k] = String(v[i][j] == null ? '' : v[i][j]); }); lista.push(o); }
  if (cab.indexOf('chave') >= 0 && cab.indexOf('usuario') < 0) {           // migração do formato antigo
    var usados = {};
    lista = lista.map(function (o) {
      var base = o.perfil === 'Proprietário' && !usados.admin ? 'admin' : normUsuario_(o.nome).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') || 'usuario';
      var login = base, n = 2; while (usados[login]) login = base + n++;
      usados[login] = 1;
      return novoUsuario_({ nome: o.nome, usuario: login, perfil: o.perfil, ativo: o.ativo }, String(o.chave).trim());
    });
    gravarUsuarios_(lista);
  }
  return lista;
}
function gravarUsuarios_(lista) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('usuarios');
  var linhas = [CAB_USUARIOS].concat(lista.map(function (u) { return CAB_USUARIOS.map(function (k) { return u[k] == null ? '' : String(u[k]); }); }));
  var ult = Math.max(sh.getLastRow(), 1), uc = Math.max(sh.getLastColumn(), 1);
  if (sh.getMaxColumns() < CAB_USUARIOS.length) sh.insertColumnsAfter(sh.getMaxColumns(), CAB_USUARIOS.length - sh.getMaxColumns());
  sh.getRange(1, 1, Math.max(ult, linhas.length), Math.max(uc, CAB_USUARIOS.length)).clearContent();
  var rg = sh.getRange(1, 1, linhas.length, CAB_USUARIOS.length); rg.setNumberFormat('@'); rg.setValues(linhas);
}
function publico_(u) { return { nome: u.nome, usuario: u.usuario, perfil: PERFIS.indexOf(u.perfil) >= 0 ? u.perfil : 'Gerente', ativo: ativo_(u), trocarSenha: String(u.trocar_senha).toLowerCase() === 'sim' }; }

function login_(usuario, senha) {
  var login = normUsuario_(usuario);
  if (!login || !senha) throw new Error('Informe usuário e senha.');
  var cache = CacheService.getScriptCache(), kf = 'falhas_' + login;
  var falhas = Number(cache.get(kf)) || 0;
  if (falhas >= MAX_FALHAS) throw new Error('Muitas tentativas. Aguarde 10 minutos e tente novamente.');
  var u = null; lerUsuarios_().forEach(function (x) { if (normUsuario_(x.usuario) === login) u = x; });
  if (!u || hash_(u.sal, String(senha)) !== u.senha_hash) {
    cache.put(kf, String(falhas + 1), BLOQUEIO_SEG);
    throw new Error('Usuário ou senha inválidos.');
  }
  if (!ativo_(u)) throw new Error('Acesso desativado para este usuário.');
  cache.remove(kf);
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var agora = Date.now();
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sessoes') || garantirAba_(SpreadsheetApp.getActiveSpreadsheet(), 'sessoes', CAB_SESSOES);
  limparSessoes_(sh, agora);
  sh.appendRow([token, u.usuario, String(agora), String(agora + DIAS_SESSAO * 864e5)]);
  return { ok: true, token: token, user: publico_(u) };
}
function limparSessoes_(sh, agora) {
  var v = sh.getDataRange().getValues();
  for (var i = v.length - 1; i >= 1; i--) if (Number(v[i][3]) < agora) sh.deleteRow(i + 1);
}
function encerrarSessao_(token) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sessoes'); if (!sh) return;
  var v = sh.getDataRange().getValues();
  for (var i = v.length - 1; i >= 1; i--) if (String(v[i][0]) === String(token)) sh.deleteRow(i + 1);
}
function autenticar_(token) {
  if (!token) throw new Error('Sessão expirada. Entre novamente.');
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sessoes');
  var v = sh ? sh.getDataRange().getValues() : [], login = null, agora = Date.now();
  for (var i = 1; i < v.length; i++) if (String(v[i][0]) === String(token) && Number(v[i][3]) > agora) { login = String(v[i][1]); break; }
  if (!login) throw new Error('Sessão expirada. Entre novamente.');
  var u = null; lerUsuarios_().forEach(function (x) { if (x.usuario === login) u = x; });
  if (!u || !ativo_(u)) throw new Error('Acesso desativado para este usuário.');
  return publico_(u);
}
function validarSenha_(s) { if (String(s || '').length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.'); }
function trocarSenha_(me, atual, nova) {
  validarSenha_(nova);
  var lista = lerUsuarios_(), u = null; lista.forEach(function (x) { if (x.usuario === me.usuario) u = x; });
  if (hash_(u.sal, String(atual)) !== u.senha_hash) throw new Error('Senha atual incorreta.');
  if (String(atual) === String(nova)) throw new Error('A nova senha precisa ser diferente da atual.');
  definirSenha_(u, String(nova), false); gravarUsuarios_(lista);
  return { ok: true, user: publico_(u) };
}
function listarUsuarios_(me) {
  if (me.perfil !== 'Proprietário') throw new Error('Somente o proprietário gerencia usuários.');
  return lerUsuarios_().map(publico_);
}
/* u = { usuarioOriginal?, nome, usuario, perfil, ativo (bool), senha? } */
function salvarUsuario_(me, d) {
  if (me.perfil !== 'Proprietário') throw new Error('Somente o proprietário gerencia usuários.');
  var lista = lerUsuarios_();
  var login = normUsuario_(d.usuario);
  if (!/^[a-z0-9._-]{3,30}$/.test(login)) throw new Error('Usuário deve ter de 3 a 30 caracteres: letras, números, ponto, hífen ou sublinhado.');
  if (!String(d.nome || '').trim()) throw new Error('Informe o nome.');
  if (PERFIS.indexOf(d.perfil) < 0) throw new Error('Perfil inválido.');
  var orig = d.usuarioOriginal ? normUsuario_(d.usuarioOriginal) : null, u = null;
  lista.forEach(function (x) { if (normUsuario_(x.usuario) === (orig || login)) u = x; });
  if (orig && !u) throw new Error('Usuário não encontrado.');
  if (!orig && u) throw new Error('Já existe um usuário com esse login.');
  if (orig && login !== orig && lista.some(function (x) { return normUsuario_(x.usuario) === login; })) throw new Error('Já existe um usuário com esse login.');
  if (!u) { validarSenha_(d.senha); u = novoUsuario_({ nome: d.nome, usuario: login, perfil: d.perfil }, String(d.senha)); lista.push(u); }
  else {
    u.nome = String(d.nome).trim(); u.usuario = login; u.perfil = d.perfil;
    if (d.senha) { validarSenha_(d.senha); definirSenha_(u, String(d.senha), true); }
  }
  u.ativo = d.ativo === false ? 'não' : 'sim';
  var props = lista.filter(function (x) { return x.perfil === 'Proprietário' && ativo_(x); });
  if (!props.length) throw new Error('É preciso manter ao menos um Proprietário ativo.');
  gravarUsuarios_(lista);
  if (!ativo_(u) || d.senha) encerrarSessoesDe_(u.usuario, me.usuario === u.usuario);
  return { ok: true, usuarios: lista.map(publico_) };
}
function encerrarSessoesDe_(login, manterAtual) {
  if (manterAtual) return;
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sessoes'); if (!sh) return;
  var v = sh.getDataRange().getValues();
  for (var i = v.length - 1; i >= 1; i--) if (String(v[i][1]) === login) sh.deleteRow(i + 1);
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
