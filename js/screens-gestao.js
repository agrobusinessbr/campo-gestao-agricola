/* =========================================================================
   screens-gestao.js — Insumos, Gestão agronômica, Financeiro, Produção,
   Agricultura digital, Inteligência artificial e Administração
   ========================================================================= */
(function () {
  const { esc, icon, badge, table, modal, toast, confirmar, dt, dtShort, nf, brl, brlK, MESES, diasAte, C } = UI;
  const S = () => Store.state;
  const ref = (c, id, k = "nome") => { const r = Store.get(c, id); return r ? r[k] || r.codigo || r.numero : "—"; };
  const Screens = (window.Screens = window.Screens || {});
  const safraSel = (id, v) => `<select id="${id}" aria-label="Safra">${S().safras.map((s) => `<option value="${s.id}" ${s.id === v ? "selected" : ""}>${esc(s.nome)}</option>`).join("")}</select>`;

  /* ---------------- blocos auxiliares de detalhe ---------------- */
  Screens.relacionados = function (titulo, col, rows, keys) {
    const fmt = (r, k) => { const v = r[k]; if (/data|prazo|validade|vencimento|entrega/i.test(k)) return dt(v); if (k === "status") return badge(v); if (k === "valor") return brl(v); if (typeof v === "number") return nf(v, 1); return esc(v); };
    return `<div class="card"><div class="card-h"><h3>${esc(titulo)}</h3><span class="muted">${rows.length}</span></div>${rows.length ? `<ul class="rel">${rows.slice(0, 8).map((r) => `<li><a href="#/${col}/${r.id}">${keys.map((k, i) => i === 0 ? `<b>${fmt(r, k)}</b>` : `<span>${fmt(r, k)}</span>`).join("")}</a></li>`).join("")}</ul>` : '<p class="muted">Nenhum registro.</p>'}</div>`;
  };
  Screens.detalheTalhao = function (t) {
    const c = Store.custosPorTalhao(t.safraId).find((x) => x.talhao.id === t.id);
    const an = S().analises.filter((a) => a.talhaoId === t.id).sort((a, b) => b.data.localeCompare(a.data))[0];
    const ch = S().colheitas.filter((x) => x.talhaoId === t.id).sort((a, b) => b.data.localeCompare(a.data))[0];
    const ords = S().ordens.filter((o) => o.talhaoId === t.id);
    return `<div class="mini-kpis"><div class="mk"><span>Custo realizado (safra)</span><b>${c ? brl(c.realizado, 0) : "—"}</b></div><div class="mk"><span>Custo por ha</span><b>${c ? brl(c.porHa) : "—"}</b></div>
      <div class="mk"><span>Última produtividade</span><b>${ch ? nf(ch.producaoSc / ch.area, 1) + " sc/ha" : "—"}</b></div><div class="mk"><span>Última análise (V%)</span><b>${an ? an.v + "%" : "—"}</b></div></div>
      <div class="grid-2">${Screens.relacionados("Ordens de aplicação", "ordens", ords.sort((a, b) => b.data.localeCompare(a.data)), ["codigo", "data", "status"])}
      <div class="card"><div class="card-h"><h3>Histórico completo</h3></div><p class="muted">Ordens, análises, adubações, ocorrências e colheitas deste talhão em linha do tempo.</p><a class="btn" href="#/historico?talhao=${t.id}">${icon("history")}Ver histórico de manejo</a> <a class="btn ghost" href="#/mapas?talhao=${t.id}">${icon("map")}Ver no mapa</a></div></div>`;
  };
  Screens.detalheProduto = function (p) {
    const s = Store.saldoProduto(p.id);
    const lotes = S().lotes.filter((l) => l.produtoId === p.id);
    const movs = S().movimentacoes.filter((m) => m.produtoId === p.id).slice(0, 10);
    return `<div class="mini-kpis"><div class="mk"><span>Em estoque</span><b>${nf(s.fisico, 2)} ${p.unidade}</b></div><div class="mk"><span>Reservado</span><b>${nf(s.reservado, 2)} ${p.unidade}</b></div>
      <div class="mk"><span>Disponível</span><b class="${p.estoqueMinimo && s.disponivel < p.estoqueMinimo ? "neg" : ""}">${nf(s.disponivel, 2)} ${p.unidade}</b></div><div class="mk"><span>Valor em estoque</span><b>${brl(s.fisico * p.custoMedio)}</b></div></div>
      <div class="card"><div class="card-h"><h3>Lotes</h3><button class="btn sm" onclick="Screens.novaMov('Entrada','${p.id}')">${icon("plus")}Entrada</button></div>${table([
        { label: "Lote", render: (l) => `<b>${esc(l.codigo)}</b>` }, { label: "Validade", render: (l) => dt(l.validade) + (diasAte(l.validade) < 0 ? " " + badge("Vencido") : "") },
        { label: "Em estoque", num: true, render: (l) => nf(Store.saldoLote(l.id).fisico, 2) }, { label: "Disponível", num: true, render: (l) => nf(Store.saldoLote(l.id).disponivel, 2) }], lotes, { onRow: (l) => App.go("lotes/" + l.id), empty: "Sem lotes." })}</div>
      <div class="card"><div class="card-h"><h3>Últimas movimentações</h3><a class="link" href="#/movimentacoes?produto=${p.id}">Ver todas</a></div>${movTable(movs)}</div>`;
  };
  Screens.detalheLote = function (l) {
    const s = Store.saldoLote(l.id), p = Store.get("produtos", l.produtoId);
    const movs = S().movimentacoes.filter((m) => m.loteId === l.id);
    const ords = S().ordens.filter((o) => o.itens.some((i) => i.loteId === l.id));
    return `<div class="mini-kpis"><div class="mk"><span>Em estoque</span><b>${nf(s.fisico, 2)} ${p.unidade}</b></div><div class="mk"><span>Reservado</span><b>${nf(s.reservado, 2)}</b></div><div class="mk"><span>Disponível</span><b>${nf(s.disponivel, 2)}</b></div><div class="mk"><span>Validade</span><b class="${diasAte(l.validade) < 0 ? "neg" : ""}">${diasAte(l.validade) < 0 ? "Vencido" : diasAte(l.validade) + " dias"}</b></div></div>
      <div class="card"><h3 class="card-t">Rastreabilidade do lote</h3>${movTable(movs)}</div>${Screens.relacionados("Ordens que utilizam este lote", "ordens", ords, ["codigo", "data", "status"])}`;
  };
  function movTable(movs) {
    return table([
      { label: "Data", render: (m) => dt(m.data) }, { label: "Tipo", render: (m) => badge(m.tipo) },
      { label: "Produto / lote", render: (m) => `<b>${esc(ref("produtos", m.produtoId))}</b><small class="muted block">${esc(ref("lotes", m.loteId, "codigo"))}</small>` },
      { label: "Quantidade", num: true, render: (m) => { const sg = m.tipo === "Saída" ? "−" : m.tipo === "Ajuste" && m.qtd < 0 ? "" : ["Entrada", "Devolução", "Ajuste"].includes(m.tipo) ? "+" : ""; return `<b class="${m.tipo === "Saída" || m.qtd < 0 ? "neg" : ["Entrada", "Devolução"].includes(m.tipo) ? "pos" : ""}">${sg}${nf(m.qtd, 2)}</b> ${(Store.get("produtos", m.produtoId) || {}).unidade || ""}`; } },
      { label: "Origem", render: (m) => { const o = S().ordens.find((x) => x.codigo === m.origem); return o ? `<a href="#/ordens/${o.id}">${esc(m.origem)}</a>` : esc(m.origem); } },
      { label: "Usuário", k: "usuario" }, { label: "Obs.", render: (m) => `<span class="wrap">${esc(m.obs)}</span>` },
    ], movs, { empty: "Nenhuma movimentação." });
  }

  /* =======================================================================
     ESTOQUE (visão consolidada)
     ======================================================================= */
  const est = { q: "", tipo: "", critico: false };
  Screens.estoque = function (view, r) {
    if (r.query.f === "critico") est.critico = true;
    const rows0 = S().produtos.map((p) => Object.assign({ p }, Store.saldoProduto(p.id)));
    const val = Store.valorEstoque(), res = Store.r2(rows0.reduce((a, x) => a + x.reservado * x.p.custoMedio, 0));
    const crit = Store.criticos();
    const venc = S().lotes.filter((l) => Store.saldoLote(l.id).fisico > 0 && diasAte(l.validade) <= 60).length;
    const porTipo = {}; rows0.forEach((x) => { porTipo[x.p.tipo] = (porTipo[x.p.tipo] || 0) + x.fisico * x.p.custoMedio; });
    view.innerHTML = App.pageHead("Estoque", "Saldos por lote derivados das movimentações. Valorização por custo médio ponderado.",
      `<a class="btn" href="#/movimentacoes">${icon("swap")}Movimentações</a><button class="btn" id="mov">${icon("swap")}Nova movimentação</button><button class="btn primary" id="ent">${icon("plus")}Entrada de produto</button>`)
      + `<section class="kpi-grid"><div class="kpi static"><div class="kpi-h"><span class="kpi-ic">${icon("box")}</span><span>Valor em estoque</span></div><b class="kpi-v">${brlK(val)}</b><small>${rows0.filter((x) => x.fisico > 0).length} produtos com saldo</small></div>
        <div class="kpi static"><div class="kpi-h"><span class="kpi-ic">${icon("lock")}</span><span>Reservado para ordens</span></div><b class="kpi-v">${brlK(res)}</b><small>Ordens liberadas</small></div>
        <button class="kpi ${crit.length ? "warn" : ""} ${est.critico ? "on" : ""}" id="kc"><div class="kpi-h"><span class="kpi-ic">${icon("alert")}</span><span>Abaixo do mínimo</span></div><b class="kpi-v">${crit.length}</b><small>${est.critico ? "Filtro ativo — clique para remover" : "Clique para filtrar"}</small></button>
        <a class="kpi" href="#/lotes?_val=60"><div class="kpi-h"><span class="kpi-ic">${icon("calendar")}</span><span>Lotes vencendo (60 dias)</span></div><b class="kpi-v">${venc}</b><small>Com saldo em estoque</small></a></section>
      <section class="grid-2-1"><div><div class="toolbar"><label class="search">${icon("search")}<input id="q" placeholder="Buscar produto…" value="${esc(est.q)}"></label>
        <select id="tp"><option value="">Tipo: todos</option>${[...new Set(S().produtos.map((p) => p.tipo))].map((t) => `<option ${t === est.tipo ? "selected" : ""}>${t}</option>`).join("")}</select>
        <label class="chk"><input type="checkbox" id="cr" ${est.critico ? "checked" : ""}><i></i>Somente críticos</label></div><div class="card flush" id="lista"></div></div>
        <div class="card"><h3 class="card-t">Valor por tipo</h3>${UI.donut(Object.entries(porTipo).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v], i) => ({ label: k, value: v, color: UI.PALETA[i % 6] })), { center: brlK(val).replace("R$ ", ""), sub: "em estoque", fmtV: brlK })}</div></section>`;
    const draw = () => {
      let rows = rows0;
      if (est.q) rows = rows.filter((x) => x.p.nome.toLowerCase().includes(est.q.toLowerCase()));
      if (est.tipo) rows = rows.filter((x) => x.p.tipo === est.tipo);
      if (est.critico) rows = rows.filter((x) => x.p.estoqueMinimo > 0 && x.disponivel < x.p.estoqueMinimo);
      view.querySelector("#lista").innerHTML = table([
        { label: "Produto", render: (x) => `<b>${esc(x.p.nome)}</b><small class="muted block">${esc(x.p.tipo)} · ${x.lotes} lote(s)</small>` },
        { label: "Em estoque", num: true, render: (x) => nf(x.fisico, 2) + " " + x.p.unidade },
        { label: "Reservado", num: true, render: (x) => x.reservado ? nf(x.reservado, 2) : '<span class="muted">—</span>' },
        { label: "Disponível", num: true, render: (x) => `<b class="${x.p.estoqueMinimo && x.disponivel < x.p.estoqueMinimo ? "neg" : ""}">${nf(x.disponivel, 2)}</b>` },
        { label: "Mínimo", num: true, render: (x) => nf(x.p.estoqueMinimo) },
        { label: "Valor", num: true, render: (x) => brl(x.fisico * x.p.custoMedio) },
      ], rows, { onRow: (x) => App.go("produtos/" + x.p.id), empty: est.critico ? "Nenhum produto abaixo do mínimo." : "Nenhum produto encontrado." });
    };
    draw();
    view.querySelector("#q").oninput = (e) => { est.q = e.target.value; draw(); };
    view.querySelector("#tp").onchange = (e) => { est.tipo = e.target.value; draw(); };
    view.querySelector("#cr").onchange = (e) => { est.critico = e.target.checked; if (!est.critico && location.hash.includes("critico")) App.go("estoque"); else Screens.estoque(view, { query: {} }); };
    view.querySelector("#kc").onclick = () => { est.critico = !est.critico; if (!est.critico && location.hash.includes("critico")) App.go("estoque"); else Screens.estoque(view, { query: {} }); };
    view.querySelector("#ent").onclick = () => Screens.novaMov("Entrada");
    view.querySelector("#mov").onclick = () => Screens.novaMov("Ajuste");
  };

  /* ---------------- nova movimentação ---------------- */
  Screens.novaMov = function (tipo = "Entrada", produtoId = "") {
    const tipos = ["Entrada", "Saída", "Devolução", "Ajuste"];
    const body = () => `<div class="seg">${tipos.map((t) => `<button type="button" data-mt="${t}" class="${t === tipo ? "on" : ""}">${t === "Saída" ? "Saída avulsa" : t}</button>`).join("")}</div>
      <p class="muted small">${{ Entrada: "Entrada com lote e preço: recalcula o custo médio ponderado.", "Saída": "Saída fora de ordem de aplicação (ex.: transferência, perda). Consumo de ordens é baixado na confirmação da ordem.", "Devolução": "Retorno de produto ao estoque (sobra de aplicação, devolução de campo).", Ajuste: "Correção de inventário (use quantidade negativa para reduzir). Justificativa obrigatória." }[tipo]}</p>
      <form class="form-grid" novalidate>
        <label class="field span-2"><span>Produto <i class="req">*</i></span><select name="produtoId"><option value="">Selecione…</option>${S().produtos.map((p) => `<option value="${p.id}" ${p.id === produtoId ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></label>
        ${tipo === "Entrada" ? `<label class="field"><span>Lote</span><select name="loteId"><option value="">+ Novo lote</option>${S().lotes.filter((l) => l.produtoId === produtoId).map((l) => `<option value="${l.id}">${esc(l.codigo)} · val. ${dt(l.validade)}</option>`).join("")}</select></label>
          <label class="field nl"><span>Código do novo lote <i class="req">*</i></span><input name="loteCodigo"></label>
          <label class="field nl"><span>Validade <i class="req">*</i></span><input type="date" name="validade"></label>
          <label class="field"><span>Fornecedor</span><select name="fornecedorId"><option value="">—</option>${S().fornecedores.map((f) => `<option value="${f.id}">${esc(f.nome)}</option>`).join("")}</select></label>
          <label class="field"><span>Quantidade <i class="req">*</i></span><input type="number" step="any" min="0" name="qtd"></label>
          <label class="field"><span>Preço unitário (R$) <i class="req">*</i></span><input type="number" step="0.01" min="0" name="preco"></label>
          <label class="field span-2"><span>Origem / documento</span><input name="origem" placeholder="NF 000123"></label>`
        : `<label class="field"><span>Lote <i class="req">*</i></span><select name="loteId"><option value="">Selecione…</option>${S().lotes.filter((l) => l.produtoId === produtoId).map((l) => `<option value="${l.id}">${esc(l.codigo)} · disp. ${nf(Store.saldoLote(l.id).disponivel, 2)}</option>`).join("")}</select></label>
          <label class="field"><span>Quantidade <i class="req">*</i></span><input type="number" step="any" ${tipo === "Ajuste" ? "" : 'min="0"'} name="qtd"></label>
          <label class="field"><span>Data</span><input type="date" name="data" value="${Store.today()}" max="${Store.today()}"></label>
          <label class="field"><span>Origem</span><input name="origem" value="${tipo === "Ajuste" ? "Inventário" : ""}"></label>
          <label class="field span-2"><span>${tipo === "Ajuste" || tipo === "Saída" ? "Justificativa" : "Observação"} ${tipo === "Ajuste" || tipo === "Saída" ? '<i class="req">*</i>' : ""}</span><textarea name="obs" rows="2"></textarea></label>`}
      </form>`;
    modal({ title: "Nova movimentação de estoque", size: "md", body: body(),
      onOpen: function wire(b) {
        b.querySelectorAll("[data-mt]").forEach((x) => x.onclick = () => { tipo = x.dataset.mt; b.innerHTML = body(); wire(b); });
        b.querySelector('[name="produtoId"]').onchange = (e) => { produtoId = e.target.value; b.innerHTML = body(); wire(b); const p = Store.get("produtos", produtoId); const pr = b.querySelector('[name="preco"]'); if (pr && p) pr.value = p.custoMedio; };
        const lt = b.querySelector('[name="loteId"]'); if (tipo === "Entrada" && lt) lt.onchange = () => b.querySelectorAll(".nl").forEach((n) => n.style.display = lt.value ? "none" : "");
      },
      actions: [{ label: "Cancelar" }, { label: "Registrar movimentação", cls: "primary", icon: "check", onClick: (b) => {
        const v = (n) => { const e = b.querySelector(`[name="${n}"]`); return e ? e.value.trim() : ""; };
        if (!v("produtoId")) throw new Error("Selecione o produto.");
        if (tipo === "Entrada") {
          if (!(Number(v("qtd")) > 0)) throw new Error("Informe a quantidade."); if (v("preco") === "" || Number(v("preco")) < 0) throw new Error("Informe o preço unitário.");
          Store.entrada({ produtoId: v("produtoId"), loteId: v("loteId"), loteCodigo: v("loteCodigo"), validade: v("validade"), fornecedorId: v("fornecedorId"), qtd: Number(v("qtd")), preco: Number(v("preco")), origem: v("origem") || "Entrada manual" });
        } else {
          if (!v("loteId")) throw new Error("Selecione o lote (rastreabilidade).");
          if (tipo === "Saída" && !v("obs")) throw new Error("Saída avulsa exige justificativa.");
          Store.movimentar({ tipo, loteId: v("loteId"), qtd: Number(v("qtd")), data: v("data") || Store.today(), origem: v("origem") || tipo, obs: v("obs") });
        }
        toast("Movimentação registrada. Saldos atualizados."); App.render();
      } }] });
  };

  /* =======================================================================
     MOVIMENTAÇÕES (imutáveis)
     ======================================================================= */
  const mv = { q: "", tipo: "", produto: "" };
  Screens.movimentacoes = function (view, r) {
    if (r.query.tipo) mv.tipo = r.query.tipo; if (r.query.produto) mv.produto = r.query.produto;
    view.innerHTML = App.pageHead("Movimentações", "Registro imutável: correções são feitas por ajuste justificado, nunca por edição.",
      `<button class="btn ghost" id="csv">${icon("download")}Exportar</button><button class="btn primary" id="nm">${icon("plus")}Nova movimentação</button>`)
      + `<div class="toolbar"><label class="search">${icon("search")}<input id="q" placeholder="Origem, usuário…" value="${esc(mv.q)}"></label>
        <select id="t"><option value="">Tipo: todos</option>${["Entrada", "Saída", "Reserva", "Liberação de reserva", "Devolução", "Ajuste"].map((t) => `<option ${t === mv.tipo ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select id="p"><option value="">Produto: todos</option>${S().produtos.map((p) => `<option value="${p.id}" ${p.id === mv.produto ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></div><div class="card flush" id="lista"></div>`;
    const rows = () => S().movimentacoes.filter((m) => (!mv.tipo || m.tipo === mv.tipo) && (!mv.produto || m.produtoId === mv.produto) && (!mv.q || (m.origem + " " + m.usuario + " " + m.obs).toLowerCase().includes(mv.q.toLowerCase()))).sort((a, b) => b.data.localeCompare(a.data));
    const draw = () => { const rs = rows(); view.querySelector("#lista").innerHTML = `<div class="list-meta">${rs.length} movimentações</div>` + movTable(rs); };
    draw();
    view.querySelector("#q").oninput = (e) => { mv.q = e.target.value; draw(); };
    view.querySelector("#t").onchange = (e) => { mv.tipo = e.target.value; draw(); };
    view.querySelector("#p").onchange = (e) => { mv.produto = e.target.value; draw(); };
    view.querySelector("#nm").onclick = () => Screens.novaMov("Entrada");
    view.querySelector("#csv").onclick = () => { UI.csv("movimentacoes", [{ label: "Data", k: "data" }, { label: "Tipo", k: "tipo" }, { label: "Produto", csv: (m) => ref("produtos", m.produtoId) }, { label: "Lote", csv: (m) => ref("lotes", m.loteId, "codigo") }, { label: "Quantidade", k: "qtd" }, { label: "Origem", k: "origem" }, { label: "Usuário", k: "usuario" }, { label: "Obs", k: "obs" }], rows()); if (!UI.emMoldura()) toast("CSV gerado."); };
  };

  /* =======================================================================
     COMPRAS
     ======================================================================= */
  Screens.novaCompra = function (pre = {}, id) {
    const c = id ? Store.get("compras", id) : null;
    const d = c ? Store.clone(c) : { fornecedorId: "", data: Store.today(), previsao: "", obs: "", itens: pre.produtoId ? [{ produtoId: pre.produtoId, qtd: Math.ceil(pre.qtd || 0), preco: (Store.get("produtos", pre.produtoId) || {}).custoMedio }] : [{ produtoId: "", qtd: "", preco: "" }] };
    const body = () => `<form class="form-grid" novalidate>
      <label class="field span-2"><span>Fornecedor <i class="req">*</i></span><select name="fornecedorId"><option value="">Selecione…</option>${S().fornecedores.map((f) => `<option value="${f.id}" ${f.id === d.fornecedorId ? "selected" : ""}>${esc(f.nome)}</option>`).join("")}</select></label>
      <label class="field"><span>Data do pedido</span><input type="date" name="data" value="${d.data}"></label><label class="field"><span>Previsão de entrega</span><input type="date" name="previsao" value="${d.previsao}"></label></form>
      <div class="items-h c4"><span>Produto</span><span>Quantidade</span><span>Preço unit.</span><span></span></div>
      ${d.itens.map((it, k) => `<div class="item-row c4" data-k="${k}"><select data-c="produtoId"><option value="">Produto…</option>${S().produtos.map((p) => `<option value="${p.id}" ${p.id === it.produtoId ? "selected" : ""}>${esc(p.nome)} (${p.unidade})</option>`).join("")}</select>
        <input type="number" data-c="qtd" step="any" min="0" value="${it.qtd}" placeholder="qtd"><input type="number" data-c="preco" step="0.01" min="0" value="${it.preco}" placeholder="R$"><button type="button" class="icon-btn" data-rm="${k}">${icon("trash")}</button></div>`).join("")}
      <button type="button" class="btn ghost sm" id="ai">${icon("plus")}Item</button>
      <p class="tot">Total: <b>${brl(d.itens.reduce((a, i) => a + (Number(i.qtd) || 0) * (Number(i.preco) || 0), 0))}</b></p>
      <label class="field"><span>Observações</span><input name="obs" value="${esc(d.obs)}"></label>`;
    modal({ title: c ? "Editar compra " + c.codigo : "Nova solicitação de compra", size: "lg", body: body(),
      onOpen: function wire(b) {
        const sync = () => ["fornecedorId", "data", "previsao", "obs"].forEach((n) => { const e = b.querySelector(`[name="${n}"]`); if (e) d[n] = e.value; });
        b.querySelectorAll("[data-c]").forEach((e) => e.onchange = () => { sync(); d.itens[+e.closest(".item-row").dataset.k][e.dataset.c] = e.value; if (e.dataset.c === "produtoId" && !d.itens[+e.closest(".item-row").dataset.k].preco) d.itens[+e.closest(".item-row").dataset.k].preco = (Store.get("produtos", e.value) || {}).custoMedio; b.innerHTML = body(); wire(b); });
        b.querySelectorAll("[data-rm]").forEach((e) => e.onclick = () => { sync(); d.itens.splice(+e.dataset.rm, 1); if (!d.itens.length) d.itens.push({ produtoId: "", qtd: "", preco: "" }); b.innerHTML = body(); wire(b); });
        b.querySelector("#ai").onclick = () => { sync(); d.itens.push({ produtoId: "", qtd: "", preco: "" }); b.innerHTML = body(); wire(b); };
      },
      actions: [{ label: "Cancelar" }, { label: c ? "Salvar" : "Enviar solicitação", cls: "primary", onClick: (b) => {
        ["fornecedorId", "data", "previsao", "obs"].forEach((n) => d[n] = b.querySelector(`[name="${n}"]`).value);
        if (!d.fornecedorId) throw new Error("Selecione o fornecedor.");
        const itens = d.itens.filter((i) => i.produtoId).map((i) => ({ produtoId: i.produtoId, qtd: Number(i.qtd), preco: Number(i.preco) }));
        if (!itens.length) throw new Error("Inclua ao menos um item."); if (itens.some((i) => !(i.qtd > 0) || !(i.preco >= 0))) throw new Error("Quantidade e preço dos itens são obrigatórios.");
        if (c) { Store.update("compras", c.id, { fornecedorId: d.fornecedorId, data: d.data, previsao: d.previsao, obs: d.obs, itens }); toast("Compra atualizada."); App.render(); return; }
        const n = S().compras.reduce((m, x) => Math.max(m, parseInt(x.codigo.replace(/\D/g, "")) || 0), 0) + 1;
        const novo = Store.create("compras", { codigo: "CP-" + String(n).padStart(4, "0"), fornecedorId: d.fornecedorId, data: d.data, previsao: d.previsao, status: "Solicitada", itens, obs: d.obs });
        toast("Solicitação " + novo.codigo + " criada. Aguarda aprovação do proprietário."); App.go("compras/" + novo.id);
      } }] });
  };
  Screens.compras = function (view, r) {
    if (r.sub === "nova") { App.go("compras"); setTimeout(() => Screens.novaCompra(), 50); return; }
    const tot = (c) => c.itens.reduce((a, i) => a + i.qtd * i.preco, 0);
    if (r.sub) {
      const c = Store.get("compras", r.sub); if (!c) { view.innerHTML = App.erroTela("Compra não encontrada", ""); return; }
      const b = [];
      if (c.status === "Solicitada") { b.push(`<button class="btn" data-a="editar">${icon("edit")}Editar</button>`); if (Store.can("compras.aprovar")) b.push(`<button class="btn primary" data-a="aprovar">${icon("check")}Aprovar</button>`); }
      if (c.status === "Aprovada") b.push(`<button class="btn primary" data-a="receber">${icon("box")}Registrar recebimento</button>`);
      if (["Solicitada", "Aprovada"].includes(c.status)) b.push(`<button class="btn ghost danger-t" data-a="cancelar">${icon("x")}Cancelar</button>`);
      view.innerHTML = App.pageHead("Compra " + c.codigo, badge(c.status) + " &nbsp;" + esc(ref("fornecedores", c.fornecedorId)), b.join(""), "compras")
        + `<div class="mini-kpis"><div class="mk"><span>Pedido</span><b>${dt(c.data)}</b></div><div class="mk"><span>Previsão</span><b>${dt(c.previsao)}</b></div><div class="mk"><span>Total</span><b>${brl(tot(c))}</b></div><div class="mk"><span>Recebida em</span><b>${dt(c.recebidoEm)}</b></div></div>
        ${c.status === "Solicitada" && !Store.can("compras.aprovar") ? `<div class="note">${icon("lock")}A aprovação de compras é feita pelo perfil Proprietário.</div>` : ""}
        <div class="card">${table([{ label: "Produto", render: (i) => `<b>${esc(ref("produtos", i.produtoId))}</b>` }, { label: "Quantidade", num: true, render: (i) => nf(i.qtd, 2) + " " + (Store.get("produtos", i.produtoId) || {}).unidade }, { label: "Preço unit.", num: true, render: (i) => brl(i.preco) }, { label: "Subtotal", num: true, render: (i) => brl(i.qtd * i.preco) }], c.itens)}
        ${c.obs ? `<p class="foot-note">${esc(c.obs)}</p>` : ""}</div>` + App.historicoAud("compras", c.id);
      view.querySelectorAll("[data-a]").forEach((x) => x.onclick = async () => {
        try {
          const a = x.dataset.a;
          if (a === "editar") return Screens.novaCompra({}, c.id);
          if (a === "aprovar") { if (!(await confirmar(`Aprovar ${c.codigo} no valor de ${brl(tot(c))}?`))) return; Store.update("compras", c.id, { status: "Aprovada", aprovadoPor: Store.user() }); toast("Compra aprovada."); }
          if (a === "cancelar") { if (!(await confirmar("Cancelar a compra " + c.codigo + "?", { perigo: true, ok: "Cancelar compra" }))) return; Store.update("compras", c.id, { status: "Cancelada" }); toast("Compra cancelada."); }
          if (a === "receber") return modal({ title: "Recebimento — " + c.codigo, size: "md",
            body: `<div class="note">${icon("info")}Cada item gera uma entrada por lote, atualiza o custo médio ponderado e cria a conta a pagar (aquisição).</div>` + c.itens.map((i, k) => `<fieldset class="fs"><legend>${esc(ref("produtos", i.produtoId))} · ${nf(i.qtd)} ${(Store.get("produtos", i.produtoId) || {}).unidade}</legend><div class="form-grid"><label class="field"><span>Código do lote <i class="req">*</i></span><input name="c${k}"></label><label class="field"><span>Validade <i class="req">*</i></span><input type="date" name="v${k}"></label></div></fieldset>`).join(""),
            actions: [{ label: "Cancelar" }, { label: "Confirmar recebimento", cls: "primary", onClick: (bd) => {
              const info = c.itens.map((_, k) => ({ codigo: bd.querySelector(`[name="c${k}"]`).value.trim(), validade: bd.querySelector(`[name="v${k}"]`).value }));
              if (info.some((x) => !x.codigo || !x.validade)) throw new Error("Informe lote e validade de todos os itens.");
              Store.receberCompra(c.id, info); toast("Recebimento registrado. Estoque e financeiro atualizados."); App.render(); } }] });
          App.render();
        } catch (e) { toast(e.message, "err"); }
      });
      return;
    }
    const sts = ["Solicitada", "Aprovada", "Recebida", "Cancelada"];
    view.innerHTML = App.pageHead("Compras", "Solicitação → aprovação (proprietário) → recebimento com lote e validade.", `<button class="btn primary" id="nc">${icon("plus")}Nova solicitação</button>`)
      + `<div class="mini-kpis">${sts.map((s) => { const l = S().compras.filter((c) => c.status === s); return `<div class="mk"><span>${s}s</span><b>${l.length}</b><small class="muted">${brlK(l.reduce((a, c) => a + tot(c), 0))}</small></div>`; }).join("")}</div>
      <div class="card flush">${table([
        { label: "Compra", render: (c) => `<b>${esc(c.codigo)}</b>` }, { label: "Fornecedor", render: (c) => esc(ref("fornecedores", c.fornecedorId)) }, { label: "Pedido", render: (c) => dt(c.data) }, { label: "Previsão", render: (c) => dt(c.previsao) },
        { label: "Itens", render: (c) => `<span class="wrap">${esc(c.itens.map((i) => ref("produtos", i.produtoId)).join(", "))}</span>` }, { label: "Total", num: true, render: (c) => brl(tot(c)) }, { label: "Situação", render: (c) => badge(c.status) }],
        S().compras.slice().sort((a, b) => b.data.localeCompare(a.data)), { onRow: (c) => App.go("compras/" + c.id), empty: "Nenhuma compra registrada." })}</div>`;
    view.querySelector("#nc").onclick = () => Screens.novaCompra();
  };

  /* =======================================================================
     HISTÓRICO DE MANEJO
     ======================================================================= */
  const hm = { talhao: "", safra: "" };
  Screens.historico = function (view, r) {
    if (r.query.talhao) hm.talhao = r.query.talhao;
    if (!hm.talhao) hm.talhao = (S().talhoes[0] || {}).id;
    const t = Store.get("talhoes", hm.talhao);
    const ev = [];
    S().ordens.filter((o) => o.talhaoId === hm.talhao && (!hm.safra || o.safraId === hm.safra)).forEach((o) => ev.push({ d: o.conclusao || o.data, tp: "Ordem " + o.status.toLowerCase(), cls: o.status === "Concluída" ? "ok" : o.status === "Cancelada" ? "bad" : "info", t: `${o.codigo} · ${o.tipo}`, s: o.itens.map((i) => `${ref("produtos", i.produtoId)} ${i.qtdRealizada != null ? nf(i.qtdRealizada, 1) : nf(i.qtdPlanejada, 1) + " (plan.)"}`).join(" · "), l: "ordens/" + o.id }));
    S().analises.filter((a) => a.talhaoId === hm.talhao).forEach((a) => ev.push({ d: a.data, tp: "Análise de solo", cls: "mute", t: a.laboratorio + " · " + (a.laudo || ""), s: `pH ${a.ph} · M.O. ${a.mo}% · P ${a.p} · K ${a.k} · V ${a.v}%`, l: "analises/" + a.id }));
    S().adubacoes.filter((a) => a.talhaoId === hm.talhao && (!hm.safra || a.safraId === hm.safra)).forEach((a) => ev.push({ d: (Store.get("safras", a.safraId) || {}).inicio || "", tp: "Plano de adubação", cls: "warn", t: ref("produtos", a.produtoId) + " · " + a.dose + " kg/ha", s: a.epoca + " · " + a.responsavelTecnico, l: "adubacoes/" + a.id }));
    S().caderno.filter((c) => c.talhaoId === hm.talhao).forEach((c) => ev.push({ d: c.data, tp: c.tipo, cls: "mute", t: c.descricao, s: c.registradoPor, l: "caderno/" + c.id }));
    S().colheitas.filter((c) => c.talhaoId === hm.talhao && (!hm.safra || c.safraId === hm.safra)).forEach((c) => ev.push({ d: c.data, tp: "Colheita", cls: "ok", t: nf(c.producaoSc) + " sc · " + nf(c.producaoSc / c.area, 1) + " sc/ha", s: ref("safras", c.safraId), l: "colheitas/" + c.id }));
    S().receituarios.filter((x) => x.talhaoId === hm.talhao).forEach((x) => ev.push({ d: x.data, tp: "Receituário", cls: "info", t: x.numero + " · " + x.produtos, s: x.agronomo, l: "receituarios/" + x.id }));
    ev.sort((a, b) => b.d.localeCompare(a.d));
    view.innerHTML = App.pageHead("Histórico de manejo", "Linha do tempo consolidada por talhão, montada a partir dos registros dos módulos.", `<button class="btn ghost" onclick="UI.imprimir()">${icon("print")}Imprimir</button>`)
      + `<div class="toolbar"><select id="ht">${S().talhoes.map((x) => `<option value="${x.id}" ${x.id === hm.talhao ? "selected" : ""}>${esc(x.nome)}</option>`).join("")}</select>
        <select id="hs"><option value="">Safra: todas</option>${S().safras.map((s) => `<option value="${s.id}" ${s.id === hm.safra ? "selected" : ""}>${esc(s.nome)}</option>`).join("")}</select></div>
      ${t ? `<div class="mini-kpis"><div class="mk"><span>Talhão</span><b><a href="#/talhoes/${t.id}">${esc(t.nome)}</a></b></div><div class="mk"><span>Área</span><b>${nf(t.area, 1)} ha</b></div><div class="mk"><span>Cultura atual</span><b>${esc(t.culturaAtual)}</b></div><div class="mk"><span>Registros</span><b>${ev.length}</b></div></div>` : ""}
      <div class="card">${ev.length ? `<ul class="tl">${ev.map((e) => `<li class="tl-${e.cls}"><span class="tl-d">${dt(e.d)}</span><div><span class="tl-tp">${esc(e.tp)}</span><a href="#/${e.l}"><b>${esc(e.t)}</b></a><small class="muted block">${esc(e.s)}</small></div></li>`).join("")}</ul>` : UI.emptyState("Sem registros para este talhão.")}</div>`;
    view.querySelector("#ht").onchange = (e) => { hm.talhao = e.target.value; App.go("historico"); Screens.historico(view, { query: {} }); };
    view.querySelector("#hs").onchange = (e) => { hm.safra = e.target.value; Screens.historico(view, { query: {} }); };
  };

  /* =======================================================================
     FINANCEIRO
     ======================================================================= */
  let finSafra = null;
  Screens.custos = function (view) {
    finSafra = finSafra || S().config.safraAtiva;
    const rows = Store.custosPorTalhao(finSafra);
    const tot = rows.reduce((a, x) => ({ p: a.p + x.planejado, r: a.r + x.realizado, area: a.area + x.talhao.area }), { p: 0, r: 0, area: 0 });
    const ev = Store.eventosCusto().filter((e) => e.safraId === finSafra);
    const porCat = {}; ev.forEach((e) => porCat[e.categoria] = (porCat[e.categoria] || 0) + e.valor);
    view.innerHTML = App.pageHead("Custos por talhão", "Planejado × realizado. Custos diretos vêm das ordens concluídas e lançamentos vinculados; os indiretos são rateados pela área.", safraSel("sf", finSafra))
      + `<div class="mini-kpis"><div class="mk"><span>Realizado</span><b>${brl(tot.r, 0)}</b></div><div class="mk"><span>Planejado (a realizar)</span><b>${brl(tot.p, 0)}</b></div><div class="mk"><span>Custo médio por ha</span><b>${brl(tot.area ? tot.r / tot.area : 0)}</b></div><div class="mk"><span>Área</span><b>${nf(tot.area, 1)} ha</b></div></div>
      ${rows.length ? `<section class="grid-2-1"><div class="card flush">${table([
        { label: "Talhão", render: (x) => `<b>${esc(x.talhao.nome)}</b><small class="muted block">${nf(x.talhao.area, 1)} ha</small>` },
        { label: "Diretos", num: true, render: (x) => brl(x.direto, 0) }, { label: "Rateados", num: true, render: (x) => brl(x.rateado, 0) },
        { label: "Realizado", num: true, render: (x) => `<b>${brl(x.realizado, 0)}</b>` }, { label: "R$/ha", num: true, render: (x) => brl(x.porHa) },
        { label: "Planejado a realizar", num: true, render: (x) => brl(x.planejado, 0) }], rows, { onRow: (x) => App.go("talhoes/" + x.talhao.id) })}</div>
        <div class="card"><h3 class="card-t">Custo por hectare</h3>${UI.hbars(rows.map((x) => ({ label: x.talhao.nome, value: x.porHa })), { fmtV: (v) => brl(v, 0) })}</div></section>
        <div class="card"><h3 class="card-t">Composição do realizado</h3>${UI.hbars(Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([k, v], i) => ({ label: k, value: v, color: UI.PALETA[i % 6] })), { fmtV: (v) => brl(v, 0) })}
          <p class="foot-note">Compras de insumos e combustível não aparecem aqui: são aquisições registradas no estoque. O custo entra quando o insumo é consumido (ordem concluída ou abastecimento), evitando dupla contagem.</p></div>`
      : `<div class="state">${icon("grid")}<h2>Nenhum talhão nesta safra</h2><p>Vincule talhões à safra para acompanhar custos.</p><a class="btn" href="#/talhoes">Ir para talhões</a></div>`}`;
    view.querySelector("#sf").onchange = (e) => { finSafra = e.target.value; Screens.custos(view); };
  };

  Screens.fluxo = function (view) {
    const hoje = new Date(Store.today() + "T12:00:00");
    const meses = Array.from({ length: 12 }, (_, i) => new Date(hoje.getFullYear(), hoje.getMonth() - 5 + i, 1, 12));
    const ym = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    const L = S().lancamentos;
    let saldo = Number(S().config.saldoInicialCaixa) || 0;
    const linhas = meses.map((m) => {
      const k = ym(m), doMes = L.filter((l) => l.vencimento.slice(0, 7) === k);
      const ent = doMes.filter((l) => l.tipo === "Receber").reduce((a, l) => a + l.valor, 0), sai = doMes.filter((l) => l.tipo === "Pagar").reduce((a, l) => a + l.valor, 0);
      const entR = doMes.filter((l) => l.tipo === "Receber" && l.status === "Recebido").reduce((a, l) => a + l.valor, 0), saiR = doMes.filter((l) => l.tipo === "Pagar" && l.status === "Pago").reduce((a, l) => a + l.valor, 0);
      saldo += ent - sai;
      return { m, k, ent, sai, entR, saiR, res: ent - sai, saldo, futuro: k > Store.today().slice(0, 7) };
    });
    const prox = L.filter((l) => l.status === "Aberto" && diasAte(l.vencimento) <= 30).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
    view.innerHTML = App.pageHead("Fluxo de caixa", "Entradas e saídas por vencimento: realizadas (pagas/recebidas) e previstas (em aberto).", `<a class="btn" href="#/lancamentos">${icon("money")}Contas a pagar e receber</a>`)
      + `<div class="mini-kpis"><div class="mk"><span>Saldo inicial do período</span><b>${brl(S().config.saldoInicialCaixa, 0)}</b><small class="muted">definido em Configurações</small></div><div class="mk"><span>Saldo projetado (${MESES[meses[11].getMonth()]}/${String(meses[11].getFullYear()).slice(2)})</span><b class="${saldo < 0 ? "neg" : "pos"}">${brl(saldo, 0)}</b></div>
        <div class="mk"><span>A pagar 30 dias</span><b class="neg">${brl(prox.filter((l) => l.tipo === "Pagar").reduce((a, l) => a + l.valor, 0), 0)}</b></div><div class="mk"><span>A receber 30 dias</span><b class="pos">${brl(prox.filter((l) => l.tipo === "Receber").reduce((a, l) => a + l.valor, 0), 0)}</b></div></div>
      <div class="card"><div class="card-h"><h3>Entradas × saídas por mês</h3><small>R$ mil</small></div>${UI.bars({ labels: linhas.map((x) => MESES[x.m.getMonth()] + (x.futuro ? "*" : "")), series: [{ name: "Entradas", values: linhas.map((x) => x.ent / 1000), color: C.g1 }, { name: "Saídas", values: linhas.map((x) => x.sai / 1000), color: C.terra }], fmtY: (v) => nf(v) })}
        <h4 class="sub-t">Saldo acumulado</h4>${UI.line({ labels: linhas.map((x) => MESES[x.m.getMonth()]), series: [{ name: "Saldo", values: linhas.map((x) => x.saldo / 1000), color: C.blue }], height: 150, fmtY: (v) => nf(v) })}<p class="foot-note">* meses futuros: valores previstos com base nos lançamentos em aberto.</p></div>
      <section class="grid-2-1"><div class="card flush">${table([{ label: "Mês", render: (x) => MESES[x.m.getMonth()] + "/" + x.m.getFullYear() + (x.futuro ? ' <small class="muted">previsto</small>' : "") }, { label: "Entradas", num: true, render: (x) => `<span class="pos">${brl(x.ent, 0)}</span>` }, { label: "Saídas", num: true, render: (x) => `<span class="neg">${brl(x.sai, 0)}</span>` }, { label: "Resultado", num: true, render: (x) => `<b class="${x.res < 0 ? "neg" : "pos"}">${brl(x.res, 0)}</b>` }, { label: "Saldo", num: true, render: (x) => brl(x.saldo, 0) }], linhas)}</div>
        <div class="card"><h3 class="card-t">Próximos 30 dias</h3>${prox.length ? `<ul class="mov-list">${prox.map((l) => `<li><a href="#/lancamentos/${l.id}"><span>${esc(l.descricao)}<small>${dt(l.vencimento)}${diasAte(l.vencimento) < 0 ? " · atrasado" : ""}</small></span><em class="${l.tipo === "Pagar" ? "neg" : "pos"}">${l.tipo === "Pagar" ? "−" : "+"}${brlK(l.valor)}</em></a></li>`).join("")}</ul>` : UI.emptyState("Sem vencimentos.")}</div></section>`;
  };

  Screens.orcamento = function (view) {
    finSafra = finSafra || S().config.safraAtiva;
    const st = Screens.orcamentoStatus(finSafra);
    const pode = Store.can("orcamento.editar");
    const tO = st.reduce((a, x) => a + x.orcado, 0), tR = st.reduce((a, x) => a + x.realizado, 0);
    view.innerHTML = App.pageHead("Orçamento", "Orçado × realizado por categoria (realizado pelos mesmos critérios de custo do sistema).", safraSel("sf", finSafra) + (pode ? `<button class="btn primary" id="no">${icon("plus")}Nova linha</button>` : ""))
      + (!pode ? `<div class="note">${icon("lock")}O perfil Gerente visualiza o orçamento; a edição é do Proprietário.</div>` : "")
      + `<div class="mini-kpis"><div class="mk"><span>Orçado</span><b>${brl(tO, 0)}</b></div><div class="mk"><span>Realizado</span><b>${brl(tR, 0)}</b></div><div class="mk"><span>Consumido</span><b class="${tR > tO ? "neg" : ""}">${nf(tO ? (tR / tO) * 100 : 0, 1)}%</b></div><div class="mk"><span>Saldo</span><b class="${tO - tR < 0 ? "neg" : "pos"}">${brl(tO - tR, 0)}</b></div></div>
      <div class="card flush">${table([{ label: "Categoria", render: (x) => `<b>${esc(x.categoria)}</b>` }, { label: "Orçado", num: true, render: (x) => brl(x.orcado, 0) }, { label: "Realizado", num: true, render: (x) => brl(x.realizado, 0) },
        { label: "Execução", render: (x) => `<div class="meter ${x.pct > 100 ? "over" : x.pct > 85 ? "hi" : ""}"><i style="width:${Math.min(100, x.pct)}%"></i></div> ${nf(x.pct)}%` }, { label: "Saldo", num: true, render: (x) => `<span class="${x.orcado - x.realizado < 0 ? "neg" : ""}">${brl(x.orcado - x.realizado, 0)}</span>` }],
        st, { onRow: pode ? (x) => App.formModal("orcamento", x.id) : null, empty: "Nenhuma linha de orçamento para esta safra." })}</div>`;
    view.querySelector("#sf").onchange = (e) => { finSafra = e.target.value; Screens.orcamento(view); };
    const n = view.querySelector("#no"); if (n) n.onclick = () => App.formModal("orcamento");
  };

  Screens.rentabilidade = function (view) {
    const dados = S().safras.map((s) => {
      const cont = S().contratos.filter((c) => c.safraId === s.id && c.status !== "Cancelado");
      const sc = cont.reduce((a, c) => a + c.qtdSc, 0), rec = cont.reduce((a, c) => a + c.qtdSc * c.preco, 0);
      const custo = Store.eventosCusto().filter((e) => e.safraId === s.id).reduce((a, e) => a + e.valor, 0);
      const col = S().colheitas.filter((c) => c.safraId === s.id); const prod = col.reduce((a, c) => a + c.producaoSc, 0), area = col.reduce((a, c) => a + c.area, 0) || S().talhoes.filter((t) => t.safraId === s.id).reduce((a, t) => a + t.area, 0);
      const pm = sc ? rec / sc : 0;
      return { s, rec, custo, margem: rec - custo, area, prod, pm, cha: area ? custo / area : 0, pe: pm && area ? custo / area / pm : 0, mpct: rec ? ((rec - custo) / rec) * 100 : 0 };
    }).filter((x) => x.rec || x.custo);
    view.innerHTML = App.pageHead("Rentabilidade", "Receita comercializada × custo realizado por safra. Visível apenas ao proprietário.", "")
      + `<div class="card flush">${table([
        { label: "Safra", render: (x) => `<b>${esc(x.s.nome)}</b> ${badge(x.s.status)}` }, { label: "Receita", num: true, render: (x) => brl(x.rec, 0) }, { label: "Custo realizado", num: true, render: (x) => brl(x.custo, 0) },
        { label: "Margem", num: true, render: (x) => `<b class="${x.margem < 0 ? "neg" : "pos"}">${brl(x.margem, 0)}</b><small class="muted block">${nf(x.mpct, 1)}%</small>` },
        { label: "Custo/ha", num: true, render: (x) => brl(x.cha, 0) }, { label: "Preço médio", num: true, render: (x) => x.pm ? brl(x.pm) + "/sc" : "—" },
        { label: "Ponto de equilíbrio", num: true, render: (x) => x.pe ? nf(x.pe, 1) + " sc/ha" : "—" }, { label: "Produtividade", num: true, render: (x) => x.prod ? nf(x.prod / x.area, 1) + " sc/ha" : "—" }], dados, { empty: "Sem dados de receita ou custo." })}</div>
      <section class="grid-2"><div class="card"><h3 class="card-t">Receita × custo por safra</h3>${UI.bars({ labels: dados.map((x) => x.s.nome.replace("Safra ", "").replace("Safrinha ", "Sfr ")), series: [{ name: "Receita", values: dados.map((x) => x.rec / 1000), color: C.g1 }, { name: "Custo", values: dados.map((x) => x.custo / 1000), color: C.terra }], fmtY: (v) => nf(v) + "k" })}</div>
      <div class="card"><h3 class="card-t">Leitura</h3><ul class="simple">${dados.map((x) => `<li>${icon(x.margem >= 0 ? "trend" : "alert")}<span><b>${esc(x.s.nome)}:</b> ${x.s.status !== "Encerrada" ? "safra em andamento — receita parcial (contratos já firmados) e custo ainda em formação." : `margem de ${nf(x.mpct, 1)}%; o ponto de equilíbrio foi ${nf(x.pe, 1)} sc/ha contra ${nf(x.prod / x.area, 1)} sc/ha colhidas.`}</span></li>`).join("")}</ul>
        <p class="foot-note">Receita considera contratos de venda não cancelados. Custos seguem o critério do sistema (consumo + despesas operacionais).</p></div></section>`;
  };

  /* =======================================================================
     PRODUÇÃO — produtividade
     ======================================================================= */
  Screens.produtividade = function (view) {
    const sfs = S().safras.filter((s) => S().colheitas.some((c) => c.safraId === s.id));
    const ps = Screens._prodSafra || (sfs[0] || {}).id;
    const col = S().colheitas.filter((c) => c.safraId === ps);
    const meta = (Store.get("safras", ps) || {}).metaProdutividade || 0;
    const porT = S().talhoes.map((t) => { const cs = col.filter((c) => c.talhaoId === t.id); const sc = cs.reduce((a, c) => a + c.producaoSc, 0), ar = cs.reduce((a, c) => a + c.area, 0); return { t, sc, ar, p: ar ? sc / ar : 0 }; }).filter((x) => x.ar);
    const tot = porT.reduce((a, x) => ({ sc: a.sc + x.sc, ar: a.ar + x.ar }), { sc: 0, ar: 0 });
    view.innerHTML = App.pageHead("Produtividade", "Produção colhida por talhão comparada à meta da safra.", sfs.length ? `<select id="ps">${sfs.map((s) => `<option value="${s.id}" ${s.id === ps ? "selected" : ""}>${esc(s.nome)}</option>`).join("")}</select>` : "")
      + (porT.length ? `<div class="mini-kpis"><div class="mk"><span>Produção total</span><b>${nf(tot.sc)} sc</b></div><div class="mk"><span>Área colhida</span><b>${nf(tot.ar, 1)} ha</b></div><div class="mk"><span>Média</span><b>${nf(tot.sc / tot.ar, 1)} sc/ha</b></div><div class="mk"><span>Meta</span><b>${nf(meta)} sc/ha</b></div></div>
        <section class="grid-2-1"><div class="card"><h3 class="card-t">sc/ha por talhão (marcador = meta)</h3>${UI.hbars(porT.map((x) => ({ label: x.t.nome, value: x.p, marker: meta, color: x.p >= meta ? C.g1 : C.sand })), { fmtV: (v) => nf(v, 1), max: Math.max(meta, ...porT.map((x) => x.p)) * 1.1 })}</div>
        <div class="card flush">${table([{ label: "Talhão", render: (x) => `<b>${esc(x.t.nome)}</b>` }, { label: "sc/ha", num: true, render: (x) => nf(x.p, 1) }, { label: "vs. meta", num: true, render: (x) => `<span class="${x.p >= meta ? "pos" : "neg"}">${x.p >= meta ? "+" : ""}${nf(x.p - meta, 1)}</span>` }], porT, { onRow: (x) => App.go("talhoes/" + x.t.id) })}</div></section>`
        : `<div class="state">${icon("harvest")}<h2>Sem colheitas registradas</h2><p>Registre colheitas para acompanhar a produtividade.</p><a class="btn primary" href="#/colheitas">Registrar colheita</a></div>`);
    const s = view.querySelector("#ps"); if (s) s.onchange = (e) => { Screens._prodSafra = e.target.value; Screens.produtividade(view); };
  };

  /* =======================================================================
     AGRICULTURA DIGITAL — gestão espacial (sem diagnóstico de lavoura)
     INTEGRAÇÃO FUTURA: polígonos georreferenciados (GeoJSON/PostGIS),
     imagens de satélite (Sentinel-2/Planet) e mapas de colheita (shapefile).
     ======================================================================= */
  let camada = "talhoes", selT = null;
  const CAMADAS = { talhoes: "Talhões", ndvi: "Imagens de satélite (NDVI)", fertilidade: "Fertilidade", zonas: "Zonas de manejo", colheita: "Mapa de colheita" };
  function noise(x, y, s) { return (Math.sin(x * 0.045 + s) + Math.cos(y * 0.05 + s * 1.7) + Math.sin((x + y) * 0.03 + s * 0.6)) / 3; }
  function ndviCor(v) { const st = [[0, "#C68F7D"], [0.35, "#E9B978"], [0.6, "#B9CF94"], [0.8, "#6E9E6F"], [1, "#2F5E45"]]; for (let i = 1; i < st.length; i++) if (v <= st[i][0]) return st[i][1]; return st[4][1]; }
  Screens.mapas = function (view, r) {
    if (r.query.talhao) selT = r.query.talhao;
    const ts = S().talhoes;
    const ult = (t) => S().colheitas.filter((c) => c.talhaoId === t.id).sort((a, b) => b.data.localeCompare(a.data))[0];
    const an = (t) => S().analises.filter((a) => a.talhaoId === t.id).sort((a, b) => b.data.localeCompare(a.data))[0];
    const fill = (t) => {
      if (camada === "talhoes") return t.culturaAtual === "Soja" ? "#9DBFA8" : t.culturaAtual === "Milho" ? "#E9B978" : "#E6EDF1";
      if (camada === "fertilidade") { const a = an(t); return !a ? "url(#nodata)" : a.v >= 60 ? "#6E9E6F" : a.v >= 50 ? "#B9CF94" : "#E9B978"; }
      if (camada === "colheita") { const c = ult(t); if (!c) return "url(#nodata)"; const p = c.producaoSc / c.area; return p >= 64 ? "#2F5E45" : p >= 60 ? "#6E9E6F" : "#E9B978"; }
      return "none";
    };
    let raster = "";
    if (camada === "ndvi" || camada === "zonas") {
      ts.forEach((t, ti) => { const pts = t.poly.split(" ").map((p) => p.split(",").map(Number)); const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        raster += `<g clip-path="url(#cl${ti})">`;
        for (let x = Math.min(...xs); x < Math.max(...xs); x += 12) for (let y = Math.min(...ys); y < Math.max(...ys); y += 12) {
          const v = 0.55 + noise(x, y, ti + 1) * 0.4 - (t.status === "Pousio" ? 0.35 : 0);
          const col = camada === "ndvi" ? ndviCor(Math.max(0, Math.min(1, v))) : v > 0.7 ? "#47785D" : v > 0.5 ? "#9DBFA8" : "#E9B978";
          raster += `<rect x="${x}" y="${y}" width="12.5" height="12.5" fill="${col}"/>`; }
        raster += `</g>`; });
    }
    const leg = { talhoes: [["#9DBFA8", "Soja"], ["#E9B978", "Milho"], ["#E6EDF1", "Pousio / sem cultura"]], ndvi: [["#C68F7D", "Baixo vigor"], ["#E9B978", ""], ["#B9CF94", ""], ["#6E9E6F", ""], ["#2F5E45", "Alto vigor"]], fertilidade: [["#E9B978", "V% < 50"], ["#B9CF94", "V% 50–60"], ["#6E9E6F", "V% ≥ 60"]], zonas: [["#E9B978", "Zona 3 (menor potencial)"], ["#9DBFA8", "Zona 2"], ["#47785D", "Zona 1 (maior potencial)"]], colheita: [["#E9B978", "< 60 sc/ha"], ["#6E9E6F", "60–64 sc/ha"], ["#2F5E45", "≥ 64 sc/ha"]] }[camada];
    const t = Store.get("talhoes", selT);
    view.innerHTML = App.pageHead("Mapas e camadas", "Gestão espacial das áreas: talhões, imagens, fertilidade, zonas de manejo e colheita. Não é uma ferramenta de diagnóstico de lavoura.", "")
      + `<div class="seg wrap">${Object.entries(CAMADAS).map(([k, l]) => `<button data-c="${k}" class="${k === camada ? "on" : ""}">${l}</button>`).join("")}</div>
      ${["ndvi", "zonas"].includes(camada) ? `<div class="note warn">${icon("info")}Camada simulada com dados fictícios. A versão integrada receberá imagens de satélite e zonas geradas a partir de dados reais (integração futura).</div>` : ""}
      <section class="map-wrap"><div class="card map-card"><svg viewBox="0 0 560 400" class="map" role="img" aria-label="Mapa dos talhões">
        <defs><pattern id="nodata" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#F5F7F3"/><line x1="0" y1="0" x2="0" y2="8" stroke="#C9D3CC" stroke-width="3"/></pattern>
        ${ts.map((x, i) => `<clipPath id="cl${i}"><polygon points="${x.poly}"/></clipPath>`).join("")}
        <pattern id="bg" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#E4EAE5" stroke-width="1"/></pattern></defs>
        <rect width="560" height="400" fill="url(#bg)"/>
        <path d="M0 395 C120 380 200 398 310 385 S480 370 560 388" stroke="#91A9B9" stroke-width="5" fill="none" opacity=".6"/>
        ${raster}
        ${ts.map((x) => { const pts = x.poly.split(" ").map((p) => p.split(",").map(Number)); const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
          return `<g class="plot ${x.id === selT ? "sel" : ""}" data-t="${x.id}"><polygon points="${x.poly}" fill="${fill(x)}" fill-opacity="${["ndvi", "zonas"].includes(camada) ? 0 : 0.9}"/><text x="${cx}" y="${cy}" text-anchor="middle" class="map-lbl">${esc(x.nome)}</text><text x="${cx}" y="${cy + 15}" text-anchor="middle" class="map-lbl soft">${nf(x.area, 1)} ha</text></g>`; }).join("")}
      </svg><div class="legend">${leg.map(([c, l]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join("")}<span><i style="background:repeating-linear-gradient(45deg,#F5F7F3 0 3px,#C9D3CC 3px 5px)"></i>Sem dado</span></div></div>
      <div class="card map-side">${t ? `<h3 class="card-t">${esc(t.nome)}</h3><dl class="dl one"><div><dt>Fazenda</dt><dd>${esc(ref("fazendas", t.fazendaId))}</dd></div><div><dt>Área</dt><dd>${nf(t.area, 1)} ha</dd></div><div><dt>Cultura</dt><dd>${esc(t.culturaAtual)}</dd></div>
          <div><dt>Última análise</dt><dd>${an(t) ? `V ${an(t).v}% · pH ${an(t).ph} (${dt(an(t).data)})` : "—"}</dd></div><div><dt>Última colheita</dt><dd>${ult(t) ? nf(ult(t).producaoSc / ult(t).area, 1) + " sc/ha" : "—"}</dd></div>
          <div><dt>Ordens abertas</dt><dd>${S().ordens.filter((o) => o.talhaoId === t.id && ["Planejada", "Liberada", "Em execução"].includes(o.status)).map((o) => `<a href="#/ordens/${o.id}">${o.codigo}</a>`).join(", ") || "—"}</dd></div></dl>
          <div class="btn-col"><a class="btn" href="#/talhoes/${t.id}">${icon("grid")}Abrir talhão</a><a class="btn ghost" href="#/historico?talhao=${t.id}">${icon("history")}Histórico</a><a class="btn ghost" href="#/ordens/nova?talhao=${t.id}">${icon("plus")}Nova ordem</a></div>`
        : `<div class="empty">${icon("map")}<p>Selecione um talhão no mapa para ver os detalhes.</p></div>`}</div></section>`;
    view.querySelectorAll("[data-c]").forEach((b) => b.onclick = () => { camada = b.dataset.c; Screens.mapas(view, { query: {} }); });
    view.querySelectorAll("[data-t]").forEach((g) => g.onclick = () => { selT = g.dataset.t; Screens.mapas(view, { query: {} }); });
  };

  /* =======================================================================
     INTELIGÊNCIA ARTIFICIAL — assistente de gestão
     Regra: a IA NÃO inventa recomendações técnicas.
     INTEGRAÇÃO FUTURA: enviar a pergunta + contexto consolidado para uma API
     de modelo de linguagem; aqui as respostas vêm de regras sobre os dados.
     ======================================================================= */
  const chat = [];
  const RECUSA = /recomend|qual (produto|herbicida|fungicida|inseticida|dose)|que dose|quanto aplicar|devo aplicar|praga|doen[çc]a|ferrugem|lagarta|percevejo|controlar|tratar a lavoura/i;
  function responder(q) {
    const s = q.toLowerCase();
    if (RECUSA.test(s)) return `Não faço recomendações técnicas de produtos, doses ou manejo de pragas e doenças. Essas decisões são do responsável técnico, registradas no <a href="#/receituarios">receituário agronômico</a>. Posso ajudar com estoque, custos, ordens, prazos e finanças da fazenda.`;
    if (/cr[ií]tic|m[ií]nimo|faltando|repor|estoque/.test(s)) { const c = Store.criticos(); return `O estoque vale <b>${brl(Store.valorEstoque())}</b> (custo médio ponderado). ${c.length ? `Há <b>${c.length}</b> produto(s) abaixo do mínimo: ${c.map((p) => `<a href="#/produtos/${p.id}">${esc(p.nome)}</a> (disp. ${nf(Store.saldoProduto(p.id).disponivel, 1)} ${p.unidade}, mín. ${p.estoqueMinimo})`).join("; ")}.` : "Nenhum produto abaixo do mínimo."} ${S().compras.filter((x) => ["Solicitada", "Aprovada"].includes(x.status)).length} compra(s) em andamento.`; }
    if (/custo|gast|despes|hectare/.test(s)) { const r = Store.custosPorTalhao(S().config.safraAtiva).sort((a, b) => b.porHa - a.porHa); const tot = r.reduce((a, x) => a + x.realizado, 0); return `Na safra atual o custo realizado é <b>${brl(tot, 0)}</b>. Por hectare: ${r.map((x) => `${esc(x.talhao.nome)} ${brl(x.porHa, 0)}`).join(" · ")}. O maior é <b>${esc(r[0].talhao.nome)}</b>. Detalhes em <a href="#/custos">Custos por talhão</a>.`; }
    if (/ordem|ordens|aplica|pendent|atrasad/.test(s)) { const p = S().ordens.filter((o) => ["Planejada", "Liberada", "Em execução"].includes(o.status)); return p.length ? `Há <b>${p.length}</b> ordem(ns) em aberto: ${p.map((o) => `<a href="#/ordens/${o.id}">${o.codigo}</a> (${o.status.toLowerCase()}, ${esc(ref("talhoes", o.talhaoId))}, ${dt(o.data)}${o.data < Store.today() ? " — atrasada" : ""})`).join("; ")}.` : "Não há ordens em aberto."; }
    if (/pagar|receber|vencer|venc|conta|caixa|financ/.test(s)) { const l = S().lancamentos.filter((x) => x.status === "Aberto" && diasAte(x.vencimento) <= 30); const pg = l.filter((x) => x.tipo === "Pagar"); const rc = l.filter((x) => x.tipo === "Receber"); return `Próximos 30 dias: <b>${brl(pg.reduce((a, x) => a + x.valor, 0), 0)}</b> a pagar (${pg.length}) e <b>${brl(rc.reduce((a, x) => a + x.valor, 0), 0)}</b> a receber (${rc.length}). ${pg.filter((x) => diasAte(x.vencimento) < 0).length ? `<b>${pg.filter((x) => diasAte(x.vencimento) < 0).length}</b> conta(s) já vencida(s).` : ""} Veja o <a href="#/fluxo">fluxo de caixa</a>.`; }
    if (/car[eê]ncia|reentrada|colher|liberad/.test(s)) { const z = S().ordens.map((o) => [o, Store.prazosOrdem(o)]).filter(([, p]) => p && (p.carenciaVigente || p.reentradaVigente)); return z.length ? z.map(([o, p]) => `${esc(ref("talhoes", o.talhaoId))}: ${p.carenciaVigente ? "colheita liberada em " + dt(p.liberaColheita) : "carência cumprida"}; ${p.reentradaVigente ? "reentrada restrita até " + p.liberaEntrada.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "reentrada liberada"} (<a href="#/ordens/${o.id}">${o.codigo}</a>)`).join("<br>") : "Nenhum talhão com carência ou reentrada vigente."; }
    if (/produtiv|colheita|sc\/ha|saca/.test(s)) { const c = S().colheitas; if (!c.length) return "Ainda não há colheitas registradas."; const sc = c.reduce((a, x) => a + x.producaoSc, 0), ar = c.reduce((a, x) => a + x.area, 0); return `Nas colheitas registradas foram <b>${nf(sc)} sc</b> em ${nf(ar, 1)} ha, média de <b>${nf(sc / ar, 1)} sc/ha</b>. Veja <a href="#/produtividade">Produtividade</a>.`; }
    if (/manuten|m[aá]quina|trator|frota/.test(s)) { const m = S().manutencoes.filter((x) => !["Concluída", "Cancelada"].includes(x.status)); return m.length ? `${m.length} manutenção(ões) em aberto: ${m.map((x) => `<a href="#/manutencoes/${x.id}">${esc(ref("maquinas", x.maquinaId))}</a> — ${esc(x.descricao)} (${x.status}${x.previsao && diasAte(x.previsao) < 0 ? ", atrasada" : ""})`).join("; ")}.` : "Nenhuma manutenção em aberto."; }
    if (/resumo|situa|como est|vis[aã]o|panorama/.test(s)) { const a = Screens.alertas(); return `Resumo: área de <b>${nf(S().talhoes.reduce((x, t) => x + t.area, 0), 1)} ha</b>, estoque de <b>${brlK(Store.valorEstoque())}</b>, <b>${S().ordens.filter((o) => ["Planejada", "Liberada", "Em execução"].includes(o.status)).length}</b> ordens em aberto e <b>${a.filter((x) => x.nivel === "Crítico").length}</b> alertas críticos. Prioridades: ${a.slice(0, 3).map((x) => `<a href="#/${x.link}">${esc(x.titulo)}</a>`).join(", ") || "nenhuma"}.`; }
    return `Posso responder sobre: <b>estoque</b> e itens críticos, <b>custos</b> por talhão, <b>ordens</b> pendentes, <b>contas</b> a pagar e receber, <b>carência e reentrada</b>, <b>produtividade</b>, <b>manutenções</b> ou um <b>resumo</b> da fazenda.`;
  }
  Screens.ia = function (view) {
    const sug = ["Resumo da fazenda", "Quais produtos estão abaixo do mínimo?", "Qual o custo por hectare dos talhões?", "Ordens pendentes", "Contas dos próximos 30 dias", "Algum talhão em carência?"];
    if (!chat.length) chat.push({ who: "ia", html: "Olá! Sou o assistente de gestão do Campo. Respondo com base nos dados cadastrados no sistema. Não faço recomendações técnicas agronômicas." });
    view.innerHTML = App.pageHead("Assistente de gestão", "Perguntas sobre a operação da fazenda, respondidas a partir dos registros.", `<span class="demo-pill">${icon("info")}Respostas por regras locais · integração com IA futura</span>`)
      + `<div class="card chat"><div class="chat-log" id="log">${chat.map((m) => `<div class="msg ${m.who}">${m.who === "ia" ? `<span class="msg-ic">${icon("bot")}</span>` : ""}<div class="bubble">${m.html}</div></div>`).join("")}</div>
        <div class="chips">${sug.map((x) => `<button class="chip" data-s="${esc(x)}">${esc(x)}</button>`).join("")}</div>
        <form class="chat-in" id="cf"><input id="ci" placeholder="Pergunte sobre estoque, custos, ordens, finanças…" aria-label="Pergunta" autocomplete="off"><button class="btn primary" type="submit">${icon("send")}Enviar</button></form></div>`;
    const log = view.querySelector("#log"); log.scrollTop = log.scrollHeight;
    const ask = (q) => { if (!q.trim()) return; chat.push({ who: "user", html: esc(q) }); chat.push({ who: "ia", html: '<span class="typing"><i></i><i></i><i></i></span>', pend: true }); Screens.ia(view);
      setTimeout(() => { chat.pop(); chat.push({ who: "ia", html: responder(q) }); Screens.ia(view); view.querySelector("#ci").focus(); }, 450); };
    view.querySelector("#cf").onsubmit = (e) => { e.preventDefault(); ask(view.querySelector("#ci").value); };
    view.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => ask(b.dataset.s));
  };

  Screens.analisesger = function (view) {
    const ins = [];
    const sf = S().config.safraAtiva;
    const ct = Store.custosPorTalhao(sf).filter((x) => x.realizado);
    if (ct.length > 1) { const med = ct.reduce((a, x) => a + x.realizado, 0) / ct.reduce((a, x) => a + x.talhao.area, 0); const max = ct.slice().sort((a, b) => b.porHa - a.porHa)[0];
      ins.push({ ic: "pie", t: "Dispersão de custo entre talhões", v: `${esc(max.talhao.nome)}: ${brl(max.porHa, 0)}/ha`, d: `${nf(((max.porHa - med) / med) * 100, 1)}% acima da média da safra (${brl(med, 0)}/ha). Inclui custos diretos (ex.: arrendamento) e rateados.`, l: "custos" }); }
    const ords = S().ordens.filter((o) => o.status === "Concluída");
    if (ords.length) { const p = ords.reduce((a, o) => a + Store.custoOrdem(o, false), 0), r = ords.reduce((a, o) => a + Store.custoOrdem(o, true), 0);
      const varQ = ords.flatMap((o) => o.itens).map((i) => (i.qtdRealizada - i.qtdPlanejada) / i.qtdPlanejada * 100);
      ins.push({ ic: "clipboard", t: "Planejado × realizado nas aplicações", v: `${r >= p ? "+" : ""}${nf(((r - p) / p) * 100, 1)}% em custo`, d: `${ords.length} ordens concluídas. Maior desvio de quantidade em item: ${nf(Math.max(...varQ.map(Math.abs)), 1)}%.`, l: "ordens?status=Concluída" }); }
    const parado = S().produtos.filter((p) => Store.saldoProduto(p.id).fisico > 0 && !S().movimentacoes.some((m) => m.produtoId === p.id && m.tipo === "Saída" && diasAte(m.data) > -60));
    if (parado.length) ins.push({ ic: "box", t: "Estoque sem giro (60 dias)", v: brlK(parado.reduce((a, p) => a + Store.saldoProduto(p.id).fisico * p.custoMedio, 0)), d: parado.map((p) => p.nome).join(", ") + " — sem saída nos últimos 60 dias.", l: "estoque" });
    const orc = Screens.orcamentoStatus(sf).sort((a, b) => b.pct - a.pct)[0];
    if (orc) ins.push({ ic: "target", t: "Categoria mais pressionada no orçamento", v: `${esc(orc.categoria)} · ${nf(orc.pct)}%`, d: `${brl(orc.realizado, 0)} realizados de ${brl(orc.orcado, 0)} orçados.`, l: "orcamento" });
    const venc = S().lancamentos.filter((l) => l.status === "Aberto" && l.tipo === "Pagar" && diasAte(l.vencimento) <= 15);
    if (venc.length) ins.push({ ic: "money", t: "Concentração de pagamentos (15 dias)", v: brl(venc.reduce((a, l) => a + l.valor, 0), 0), d: `${venc.length} conta(s), incluindo ${venc.filter((l) => diasAte(l.vencimento) < 0).length} vencida(s).`, l: "fluxo" });
    const comb = S().abastecimentos; if (comb.length) { const m = {}; comb.forEach((a) => { m[a.maquinaId] = m[a.maquinaId] || { l: 0, v: 0 }; m[a.maquinaId].l += a.litros; m[a.maquinaId].v += a.valor; });
      const top = Object.entries(m).sort((a, b) => b[1].v - a[1].v)[0]; ins.push({ ic: "fuel", t: "Maior consumo de combustível", v: esc(ref("maquinas", top[0])), d: `${nf(top[1].l)} L · ${brl(top[1].v, 0)} nos abastecimentos registrados.`, l: "abastecimentos?maquinaId=" + top[0] }); }
    const sfCont = S().contratos.filter((c) => c.safraId === sf && c.status !== "Cancelado").reduce((a, c) => a + c.qtdSc, 0);
    const prev = S().talhoes.filter((t) => t.safraId === sf).reduce((a, t) => a + t.area, 0) * ((Store.get("safras", sf) || {}).metaProdutividade || 0);
    if (prev) ins.push({ ic: "handshake", t: "Comercialização antecipada", v: nf((sfCont / prev) * 100, 1) + "% travado", d: `${nf(sfCont)} sc contratadas de ${nf(prev)} sc esperadas pela meta.`, l: "contratos" });
    view.innerHTML = App.pageHead("Análises gerenciais", "Leituras automáticas dos dados para apoiar a decisão. São constatações dos números, não recomendações técnicas.", "")
      + `<div class="ins-grid">${ins.map((i) => `<a class="card ins" href="#/${i.l}"><span class="kpi-ic">${icon(i.ic)}</span><h3>${i.t}</h3><b>${i.v}</b><p>${esc(i.d)}</p><span class="link">Investigar ${icon("back", "flip")}</span></a>`).join("") || UI.emptyState("Dados insuficientes para análises.")}</div>`;
  };

  /* =======================================================================
     ADMINISTRAÇÃO
     ======================================================================= */
  const RELS = {
    estoque: { t: "Posição de estoque", cols: [{ label: "Produto", csv: (p) => p.nome }, { label: "Tipo", csv: (p) => p.tipo }, { label: "Em estoque", csv: (p) => nf(Store.saldoProduto(p.id).fisico, 2) + " " + p.unidade }, { label: "Disponível", csv: (p) => nf(Store.saldoProduto(p.id).disponivel, 2) }, { label: "Custo médio", csv: (p) => brl(p.custoMedio) }, { label: "Valor", csv: (p) => brl(Store.saldoProduto(p.id).fisico * p.custoMedio) }], rows: () => S().produtos },
    ordens: { t: "Ordens de aplicação", per: true, cols: [{ label: "Ordem", csv: (o) => o.codigo }, { label: "Data", csv: (o) => dt(o.conclusao || o.data) }, { label: "Talhão", csv: (o) => ref("talhoes", o.talhaoId) }, { label: "Situação", csv: (o) => o.status }, { label: "Área real (ha)", csv: (o) => o.areaRealizada != null ? nf(o.areaRealizada, 1) : "—" }, { label: "Custo", csv: (o) => brl(Store.custoOrdem(o, o.status === "Concluída")) }], rows: () => S().ordens, data: (o) => o.conclusao || o.data },
    caderno: { t: "Caderno de campo", per: true, cols: [{ label: "Data", csv: (c) => dt(c.data) }, { label: "Talhão", csv: (c) => ref("talhoes", c.talhaoId) }, { label: "Tipo", csv: (c) => c.tipo }, { label: "Descrição", csv: (c) => c.descricao }, { label: "Responsável", csv: (c) => c.registradoPor }], rows: () => DEFS.caderno.fonte(), data: (c) => c.data },
    movs: { t: "Movimentações de estoque", per: true, cols: [{ label: "Data", csv: (m) => dt(m.data) }, { label: "Tipo", csv: (m) => m.tipo }, { label: "Produto", csv: (m) => ref("produtos", m.produtoId) }, { label: "Lote", csv: (m) => ref("lotes", m.loteId, "codigo") }, { label: "Qtd", csv: (m) => nf(m.qtd, 2) }, { label: "Origem", csv: (m) => m.origem }], rows: () => S().movimentacoes, data: (m) => m.data },
    custos: { t: "Custos por talhão (safra ativa)", cols: [{ label: "Talhão", csv: (x) => x.talhao.nome }, { label: "Área", csv: (x) => nf(x.talhao.area, 1) }, { label: "Realizado", csv: (x) => brl(x.realizado) }, { label: "R$/ha", csv: (x) => brl(x.porHa) }, { label: "Planejado", csv: (x) => brl(x.planejado) }], rows: () => Store.custosPorTalhao(S().config.safraAtiva) },
    contas: { t: "Contas a pagar e receber", per: true, cols: [{ label: "Vencimento", csv: (l) => dt(l.vencimento) }, { label: "Tipo", csv: (l) => l.tipo }, { label: "Descrição", csv: (l) => l.descricao }, { label: "Categoria", csv: (l) => l.categoria }, { label: "Valor", csv: (l) => brl(l.valor) }, { label: "Situação", csv: (l) => l.status }], rows: () => S().lancamentos, data: (l) => l.vencimento },
    colheita: { t: "Colheita e produtividade", cols: [{ label: "Data", csv: (c) => dt(c.data) }, { label: "Safra", csv: (c) => ref("safras", c.safraId) }, { label: "Talhão", csv: (c) => ref("talhoes", c.talhaoId) }, { label: "Produção (sc)", csv: (c) => nf(c.producaoSc) }, { label: "sc/ha", csv: (c) => nf(c.producaoSc / c.area, 1) }], rows: () => S().colheitas },
    manut: { t: "Manutenção e abastecimento", cols: [{ label: "Data", csv: (m) => dt(m.data) }, { label: "Máquina", csv: (m) => ref("maquinas", m.maquinaId) }, { label: "Evento", csv: (m) => m.descricao || "Abastecimento " + nf(m.litros) + " L" }, { label: "Valor", csv: (m) => brl(m.custo != null ? m.custo : m.valor) }], rows: () => S().manutencoes.concat(S().abastecimentos) },
  };
  Screens.relatorios = function (view) {
    view.innerHTML = App.pageHead("Relatórios", "Relatórios gerenciais com visualização, impressão e exportação em CSV.", "")
      + `<div class="ins-grid">${Object.entries(RELS).map(([k, r]) => `<button class="card ins rel-card" data-r="${k}"><span class="kpi-ic">${icon("report")}</span><h3>${esc(r.t)}</h3><p>${r.per ? "Com filtro de período." : "Posição atual."} ${r.cols.length} colunas.</p><span class="link">Gerar ${icon("back", "flip")}</span></button>`).join("")}</div>`;
    view.querySelectorAll("[data-r]").forEach((b) => b.onclick = () => gerarRel(b.dataset.r));
  };
  function gerarRel(k, ini = "", fim = "") {
    const R = RELS[k];
    let rows = R.rows(); if (R.per && (ini || fim)) rows = rows.filter((x) => (!ini || R.data(x) >= ini) && (!fim || R.data(x) <= fim));
    const close = modal({ title: R.t, size: "lg",
      body: `${R.per ? `<div class="toolbar"><label>De <input type="date" id="ri" value="${ini}"></label><label>Até <input type="date" id="rf" value="${fim}"></label><button class="btn sm" id="ra">Aplicar</button></div>` : ""}
        <div class="print-area"><h2 class="print-only">${esc(R.t)} — ${esc(S().empresa.nome)}</h2><p class="muted small">Gerado em ${new Date().toLocaleString("pt-BR")} por ${esc(Store.user())} · ${rows.length} registros · dados fictícios</p>
        ${table(R.cols.map((c) => ({ label: c.label, render: (x) => esc(c.csv(x)) })), rows, { empty: "Nenhum registro no período." })}</div>`,
      actions: [{ label: "Fechar" }, { label: "Imprimir", icon: "print", onClick: () => { if (UI.emMoldura()) { UI.imprimir(); return false; } document.body.classList.add("print-modal"); window.print(); setTimeout(() => document.body.classList.remove("print-modal"), 500); return false; } }, { label: "Exportar CSV", cls: "primary", icon: "download", onClick: () => { UI.csv(k + "_" + Store.today(), R.cols, rows); if (!UI.emMoldura()) toast("CSV gerado."); return false; } }],
      onOpen: (b) => { const a = b.querySelector("#ra"); if (a) a.onclick = () => { const i = b.querySelector("#ri").value, f = b.querySelector("#rf").value; close(); setTimeout(() => gerarRel(k, i, f), 170); }; } });
  }

  const aud = { acao: "", col: "", q: "" };
  Screens.auditoria = function (view) {
    const A = S().auditoria;
    const rows = A.filter((a) => (!aud.acao || a.acao === aud.acao) && (!aud.col || a.colecao === aud.col) && (!aud.q || (a.usuario + " " + a.registro).toLowerCase().includes(aud.q.toLowerCase())));
    view.innerHTML = App.pageHead("Auditoria", "Registro de todas as criações, edições, exclusões e operações de estoque. Não pode ser editado.", `<button class="btn ghost" id="csv">${icon("download")}Exportar</button>`)
      + `<div class="toolbar"><label class="search">${icon("search")}<input id="q" placeholder="Usuário ou registro…" value="${esc(aud.q)}"></label>
        <select id="a"><option value="">Ação: todas</option>${[...new Set(A.map((a) => a.acao))].map((x) => `<option ${x === aud.acao ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>
        <select id="c"><option value="">Módulo: todos</option>${[...new Set(A.map((a) => a.colecao))].map((x) => `<option ${x === aud.col ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
      <div class="card flush">${table([{ label: "Quando", render: (a) => new Date(a.quando).toLocaleString("pt-BR") }, { label: "Usuário", k: "usuario" }, { label: "Ação", render: (a) => `<b>${esc(a.acao)}</b>` }, { label: "Módulo", k: "colecao" }, { label: "Registro", render: (a) => `<code>${esc(a.registro)}</code>` }],
        rows.slice(0, 300), { onRow: (a) => modal({ title: a.acao + " · " + a.colecao, size: "md", body: `<p class="muted">${new Date(a.quando).toLocaleString("pt-BR")} · ${esc(a.usuario)}</p>${a.antes ? `<h4 class="sub-t">Antes</h4><pre class="json">${esc(JSON.stringify(a.antes, null, 2))}</pre>` : ""}${a.depois ? `<h4 class="sub-t">${a.acao === "Edição" ? "Alterações" : "Dados"}</h4><pre class="json">${esc(JSON.stringify(a.depois, null, 2))}</pre>` : ""}`, actions: [{ label: "Fechar" }] }),
          empty: A.length ? "Nenhum evento para os filtros." : "Nenhum evento registrado ainda. As ações feitas no sistema aparecerão aqui." })}</div>`;
    view.querySelector("#q").oninput = (e) => { aud.q = e.target.value; clearTimeout(Screens._aT); Screens._aT = setTimeout(() => { Screens.auditoria(view); const i = view.querySelector("#q"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    view.querySelector("#a").onchange = (e) => { aud.acao = e.target.value; Screens.auditoria(view); };
    view.querySelector("#c").onchange = (e) => { aud.col = e.target.value; Screens.auditoria(view); };
    view.querySelector("#csv").onclick = () => { UI.csv("auditoria", [{ label: "Quando", k: "quando" }, { label: "Usuário", k: "usuario" }, { label: "Ação", k: "acao" }, { label: "Módulo", k: "colecao" }, { label: "Registro", k: "registro" }, { label: "Dados", csv: (a) => JSON.stringify(a.depois || a.antes || "") }], rows); if (!UI.emMoldura()) toast("CSV gerado."); };
  };

  Screens.config = function (view) {
    const c = S().config, e = S().empresa, pe = Store.can("config.empresa");
    view.innerHTML = App.pageHead("Configurações", "Preferências do sistema, perfil de acesso e dados da empresa.", "")
      + `<section class="grid-2"><div class="card"><h3 class="card-t">${icon("users")}Sessão e perfil</h3><form class="form-grid" id="fs" novalidate>
          <label class="field"><span>Usuário</span>${Store.remoto() ? `<input value="${esc(c.usuario)}" disabled><small class="help">Definido pela chave de acesso (aba “usuarios” da planilha).</small>` : `<select name="usuario">${S().funcionarios.filter((f) => ["Proprietário", "Gerente", "Administrativo"].includes(f.perfil) || f.nome === c.usuario).map((f) => `<option ${f.nome === c.usuario ? "selected" : ""}>${esc(f.nome)}</option>`).join("")}</select>`}</label>
          <label class="field"><span>Perfil de acesso</span><select name="perfil" ${Store.remoto() ? "disabled" : ""}>${["Proprietário", "Gerente"].map((p) => `<option ${p === c.perfil ? "selected" : ""}>${p}</option>`).join("")}</select></label>
          <label class="field"><span>Safra ativa</span><select name="safraAtiva">${S().safras.map((s) => `<option value="${s.id}" ${s.id === c.safraAtiva ? "selected" : ""}>${esc(s.nome)}</option>`).join("")}</select></label>
          <label class="field"><span>Saldo inicial do fluxo de caixa (R$)</span><input type="number" step="0.01" name="saldoInicialCaixa" value="${c.saldoInicialCaixa}"></label>
          <div class="span-2"><button class="btn primary" type="submit">${icon("check")}Salvar preferências</button></div></form>
          <h4 class="sub-t">Permissões por perfil</h4><table class="perm"><thead><tr><th>Ação</th><th>Proprietário</th><th>Gerente</th></tr></thead><tbody>
          ${[["Operar ordens, estoque e cadastros", 1, 1], ["Solicitar compras", 1, 1], ["Aprovar compras", 1, 0], ["Excluir registros", 1, 0], ["Editar orçamento", 1, 0], ["Ver rentabilidade", 1, 0], ["Editar dados da empresa", 1, 0]].map(([a, p, g]) => `<tr><td>${a}</td><td>${p ? "✓" : "—"}</td><td>${g ? "✓" : "—"}</td></tr>`).join("")}</tbody></table></div>
        <div class="col"><div class="card"><h3 class="card-t">${icon("farm")}Dados da empresa</h3>${pe ? "" : `<div class="note">${icon("lock")}Somente o proprietário pode editar.</div>`}
          <form class="form-grid" id="fe" novalidate><label class="field span-2"><span>Razão social</span><input name="nome" value="${esc(e.nome)}" ${pe ? "" : "disabled"}></label><label class="field"><span>CNPJ</span><input name="cnpj" value="${esc(e.cnpj)}" ${pe ? "" : "disabled"}></label>
          <label class="field"><span>Unidade de área</span><select name="unidadeArea" ${pe ? "" : "disabled"}><option>ha</option></select></label>${pe ? `<div class="span-2"><button class="btn" type="submit">Salvar dados</button></div>` : ""}</form></div>
          <div class="card"><h3 class="card-t">${icon("link")}Integrações previstas</h3><ul class="simple">
            ${[[Store.remoto() ? "Google Planilhas (em uso)" : "Google Planilhas (disponível)", "apps-script/Code.gs + js/store.js · migração futura para PostgreSQL"], ["Previsão do tempo", "screens-ops.js — clima()"], ["Cotações (dólar, soja, milho)", "screens-ops.js — dolar() / Clima e mercado"], ["Mapas e imagens de satélite", "screens-gestao.js — Mapas e camadas"], ["Armazenamento de documentos", "modules.js — campos de arquivo"], ["Modelo de linguagem (assistente)", "screens-gestao.js — responder()"]].map(([a, b]) => `<li>${icon("info")}<span><b>${a}</b><small class="muted block">${b}</small></span></li>`).join("")}</ul></div>
          <div class="card"><h3 class="card-t">${icon("layers")}Banco de dados</h3>${Store.remoto() ? `
            <div class="check ok">${icon("check")}<span>Conectado à Google Planilha como <b>${esc(c.usuario)}</b> (${esc(c.perfil)}).</span></div>
            <p class="muted small">URL do App da Web: <code>${esc(Store.conexao.url.replace(/(macros\/s\/.{6}).+(.{6}\/exec)/, "$1…$2"))}</code></p>
            <div class="btn-row"><button class="btn" id="reload">${icon("history")}Recarregar da planilha</button>${S().talhoes.length === 0 && Store.can("excluir") ? `<button class="btn" id="imp">${icon("upload")}Importar dados de demonstração</button>` : ""}<button class="btn ghost" id="sairDb">${icon("x")}Sair</button></div>
            <div class="btn-row"><button class="btn" id="minhaSenha2">${icon("lock")}Alterar minha senha</button>${Store.can("usuarios.gerir") ? `<a class="btn" href="#/usuarios">${icon("users")}Usuários e acesso</a>` : ""}</div>
            <p class="foot-note">Cada pessoa entra com o próprio usuário e senha. O proprietário cria os acessos em Administração → Usuários e acesso.</p>`
            : `<p class="muted">Modo demonstração: os dados ficam salvos só neste navegador. Conecte uma Google Planilha para que a equipe compartilhe os mesmos dados.</p>
            <div class="btn-row"><button class="btn primary" id="con">${icon("link")}Conectar Google Planilha</button><button class="btn danger" id="reset">${icon("history")}Restaurar dados de demonstração</button></div>`}</div></div></section>`;
    view.querySelector("#fs").onsubmit = (ev) => { ev.preventDefault(); const f = new FormData(ev.target); const antes = Object.assign({}, c);
      if (!Store.remoto()) { c.usuario = f.get("usuario"); c.perfil = f.get("perfil"); }
      c.safraAtiva = f.get("safraAtiva"); c.saldoInicialCaixa = Number(f.get("saldoInicialCaixa")) || 0;
      Store.audit("Edição", "config", "preferencias", antes, Object.assign({}, c)); Store.save(); toast("Preferências salvas.");
      if (Store.remoto()) App.render(); else setTimeout(() => location.reload(), 300); };
    view.querySelector("#fe").onsubmit = (ev) => { ev.preventDefault(); if (!Store.can("config.empresa")) return; const f = new FormData(ev.target); const antes = Object.assign({}, e); e.nome = f.get("nome"); e.cnpj = f.get("cnpj"); Store.audit("Edição", "empresa", "empresa", antes, Object.assign({}, e)); Store.save(); toast("Dados da empresa salvos."); };
    const on = (id, fn) => { const el = view.querySelector(id); if (el) el.onclick = fn; };
    on("#reload", async () => { try { await Store.recarregar(); toast("Dados recarregados da planilha."); App.render(); } catch (e) { toast(e.message, "err"); } });
    on("#sairDb", () => Store.sair());
    on("#imp", async () => { if (!(await confirmar("Importar os dados fictícios de demonstração para a planilha? Use apenas para testes: eles se misturam aos seus registros.", { ok: "Importar" }))) return; Store.importarDemonstracao(); toast("Enviando dados de demonstração para a planilha…", "info"); setTimeout(() => App.render(), 600); });
    on("#con", () => modal({ title: "Conectar Google Planilha", size: "md",
      body: `<div class="note">${icon("info")}<span>Siga o passo a passo do README (seção “Banco de dados no Google Planilhas”) para criar a planilha, instalar o Apps Script e obter a URL e a chave.</span></div>
        <form class="form-grid one" novalidate><label class="field"><span>URL do App da Web</span><input name="url" value="${esc(Store.apiUrl())}" placeholder="https://script.google.com/macros/s/…/exec"></label><label class="field"><span>Usuário</span><input name="usuario" autocapitalize="none"></label><label class="field"><span>Senha</span><input name="senha" type="password"></label></form>`,
      actions: [{ label: "Cancelar" }, { label: "Conectar", cls: "primary", onClick: async (b) => { await Store.conectar(b.querySelector('[name="url"]').value, b.querySelector('[name="usuario"]').value, b.querySelector('[name="senha"]').value); toast("Conectado à planilha."); setTimeout(() => location.reload(), 400); } }] }));
    on("#minhaSenha2", () => Screens.alterarSenha());
    if (!view.querySelector("#reset")) return;
    view.querySelector("#reset").onclick = async () => { if (!(await confirmar("Restaurar os dados de demonstração? Todos os registros feitos neste navegador serão apagados.", { perigo: true, ok: "Restaurar" }))) return; Store.reset(); toast("Dados restaurados."); setTimeout(() => location.reload(), 400); };
  };

  /* =======================================================================
     USUÁRIOS E ACESSO (Proprietário) — login e senha de cada pessoa
     ======================================================================= */
  Screens.alterarSenha = function () {
    if (!Store.remoto()) return toast("Senhas existem quando o sistema está conectado à planilha.", "info");
    modal({ title: "Alterar minha senha", size: "sm",
      body: `<form class="form-grid one" novalidate><label class="field"><span>Senha atual</span><input name="atual" type="password" autocomplete="current-password"></label>
        <label class="field"><span>Nova senha</span><input name="nova" type="password" autocomplete="new-password"><small class="help">Mínimo de 6 caracteres.</small></label>
        <label class="field"><span>Repita a nova senha</span><input name="rep" type="password" autocomplete="new-password"></label></form>`,
      actions: [{ label: "Cancelar" }, { label: "Salvar senha", cls: "primary", onClick: async (b) => {
        const v = (n) => b.querySelector(`[name="${n}"]`).value;
        if (v("nova").length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres.");
        if (v("nova") !== v("rep")) throw new Error("As senhas não conferem.");
        await Store.trocarSenha(v("atual"), v("nova")); toast("Senha alterada.");
      } }] });
  };
  const senhaAleatoria = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; let s = ""; const r = new Uint32Array(8); crypto.getRandomValues(r); r.forEach((x) => s += a[x % a.length]); return s; };
  function formUsuario(u, aoSalvar) {
    const novo = !u;
    modal({ title: novo ? "Novo usuário" : "Editar " + u.nome, size: "md",
      body: `${novo ? `<div class="note">${icon("info")}<span>Defina uma senha provisória e envie para a pessoa junto com o link do sistema. No primeiro acesso ela cria a própria senha.</span></div>` : ""}
        <form class="form-grid" novalidate>
          <label class="field span-2"><span>Nome <i class="req">*</i></span><input name="nome" value="${esc(u ? u.nome : "")}"></label>
          <label class="field"><span>Usuário (login) <i class="req">*</i></span><input name="usuario" value="${esc(u ? u.usuario : "")}" autocapitalize="none" spellcheck="false" placeholder="ex.: joao.pereira"><small class="help">Letras minúsculas, números, ponto ou hífen.</small></label>
          <label class="field"><span>Perfil <i class="req">*</i></span><select name="perfil">${["Gerente", "Proprietário"].map((p) => `<option ${u && u.perfil === p ? "selected" : ""}>${p}</option>`).join("")}</select></label>
          <label class="field span-2"><span>${novo ? "Senha provisória" : "Redefinir senha (opcional)"} ${novo ? '<i class="req">*</i>' : ""}</span>
            <div class="inline"><input name="senha" type="text" autocomplete="off" value="${novo ? senhaAleatoria() : ""}" placeholder="${novo ? "" : "deixe em branco para manter"}"><button type="button" class="btn sm" id="ger">Gerar</button></div>
            <small class="help">${novo ? "A pessoa troca no primeiro acesso." : "Se preenchida, vira senha provisória e encerra as sessões abertas da pessoa."}</small></label>
          ${novo ? "" : `<label class="chk span-2"><input type="checkbox" name="ativo" ${u.ativo ? "checked" : ""}><i></i>Acesso ativo</label>`}
        </form>`,
      onOpen: (b) => { b.querySelector("#ger").onclick = () => { b.querySelector('[name="senha"]').value = senhaAleatoria(); }; },
      actions: [{ label: "Cancelar" }, { label: novo ? "Criar usuário" : "Salvar", cls: "primary", onClick: async (b) => {
        const v = (n) => b.querySelector(`[name="${n}"]`);
        const d = { nome: v("nome").value.trim(), usuario: v("usuario").value.trim().toLowerCase(), perfil: v("perfil").value, senha: v("senha").value.trim() || undefined, ativo: novo ? true : v("ativo").checked };
        if (!novo) d.usuarioOriginal = u.usuario;
        if (!d.nome) throw new Error("Informe o nome.");
        if (novo && !d.senha) throw new Error("Defina a senha provisória.");
        const lista = await Store.salvarUsuario(d);
        Store.audit(novo ? "Criação de usuário" : "Edição de usuário", "usuarios", d.usuario, null, { nome: d.nome, perfil: d.perfil, ativo: d.ativo, senhaRedefinida: !!d.senha }); Store.save();
        if (d.senha) modal({ title: "Acesso de " + d.nome, size: "sm", body: `<p>Envie para a pessoa:</p><pre class="json">Link: ${esc(location.origin + location.pathname)}\nUsuário: ${esc(d.usuario)}\nSenha provisória: ${esc(d.senha)}</pre><p class="muted small">Ela vai criar a própria senha no primeiro acesso.</p>`,
          actions: [{ label: "Copiar", icon: "upload", onClick: () => { try { navigator.clipboard.writeText(`Acesso ao Campo — Gestão Agrícola\nLink: ${location.origin + location.pathname}\nUsuário: ${d.usuario}\nSenha provisória: ${d.senha}`); toast("Copiado."); } catch (e) { toast("Não foi possível copiar.", "err"); } return false; } }, { label: "Fechar", cls: "primary" }] });
        else toast("Usuário salvo.");
        aoSalvar(lista);
      } }] });
  }
  Screens.usuarios = function (view) {
    view.innerHTML = App.pageHead("Usuários e acesso", "Quem pode entrar no sistema, com qual perfil. Senhas ficam criptografadas na planilha.", Store.remoto() ? `<button class="btn primary" id="nu">${icon("plus")}Novo usuário</button>` : "");
    if (!Store.remoto()) { view.innerHTML += `<div class="state">${icon("lock")}<h2>Disponível com a planilha conectada</h2><p>No modo demonstração não há login. Conecte a Google Planilha em Configurações para cadastrar usuários e senhas.</p><a class="btn" href="#/config">Ir para Configurações</a></div>`; return; }
    const box = document.createElement("div"); box.className = "card flush"; box.innerHTML = `<div class="pad">${UI.emptyState("Carregando usuários…")}</div>`; view.appendChild(box);
    const desenhar = (lista) => {
      box.innerHTML = table([
        { label: "Nome", render: (u) => `<b>${esc(u.nome)}</b>${u.usuario === (Store.usuarioAtual || {}).usuario ? ' <span class="muted small">(você)</span>' : ""}` },
        { label: "Usuário", render: (u) => `<code>${esc(u.usuario)}</code>` },
        { label: "Perfil", render: (u) => esc(u.perfil) },
        { label: "Situação", render: (u) => (u.ativo ? badge("Ativo") : badge("Inativo")) + (u.trocarSenha ? '<span class="tag-prov">senha provisória</span>' : "") },
      ], lista, { onRow: (u) => formUsuario(u, desenhar), empty: "Nenhum usuário." })
      + `<p class="foot-note pad">Toque em um usuário para editar, bloquear ou redefinir a senha. Perfis: <b>Proprietário</b> (acesso total) e <b>Gerente</b> (operação do dia a dia).</p>`;
    };
    view.querySelector("#nu").onclick = () => formUsuario(null, desenhar);
    Store.listarUsuarios().then(desenhar).catch((e) => { box.innerHTML = `<div class="state err">${icon("alert")}<h2>Não foi possível carregar</h2><p>${esc(e.message)}</p></div>`; });
  };
})();
