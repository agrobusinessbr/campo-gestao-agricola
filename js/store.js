/* =========================================================================
   store.js — Camada de dados e REGRAS DE NEGÓCIO
   -------------------------------------------------------------------------
   Dois modos de armazenamento:
   • Demonstração: dados fictícios salvos só neste navegador (localStorage).
   • Google Planilhas: a planilha é o banco de dados. O Apps Script
     (apps-script/Code.gs) recebe as gravações e valida saldo, permissões
     e imutabilidade das movimentações.
   As regras de negócio abaixo são as mesmas nos dois modos. A cada
   alteração, save() calcula o que mudou e envia somente isso à planilha.
   ========================================================================= */
(function () {
  const KEY = "campo_gestao_v3";
  const K_URL = "campo_api_url", K_CHAVE = "campo_api_chave", K_CIENTES = "campo_cientes";
  const COLECOES = ["fazendas", "unidades", "safras", "culturas", "talhoes", "planejamento", "fornecedores", "produtos", "lotes", "movimentacoes", "compras",
    "ordens", "caderno", "compatibilidade", "testesCalda", "analises", "adubacoes", "receituarios", "maquinas", "implementos", "manutencoes", "abastecimentos",
    "funcionarios", "tarefas", "lancamentos", "orcamento", "armazens", "colheitas", "contratos", "documentos", "auditoria"];
  let S = null;

  /* ---------------- utilidades ---------------- */
  const uid = (p = "id") => p + "_" + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 7);
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

  /* ---------------- modo e conexão ---------------- */
  const R = { url: "", chave: "", snap: null, cfgSnap: null, rev: 0, enviando: false, pendente: false, timer: null, status: "local", ouvintes: [] };
  const K_MODO = "campo_modo";
  const apiUrl = () => ls.get(K_URL) || (window.CAMPO_CONFIG || {}).apiUrl || "";
  const urlAtiva = () => (ls.get(K_MODO) === "demo" ? "" : apiUrl());
  const remoto = () => !!R.url;
  function setStatus(st, msg) { R.status = st; R.msg = msg || ""; R.ouvintes.forEach((f) => { try { f(st, msg); } catch (e) {} }); }

  async function api(metodo, params, corpo) {
    const u = new URL(R.url); Object.entries(params || {}).forEach(([k, v]) => u.searchParams.set(k, v));
    let r;
    try {
      r = metodo === "GET" ? await fetch(u.toString(), { redirect: "follow" })
        : await fetch(u.toString(), { method: "POST", redirect: "follow", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corpo) });
    } catch (e) { throw new Error("Sem conexão com a planilha. Verifique a internet e a URL do App da Web."); }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error("A URL não respondeu como a API do Campo. Confira se é a URL do App da Web (termina em /exec) e se o acesso está como “Qualquer pessoa”."); }
    if (!j.ok) throw new Error(j.erro || "Erro na planilha.");
    return j;
  }

  /* Inicialização: retorna "ok" ou "login" (precisa de URL/chave) */
  async function init() {
    R.url = urlAtiva(); R.chave = ls.get(K_CHAVE) || "";
    if (!R.url) { loadLocal(); setStatus("local"); return "ok"; }
    if (!R.chave) return "login";
    try { await carregarRemoto(); return "ok"; }
    catch (e) { R.erroLogin = e.message; return "login"; }
  }
  /* Login com usuário e senha: a API devolve um token de sessão (30 dias), guardado neste navegador */
  async function conectar(url, usuario, senha) {
    R.url = String(url || "").trim();
    if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(R.url)) { R.url = ""; throw new Error("Informe a URL do App da Web do Apps Script (https://script.google.com/…/exec)."); }
    const j = await api("POST", {}, { action: "login", usuario: String(usuario || "").trim(), senha: String(senha || "") });
    R.chave = j.token; ls.set(K_MODO, null);
    ls.set(K_URL, R.url === ((window.CAMPO_CONFIG || {}).apiUrl || "") ? null : R.url); ls.set(K_CHAVE, R.chave);
    await carregarRemoto();
  }
  async function sair() {
    try { if (R.url && R.chave) await api("POST", {}, { action: "logout", key: R.chave }); } catch (e) {}
    ls.set(K_CHAVE, null); location.reload();
  }
  async function trocarSenha(atual, nova) {
    const j = await api("POST", {}, { action: "senha", key: R.chave, atual, nova });
    R.user = j.user; return j.user;
  }
  const listarUsuarios = async () => (await api("POST", {}, { action: "usuarios", key: R.chave })).usuarios;
  const salvarUsuario = async (u) => (await api("POST", {}, { action: "salvarUsuario", key: R.chave, u })).usuarios;
  function usarDemonstracao() { ls.set(K_CHAVE, null); ls.set(K_MODO, "demo"); location.hash = "#/dashboard"; location.reload(); }
  function irParaLogin() { ls.set(K_MODO, null); location.reload(); }

  async function carregarRemoto() {
    setStatus("carregando");
    let j;
    try { j = await api("GET", { action: "load", key: R.chave }); }
    catch (e) { if (/Sessão expirada|desativado/i.test(e.message)) { ls.set(K_CHAVE, null); R.chave = ""; } throw e; }
    R.user = j.user;
    const cfg = j.config || {};
    const novo = { version: 3, empresa: Object.assign({ nome: "", cnpj: "", unidadeArea: "ha" }, cfg.empresa || {}), cientes: [] };
    // a planilha guarda do mais antigo ao mais recente; o sistema trabalha do mais recente ao mais antigo
    COLECOES.forEach((c) => { novo[c] = (j.data[c] || []).slice().reverse(); });
    const safraPadrao = (novo.safras.find((s) => s.status === "Em andamento") || novo.safras[0] || {}).id || "";
    novo.config = { perfil: j.user.perfil, usuario: j.user.nome, safraAtiva: cfg.safraAtiva || safraPadrao, saldoInicialCaixa: Number(cfg.saldoInicialCaixa) || 0 };
    try { novo.cientes = JSON.parse(ls.get(K_CIENTES) || "[]"); } catch (e) {}
    S = novo; R.rev = j.rev || 0;
    tirarFoto();
    setStatus("salvo");
  }
  function tirarFoto() {
    R.snap = {};
    COLECOES.forEach((c) => { const m = {}; (S[c] || []).forEach((r) => { m[r.id] = JSON.stringify(r); }); R.snap[c] = m; });
    R.cfgSnap = { safraAtiva: JSON.stringify(S.config.safraAtiva), saldoInicialCaixa: JSON.stringify(S.config.saldoInicialCaixa), empresa: JSON.stringify(S.empresa) };
  }
  /* Diferença entre o estado atual e o último estado confirmado pela planilha */
  function diferencas() {
    const ops = [];
    COLECOES.forEach((c) => {
      const snap = R.snap[c] || {}, vistos = {};
      const atual = (S[c] || []).slice().reverse(); // envia do mais antigo ao mais recente (ordem das movimentações importa)
      atual.forEach((r) => { vistos[r.id] = 1; const j = JSON.stringify(r); if (snap[r.id] !== j) ops.push({ t: "up", c, r: JSON.parse(j) }); });
      Object.keys(snap).forEach((id) => { if (!vistos[id]) ops.push({ t: "del", c, id }); });
    });
    [["safraAtiva", S.config.safraAtiva], ["saldoInicialCaixa", S.config.saldoInicialCaixa], ["empresa", S.empresa]].forEach(([k, v]) => { if (R.cfgSnap[k] !== JSON.stringify(v)) ops.push({ t: "cfg", k, v }); });
    return ops;
  }
  function aplicarFoto(ops) {
    ops.forEach((o) => {
      if (o.t === "up") R.snap[o.c][o.r.id] = JSON.stringify(o.r);
      else if (o.t === "del") delete R.snap[o.c][o.id];
      else R.cfgSnap[o.k] = JSON.stringify(o.v);
    });
  }
  async function enviar() {
    if (R.enviando) { R.pendente = true; return; }
    const ops = diferencas();
    if (!ops.length) { setStatus("salvo"); return; }
    R.enviando = true; setStatus("salvando");
    try {
      const j = await api("POST", {}, { key: R.chave, ops });
      aplicarFoto(ops); R.rev = j.rev || R.rev;
      setStatus("salvo");
    } catch (e) {
      setStatus("erro", e.message);
      if (/Sessão expirada|desativado/i.test(e.message)) { ls.set(K_CHAVE, null); if (window.UI) UI.toast(e.message, "err"); setTimeout(() => location.reload(), 1500); return; }
      if (window.UI) UI.toast("A planilha recusou a gravação: " + e.message + "\nOs dados foram recarregados da planilha.", "err");
      try { await carregarRemoto(); if (window.App) App.render(); } catch (x) { setStatus("erro", x.message); }
    } finally {
      R.enviando = false;
      if (R.pendente) { R.pendente = false; enviar(); }
    }
  }
  /* Verifica se outra pessoa alterou a planilha */
  async function verificarRev() {
    if (!remoto() || R.enviando || R.status === "carregando") return false;
    try { const j = await api("GET", { action: "rev", key: R.chave }); return j.rev !== R.rev && !diferencas().length ? true : false; } catch (e) { return false; }
  }
  async function recarregar() { await carregarRemoto(); }

  function loadLocal() {
    try {
      const raw = ls.get(KEY);
      if (raw) { S = JSON.parse(raw); if (S.version === 3) { defaults(); return; } }
    } catch (e) { /* armazenamento indisponível: segue com dados em memória */ }
    S = window.CAMPO_SEED();
    defaults();
    save();
  }
  const load = loadLocal;
  function defaults() {
    S.cientes = S.cientes || [];
    if (S.config.saldoInicialCaixa == null) S.config.saldoInicialCaixa = 350000;
  }
  function save() {
    if (remoto()) {
      ls.set(K_CIENTES, JSON.stringify(S.cientes || []));
      clearTimeout(R.timer); setStatus("salvando"); R.timer = setTimeout(enviar, 250);
      return;
    }
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }
  function reset() { S = window.CAMPO_SEED(); defaults(); save(); }
  /* Importa os dados fictícios para a planilha (somente se ela estiver vazia de cadastros) */
  function importarDemonstracao() {
    const seed = window.CAMPO_SEED();
    // unshift mantém a convenção "mais recente primeiro"; o envio sai do mais antigo ao mais recente (entradas antes das saídas)
    COLECOES.forEach((c) => { const ids = new Set((S[c] || []).map((r) => r.id)); (seed[c] || []).forEach((r) => { if (!ids.has(r.id)) S[c].unshift(r); }); });
    if (!S.config.safraAtiva) S.config.safraAtiva = seed.config.safraAtiva;
    if (!S.config.saldoInicialCaixa) S.config.saldoInicialCaixa = 350000;
    if (!S.empresa.nome) S.empresa = seed.empresa;
    save();
  }

  /* ---------------- perfis e permissões ----------------
     Proprietário: acesso total.
     Gerente: opera o dia a dia; não exclui registros, não vê rentabilidade,
     não edita orçamento nem dados da empresa. */
  const NEGADO_GERENTE = ["excluir", "rentabilidade", "orcamento.editar", "config.empresa", "compras.aprovar", "usuarios.gerir"];
  const can = (acao) => !(S.config.perfil === "Gerente" && NEGADO_GERENTE.includes(acao));
  const user = () => S.config.usuario + " (" + S.config.perfil + ")";

  /* ---------------- auditoria ---------------- */
  function audit(acao, colecao, id, antes, depois) {
    S.auditoria.unshift({ id: uid("au"), quando: new Date().toISOString(), usuario: user(), acao, colecao, registro: id, antes: antes || null, depois: depois || null });
    if (!remoto() && S.auditoria.length > 800) S.auditoria.length = 800; // na planilha a auditoria é integral
  }

  /* ---------------- CRUD genérico ---------------- */
  const list = (c) => S[c] || [];
  const get = (c, id) => list(c).find((r) => r.id === id);
  function create(c, data) {
    // API: POST /{colecao}
    const rec = Object.assign({ id: uid(c.slice(0, 3)) }, data);
    S[c].unshift(rec);
    audit("Criação", c, rec.id, null, rec);
    save();
    return rec;
  }
  function update(c, id, data) {
    // API: PATCH /{colecao}/{id}
    const rec = get(c, id);
    if (!rec) throw new Error("Registro não encontrado");
    const antes = clone(rec);
    Object.assign(rec, data);
    const mud = {};
    Object.keys(data).forEach((k) => { if (JSON.stringify(antes[k]) !== JSON.stringify(rec[k])) mud[k] = { de: antes[k], para: rec[k] }; });
    if (Object.keys(mud).length) audit("Edição", c, id, null, mud);
    save();
    return rec;
  }
  function remove(c, id) {
    // API: DELETE /{colecao}/{id}
    if (!can("excluir")) throw new Error("Seu perfil não permite excluir registros.");
    if (c === "movimentacoes") throw new Error("Movimentações não podem ser excluídas. Use um ajuste justificado.");
    const rec = get(c, id);
    if (c === "ordens" && rec && rec.status !== "Planejada") throw new Error("Somente ordens planejadas podem ser excluídas. Use o cancelamento.");
    S[c] = list(c).filter((r) => r.id !== id);
    audit("Exclusão", c, id, rec, null);
    save();
  }

  /* =======================================================================
     ESTOQUE — o saldo é sempre derivado das movimentações
     ======================================================================= */
  const SINAL = { "Entrada": 1, "Devolução": 1, "Saída": -1, "Ajuste": 1 };
  function saldoLote(loteId) {
    let fis = 0, res = 0;
    S.movimentacoes.forEach((m) => {
      if (m.loteId !== loteId) return;
      if (m.tipo in SINAL) fis += SINAL[m.tipo] * Number(m.qtd);
      if (m.tipo === "Reserva") res += Number(m.qtd);
      if (m.tipo === "Liberação de reserva") res -= Number(m.qtd);
    });
    return { fisico: r2(fis), reservado: r2(res), disponivel: r2(fis - res) };
  }
  function saldoProduto(produtoId) {
    const t = { fisico: 0, reservado: 0, disponivel: 0, lotes: 0 };
    S.lotes.filter((l) => l.produtoId === produtoId).forEach((l) => {
      const s = saldoLote(l.id);
      t.fisico += s.fisico; t.reservado += s.reservado; t.disponivel += s.disponivel;
      if (s.fisico > 0) t.lotes++;
    });
    t.fisico = r2(t.fisico); t.reservado = r2(t.reservado); t.disponivel = r2(t.disponivel);
    return t;
  }
  /* Valor do estoque = quantidade em estoque × custo médio ponderado */
  function valorEstoque(filtroProduto) {
    return r2(S.produtos.filter((p) => !filtroProduto || filtroProduto(p)).reduce((a, p) => a + saldoProduto(p.id).fisico * p.custoMedio, 0));
  }
  const criticos = () => S.produtos.filter((p) => p.estoqueMinimo > 0 && saldoProduto(p.id).disponivel < p.estoqueMinimo);

  function movimentar(m) {
    // API: POST /estoque/movimentacoes
    const lote = get("lotes", m.loteId);
    if (!lote) throw new Error("Lote obrigatório para rastreabilidade.");
    const qtd = Number(m.qtd);
    if (!qtd && m.tipo !== "Ajuste") throw new Error("Informe a quantidade.");
    const s = saldoLote(m.loteId);
    if (m.tipo === "Saída" && qtd > s.disponivel) throw new Error(`Saldo disponível insuficiente no lote (${s.disponivel}).`);
    if (m.tipo === "Reserva" && qtd > s.disponivel) throw new Error(`Disponível insuficiente para reservar (${s.disponivel}).`);
    if (m.tipo === "Ajuste" && !String(m.obs || "").trim()) throw new Error("Ajuste exige justificativa.");
    if (m.tipo === "Ajuste" && s.fisico + qtd < 0) throw new Error("Ajuste deixaria saldo negativo.");
    const rec = Object.assign({ id: uid("mov"), data: today(), usuario: S.config.usuario, produtoId: lote.produtoId, obs: "" }, m, { qtd: r2(qtd) });
    S.movimentacoes.unshift(rec);
    audit("Movimentação de estoque", "movimentacoes", rec.id, null, rec);
    save();
    return rec;
  }

  /* Entrada com atualização do CUSTO MÉDIO PONDERADO */
  function entrada({ produtoId, loteCodigo, loteId, validade, fornecedorId, qtd, preco, origem, local }) {
    const p = get("produtos", produtoId);
    let lote = loteId ? get("lotes", loteId) : null;
    if (!lote) {
      if (!loteCodigo) throw new Error("Informe o código do lote.");
      if (!validade) throw new Error("Informe a validade do lote.");
      lote = { id: uid("lot"), produtoId, codigo: loteCodigo, validade, fornecedorId: fornecedorId || "", local: local || "Galpão A" };
      S.lotes.unshift(lote);
      audit("Criação", "lotes", lote.id, null, lote);
    }
    const atual = saldoProduto(produtoId).fisico;
    const novoCM = atual + Number(qtd) > 0 ? (atual * p.custoMedio + Number(qtd) * Number(preco)) / (atual + Number(qtd)) : Number(preco);
    const antes = p.custoMedio;
    p.custoMedio = r2(novoCM);
    if (antes !== p.custoMedio) audit("Recalculo custo médio", "produtos", p.id, null, { custoMedio: { de: antes, para: p.custoMedio } });
    return movimentar({ tipo: "Entrada", loteId: lote.id, qtd, origem: origem || "Entrada manual", obs: "Preço unitário R$ " + preco });
  }

  function receberCompra(compraId, lotesInfo) {
    // API: POST /compras/{id}/recebimento
    const c = get("compras", compraId);
    if (c.status === "Recebida") throw new Error("Compra já recebida.");
    c.itens.forEach((it, i) => {
      const li = lotesInfo[i];
      entrada({ produtoId: it.produtoId, loteCodigo: li.codigo, validade: li.validade, fornecedorId: c.fornecedorId, qtd: it.qtd, preco: it.preco, origem: "Compra " + c.codigo });
    });
    update("compras", compraId, { status: "Recebida", recebidoEm: today() });
    // Lançamento financeiro (aquisição) gerado a partir da compra
    const total = c.itens.reduce((a, it) => a + it.qtd * it.preco, 0);
    create("lancamentos", { tipo: "Pagar", descricao: "Compra " + c.codigo, categoria: "Insumos", valor: r2(total), vencimento: c.previsao || today(), status: "Aberto", safraId: S.config.safraAtiva, talhaoId: "" });
  }

  /* =======================================================================
     ORDENS DE APLICAÇÃO
     Planejada → Liberada (reserva) → Em execução → Concluída (baixa real)
     Cancelada libera reservas. Planejado × realizado ficam separados.
     ======================================================================= */
  const DEFENSIVOS = ["Herbicida", "Fungicida", "Inseticida"];
  function compat(a, b) {
    const r = S.compatibilidade.find((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a));
    // Ausência de informação NUNCA é tratada como compatível
    return r || { status: "Não avaliado", fonte: "", condicao: "" };
  }
  function checarOrdem(o) {
    const erros = [], avisos = [];
    const ids = o.itens.map((i) => i.produtoId);
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const c = compat(ids[i], ids[j]);
      const n = get("produtos", ids[i]).nome + " + " + get("produtos", ids[j]).nome;
      if (c.status === "Incompatível") erros.push("Incompatível: " + n + (c.condicao ? " — " + c.condicao : ""));
      if (c.status === "Não avaliado") avisos.push("Compatibilidade não avaliada: " + n);
      if (c.status === "Condicionada") avisos.push("Compatibilidade condicionada: " + n + " — " + c.condicao);
    }
    const temDef = o.itens.some((i) => DEFENSIVOS.includes((get("produtos", i.produtoId) || {}).tipo));
    if (temDef && !o.receituarioId) avisos.push("Ordem com defensivo sem receituário agronômico vinculado.");
    o.itens.forEach((it) => {
      const l = get("lotes", it.loteId);
      if (l && l.validade < (o.data || today())) erros.push("Lote " + l.codigo + " vencido na data da aplicação.");
    });
    return { erros, avisos };
  }
  function proxCodigoOrdem() {
    const n = S.ordens.reduce((m, o) => Math.max(m, parseInt(String(o.codigo).replace(/\D/g, "")) || 0), 0) + 1;
    return "OP-" + String(n).padStart(4, "0");
  }
  function hist(o, acao) { o.historico = o.historico || []; o.historico.push({ data: today(), usuario: user(), acao }); }

  function salvarOrdem(dados, id) {
    dados.itens = dados.itens.map((it) => Object.assign({}, it, { qtdPlanejada: r2(Number(it.dose) * Number(dados.areaPlanejada)), qtdRealizada: null }));
    if (id) {
      const o = get("ordens", id);
      if (o.status !== "Planejada") throw new Error("Apenas ordens planejadas podem ser editadas. Ordens liberadas devem ser canceladas e reemitidas.");
      update("ordens", id, dados);
      hist(o, "Ordem editada"); save();
      return o;
    }
    const o = create("ordens", Object.assign({ codigo: proxCodigoOrdem(), status: "Planejada", areaRealizada: null, historico: [] }, dados));
    hist(o, "Ordem criada"); save();
    return o;
  }
  function liberarOrdem(id) {
    // API: POST /ordens/{id}/liberar
    const o = get("ordens", id);
    if (o.status !== "Planejada") throw new Error("Ordem não está planejada.");
    const ch = checarOrdem(o);
    if (ch.erros.length) throw new Error(ch.erros.join("\n"));
    o.itens.forEach((it) => {
      const s = saldoLote(it.loteId);
      if (it.qtdPlanejada > s.disponivel) throw new Error(`Saldo disponível insuficiente: ${get("produtos", it.produtoId).nome} (disp. ${s.disponivel}, necessário ${it.qtdPlanejada}).`);
    });
    o.itens.forEach((it) => movimentar({ tipo: "Reserva", loteId: it.loteId, qtd: it.qtdPlanejada, origem: o.codigo, obs: "Reserva para ordem liberada" }));
    o.status = "Liberada"; hist(o, "Ordem liberada — reserva de estoque");
    audit("Liberação de ordem", "ordens", id); save();
  }
  function iniciarOrdem(id) {
    const o = get("ordens", id);
    if (o.status !== "Liberada") throw new Error("Libere a ordem antes de iniciar.");
    o.status = "Em execução"; hist(o, "Execução iniciada"); audit("Início de execução", "ordens", id); save();
  }
  function concluirOrdem(id, areaRealizada, qtds, data) {
    // API: POST /ordens/{id}/confirmar-consumo
    const o = get("ordens", id);
    if (!["Liberada", "Em execução"].includes(o.status)) throw new Error("Ordem não pode ser concluída neste status.");
    if (!(areaRealizada > 0)) throw new Error("Informe a área efetivamente tratada.");
    if (areaRealizada > (get("talhoes", o.talhaoId) || {}).area * 1.001) throw new Error("Área realizada maior que a área do talhão.");
    // valida saldo físico para quantidades maiores que a reserva
    o.itens.forEach((it, i) => {
      const q = Number(qtds[i]);
      if (!(q >= 0)) throw new Error("Quantidade realizada inválida.");
      const s = saldoLote(it.loteId);
      if (q > s.disponivel + it.qtdPlanejada) throw new Error("Consumo maior que o saldo do lote " + get("lotes", it.loteId).codigo + ".");
    });
    o.itens.forEach((it, i) => {
      movimentar({ tipo: "Liberação de reserva", loteId: it.loteId, qtd: it.qtdPlanejada, origem: o.codigo, data, obs: "Encerramento da reserva" });
      if (Number(qtds[i]) > 0) movimentar({ tipo: "Saída", loteId: it.loteId, qtd: Number(qtds[i]), origem: o.codigo, data, obs: "Consumo real confirmado" });
      it.qtdRealizada = r2(qtds[i]);
    });
    o.areaRealizada = r2(areaRealizada); o.status = "Concluída"; o.conclusao = data || today();
    hist(o, "Consumo real confirmado — baixa de estoque");
    audit("Conclusão de ordem", "ordens", id, null, { areaRealizada, qtds }); save();
  }
  function cancelarOrdem(id, motivo) {
    const o = get("ordens", id);
    if (!motivo) throw new Error("Informe o motivo do cancelamento.");
    if (["Concluída", "Cancelada"].includes(o.status)) throw new Error("Ordem já encerrada.");
    if (["Liberada", "Em execução"].includes(o.status))
      o.itens.forEach((it) => movimentar({ tipo: "Liberação de reserva", loteId: it.loteId, qtd: it.qtdPlanejada, origem: o.codigo, obs: "Cancelamento: " + motivo }));
    o.status = "Cancelada"; o.motivoCancelamento = motivo; hist(o, "Ordem cancelada — " + motivo);
    audit("Cancelamento de ordem", "ordens", id, null, { motivo }); save();
  }
  /* Carência e reentrada são controles SEPARADOS */
  function prazosOrdem(o) {
    if (o.status !== "Concluída") return null;
    let car = 0, ree = 0;
    o.itens.forEach((it) => { const p = get("produtos", it.produtoId); car = Math.max(car, p.carenciaDias || 0); ree = Math.max(ree, p.reentradaHoras || 0); });
    const base = new Date(o.conclusao + "T07:00:00");
    const fimCar = new Date(base); fimCar.setDate(fimCar.getDate() + car);
    const fimRee = new Date(base.getTime() + ree * 3600 * 1000);
    return { carenciaDias: car, liberaColheita: fimCar.toISOString().slice(0, 10), reentradaHoras: ree, liberaEntrada: fimRee, carenciaVigente: fimCar > new Date(), reentradaVigente: fimRee > new Date() };
  }
  const custoOrdem = (o, realizado) => r2(o.itens.reduce((a, it) => a + (realizado ? (it.qtdRealizada || 0) : it.qtdPlanejada) * ((get("produtos", it.produtoId) || {}).custoMedio || 0), 0));

  /* =======================================================================
     CUSTOS — separação para evitar dupla contagem
     - Aquisição (compras de insumos e combustível): vai para o ESTOQUE, não é custo.
     - Consumo: ordens CONCLUÍDAS (qtd realizada × custo médio) e abastecimentos.
     - Despesas operacionais: demais lançamentos a pagar.
     ======================================================================= */
  const CAT_AQUISICAO = ["Insumos", "Combustível"];
  const GRUPO_CUSTO = { "Insumos": "Insumos", "Sementes": "Insumos", "Mão de obra": "Operações", "Serviços": "Operações", "Combustível": "Máquinas", "Manutenção": "Máquinas", "Arrendamento": "Outros", "Impostos": "Outros", "Outros": "Outros" };
  /* Retorna lista de eventos de custo realizados {data, valor, grupo, categoria, talhaoId, safraId, origem} */
  function eventosCusto() {
    const ev = [];
    S.ordens.filter((o) => o.status === "Concluída").forEach((o) => {
      o.itens.forEach((it) => {
        const p = get("produtos", it.produtoId);
        ev.push({ data: o.conclusao, valor: r2((it.qtdRealizada || 0) * p.custoMedio), grupo: "Insumos", categoria: "Consumo de insumos", tipoProduto: p.tipo, talhaoId: o.talhaoId, safraId: o.safraId, fazendaId: (get("talhoes", o.talhaoId) || {}).fazendaId, origem: o.codigo });
      });
    });
    S.abastecimentos.forEach((a) => ev.push({ data: a.data, valor: Number(a.valor), grupo: "Máquinas", categoria: "Combustível (consumo)", talhaoId: "", safraId: S.config.safraAtiva, fazendaId: "", origem: "Abastecimento " + ((get("maquinas", a.maquinaId) || {}).nome || "") }));
    S.lancamentos.filter((l) => l.tipo === "Pagar" && !CAT_AQUISICAO.includes(l.categoria)).forEach((l) => {
      ev.push({ data: l.vencimento, valor: Number(l.valor), grupo: GRUPO_CUSTO[l.categoria] || "Outros", categoria: l.categoria, talhaoId: l.talhaoId || "", safraId: l.safraId, fazendaId: l.talhaoId ? (get("talhoes", l.talhaoId) || {}).fazendaId : "", origem: l.descricao });
    });
    return ev;
  }
  /* Rateio por área dos custos sem talhão (somente para relatórios por talhão) */
  function custosPorTalhao(safraId) {
    const ts = S.talhoes.filter((t) => t.safraId === safraId || !safraId);
    const areaTot = ts.reduce((a, t) => a + t.area, 0) || 1;
    const ev = eventosCusto().filter((e) => !safraId || e.safraId === safraId);
    return ts.map((t) => {
      const direto = ev.filter((e) => e.talhaoId === t.id).reduce((a, e) => a + e.valor, 0);
      const rateado = ev.filter((e) => !e.talhaoId).reduce((a, e) => a + e.valor, 0) * (t.area / areaTot);
      const planejado = S.planejamento.filter((p) => p.talhaoId === t.id && (!safraId || p.safraId === safraId)).reduce((a, p) => a + Number(p.custoPlanejado), 0)
        + S.ordens.filter((o) => o.talhaoId === t.id && o.status !== "Cancelada" && o.status !== "Concluída" && (!safraId || o.safraId === safraId)).reduce((a, o) => a + custoOrdem(o, false), 0);
      return { talhao: t, direto: r2(direto), rateado: r2(rateado), realizado: r2(direto + rateado), planejado: r2(planejado), porHa: r2((direto + rateado) / t.area) };
    });
  }

  /* Saldo de armazéns: colheitas − contratos entregues */
  function saldoArmazem(id) {
    const ent = S.colheitas.filter((c) => c.armazemId === id).reduce((a, c) => a + Number(c.producaoSc), 0);
    const sai = S.contratos.filter((c) => c.armazemId === id && c.status === "Entregue").reduce((a, c) => a + Number(c.qtdSc), 0);
    return ent - sai;
  }

  window.Store = {
    load, save, reset, uid, today, r2, clone,
    init, conectar, sair, usarDemonstracao, irParaLogin, temPlanilha: () => !!apiUrl(), recarregar, verificarRev, importarDemonstracao, remoto, apiUrl,
    get conexao() { return { status: R.status, msg: R.msg, url: R.url, erroLogin: R.erroLogin }; },
    get usuarioAtual() { return R.user || null; },
    precisaTrocarSenha: () => !!(R.user && R.user.trocarSenha),
    trocarSenha, listarUsuarios, salvarUsuario,
    aoMudarStatus: (f) => R.ouvintes.push(f),
    pendentes: () => (remoto() && S ? diferencas().length : 0),
    get state() { return S; },
    list, get, create, update, remove, audit, can, user,
    saldoLote, saldoProduto, valorEstoque, criticos, movimentar, entrada, receberCompra,
    compat, checarOrdem, salvarOrdem, liberarOrdem, iniciarOrdem, concluirOrdem, cancelarOrdem, prazosOrdem, custoOrdem, DEFENSIVOS,
    eventosCusto, custosPorTalhao, saldoArmazem, CAT_AQUISICAO, GRUPO_CUSTO,
  };
})();
