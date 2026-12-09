/* =========================================================================
   app.js — Núcleo da aplicação: layout, roteamento e telas genéricas
   Rotas: #/modulo  ·  #/modulo/id  ·  #/modulo/nova  ·  ?filtro=valor
   ========================================================================= */
(function () {
  const { esc, icon, badge, table, modal, toast, confirmar, formHTML, readForm, dt, nf, brl } = UI;
  const listState = {}; // busca e filtros por módulo (mantidos durante a sessão)
  let viewMode = {};    // lista | kanban

  /* ---------------- rota ---------------- */
  function parse() {
    const h = location.hash.replace(/^#\/?/, "") || "dashboard";
    const [path, qs] = h.split("?");
    const [key, sub, sub2] = path.split("/");
    const query = Object.fromEntries(new URLSearchParams(qs || ""));
    return { key, sub, sub2, query };
  }
  const go = (p) => { location.hash = "#/" + p; };
  const itemMenu = (key) => { for (const g of MENU) for (const i of g.itens) if (i.key === key) return Object.assign({ grupo: g.grupo }, i); return null; };

  /* ---------------- layout ---------------- */
  function sidebar(active) {
    const grupoAtivo = (itemMenu(active) || {}).grupo;
    const aberto = JSON.parse(sessionStorage.getItem("campo_grupos") || "null") || {};
    return MENU.map((g) => {
      const itens = g.itens.filter((i) => !i.perm || Store.can(i.perm));
      if (!itens.length) return "";
      const open = aberto[g.grupo] != null ? aberto[g.grupo] : g.grupo === grupoAtivo || g.grupo === "Visão geral";
      return `<div class="nav-group ${open ? "open" : ""}" data-g="${esc(g.grupo)}">
        <button class="nav-gh" aria-expanded="${open}">${esc(g.grupo)}<svg class="chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
        <div class="nav-items">${itens.map((i) => { const b = i.badge ? i.badge() : 0;
          return `<a href="#/${i.key}" class="nav-i ${i.key === active ? "active" : ""}">${icon(i.icon)}<span>${esc(i.label)}</span>${b ? `<em class="nav-badge">${b}</em>` : ""}</a>`; }).join("")}</div>
      </div>`;
    }).join("");
  }
  function shell() {
    const c = Store.state.config;
    document.getElementById("app").innerHTML = `
      <aside class="side" id="side">
        <div class="brand"><div class="logo">${logoSVG()}</div><div><b>campo</b><small>Gestão Agrícola</small></div></div>
        <nav id="nav"></nav>
        <div class="side-foot"><span class="demo-tag">${icon(Store.remoto() ? "layers" : "info")} ${Store.remoto() ? "Dados na Google Planilha" : "Dados fictícios de demonstração"}</span>${!Store.remoto() && Store.temPlanilha() ? `<button class="btn primary sm entrar" id="irLogin">${icon("lock")}Entrar com usuário e senha</button>` : ""}</div>
      </aside>
      <div class="scrim" id="scrim"></div>
      <div class="main">
        <header class="top">
          <button class="icon-btn only-m" id="menuBtn" aria-label="Abrir menu">${icon("menu")}</button>
          <div class="crumbs" id="crumbs"></div>
          <div class="top-r">
            <span class="sync" id="sync" title=""></span>
            <button class="search-btn" id="busca">${icon("search")}<span>Buscar módulo…</span><kbd>Ctrl K</kbd></button>
            <div class="perfil" title="Perfil de acesso (simulação de permissões)">
              <div class="avatar">${esc(c.usuario.split(" ").map((p) => p[0]).slice(0, 2).join(""))}</div>
              <div class="perfil-t"><b>${esc(c.usuario)}</b>
                ${Store.remoto() ? `<span class="perfil-fixo">${esc(c.perfil)} · <button class="linkbtn" id="minhaSenha">Senha</button> · <button class="linkbtn" id="sair">Sair</button></span>` : `<select id="perfilSel" aria-label="Perfil">${["Proprietário", "Gerente"].map((p) => `<option ${p === c.perfil ? "selected" : ""}>${p}</option>`).join("")}</select>`}</div>
            </div>
          </div>
        </header>
        <main id="view" tabindex="-1"></main>
      </div>`;
    document.getElementById("menuBtn").onclick = () => document.body.classList.toggle("nav-open");
    document.getElementById("scrim").onclick = () => document.body.classList.remove("nav-open");
    const il = document.getElementById("irLogin"); if (il) il.onclick = () => Store.irParaLogin();
    const ms = document.getElementById("minhaSenha"); if (ms) ms.onclick = () => Screens.alterarSenha();
    const sairB = document.getElementById("sair"); if (sairB) sairB.onclick = async () => { if (await confirmar("Sair do sistema neste navegador?", { ok: "Sair" })) Store.sair(); };
    const ps = document.getElementById("perfilSel"); if (ps) ps.onchange = (e) => {
      Store.state.config.perfil = e.target.value; Store.audit("Troca de perfil", "config", "perfil", null, { perfil: e.target.value }); Store.save();
      toast("Perfil alterado para " + e.target.value + ". Permissões atualizadas.", "info"); render();
    };
    document.getElementById("busca").onclick = paletaBusca;
    // indicador de gravação
    const sync = document.getElementById("sync");
    const pintar = (st, msg) => {
      const m = { local: ["Demonstração · dados neste navegador", "mute"], carregando: ["Carregando planilha…", "info"], salvando: ["Salvando na planilha…", "info"], salvo: ["Salvo na planilha", "ok"], erro: ["Erro ao salvar", "bad"] }[st] || ["", "mute"];
      sync.className = "sync s-" + m[1]; sync.innerHTML = `<i></i><span>${esc(m[0])}</span>`; sync.title = msg || m[0];
    };
    pintar(Store.conexao.status); Store.aoMudarStatus(pintar);
    window.addEventListener("beforeunload", (e) => { if (["salvando"].includes(Store.conexao.status)) { e.preventDefault(); e.returnValue = ""; } });
    document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); paletaBusca(); } });
  }
  const logoSVG = () => `<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#47785D"/><path d="M8 22c3-1 6-4 8-10 2 6 5 9 8 10" fill="none" stroke="#F5F7F3" stroke-width="2" stroke-linecap="round"/><path d="M16 12V8" stroke="#E9B978" stroke-width="2.2" stroke-linecap="round"/><path d="M7 25h18" stroke="#DCE9DF" stroke-width="2" stroke-linecap="round"/></svg>`;

  function paletaBusca() {
    const todos = MENU.flatMap((g) => g.itens.filter((i) => !i.perm || Store.can(i.perm)).map((i) => Object.assign({ grupo: g.grupo }, i)));
    modal({ title: "Ir para…", size: "sm", body: `<input class="pal-in" placeholder="Digite o nome do módulo" aria-label="Buscar módulo"><ul class="pal-list"></ul>`,
      onOpen: (b, close) => {
        const inp = b.querySelector("input"), ul = b.querySelector("ul");
        const draw = () => { const q = inp.value.toLowerCase(); const r = todos.filter((i) => (i.label + " " + i.grupo).toLowerCase().includes(q)).slice(0, 9);
          ul.innerHTML = r.map((i, k) => `<li><a href="#/${i.key}" class="${k === 0 ? "first" : ""}">${icon(i.icon)}${esc(i.label)}<small>${esc(i.grupo)}</small></a></li>`).join("") || `<li class="muted">Nenhum módulo encontrado.</li>`;
          ul.querySelectorAll("a").forEach((a) => a.onclick = close); };
        inp.oninput = draw; inp.onkeydown = (e) => { if (e.key === "Enter") { const a = ul.querySelector("a"); if (a) { location.hash = a.getAttribute("href"); close(); } } };
        draw(); setTimeout(() => inp.focus(), 30);
      } });
  }

  /* ---------------- render ---------------- */
  let renderTok = 0;
  function render() {
    const r = parse();
    const nav = document.getElementById("nav");
    nav.innerHTML = sidebar(r.key);
    nav.querySelectorAll(".nav-gh").forEach((b) => b.onclick = () => {
      const g = b.parentElement; g.classList.toggle("open");
      const st = JSON.parse(sessionStorage.getItem("campo_grupos") || "{}"); st[g.dataset.g] = g.classList.contains("open"); sessionStorage.setItem("campo_grupos", JSON.stringify(st));
    });
    nav.querySelectorAll(".nav-i").forEach((a) => a.onclick = () => document.body.classList.remove("nav-open"));
    const it = itemMenu(r.key);
    document.getElementById("crumbs").innerHTML = it ? `<span>${esc(it.grupo)}</span>${icon("back", "rot")}<b>${esc(it.label)}</b>` : "";
    document.title = (it ? it.label + " · " : "") + "Campo — Gestão Agrícola";
    const view = document.getElementById("view");
    const tok = ++renderTok;
    // Estado de carregamento — na versão integrada corresponde à espera da API
    if (!view.dataset.key || view.dataset.key !== r.key) view.innerHTML = skeleton();
    view.dataset.key = r.key;
    setTimeout(() => {
      if (tok !== renderTok) return;
      try {
        if (it && it.perm && !Store.can(it.perm)) view.innerHTML = restrito(it.label);
        else if (window.Screens[r.key]) window.Screens[r.key](view, r);
        else if (DEFS[r.key]) generico(view, r);
        else view.innerHTML = erroTela("Página não encontrada", "O endereço acessado não corresponde a nenhum módulo.");
      } catch (e) {
        console.error(e);
        view.innerHTML = erroTela("Não foi possível carregar esta tela", e.message);
      }
      view.classList.remove("fade"); void view.offsetWidth; view.classList.add("fade");
    }, view.innerHTML.includes("skel") ? 180 : 0);
  }
  const skeleton = () => `<div class="skel-wrap"><div class="skel h1"></div><div class="skel-row">${'<div class="skel card"></div>'.repeat(4)}</div><div class="skel big"></div></div>`;
  const restrito = (n) => `<div class="state">${icon("lock")}<h2>Acesso restrito</h2><p>O perfil <b>${esc(Store.state.config.perfil)}</b> não tem permissão para <b>${esc(n)}</b>. Altere o perfil no topo da tela para simular o acesso do proprietário.</p></div>`;
  const erroTela = (t, m) => `<div class="state err">${icon("alert")}<h2>${esc(t)}</h2><p>${esc(m)}</p><a class="btn" href="#/dashboard">Voltar ao Dashboard</a></div>`;

  /* ---------------- cabeçalho de página ---------------- */
  function pageHead(title, sub, actionsHTML = "", back) {
    return `<div class="page-h">${back ? `<a class="back" href="#/${back}">${icon("back")}Voltar</a>` : ""}
      <div class="page-ht"><div><h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="page-act">${actionsHTML}</div></div></div>`;
  }

  /* =======================================================================
     TELA GENÉRICA: listagem → detalhe → cadastro/edição
     ======================================================================= */
  function linhas(key) { const d = DEFS[key]; let rows = d.fonte ? d.fonte() : Store.list(key).slice(); if (d.ordenar) rows.sort(d.ordenar); return rows; }

  function generico(view, r) {
    const d = DEFS[r.key];
    if (r.sub === "novo") { view.innerHTML = ""; go(r.key); setTimeout(() => formModal(r.key), 60); return; }
    if (r.sub) return detalheGen(view, r.key, r.sub);
    const st = listState[r.key] = listState[r.key] || { q: "", f: {} };
    // filtros vindos da URL (ex.: clique em KPI do dashboard)
    Object.keys(r.query).forEach((k) => { st.f[k] = r.query[k]; });
    const podeCriar = !d.perm || Store.can(d.perm);
    const isKanban = d.visao === "kanban" && (viewMode[r.key] || "kanban") === "kanban";
    view.innerHTML = pageHead(d.titulo, esc(d.sub || ""),
      (d.visao === "kanban" ? `<div class="seg"><button data-v="kanban" class="${isKanban ? "on" : ""}">Quadro</button><button data-v="lista" class="${!isKanban ? "on" : ""}">Lista</button></div>` : "") +
      `<button class="btn ghost" id="csv">${icon("download")}Exportar</button>` + (podeCriar ? `<button class="btn primary" id="novo">${icon("plus")}Adicionar ${esc(d.singular)}</button>` : ""))
      + `<div id="kpis"></div>
      <div class="toolbar">
        <label class="search">${icon("search")}<input id="q" placeholder="Buscar…" value="${esc(st.q)}" aria-label="Buscar"></label>
        ${(d.filtros || []).map((f) => `<select data-f="${f.k}" aria-label="${esc(f.label)}"><option value="">${esc(f.label)}: todos</option>${UI.optionsFor(Object.assign({}, f, { required: false, blank: null }), st.f[f.k]).replace(/^<option value="">.*?<\/option>/, "")}</select>`).join("")}
        <button class="btn ghost sm" id="limpar" ${Object.values(st.f).some(Boolean) || st.q ? "" : "hidden"}>${icon("x")}Limpar filtros</button>
      </div>
      <div class="card flush" id="lista"></div>`;
    const draw = () => {
      let rows = linhas(r.key);
      const q = st.q.toLowerCase();
      if (q) rows = rows.filter((x) => (d.busca || []).some((k) => String(x[k] || "").toLowerCase().includes(q)) || (d.cols || []).some((c) => !c.render && String(x[c.k] || "").toLowerCase().includes(q)));
      (d.filtros || []).forEach((f) => { const v = st.f[f.k]; if (v) rows = rows.filter((x) => f.fn ? f.fn(x, v) : String(x[f.k]) === String(v)); });
      if (d.kpis) document.getElementById("kpis").innerHTML = `<div class="mini-kpis">${d.kpis(rows).map(([l, v, c]) => `<div class="mk"><span>${esc(l)}</span><b class="${c || ""}">${v}</b></div>`).join("")}</div>`;
      const lista = document.getElementById("lista");
      const cnt = `<div class="list-meta">${rows.length} registro${rows.length === 1 ? "" : "s"}${Object.values(st.f).some(Boolean) || q ? " (filtrado)" : ""}</div>`;
      if (isKanban) { lista.className = "kanban-wrap"; lista.innerHTML = kanban(r.key, rows); return; }
      lista.className = "card flush";
      const vazio = Store.list(r.key).length === 0 && !d.fonte ? `Nenhum ${d.singular} cadastrado ainda.` : "Nenhum registro corresponde aos filtros.";
      const tot = d.total && rows.length ? d.total(rows) : null;
      lista.innerHTML = cnt + table(d.cols, rows, {
        empty: vazio,
        onRow: (x) => { const l = d.linkItem && d.linkItem(x); go(l || r.key + "/" + x.id); },
        foot: tot ? `<td colspan="${d.cols.length - 1}"><b>${esc(tot[0])}</b></td><td class="num"><b>${tot[1]}</b></td>` : "",
      }) + (rows.length === 0 && podeCriar && !Store.list(r.key).length ? `<div class="center pad"><button class="btn primary" onclick="App.formModal('${r.key}')">${icon("plus")}Cadastrar ${esc(d.singular)}</button></div>` : "");
      document.getElementById("limpar").hidden = !(Object.values(st.f).some(Boolean) || st.q);
    };
    draw();
    view.querySelector("#q").oninput = (e) => { st.q = e.target.value; draw(); };
    view.querySelectorAll("[data-f]").forEach((s) => s.onchange = () => { st.f[s.dataset.f] = s.value; draw(); });
    view.querySelector("#limpar").onclick = () => { listState[r.key] = { q: "", f: {} }; go(r.key); render(); };
    view.querySelectorAll("[data-v]").forEach((b) => b.onclick = () => { viewMode[r.key] = b.dataset.v; render(); });
    const nb = view.querySelector("#novo"); if (nb) nb.onclick = () => formModal(r.key);
    view.querySelector("#csv").onclick = () => {
      const cols = d.cols.map((c) => ({ label: c.label, csv: (x) => c.render ? c.render(x).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : x[c.k] }));
      UI.csv(r.key + "_" + Store.today(), cols, linhas(r.key)); if (!UI.emMoldura()) toast("Arquivo CSV gerado.");
    };
  }

  function kanban(key, rows) {
    const cols = ["A fazer", "Em andamento", "Concluída"];
    setTimeout(() => document.querySelectorAll("[data-mv]").forEach((b) => b.onclick = (e) => {
      e.stopPropagation(); const [id, st] = b.dataset.mv.split("|"); Store.update(key, id, { status: st }); toast("Tarefa movida para " + st + "."); render(); }));
    setTimeout(() => document.querySelectorAll(".kcard").forEach((c) => c.onclick = () => go(key + "/" + c.dataset.id)));
    return `<div class="kanban">${cols.map((c, ci) => { const it = rows.filter((r) => r.status === c);
      return `<div class="kcol"><h4>${esc(c)} <span>${it.length}</span></h4>${it.map((t) => `<div class="kcard" data-id="${t.id}"><b>${esc(t.titulo)}</b>
        <div class="kmeta">${badge(t.prioridade)}<span class="${t.status !== "Concluída" && UI.diasAte(t.prazo) < 0 ? "neg" : "muted"}">${icon("calendar")}${dt(t.prazo)}</span></div>
        <div class="kfoot"><span class="muted">${esc(t.responsavel)}</span><span>${ci > 0 ? `<button class="icon-btn sm" data-mv="${t.id}|${cols[ci - 1]}" title="Voltar etapa">${icon("back")}</button>` : ""}${ci < 2 ? `<button class="icon-btn sm" data-mv="${t.id}|${cols[ci + 1]}" title="Avançar etapa">${icon("back", "flip")}</button>` : ""}</span></div></div>`).join("") || '<p class="muted pad-s">Sem tarefas.</p>'}</div>`; }).join("")}</div>`;
  }

  function detalheGen(view, key, id) {
    const d = DEFS[key];
    const rec = Store.get(key, id);
    if (!rec) { view.innerHTML = erroTela("Registro não encontrado", "Ele pode ter sido excluído."); return; }
    const titulo = rec.nome || rec.codigo || rec.numero || rec.titulo || rec.descricao || rec.atividade || d.singular;
    const acoes = (d.acoes ? d.acoes(rec) : []);
    const podeEditar = !d.perm || Store.can(d.perm);
    view.innerHTML = pageHead(titulo, `${esc(d.singular.charAt(0).toUpperCase() + d.singular.slice(1))}`,
      acoes.map((a, i) => `<button class="btn ${a.cls || ""}" data-ac="${i}">${icon(a.icon || "check")}${esc(a.label)}</button>`).join("")
      + (podeEditar ? `<button class="btn" id="ed">${icon("edit")}Editar</button>` : "")
      + (Store.can("excluir") ? `<button class="btn ghost danger-t" id="del">${icon("trash")}Excluir</button>` : ""), key)
      + `<div class="card"><dl class="dl">${d.fields.filter((f) => f.type !== "hidden").map((f) => `<div><dt>${esc(f.label)}</dt><dd>${valorCampo(f, rec[f.k])}</dd></div>`).join("")}</dl></div>`
      + (d.detalhe ? `<div class="det-extra">${d.detalhe(rec)}</div>` : "")
      + historicoAud(key, id);
    view.querySelectorAll("[data-ac]").forEach((b) => b.onclick = () => acoes[+b.dataset.ac].onClick());
    const ed = view.querySelector("#ed"); if (ed) ed.onclick = () => formModal(key, id);
    const del = view.querySelector("#del"); if (del) del.onclick = async () => {
      if (!(await confirmar(`Excluir "${titulo}"? A exclusão fica registrada na auditoria.`, { titulo: "Excluir registro", ok: "Excluir", perigo: true }))) return;
      try { Store.remove(key, id); toast("Registro excluído."); go(key); } catch (e) { toast(e.message, "err"); }
    };
  }
  function valorCampo(f, v) {
    if (v == null || v === "") return '<span class="muted">—</span>';
    if (f.ref) { const r = Store.get(f.ref, v); return r ? `<a href="#/${f.ref}/${r.id}">${esc(r.nome || r.codigo || r.numero)}</a>` : "—"; }
    if (f.type === "select" && typeof f.options === "function") { const o = f.options().find((x) => Array.isArray(x) && x[0] === v); if (o) return esc(o[1]); }
    if (f.type === "date") return dt(v);
    if (f.type === "money") return brl(v);
    if (f.type === "number") return nf(v, 2).replace(/,00$/, "");
    if (["Ativa", "Ativo", "Inativa", "Inativo"].includes(v) || f.k === "status") return badge(v);
    return esc(v);
  }
  function historicoAud(col, id) {
    const h = Store.state.auditoria.filter((a) => a.colecao === col && a.registro === id).slice(0, 8);
    if (!h.length) return "";
    return `<div class="card"><h3 class="card-t">${icon("history")}Histórico de alterações</h3><ul class="timeline">${h.map((a) => `<li><b>${esc(a.acao)}</b> · ${esc(a.usuario)} · <span class="muted">${new Date(a.quando).toLocaleString("pt-BR")}</span>${a.depois && a.acao === "Edição" ? `<div class="diff">${Object.entries(a.depois).map(([k, v]) => `<span>${esc(k)}: <s>${esc(v.de)}</s> → <b>${esc(v.para)}</b></span>`).join("")}</div>` : ""}</li>`).join("")}</ul></div>`;
  }

  /* Modal de cadastro/edição genérico */
  function formModal(key, id) {
    const d = DEFS[key];
    const rec = id ? Store.get(key, id) : {};
    if (d.perm && !Store.can(d.perm)) return toast("Seu perfil não permite esta ação.", "err");
    modal({ title: (id ? "Editar " : "Cadastrar ") + d.singular, size: "md",
      body: (d.novoAviso && !id ? `<div class="note">${icon("info")}${esc(d.novoAviso)}</div>` : "") + formHTML(d.fields, rec),
      actions: [{ label: "Cancelar" }, { label: id ? "Salvar alterações" : "Cadastrar", cls: "primary", icon: "check", onClick: (b) => {
        const data = readForm(b, d.fields);
        if (d.validarExtra) { const m = d.validarExtra(data, rec); if (m) throw new Error(m); }
        // custo sugerido para abastecimento
        const saved = id ? Store.update(key, id, data) : Store.create(key, data);
        if (d.aposSalvar) d.aposSalvar(saved, !id);
        toast(id ? "Alterações salvas." : "Registro salvo com sucesso.");
        render();
      } }],
      onOpen: (b) => {
        if (key === "abastecimentos") { // sugestão de valor pelo custo médio do diesel
          const lt = b.querySelector('[name="litros"]'), vl = b.querySelector('[name="valor"]');
          const diesel = Store.list("produtos").find((p) => p.tipo === "Combustível");
          lt.oninput = () => { if (diesel && !vl.dataset.touched) vl.value = (Number(lt.value) * diesel.custoMedio).toFixed(2); };
          vl.oninput = () => vl.dataset.touched = 1;
        }
      } });
  }

  /* ---------------- init ---------------- */
  async function init() {
    document.getElementById("app").innerHTML = `<div class="boot">${logoSVG()}<p>Carregando…</p></div>`;
    const r = await Store.init();
    if (r === "login") return telaAcesso();
    if (Store.precisaTrocarSenha()) return telaNovaSenha();
    shell();
    window.addEventListener("hashchange", render);
    render();
    if (Store.remoto()) vigiarAlteracoes();
  }

  /* Verifica periodicamente se outra pessoa alterou a planilha e oferece atualizar */
  function vigiarAlteracoes() {
    const seg = Math.max(15, Number((window.CAMPO_CONFIG || {}).verificarAlteracoes) || 40);
    const checar = async () => {
      if (document.hidden || document.querySelector(".upd-bar")) return;
      if (await Store.verificarRev()) {
        const bar = document.createElement("div"); bar.className = "upd-bar";
        bar.innerHTML = `${icon("history")}<span>Há alterações feitas por outra pessoa na planilha.</span><button class="btn sm primary">Atualizar agora</button>`;
        bar.querySelector("button").onclick = async () => { bar.remove(); try { await Store.recarregar(); render(); toast("Dados atualizados."); } catch (e) { toast(e.message, "err"); } };
        document.querySelector(".main").prepend(bar);
      }
    };
    setInterval(checar, seg * 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) checar(); });
  }

  /* Tela de acesso (modo Google Planilhas): usuário + senha */
  function telaAcesso() {
    const c = Store.conexao, urlFixa = (window.CAMPO_CONFIG || {}).apiUrl;
    document.getElementById("app").innerHTML = `<div class="login"><div class="login-card">
      <div class="brand"><div class="logo">${logoSVG()}</div><div><b>campo</b><small>Gestão Agrícola</small></div></div>
      <h1>Acessar o sistema</h1><p class="muted">Entre com o usuário e a senha fornecidos pelo proprietário da fazenda.</p>
      ${c.erroLogin ? `<div class="check bad">${icon("alert")}${esc(c.erroLogin)}</div>` : ""}
      <form id="lf" class="form-grid one" novalidate>
        <label class="field"><span>Usuário</span><input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="ex.: joao.pereira"></label>
        <label class="field"><span>Senha</span><div class="pass"><input name="senha" type="password" autocomplete="current-password"><button type="button" class="icon-btn sm" id="ver" aria-label="Mostrar senha">${icon("eye")}</button></div></label>
        <details class="conn" ${urlFixa ? "" : "open"}><summary>Conexão com a planilha</summary>
          <label class="field"><span>URL do App da Web</span><input name="url" value="${esc(Store.apiUrl())}" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"></label></details>
        <button class="btn primary" type="submit">${icon("check")}Entrar</button>
      </form>
      <button class="btn ghost" id="demo">${icon("info")}Conhecer o sistema (demonstração, sem login)</button>
      <p class="muted small center">Esqueceu a senha? Peça ao proprietário para redefinir em Usuários e acesso.</p>
    </div></div>`;
    const f = document.getElementById("lf");
    document.getElementById("ver").onclick = () => { f.senha.type = f.senha.type === "password" ? "text" : "password"; };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!f.usuario.value.trim() || !f.senha.value) return toast("Informe usuário e senha.", "err");
      const b = f.querySelector('button[type="submit"]'); b.disabled = true; b.classList.add("loading");
      try { await Store.conectar(f.url.value, f.usuario.value, f.senha.value); location.hash = "#/dashboard"; location.reload(); }
      catch (err) { toast(err.message, "err"); b.disabled = false; b.classList.remove("loading"); f.senha.value = ""; f.senha.focus(); }
    };
    document.getElementById("demo").onclick = () => Store.usarDemonstracao();
    setTimeout(() => f.usuario.focus(), 50);
  }

  /* Senha provisória: obriga a definir uma senha nova antes de usar o sistema */
  function telaNovaSenha() {
    const u = Store.usuarioAtual || {};
    document.getElementById("app").innerHTML = `<div class="login"><div class="login-card">
      <div class="brand"><div class="logo">${logoSVG()}</div><div><b>campo</b><small>Gestão Agrícola</small></div></div>
      <h1>Defina sua senha</h1><p class="muted">Olá, ${esc(u.nome || "")}. Você entrou com uma senha provisória. Crie uma senha pessoal para continuar.</p>
      <form id="nf" class="form-grid one" novalidate>
        <label class="field"><span>Senha provisória (atual)</span><input name="atual" type="password" autocomplete="current-password"></label>
        <label class="field"><span>Nova senha</span><input name="nova" type="password" autocomplete="new-password"><small class="help">Mínimo de 6 caracteres.</small></label>
        <label class="field"><span>Repita a nova senha</span><input name="rep" type="password" autocomplete="new-password"></label>
        <button class="btn primary" type="submit">${icon("check")}Salvar e entrar</button>
      </form><button class="btn ghost" id="sairNs">Sair</button></div></div>`;
    const f = document.getElementById("nf");
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (f.nova.value.length < 6) return toast("A senha precisa ter pelo menos 6 caracteres.", "err");
      if (f.nova.value !== f.rep.value) return toast("As senhas não conferem.", "err");
      const b = f.querySelector("button"); b.disabled = true; b.classList.add("loading");
      try { await Store.trocarSenha(f.atual.value, f.nova.value); toast("Senha definida."); location.reload(); }
      catch (err) { toast(err.message, "err"); b.disabled = false; b.classList.remove("loading"); }
    };
    document.getElementById("sairNs").onclick = () => Store.sair();
    setTimeout(() => f.atual.focus(), 50);
  }

  window.App = { go, render, parse, pageHead, formModal, init, valorCampo, historicoAud, erroTela };
  document.addEventListener("DOMContentLoaded", () => { init().catch((e) => { document.getElementById("app").innerHTML = erroTela("Não foi possível iniciar", e.message); }); });
})();
