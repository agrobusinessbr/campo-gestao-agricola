/* =========================================================================
   screens-ops.js — Visão geral e Operações
   Dashboard · Central de Decisões · Clima e mercado · Ordens de aplicação
   Preparo de calda · Compatibilidade · Calendário
   ========================================================================= */
(function () {
  const { esc, icon, badge, table, modal, toast, confirmar, dt, dtShort, nf, brl, brlK, MESES, diasAte, C } = UI;
  const S = () => Store.state;
  const ref = (c, id, k = "nome") => { const r = Store.get(c, id); return r ? r[k] || r.codigo || r.numero : "—"; };
  const Screens = (window.Screens = window.Screens || {});
  const iso = (d) => d.toISOString().slice(0, 10);
  const addD = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };

  /* =======================================================================
     ALERTAS — base da Central de Decisões e do bloco do Dashboard
     ======================================================================= */
  function alertas() {
    const A = [], hoje = Store.today();
    const add = (nivel, titulo, desc, link, chave, acao) => { if (!S().cientes.includes(chave)) A.push({ nivel, titulo, desc, link, chave, acao }); };
    Store.criticos().forEach((p) => { const s = Store.saldoProduto(p.id);
      add("Crítico", "Estoque abaixo do mínimo", `${p.nome} — disponível ${nf(s.disponivel, 1)} ${p.unidade} (mínimo ${nf(p.estoqueMinimo)} ${p.unidade})`, "produtos/" + p.id, "crit_" + p.id + "_" + Math.round(s.disponivel), { label: "Solicitar compra", fn: () => Screens.novaCompra({ produtoId: p.id, qtd: Math.max(0, p.estoqueMinimo * 2 - s.disponivel) }) }); });
    S().lotes.forEach((l) => { const s = Store.saldoLote(l.id); if (s.fisico <= 0) return; const d = diasAte(l.validade); const p = Store.get("produtos", l.produtoId);
      if (d < 0) add("Crítico", "Lote vencido em estoque", `${p.nome} · lote ${l.codigo} — ${nf(s.fisico, 1)} ${p.unidade} vencidos há ${-d} dias`, "lotes/" + l.id, "venc_" + l.id);
      else if (d <= 60) add(d <= 30 ? "Atenção" : "Informativo", "Vencimento próximo", `${p.nome} · lote ${l.codigo} — vence em ${d} dias (${nf(s.fisico, 1)} ${p.unidade})`, "lotes/" + l.id, "pvenc_" + l.id); });
    S().ordens.forEach((o) => {
      if (["Planejada", "Liberada", "Em execução"].includes(o.status) && o.data < hoje) add("Atenção", o.status === "Planejada" ? "Ordem atrasada" : "Ordem pendente de confirmação", `${o.codigo} · ${ref("talhoes", o.talhaoId)} — prevista para ${dt(o.data)}`, "ordens/" + o.id, "oat_" + o.id + o.status);
      if (o.status === "Planejada") { const ch = Store.checarOrdem(o); [...ch.erros].forEach((e) => add("Crítico", "Ordem bloqueada", `${o.codigo}: ${e}`, "ordens/" + o.id, "obl_" + o.id + e));
        ch.avisos.forEach((e) => add("Atenção", "Verificação da ordem", `${o.codigo}: ${e}`, "ordens/" + o.id, "oav_" + o.id + e)); }
      const pz = Store.prazosOrdem(o);
      if (pz && pz.reentradaVigente) add("Atenção", "Reentrada restrita", `${ref("talhoes", o.talhaoId)} — entrada de pessoas liberada a partir de ${pz.liberaEntrada.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`, "ordens/" + o.id, "ree_" + o.id);
      if (pz && pz.carenciaVigente) add("Informativo", "Carência vigente", `${ref("talhoes", o.talhaoId)} — colheita liberada a partir de ${dt(pz.liberaColheita)} (${o.codigo})`, "ordens/" + o.id, "car_" + o.id);
    });
    S().manutencoes.forEach((m) => { if (!["Concluída", "Cancelada"].includes(m.status) && m.previsao && diasAte(m.previsao) < 0) add("Atenção", "Manutenção atrasada", `${ref("maquinas", m.maquinaId)} — ${m.descricao}`, "manutencoes/" + m.id, "man_" + m.id); });
    S().lancamentos.forEach((l) => { if (l.status !== "Aberto") return; const d = diasAte(l.vencimento);
      if (l.tipo === "Pagar" && d < 0) add("Crítico", "Conta vencida", `${l.descricao} — ${brl(l.valor)} venceu em ${dt(l.vencimento)}`, "lancamentos/" + l.id, "cv_" + l.id);
      else if (l.tipo === "Pagar" && d <= 7) add("Atenção", "Conta a vencer", `${l.descricao} — ${brl(l.valor)} em ${dt(l.vencimento)}`, "lancamentos/" + l.id, "cav_" + l.id); });
    S().documentos.forEach((x) => { if (!x.validade) return; const d = diasAte(x.validade);
      if (d < 0) add("Crítico", "Documento vencido", x.nome, "documentos/" + x.id, "doc_" + x.id); else if (d <= 30) add("Atenção", "Documento a vencer", `${x.nome} — vence em ${d} dias`, "documentos/" + x.id, "dov_" + x.id); });
    S().compras.forEach((c) => { if (["Aprovada", "Solicitada"].includes(c.status) && c.previsao && diasAte(c.previsao) <= 0) add("Informativo", "Recebimento previsto", `${c.codigo} — ${ref("fornecedores", c.fornecedorId)}`, "compras/" + c.id, "cpr_" + c.id);
      if (c.status === "Solicitada") add("Informativo", "Compra aguardando aprovação", `${c.codigo} — ${brl(c.itens.reduce((a, i) => a + i.qtd * i.preco, 0))}`, "compras/" + c.id, "cap_" + c.id); });
    S().tarefas.forEach((t) => { if (t.status !== "Concluída" && diasAte(t.prazo) < 0) add("Atenção", "Tarefa atrasada", `${t.titulo} — ${t.responsavel}`, "tarefas/" + t.id, "tar_" + t.id); });
    orcamentoStatus(S().config.safraAtiva).forEach((o) => { if (o.pct > 100) add("Atenção", "Orçamento excedido", `${o.categoria}: ${nf(o.pct)}% do orçado (${brl(o.realizado)} de ${brl(o.orcado)})`, "orcamento", "orc_" + o.categoria + Math.round(o.pct)); });
    S().armazens.forEach((a) => { if (a.capacidadeSc < 999999) { const pct = (Store.saldoArmazem(a.id) / a.capacidadeSc) * 100; if (pct >= 90) add("Atenção", "Armazém quase cheio", `${a.nome} — ${nf(pct)}% ocupado`, "armazens/" + a.id, "arm_" + a.id); } });
    const ord = { "Crítico": 0, "Atenção": 1, "Informativo": 2 };
    return A.sort((a, b) => ord[a.nivel] - ord[b.nivel]);
  }
  Screens.alertas = alertas;
  Screens.contarAlertas = () => { try { return alertas().filter((a) => a.nivel !== "Informativo").length; } catch (e) { return 0; } };

  /* Orçamento × realizado por categoria (usado também em Financeiro) */
  function orcamentoStatus(safraId) {
    const ev = Store.eventosCusto().filter((e) => e.safraId === safraId);
    const realCat = (cat) => ev.filter((e) => (cat === "Insumos" ? e.categoria === "Consumo de insumos" || e.categoria === "Insumos" : cat === "Combustível" ? e.categoria === "Combustível (consumo)" : e.categoria === cat)).reduce((a, e) => a + e.valor, 0);
    return S().orcamento.filter((o) => o.safraId === safraId).map((o) => { const r = realCat(o.categoria); return { id: o.id, categoria: o.categoria, orcado: o.valorPlanejado, realizado: Store.r2(r), pct: o.valorPlanejado ? (r / o.valorPlanejado) * 100 : 0 }; });
  }
  Screens.orcamentoStatus = orcamentoStatus;

  /* =======================================================================
     DASHBOARD
     ======================================================================= */
  const DF = { fazenda: "", safra: null, periodo: "safra", ini: "", fim: "", talhao: "", categoria: "" };
  function periodo() {
    const hoje = Store.today(), t = new Date(hoje + "T12:00:00");
    let ini, fim;
    if (DF.periodo === "hoje") ini = fim = hoje;
    else if (DF.periodo === "mes") { ini = iso(new Date(t.getFullYear(), t.getMonth(), 1, 12)); fim = iso(new Date(t.getFullYear(), t.getMonth() + 1, 0, 12)); }
    else if (DF.periodo === "trimestre") { const q = Math.floor(t.getMonth() / 3) * 3; ini = iso(new Date(t.getFullYear(), q, 1, 12)); fim = iso(new Date(t.getFullYear(), q + 3, 0, 12)); }
    else if (DF.periodo === "personalizado" && DF.ini && DF.fim) { ini = DF.ini; fim = DF.fim; }
    else { const s = Store.get("safras", DF.safra); ini = s ? s.inicio : hoje.slice(0, 4) + "-01-01"; fim = s ? s.fim : hoje.slice(0, 4) + "-12-31"; }
    const len = Math.round((new Date(fim) - new Date(ini)) / 864e5) + 1;
    return { ini, fim, pIni: addD(ini, -len), pFim: addD(ini, -1) };
  }
  function contexto() {
    const todos = S().talhoes;
    const ts = todos.filter((t) => (!DF.fazenda || t.fazendaId === DF.fazenda) && (!DF.talhao || t.id === DF.talhao));
    const ids = new Set(ts.map((t) => t.id));
    const areaAll = todos.reduce((a, t) => a + t.area, 0) || 1, area = ts.reduce((a, t) => a + t.area, 0);
    const filtrado = DF.fazenda || DF.talhao;
    // Peso de cada evento de custo no recorte (custos sem talhão são rateados pela área)
    const peso = (e) => e.talhaoId ? (ids.has(e.talhaoId) ? 1 : 0) : filtrado ? area / areaAll : 1;
    const ev = Store.eventosCusto().filter((e) => (!DF.safra || e.safraId === DF.safra) && (!DF.categoria || e.grupo === DF.categoria));
    const custo = (a, b) => ev.filter((e) => e.data >= a && e.data <= b).reduce((s, e) => s + e.valor * peso(e), 0);
    const ordens = (a, b) => S().ordens.filter((o) => ids.has(o.talhaoId) && (!DF.safra || o.safraId === DF.safra) && ((o.conclusao || o.data) >= a) && ((o.conclusao || o.data) <= b));
    return { ts, ids, area, ev, peso, custo, ordens };
  }
  function trend(atual, anterior, menorMelhor) {
    // Regra: não apresentar variação sem histórico suficiente
    if (!anterior) return `<span class="trend none">Sem histórico para comparar</span>`;
    const p = ((atual - anterior) / anterior) * 100;
    const bom = menorMelhor ? p <= 0 : p >= 0;
    return `<span class="trend ${Math.abs(p) < 0.5 ? "flat" : bom ? "up" : "down"}">${p >= 0 ? "▲" : "▼"} ${nf(Math.abs(p), 1)}% vs. período anterior</span>`;
  }

  Screens.dashboard = function (view) {
    if (!DF.safra) DF.safra = S().config.safraAtiva;
    const P = periodo(), X = contexto();
    const fz = S().fazendas.find((f) => f.id === DF.fazenda);
    const safra = Store.get("safras", DF.safra);
    const tsFiltro = S().talhoes.filter((t) => !DF.fazenda || t.fazendaId === DF.fazenda);

    // ---------- KPIs (todos calculados a partir dos registros) ----------
    const ordAt = X.ordens(P.ini, P.fim).filter((o) => o.status !== "Cancelada"), ordAnt = X.ordens(P.pIni, P.pFim).filter((o) => o.status !== "Cancelada");
    const concl = ordAt.filter((o) => o.status === "Concluída"), conclAnt = ordAnt.filter((o) => o.status === "Concluída");
    const custoAt = X.custo(P.ini, P.fim), custoAnt = X.custo(P.pIni, P.pFim);
    const cha = X.area ? custoAt / X.area : 0, chaAnt = X.area ? custoAnt / X.area : 0;
    const comSaldo = S().produtos.filter((p) => Store.saldoProduto(p.id).fisico > 0);
    const crit = Store.criticos();
    const kpis = [
      { ic: "grid", l: "Área cadastrada", v: nf(X.area, 1) + " ha", s: `${X.ts.length} ${X.ts.length === 1 ? "talhão" : "talhões"} no recorte`, go: "talhoes" + (DF.fazenda ? "?fazendaId=" + DF.fazenda : "") },
      { ic: "box", l: "Estoque total", v: brlK(Store.valorEstoque()), s: `${comSaldo.length} produtos · custo médio ponderado`, go: "estoque", nt: "Não varia por talhão" },
      { ic: "clipboard", l: "Ordens de aplicação", v: ordAt.length, s: `${concl.length} concluídas`, t: trend(ordAt.length, ordAnt.length, false), go: "ordens" },
      { ic: "pie", l: "Custo por hectare", v: brl(cha), s: brlK(custoAt) + " realizados no período", t: trend(cha, chaAnt, true), go: "custos" },
      { ic: "beaker", l: "Produtos em estoque", v: comSaldo.length, s: `de ${S().produtos.length} cadastrados`, go: "produtos" },
      { ic: "alert", l: "Estoque crítico", v: crit.length, s: crit.length ? crit.map((p) => p.nome).slice(0, 2).join(", ") : "Nenhum produto abaixo do mínimo", go: "estoque?f=critico", cls: crit.length ? "warn" : "" },
      { ic: "check", l: "Aplicações concluídas", v: concl.length, s: nf(concl.reduce((a, o) => a + (o.areaRealizada || 0), 0), 1) + " ha tratados", t: trend(concl.length, conclAnt.length, false), go: "ordens?status=Concluída" },
      { ic: "layers", l: "Talhões cadastrados", v: tsFiltro.filter((t) => t.status !== "Inativo").length, s: tsFiltro.filter((t) => t.status === "Em produção").length + " em produção", go: "talhoes" },
    ];

    // ---------- Gráfico 1: evolução mensal (realizado × planejado) ----------
    let mi = new Date(P.ini + "T12:00:00"), mf = new Date(P.fim + "T12:00:00");
    let nM = (mf.getFullYear() - mi.getFullYear()) * 12 + mf.getMonth() - mi.getMonth() + 1;
    if (nM < 6) { mi = new Date(mf.getFullYear(), mf.getMonth() - 5, 1, 12); nM = 6; }
    if (nM > 12) { mi = new Date(mf.getFullYear(), mf.getMonth() - 11, 1, 12); nM = 12; }
    const meses = Array.from({ length: nM }, (_, i) => new Date(mi.getFullYear(), mi.getMonth() + i, 1, 12));
    const ym = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    const realM = meses.map((m) => X.ev.filter((e) => e.data.slice(0, 7) === ym(m)).reduce((a, e) => a + e.valor * X.peso(e), 0) / 1000);
    const planM = meses.map((m) => (S().planejamento.filter((p) => X.ids.has(p.talhaoId) && (!DF.safra || p.safraId === DF.safra) && p.status !== "Cancelada" && p.dataPrevista.slice(0, 7) === ym(m)).reduce((a, p) => a + Number(p.custoPlanejado), 0)) / 1000);
    // ---------- Gráfico 2: composição ----------
    const grupos = ["Insumos", "Operações", "Máquinas", "Outros"], cores = [C.g1, C.sand, C.blue, C.terra];
    const comp = grupos.map((g, i) => ({ label: g, color: cores[i], value: X.ev.filter((e) => e.grupo === g && e.data >= P.ini && e.data <= P.fim).reduce((a, e) => a + e.valor * X.peso(e), 0) })).filter((x) => x.value > 0);
    // ---------- Gráfico 3: ordens por situação ----------
    const sts = ["Planejada", "Liberada", "Em execução", "Concluída", "Cancelada"];
    const todasOrd = X.ordens(P.ini, P.fim);
    // ---------- Gráfico 4: consumo físico por categoria (somente aplicações confirmadas) ----------
    const cons = {};
    concl.forEach((o) => o.itens.forEach((it) => { const p = Store.get("produtos", it.produtoId); const k = p.tipo + " (" + p.unidade + ")"; cons[k] = (cons[k] || 0) + (it.qtdRealizada || 0); }));
    const consItems = Object.entries(cons).sort((a, b) => b[1] - a[1]).map(([k, v], i) => ({ label: k, value: v, color: UI.PALETA[i % 6] }));

    // ---------- Bloco: alertas e movimentações ----------
    const al = alertas();
    const movs = S().movimentacoes.filter((m) => ["Entrada", "Saída", "Ajuste", "Devolução"].includes(m.tipo) && m.qtd).map((m) => ({ data: m.data, txt: (m.tipo === "Saída" ? "Baixa de estoque" : m.tipo) + " — " + ref("produtos", m.produtoId), sub: m.origem, link: "movimentacoes" }))
      .concat(S().ordens.flatMap((o) => (o.historico || []).map((h) => ({ data: h.data, txt: h.acao.split(" — ")[0].replace("Ordem", o.codigo), sub: ref("talhoes", o.talhaoId), link: "ordens/" + o.id }))))
      .sort((a, b) => b.data.localeCompare(a.data)).slice(0, 7);
    const cl = clima(0);

    const opt = (arr, v) => arr.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(l)}</option>`).join("");
    view.innerHTML = `
      <div class="page-h"><div class="page-ht"><div><h1>Visão geral</h1><p>${esc(fz ? fz.nome : "Todas as fazendas")} · ${esc(safra ? safra.nome : "Todas as safras")} · ${dt(P.ini)} a ${dt(P.fim)}</p></div>
        <div class="page-act"><span class="demo-pill">${icon("info")}Dados fictícios</span></div></div></div>
      <div class="filters card">
        <label>Fazenda<select data-df="fazenda">${opt([["", "Todas"]].concat(S().fazendas.map((f) => [f.id, f.nome])), DF.fazenda)}</select></label>
        <label>Safra<select data-df="safra">${opt([["", "Todas"]].concat(S().safras.map((f) => [f.id, f.nome])), DF.safra)}</select></label>
        <label>Período<select data-df="periodo">${opt([["hoje", "Hoje"], ["mes", "Mês atual"], ["trimestre", "Trimestre"], ["safra", "Safra"], ["personalizado", "Personalizado"]], DF.periodo)}</select></label>
        ${DF.periodo === "personalizado" ? `<label>De<input type="date" data-df="ini" value="${DF.ini || P.ini}"></label><label>Até<input type="date" data-df="fim" value="${DF.fim || P.fim}"></label>` : ""}
        <label>Talhão<select data-df="talhao">${opt([["", "Todos"]].concat(tsFiltro.map((t) => [t.id, t.nome])), DF.talhao)}</select></label>
        <label>Categoria<select data-df="categoria">${opt([["", "Todas"]].concat(grupos.map((g) => [g, g])), DF.categoria)}</select></label>
        <button class="btn ghost sm" id="dfReset">${icon("x")}Limpar</button>
      </div>

      <section class="kpi-grid">${kpis.map((k) => `<a class="kpi ${k.cls || ""}" href="#/${k.go}" title="Abrir ${esc(k.l)}">
        <div class="kpi-h"><span class="kpi-ic">${icon(k.ic)}</span><span>${esc(k.l)}</span>${icon("back", "flip go")}</div>
        <b class="kpi-v">${k.v}</b><small>${esc(k.s)}</small>${k.t || ""}</a>`).join("")}</section>

      <h2 class="sec-t">Análise financeira</h2>
      <section class="grid-2-1">
        <div class="card"><div class="card-h"><div><h3>Evolução mensal dos custos</h3><small>Realizado × planejado · R$ mil</small></div></div>
          ${realM.some(Boolean) || planM.some(Boolean) ? UI.line({ labels: meses.map((m) => MESES[m.getMonth()] + "/" + String(m.getFullYear()).slice(2)), series: [{ name: "Realizado", values: realM, color: C.g1 }, { name: "Planejado", values: planM, color: C.sand, dash: true }], fmtY: (v) => nf(v) }) : UI.emptyState("Sem custos no recorte selecionado.")}
          <p class="foot-note">Realizado = consumo confirmado de insumos + abastecimentos + despesas operacionais. Compras de insumos são aquisição (estoque) e não entram aqui.</p></div>
        <div class="card"><div class="card-h"><div><h3>Composição dos custos</h3><small>Período selecionado</small></div></div>
          ${UI.donut(comp, { center: brlK(comp.reduce((a, c) => a + c.value, 0)).replace("R$ ", ""), sub: "total", fmtV: (v) => brlK(v) })}</div>
      </section>

      <h2 class="sec-t">Gestão operacional</h2>
      <section class="grid-2">
        <div class="card"><div class="card-h"><div><h3>Ordens de aplicação por situação</h3><small>${todasOrd.length} ordens no período</small></div><a class="link" href="#/ordens">Ver ordens</a></div>
          ${todasOrd.length ? UI.bars({ labels: sts, series: [{ name: "Ordens", values: sts.map((s) => todasOrd.filter((o) => o.status === s).length), color: C.g1 }], height: 200 }) : UI.emptyState("Nenhuma ordem no período.")}</div>
        <div class="card"><div class="card-h"><div><h3>Consumo de insumos por categoria</h3><small>Somente aplicações confirmadas</small></div><a class="link" href="#/movimentacoes?tipo=Saída">Movimentações</a></div>
          ${UI.hbars(consItems, { fmtV: (v) => nf(v, 1) })}</div>
      </section>

      <h2 class="sec-t">Central de alertas e informações</h2>
      <section class="grid-4">
        <div class="card span-2"><div class="card-h"><h3>${icon("alert")}Central de alertas</h3><a class="link" href="#/decisoes">Ver todos (${al.length})</a></div>
          ${al.length ? `<ul class="alerts">${al.slice(0, 5).map((a) => `<li class="al al-${a.nivel === "Crítico" ? "bad" : a.nivel === "Atenção" ? "warn" : "info"}"><a href="#/${a.link}"><span class="al-n">${a.nivel}</span><b>${esc(a.titulo)}</b><small>${esc(a.desc)}</small></a></li>`).join("")}</ul>` : UI.emptyState("Nenhum alerta. Tudo em dia.")}</div>
        <div class="card span-2"><div class="card-h"><h3>${icon("history")}Últimas movimentações</h3><a class="link" href="#/auditoria">Auditoria</a></div>
          <ul class="mov-list">${movs.map((m) => `<li><a href="#/${m.link}"><span>${esc(m.txt)}<small>${esc(m.sub || "")}</small></span><em>${dtShort(m.data)}</em></a></li>`).join("")}</ul></div>
        <div class="card clickable span-2" id="climaCard"><div class="card-h"><h3>${icon("sun")}Clima da propriedade</h3><small class="muted">Ilustrativo</small></div>
          <div class="wx"><b class="wx-t">${cl.temp}°C</b><span>${esc(cl.cond)}<small>${esc(fz ? fz.nome : "Fazenda Modelo")} · condição atual</small></span></div>
          <div class="wx-row"><span>${icon("drop")}${cl.umid}%<small>Umidade</small></span><span>${icon("wind")}${cl.vento} km/h<small>Vento</small></span><span>${icon("rain")}${cl.chuva}%<small>Chuva</small></span></div>
          <p class="foot-note">Toque para ver a previsão dos próximos dias.</p></div>
        <div class="card span-2"><div class="card-h"><h3>${icon("dollar")}Cotação do dólar</h3><small class="muted">Exemplo fictício</small></div>
          <div class="fx"><div><b>R$ ${nf(dolar().atual, 2)}</b><small class="muted block">${(() => { const s = dolar().serie, v = ((s[s.length - 1] - s[0]) / s[0]) * 100; return (v >= 0 ? "▲ " : "▼ ") + nf(Math.abs(v), 1) + "% em 20 dias"; })()}</small></div>${UI.spark(dolar().serie)}</div>
          <p class="foot-note">Cotação comercial · última atualização ${dt(Store.today())}. O valor real virá de uma fonte de cotação integrada.</p></div>
      </section>`;

    view.querySelectorAll("[data-df]").forEach((el) => el.onchange = () => {
      DF[el.dataset.df] = el.value;
      if (el.dataset.df === "fazenda") DF.talhao = "";
      Screens.dashboard(view);
    });
    view.querySelector("#dfReset").onclick = () => { Object.assign(DF, { fazenda: "", safra: S().config.safraAtiva, periodo: "safra", ini: "", fim: "", talhao: "", categoria: "" }); Screens.dashboard(view); };
    view.querySelector("#climaCard").onclick = previsaoModal;
  };

  /* ---------------- clima e mercado (SIMULADOS) ----------------
     INTEGRAÇÃO FUTURA: substituir por API meteorológica (ex.: INMET/OpenWeather)
     e por fonte de cotações (B3/CEPEA/Banco Central). */
  function rnd(seed) { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); }
  function clima(offset) {
    const d = new Date(); d.setDate(d.getDate() + offset);
    const s = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
    const chuva = Math.round(rnd(s) * 90), temp = Math.round(24 + rnd(s + 1) * 9);
    return { data: iso(d), temp, min: temp - 7 - Math.round(rnd(s + 4) * 3), umid: Math.round(45 + rnd(s + 2) * 45), vento: Math.round(5 + rnd(s + 3) * 15), chuva, mm: chuva > 50 ? Math.round(rnd(s + 5) * 30) : 0,
      cond: chuva > 70 ? "Chuva" : chuva > 45 ? "Parcialmente nublado" : "Ensolarado", ic: chuva > 70 ? "rain" : chuva > 45 ? "cloud" : "sun" };
  }
  function dolar() { const serie = Array.from({ length: 20 }, (_, i) => 5.30 + rnd(i + 77) * 0.18); serie.push(5.42); return { atual: 5.42, serie }; }
  function previsaoModal() {
    const dias = Array.from({ length: 7 }, (_, i) => clima(i));
    modal({ title: "Previsão — próximos 7 dias", size: "md", body: `<div class="note">${icon("info")}Dados meteorológicos fictícios. A integração com serviço de previsão será feita na versão conectada.</div>
      <div class="fc">${dias.map((c, i) => `<div class="fc-d"><b>${i === 0 ? "Hoje" : ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date(c.data + "T12:00").getDay()]}</b><small>${dtShort(c.data)}</small>${icon(c.ic)}<span>${c.temp}° <em>${c.min}°</em></span><small>${icon("rain")}${c.chuva}% · ${c.mm} mm</small><small>${icon("wind")}${c.vento} km/h</small></div>`).join("")}</div>`,
      actions: [{ label: "Fechar" }] });
  }
  Screens.clima = function (view) {
    const dias = Array.from({ length: 7 }, (_, i) => clima(i)), c = dias[0];
    const mercado = [["Soja (R$/sc 60 kg)", 131.25, -0.8], ["Milho (R$/sc 60 kg)", 63.4, 1.2], ["Dólar comercial (R$)", 5.42, 0.3]];
    const janela = dias.filter((d) => d.vento < 15 && d.chuva < 50);
    view.innerHTML = App.pageHead("Clima e mercado", "Informações de apoio ao planejamento das operações e da comercialização.", `<span class="demo-pill">${icon("info")}Dados fictícios</span>`)
      + `<section class="grid-2-1"><div class="card"><div class="card-h"><h3>${icon(c.ic)}Condição atual · Fazenda Modelo</h3></div>
        <div class="wx big"><b class="wx-t">${c.temp}°C</b><span>${esc(c.cond)}<small>Mín. ${c.min}°C</small></span></div>
        <div class="wx-row"><span>${icon("drop")}${c.umid}%<small>Umidade</small></span><span>${icon("wind")}${c.vento} km/h<small>Vento</small></span><span>${icon("rain")}${c.chuva}%<small>Prob. chuva</small></span></div>
        <h4 class="sub-t">Próximos 7 dias</h4>
        <div class="fc">${dias.map((d, i) => `<div class="fc-d"><b>${i === 0 ? "Hoje" : ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date(d.data + "T12:00").getDay()]}</b><small>${dtShort(d.data)}</small>${icon(d.ic)}<span>${d.temp}° <em>${d.min}°</em></span><small>${d.chuva}% · ${d.mm} mm</small></div>`).join("")}</div>
        ${UI.bars({ labels: dias.map((d) => dtShort(d.data)), series: [{ name: "Chuva prevista (mm)", values: dias.map((d) => d.mm), color: C.blue }], height: 150, fmtY: (v) => nf(v) + " mm" })}
        </div>
        <div class="card"><div class="card-h"><h3>${icon("calendar")}Planejamento operacional</h3></div>
          <p class="muted">Dias com vento &lt; 15 km/h e chance de chuva &lt; 50% (critério administrativo de agenda; as condições técnicas de aplicação seguem a bula e o responsável técnico).</p>
          <ul class="simple">${janela.map((d) => `<li>${icon("check")}${dt(d.data)} — ${d.vento} km/h · ${d.chuva}%</li>`).join("") || "<li class='muted'>Nenhum dia no critério.</li>"}</ul>
          <h4 class="sub-t">Ordens programadas no período</h4>
          <ul class="simple">${S().ordens.filter((o) => ["Planejada", "Liberada"].includes(o.status) && diasAte(o.data) >= 0 && diasAte(o.data) <= 6).map((o) => `<li><a href="#/ordens/${o.id}">${o.codigo}</a> · ${dt(o.data)} · ${esc(ref("talhoes", o.talhaoId))}</li>`).join("") || "<li class='muted'>Nenhuma.</li>"}</ul></div></section>
      <h2 class="sec-t">Mercado</h2>
      <section class="kpi-grid three">${mercado.map(([l, v, p]) => `<div class="kpi static"><div class="kpi-h"><span class="kpi-ic">${icon(l.startsWith("Dólar") ? "dollar" : "trend")}</span><span>${esc(l)}</span></div><b class="kpi-v">R$ ${nf(v, 2)}</b><span class="trend ${p >= 0 ? "up" : "down"}">${p >= 0 ? "▲" : "▼"} ${nf(Math.abs(p), 1)}% no dia (fictício)</span></div>`).join("")}</section>
      <div class="card"><div class="card-h"><h3>Posição comercial da safra atual</h3><a class="link" href="#/contratos">Comercialização</a></div>${(() => {
        const sf = S().config.safraAtiva, cont = S().contratos.filter((x) => x.safraId === sf && x.status !== "Cancelado");
        const sc = cont.reduce((a, x) => a + x.qtdSc, 0), area = S().talhoes.filter((t) => t.safraId === sf).reduce((a, t) => a + t.area, 0), meta = (Store.get("safras", sf) || {}).metaProdutividade || 0, prev = area * meta;
        return `<div class="mini-kpis"><div class="mk"><span>Produção esperada (meta)</span><b>${nf(prev)} sc</b></div><div class="mk"><span>Já comercializado</span><b>${nf(sc)} sc</b></div><div class="mk"><span>% travado</span><b>${nf(prev ? (sc / prev) * 100 : 0, 1)}%</b></div><div class="mk"><span>Receita a preço de tela (fictício)</span><b>${brlK((prev - sc) * mercado[0][1])}</b></div></div>`; })()}
        <p class="foot-note">INTEGRAÇÃO FUTURA: cotações reais via provedor de mercado.</p></div>`;
  };

  /* =======================================================================
     CENTRAL DE DECISÕES
     ======================================================================= */
  let filtroNivel = "";
  Screens.decisoes = function (view) {
    const al = alertas();
    const cont = (n) => al.filter((a) => a.nivel === n).length;
    const lista = al.filter((a) => !filtroNivel || a.nivel === filtroNivel);
    view.innerHTML = App.pageHead("Central de Decisões", "Pendências que exigem providência, calculadas a partir dos registros de todos os módulos.",
      S().cientes.length ? `<button class="btn ghost" id="rest">${icon("history")}Restaurar ${S().cientes.length} marcados como ciente</button>` : "")
      + `<div class="seg big">${[["", "Todos", al.length], ["Crítico", "Críticos", cont("Crítico")], ["Atenção", "Atenção", cont("Atenção")], ["Informativo", "Informativos", cont("Informativo")]].map(([k, l, n]) => `<button data-n="${k}" class="${k === filtroNivel ? "on" : ""}">${l} <span>${n}</span></button>`).join("")}</div>
      ${lista.length ? `<div class="dec-list">${lista.map((a, i) => `<div class="dec al-${a.nivel === "Crítico" ? "bad" : a.nivel === "Atenção" ? "warn" : "info"}">
        <span class="al-n">${a.nivel}</span><div class="dec-b"><b>${esc(a.titulo)}</b><p>${esc(a.desc)}</p></div>
        <div class="dec-a">${a.acao ? `<button class="btn sm primary" data-acao="${i}">${esc(a.acao.label)}</button>` : ""}<a class="btn sm" href="#/${a.link}">Abrir</a><button class="btn sm ghost" data-ok="${i}" title="Marcar como ciente">${icon("check")}Ciente</button></div></div>`).join("")}</div>`
        : `<div class="state">${icon("check")}<h2>Nenhuma pendência</h2><p>Não há alertas para o filtro selecionado.</p></div>`}`;
    view.querySelectorAll("[data-n]").forEach((b) => b.onclick = () => { filtroNivel = b.dataset.n; Screens.decisoes(view); });
    view.querySelectorAll("[data-acao]").forEach((b) => b.onclick = () => lista[+b.dataset.acao].acao.fn());
    view.querySelectorAll("[data-ok]").forEach((b) => b.onclick = () => {
      const a = lista[+b.dataset.ok]; S().cientes.push(a.chave); Store.audit("Alerta marcado como ciente", "alertas", a.chave, null, { titulo: a.titulo, desc: a.desc }); Store.save();
      toast("Alerta marcado como ciente. Ele volta a aparecer se a situação mudar."); App.render(); });
    const r = view.querySelector("#rest"); if (r) r.onclick = () => { S().cientes = []; Store.save(); App.render(); };
  };

  /* =======================================================================
     ORDENS DE APLICAÇÃO
     ======================================================================= */
  const ordemState = { q: "", status: "", talhao: "", tipo: "" };
  Screens.ordens = function (view, r) {
    if (r.sub === "nova") return ordemForm(view, null, r.query);
    if (r.sub && r.sub2 === "editar") return ordemForm(view, r.sub);
    if (r.sub) return ordemDetalhe(view, r.sub);
    if (r.query.status) ordemState.status = r.query.status;
    const draw = () => {
      let rows = S().ordens.slice().sort((a, b) => b.data.localeCompare(a.data));
      const st = ordemState;
      if (st.q) rows = rows.filter((o) => (o.codigo + " " + o.responsavel + " " + o.obs).toLowerCase().includes(st.q.toLowerCase()));
      if (st.status) rows = rows.filter((o) => o.status === st.status);
      if (st.talhao) rows = rows.filter((o) => o.talhaoId === st.talhao);
      if (st.tipo) rows = rows.filter((o) => o.tipo === st.tipo);
      view.querySelector("#lista").innerHTML = `<div class="list-meta">${rows.length} ordens</div>` + table([
        { label: "Ordem", render: (o) => `<b>${esc(o.codigo)}</b><small class="muted block">${esc(o.tipo)}</small>` },
        { label: "Data", render: (o) => dt(o.data) },
        { label: "Talhão", render: (o) => esc(ref("talhoes", o.talhaoId)) },
        { label: "Produtos", render: (o) => `<span class="wrap">${esc(o.itens.map((i) => ref("produtos", i.produtoId)).join(", "))}</span>` },
        { label: "Área", num: true, render: (o) => nf(o.areaPlanejada, 1) + " ha" + (o.areaRealizada != null ? `<small class="muted block">real: ${nf(o.areaRealizada, 1)} ha</small>` : "") },
        { label: "Custo", num: true, render: (o) => o.status === "Concluída" ? brl(Store.custoOrdem(o, true)) + '<small class="muted block">realizado</small>' : brl(Store.custoOrdem(o, false)) + '<small class="muted block">planejado</small>' },
        { label: "Situação", render: (o) => badge(o.status) + (["Planejada", "Liberada", "Em execução"].includes(o.status) && o.data < Store.today() ? " " + badge("Atrasada") : "") },
      ], rows, { onRow: (o) => App.go("ordens/" + o.id), empty: S().ordens.length ? "Nenhuma ordem para os filtros." : "Nenhuma ordem emitida ainda." });
    };
    const cnt = (s) => S().ordens.filter((o) => o.status === s).length;
    view.innerHTML = App.pageHead("Ordens de aplicação", "Planejada → Liberada (reserva de estoque) → Em execução → Concluída (baixa pelo consumo real).",
      `<a class="btn" href="#/calda">${icon("flask")}Preparo de calda</a><a class="btn primary" href="#/ordens/nova">${icon("plus")}Nova ordem</a>`)
      + `<div class="mini-kpis">${["Planejada", "Liberada", "Em execução", "Concluída"].map((s) => `<button class="mk btnlike ${ordemState.status === s ? "on" : ""}" data-st="${s}"><span>${s}s</span><b>${cnt(s)}</b></button>`).join("")}</div>
      <div class="toolbar"><label class="search">${icon("search")}<input id="q" placeholder="Código, responsável…" value="${esc(ordemState.q)}"></label>
        <select id="fs"><option value="">Situação: todas</option>${["Planejada", "Liberada", "Em execução", "Concluída", "Cancelada"].map((s) => `<option ${s === ordemState.status ? "selected" : ""}>${s}</option>`).join("")}</select>
        <select id="ft"><option value="">Talhão: todos</option>${S().talhoes.map((t) => `<option value="${t.id}" ${t.id === ordemState.talhao ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select>
        <select id="fp"><option value="">Tipo: todos</option>${["Pulverização", "Adubação", "Plantio", "Outra"].map((s) => `<option ${s === ordemState.tipo ? "selected" : ""}>${s}</option>`).join("")}</select></div>
      <div class="card flush" id="lista"></div>`;
    draw();
    view.querySelector("#q").oninput = (e) => { ordemState.q = e.target.value; draw(); };
    view.querySelector("#fs").onchange = (e) => { ordemState.status = e.target.value; Screens.ordens(view, { query: {} }); };
    view.querySelector("#ft").onchange = (e) => { ordemState.talhao = e.target.value; draw(); };
    view.querySelector("#fp").onchange = (e) => { ordemState.tipo = e.target.value; draw(); };
    view.querySelectorAll("[data-st]").forEach((b) => b.onclick = () => { ordemState.status = ordemState.status === b.dataset.st ? "" : b.dataset.st; Screens.ordens(view, { query: {} }); });
  };

  function verificacoesHTML(ch) {
    if (!ch.erros.length && !ch.avisos.length) return `<div class="check ok">${icon("check")}Sem impedimentos: compatibilidade registrada, receituário e validade dos lotes verificados.</div>`;
    return ch.erros.map((e) => `<div class="check bad">${icon("x")}${esc(e)}</div>`).join("") + ch.avisos.map((e) => `<div class="check warn">${icon("alert")}${esc(e)}</div>`).join("");
  }

  function ordemDetalhe(view, id) {
    const o = Store.get("ordens", id);
    if (!o) { view.innerHTML = App.erroTela("Ordem não encontrada", ""); return; }
    const t = Store.get("talhoes", o.talhaoId) || {};
    const ch = Store.checarOrdem(o), pz = Store.prazosOrdem(o);
    const conc = o.status === "Concluída";
    const btn = [];
    if (o.status === "Planejada") btn.push(`<a class="btn" href="#/ordens/${o.id}/editar">${icon("edit")}Editar</a>`, `<button class="btn primary" data-do="liberar">${icon("lock")}Liberar e reservar estoque</button>`);
    if (o.status === "Liberada") btn.push(`<button class="btn" data-do="iniciar">${icon("play")}Iniciar execução</button>`);
    if (["Liberada", "Em execução"].includes(o.status)) btn.push(`<button class="btn primary" data-do="concluir">${icon("check")}Confirmar consumo real</button>`);
    if (o.tipo === "Pulverização" && !["Cancelada"].includes(o.status)) btn.push(`<a class="btn ghost" href="#/calda?ordem=${o.id}">${icon("flask")}Preparo de calda</a>`);
    btn.push(`<button class="btn ghost" data-do="print">${icon("print")}Imprimir</button>`);
    if (!["Concluída", "Cancelada"].includes(o.status)) btn.push(`<button class="btn ghost danger-t" data-do="cancelar">${icon("x")}Cancelar</button>`);
    if (o.status === "Planejada" && Store.can("excluir")) btn.push(`<button class="btn ghost danger-t" data-do="excluir">${icon("trash")}</button>`);

    const cp = Store.custoOrdem(o, false), cr = Store.custoOrdem(o, true);
    view.innerHTML = App.pageHead(o.codigo + " · " + o.tipo, `${badge(o.status)} &nbsp;${esc(t.nome || "")} · ${nf(t.area, 1)} ha · prevista para ${dt(o.data)}`, btn.join(""), "ordens")
      + `<section class="grid-2-1">
        <div class="card"><h3 class="card-t">Produtos, doses e lotes</h3>
          ${table([
            { label: "Produto", render: (i) => `<b>${esc(ref("produtos", i.produtoId))}</b><small class="muted block">${esc((Store.get("produtos", i.produtoId) || {}).tipo || "")}</small>` },
            { label: "Lote", render: (i) => `<a href="#/lotes/${i.loteId}">${esc(ref("lotes", i.loteId, "codigo"))}</a>` },
            { label: "Dose/ha", num: true, render: (i) => nf(i.dose, 3).replace(/,?0+$/, "") + " " + (Store.get("produtos", i.produtoId) || {}).unidade },
            { label: "Planejado", num: true, render: (i) => nf(i.qtdPlanejada, 2) },
            { label: "Realizado", num: true, render: (i) => i.qtdRealizada == null ? '<span class="muted">—</span>' : `<b>${nf(i.qtdRealizada, 2)}</b>` },
            { label: "Variação", num: true, render: (i) => i.qtdRealizada == null ? "—" : (() => { const v = ((i.qtdRealizada - i.qtdPlanejada) / i.qtdPlanejada) * 100; return `<span class="${Math.abs(v) > 5 ? "neg" : "muted"}">${v >= 0 ? "+" : ""}${nf(v, 1)}%</span>`; })() },
          ], o.itens)}
          <div class="mini-kpis tight"><div class="mk"><span>Área planejada</span><b>${nf(o.areaPlanejada, 2)} ha</b></div><div class="mk"><span>Área realizada</span><b>${o.areaRealizada != null ? nf(o.areaRealizada, 2) + " ha" : "—"}</b></div>
            <div class="mk"><span>Custo planejado</span><b>${brl(cp)}</b></div><div class="mk"><span>Custo realizado</span><b>${conc ? brl(cr) : "—"}</b></div></div>
          ${o.volumeCalda ? `<p class="foot-note">Volume de calda: ${nf(o.volumeCalda)} L/ha · total previsto ${nf(o.volumeCalda * o.areaPlanejada)} L.</p>` : ""}
        </div>
        <div class="col">
          <div class="card"><h3 class="card-t">Dados da ordem</h3><dl class="dl one">
            <div><dt>Responsável</dt><dd>${esc(o.responsavel)}</dd></div><div><dt>Máquina</dt><dd>${esc(ref("maquinas", o.maquinaId))}</dd></div>
            <div><dt>Safra</dt><dd>${esc(ref("safras", o.safraId))}</dd></div>
            <div><dt>Receituário</dt><dd>${o.receituarioId ? `<a href="#/receituarios/${o.receituarioId}">${esc(ref("receituarios", o.receituarioId, "numero"))}</a>` : '<span class="neg">Não vinculado</span>'}</dd></div>
            ${o.obs ? `<div><dt>Observações</dt><dd>${esc(o.obs)}</dd></div>` : ""}${o.motivoCancelamento ? `<div><dt>Motivo do cancelamento</dt><dd>${esc(o.motivoCancelamento)}</dd></div>` : ""}</dl></div>
          ${conc ? `<div class="card"><h3 class="card-t">${icon("shield")}Prazos de segurança</h3>
            <div class="prazo ${pz.reentradaVigente ? "warn" : "ok"}"><span>Reentrada na área</span><b>${pz.reentradaHoras} h</b><small>${pz.reentradaVigente ? "Restrita até " : "Liberada desde "}${pz.liberaEntrada.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</small></div>
            <div class="prazo ${pz.carenciaVigente ? "warn" : "ok"}"><span>Carência (colheita)</span><b>${pz.carenciaDias} dias</b><small>${pz.carenciaVigente ? "Colheita bloqueada até " : "Liberada desde "}${dt(pz.liberaColheita)}</small></div>
            <p class="foot-note">Controles independentes: maior prazo entre os produtos aplicados, conforme cadastro de cada produto.</p></div>`
          : `<div class="card"><h3 class="card-t">${icon("shield")}Verificações</h3>${verificacoesHTML(ch)}</div>`}
        </div></section>
      <div class="card"><h3 class="card-t">${icon("history")}Histórico da ordem</h3><ul class="timeline">${(o.historico || []).slice().reverse().map((h) => `<li><b>${esc(h.acao)}</b> · ${esc(h.usuario)} · <span class="muted">${dt(h.data)}</span></li>`).join("")}</ul>
        <p class="foot-note">O histórico não é sobrescrito: correções após a liberação exigem cancelamento e reemissão.</p></div>`;

    view.querySelectorAll("[data-do]").forEach((b) => b.onclick = async () => {
      const a = b.dataset.do;
      try {
        if (a === "print") return UI.imprimir();
        if (a === "liberar") {
          if (ch.erros.length) throw new Error(ch.erros.join("\n"));
          const msg = `Liberar ${o.codigo}? Serão reservados:\n` + o.itens.map((i) => `• ${ref("produtos", i.produtoId)}: ${nf(i.qtdPlanejada, 2)} (lote ${ref("lotes", i.loteId, "codigo")})`).join("\n") + (ch.avisos.length ? "\n\nAtenção:\n" + ch.avisos.map((x) => "• " + x).join("\n") : "");
          if (!(await confirmar(msg, { titulo: "Liberar ordem", ok: ch.avisos.length ? "Liberar mesmo assim" : "Liberar" }))) return;
          Store.liberarOrdem(o.id); toast("Ordem liberada. Estoque reservado.");
        }
        if (a === "iniciar") { Store.iniciarOrdem(o.id); toast("Execução iniciada."); }
        if (a === "concluir") return concluirModal(o);
        if (a === "cancelar") return cancelarModal(o);
        if (a === "excluir") { if (!(await confirmar("Excluir a ordem planejada " + o.codigo + "?", { perigo: true, ok: "Excluir" }))) return; Store.remove("ordens", o.id); toast("Ordem excluída."); return App.go("ordens"); }
        App.render();
      } catch (e) { toast(e.message, "err"); }
    });
  }

  function concluirModal(o) {
    const un = (i) => (Store.get("produtos", i.produtoId) || {}).unidade;
    modal({ title: "Confirmar consumo real — " + o.codigo, size: "md",
      body: `<div class="note">${icon("info")}A baixa definitiva do estoque acontece agora, pelas quantidades efetivamente consumidas. A reserva é encerrada e a diferença volta a ficar disponível.</div>
        <form class="form-grid" novalidate>
          <label class="field"><span>Data da aplicação <i class="req">*</i></span><input type="date" name="data" value="${o.data <= Store.today() ? o.data : Store.today()}" max="${Store.today()}"></label>
          <label class="field"><span>Área efetivamente tratada (ha) <i class="req">*</i></span><input type="number" name="area" step="any" min="0" value="${o.areaPlanejada}"><small class="help">Planejado: ${nf(o.areaPlanejada, 2)} ha</small></label>
          ${o.itens.map((i, k) => `<label class="field span-2 item-real"><span>${esc(ref("produtos", i.produtoId))} — lote ${esc(ref("lotes", i.loteId, "codigo"))}</span>
            <div class="inline"><input type="number" name="q${k}" step="any" min="0" value="${Store.r2(i.dose * o.areaPlanejada)}"><em>${un(i)}</em><small class="muted">planejado ${nf(i.qtdPlanejada, 2)} · dose ${i.dose}/ha</small></div></label>`).join("")}
        </form>`,
      onOpen: (b) => {
        const ar = b.querySelector('[name="area"]');
        b.querySelectorAll('[name^="q"]').forEach((q) => q.oninput = () => q.dataset.t = 1);
        // quantidade sugerida = dose × área realmente tratada
        ar.oninput = () => o.itens.forEach((i, k) => { const q = b.querySelector(`[name="q${k}"]`); if (!q.dataset.t) q.value = Store.r2(i.dose * Number(ar.value)); });
      },
      actions: [{ label: "Voltar" }, { label: "Confirmar e baixar estoque", cls: "primary", icon: "check", onClick: (b) => {
        const area = Number(b.querySelector('[name="area"]').value), data = b.querySelector('[name="data"]').value;
        if (!data) throw new Error("Informe a data.");
        Store.concluirOrdem(o.id, area, o.itens.map((_, k) => Number(b.querySelector(`[name="q${k}"]`).value)), data);
        toast("Consumo confirmado. Estoque baixado e caderno de campo atualizado."); App.render();
      } }] });
  }
  function cancelarModal(o) {
    modal({ title: "Cancelar " + o.codigo, size: "sm", body: `<form class="form-grid" novalidate><label class="field span-2"><span>Motivo <i class="req">*</i></span><textarea name="m" rows="3"></textarea><em class="err-msg"></em></label></form>
      ${o.status !== "Planejada" ? `<p class="muted">As reservas de estoque desta ordem serão liberadas.</p>` : ""}`,
      actions: [{ label: "Voltar" }, { label: "Cancelar ordem", cls: "danger", onClick: (b) => { Store.cancelarOrdem(o.id, b.querySelector("textarea").value.trim()); toast("Ordem cancelada."); App.render(); } }] });
  }

  /* ---------- formulário da ordem (criação/edição) ---------- */
  function ordemForm(view, id, query = {}) {
    const o = id ? Store.get("ordens", id) : null;
    if (o && o.status !== "Planejada") { view.innerHTML = App.erroTela("Edição bloqueada", "Apenas ordens planejadas podem ser editadas. Cancele e reemita para alterar uma ordem liberada."); return; }
    const d = o ? Store.clone(o) : { tipo: "Pulverização", talhaoId: query.talhao || "", safraId: S().config.safraAtiva, data: addD(Store.today(), 1), responsavel: "", maquinaId: "", areaPlanejada: "", volumeCalda: 100, receituarioId: "", obs: "", itens: [{ produtoId: "", dose: "", loteId: "" }] };
    if (!o && d.talhaoId) d.areaPlanejada = (Store.get("talhoes", d.talhaoId) || {}).area || "";
    const opts = (arr, v, blank = "Selecione…") => `<option value="">${blank}</option>` + arr.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(l)}</option>`).join("");
    view.innerHTML = App.pageHead(o ? "Editar " + o.codigo : "Nova ordem de aplicação", "As quantidades são calculadas pela dose × área. A reserva de estoque ocorre na liberação.", "", o ? "ordens/" + o.id : "ordens")
      + `<form id="of" class="card" novalidate><div class="form-grid three">
        <label class="field"><span>Tipo <i class="req">*</i></span><select name="tipo">${opts(["Pulverização", "Adubação", "Plantio", "Outra"].map((x) => [x, x]), d.tipo)}</select></label>
        <label class="field"><span>Talhão <i class="req">*</i></span><select name="talhaoId">${opts(S().talhoes.map((t) => [t.id, t.nome + " · " + nf(t.area, 1) + " ha"]), d.talhaoId)}</select><em class="err-msg"></em></label>
        <label class="field"><span>Safra <i class="req">*</i></span><select name="safraId">${opts(S().safras.map((s) => [s.id, s.nome]), d.safraId)}</select></label>
        <label class="field"><span>Data prevista <i class="req">*</i></span><input type="date" name="data" value="${d.data}"><em class="err-msg"></em></label>
        <label class="field"><span>Área planejada (ha) <i class="req">*</i></span><input type="number" step="any" min="0" name="areaPlanejada" value="${d.areaPlanejada}"><em class="err-msg"></em></label>
        <label class="field vol"><span>Volume de calda (L/ha)</span><input type="number" step="any" min="0" name="volumeCalda" value="${d.volumeCalda}"></label>
        <label class="field"><span>Responsável <i class="req">*</i></span><select name="responsavel">${opts(S().funcionarios.map((f) => [f.nome, f.nome + " · " + f.funcao]), d.responsavel)}</select><em class="err-msg"></em></label>
        <label class="field"><span>Máquina</span><select name="maquinaId">${opts(S().maquinas.map((m) => [m.id, m.nome]), d.maquinaId, "—")}</select></label>
        <label class="field"><span>Receituário agronômico</span><select name="receituarioId"></select></label>
        <label class="field span-3"><span>Observações</span><input name="obs" value="${esc(d.obs)}"></label>
      </div>
      <h3 class="card-t mt">Produtos</h3>
      <div id="itens"></div>
      <button type="button" class="btn ghost sm" id="addIt">${icon("plus")}Adicionar produto</button>
      <h3 class="card-t mt">${icon("shield")}Verificações em tempo real</h3><div id="chk"></div>
      <div class="form-foot"><a class="btn" href="#/${o ? "ordens/" + o.id : "ordens"}">Cancelar</a><button class="btn primary" type="submit">${icon("check")}${o ? "Salvar ordem" : "Emitir ordem (planejada)"}</button></div></form>`;
    const f = view.querySelector("#of");
    const val = (n) => f.querySelector(`[name="${n}"]`).value;
    const recSel = () => { const t = val("talhaoId"); f.querySelector('[name="receituarioId"]').innerHTML = opts(S().receituarios.filter((r) => !t || r.talhaoId === t).map((r) => [r.id, r.numero + " · " + r.produtos + (diasAte(r.validade) < 0 ? " (vencido)" : "")]), d.receituarioId, "— sem receituário —"); };
    function itensHTML() {
      const area = Number(val("areaPlanejada")) || 0;
      f.querySelector("#itens").innerHTML = `<div class="items-h"><span>Produto</span><span>Dose / ha</span><span>Lote (disponível)</span><span class="num">Quantidade</span><span></span></div>` + d.itens.map((it, k) => {
        const p = Store.get("produtos", it.produtoId);
        const lotes = S().lotes.filter((l) => l.produtoId === it.produtoId);
        const qtd = Store.r2(Number(it.dose || 0) * area);
        const lt = it.loteId ? Store.saldoLote(it.loteId) : null;
        const falta = lt && qtd > lt.disponivel + (o && o.itens[k] ? 0 : 0);
        return `<div class="item-row" data-k="${k}">
          <select data-it="produtoId" aria-label="Produto">${opts(S().produtos.filter((x) => x.tipo !== "Combustível").map((x) => [x.id, x.nome + " (" + x.tipo + ")"]), it.produtoId)}</select>
          <div class="inline"><input data-it="dose" type="number" step="any" min="0" value="${it.dose}" aria-label="Dose"><em>${p ? p.unidade + "/ha" : ""}</em></div>
          <select data-it="loteId" aria-label="Lote">${opts(lotes.map((l) => { const s = Store.saldoLote(l.id); return [l.id, `${l.codigo} · ${nf(s.disponivel, 1)} ${p.unidade} · val. ${dt(l.validade)}${diasAte(l.validade) < 0 ? " · VENCIDO" : ""}`]; }), it.loteId, p ? "Selecione o lote" : "—")}</select>
          <span class="num ${falta ? "neg" : ""}"><b>${nf(qtd, 2)}</b> ${p ? p.unidade : ""}${falta ? `<small class="block">saldo insuficiente</small>` : ""}</span>
          <button type="button" class="icon-btn" data-rm="${k}" aria-label="Remover" ${d.itens.length === 1 ? "disabled" : ""}>${icon("trash")}</button></div>`;
      }).join("");
      f.querySelectorAll("[data-it]").forEach((el) => el.onchange = el.oninput = (e) => {
        const k = +el.closest(".item-row").dataset.k; d.itens[k][el.dataset.it] = el.value;
        if (el.dataset.it === "produtoId") { d.itens[k].loteId = (S().lotes.filter((l) => l.produtoId === el.value && diasAte(l.validade) >= 0).sort((a, b) => a.validade.localeCompare(b.validade))[0] || {}).id || ""; }
        if (e.type === "change" || el.dataset.it !== "dose") { itensHTML(); } else { const area = Number(val("areaPlanejada")) || 0; el.closest(".item-row").querySelector(".num b").textContent = nf(Number(el.value) * area, 2); }
        checks();
      });
      f.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => { d.itens.splice(+b.dataset.rm, 1); itensHTML(); checks(); });
    }
    function checks() {
      const ok = d.itens.filter((i) => i.produtoId);
      if (!ok.length) { f.querySelector("#chk").innerHTML = '<p class="muted">Adicione produtos para verificar compatibilidade, receituário e lotes.</p>'; return; }
      const fake = { itens: ok, receituarioId: val("receituarioId"), data: val("data") };
      f.querySelector("#chk").innerHTML = verificacoesHTML(Store.checarOrdem(fake));
    }
    f.querySelector('[name="talhaoId"]').onchange = (e) => { const t = Store.get("talhoes", e.target.value); if (t) f.querySelector('[name="areaPlanejada"]').value = t.area; recSel(); itensHTML(); checks(); };
    f.querySelector('[name="areaPlanejada"]').oninput = itensHTML;
    f.querySelector('[name="receituarioId"]').onchange = (e) => { d.receituarioId = e.target.value; checks(); };
    f.querySelector('[name="data"]').onchange = checks;
    f.querySelector('[name="tipo"]').onchange = (e) => f.querySelector(".vol").style.display = e.target.value === "Pulverização" ? "" : "none";
    f.querySelector("#addIt").onclick = () => { d.itens.push({ produtoId: "", dose: "", loteId: "" }); itensHTML(); };
    recSel(); itensHTML(); checks();
    f.onsubmit = (e) => {
      e.preventDefault();
      try {
        f.querySelectorAll(".field").forEach((x) => x.classList.remove("invalid"));
        const req = ["talhaoId", "data", "areaPlanejada", "responsavel"]; let bad = false;
        req.forEach((n) => { if (!val(n)) { bad = true; const l = f.querySelector(`[name="${n}"]`).closest(".field"); l.classList.add("invalid"); l.querySelector(".err-msg").textContent = "Obrigatório"; } });
        const t = Store.get("talhoes", val("talhaoId"));
        if (t && Number(val("areaPlanejada")) > t.area) { bad = true; const l = f.querySelector('[name="areaPlanejada"]').closest(".field"); l.classList.add("invalid"); l.querySelector(".err-msg").textContent = "Maior que a área do talhão (" + nf(t.area, 1) + " ha)"; }
        if (bad) throw new Error("Revise os campos destacados.");
        const itens = d.itens.filter((i) => i.produtoId);
        if (!itens.length) throw new Error("Inclua ao menos um produto.");
        itens.forEach((i) => { if (!(Number(i.dose) > 0)) throw new Error("Informe a dose de " + ref("produtos", i.produtoId) + "."); if (!i.loteId) throw new Error("Selecione o lote de " + ref("produtos", i.produtoId) + " (rastreabilidade)."); });
        const ids = itens.map((i) => i.produtoId); if (new Set(ids).size !== ids.length) throw new Error("Produto repetido na ordem.");
        const dados = { tipo: val("tipo"), talhaoId: val("talhaoId"), safraId: val("safraId"), data: val("data"), responsavel: val("responsavel"), maquinaId: val("maquinaId"), areaPlanejada: Number(val("areaPlanejada")), volumeCalda: val("tipo") === "Pulverização" ? Number(val("volumeCalda")) : 0, receituarioId: val("receituarioId"), obs: val("obs"),
          itens: itens.map((i) => ({ produtoId: i.produtoId, dose: Number(i.dose), loteId: i.loteId })) };
        const saved = Store.salvarOrdem(dados, o && o.id);
        toast(o ? "Ordem atualizada." : "Ordem " + saved.codigo + " emitida como planejada.");
        App.go("ordens/" + saved.id);
      } catch (err) { toast(err.message, "err"); }
    };
  }

  /* =======================================================================
     PREPARO DE CALDA — assistente orientativo
     ======================================================================= */
  const ORDEM_FORM = [
    { g: "Condicionadores de água / redutores de pH", test: (p) => p.tipo === "Adjuvante" && /condicion|redutor|ph/i.test(p.nome + p.ingrediente) },
    { g: "Pós e grânulos dispersíveis (WP, WG)", test: (p) => ["WP", "WG"].includes(p.formulacao) },
    { g: "Suspensões (SC, SE, CS)", test: (p) => ["SC", "SE", "CS"].includes(p.formulacao) },
    { g: "Emulsões e dispersões em óleo (EC, EW, OD)", test: (p) => ["EC", "EW", "OD"].includes(p.formulacao) && p.tipo !== "Adjuvante" },
    { g: "Formulações solúveis (SL, SP, SG)", test: (p) => ["SL", "SP", "SG"].includes(p.formulacao) && p.tipo !== "Adjuvante" },
    { g: "Adjuvantes (óleos, espalhantes)", test: (p) => p.tipo === "Adjuvante" },
  ];
  const calda = { ordem: "", tanque: 3000, volume: 100, itens: [] };
  Screens.calda = function (view, r) {
    if (r.query.ordem && r.query.ordem !== calda.ordem) { const o = Store.get("ordens", r.query.ordem); if (o) { calda.ordem = o.id; calda.volume = o.volumeCalda || 100; calda.itens = o.itens.map((i) => ({ produtoId: i.produtoId, dose: i.dose })); } }
    const ords = S().ordens.filter((o) => o.tipo === "Pulverização" && ["Planejada", "Liberada", "Em execução"].includes(o.status));
    view.innerHTML = App.pageHead("Preparo de calda", "Assistente com sequência orientativa de adição e quantidades por tanque.", "")
      + `<div class="note warn">${icon("alert")}<span><b>Sequência orientativa.</b> A ordem sugerida segue o tipo de formulação e não substitui as bulas, as recomendações do fabricante nem a orientação do responsável técnico, que prevalecem sempre.</span></div>
      <section class="grid-1-2"><div class="card"><h3 class="card-t">Parâmetros</h3><form class="form-grid one" novalidate>
        <label class="field"><span>Ordem de aplicação</span><select id="cOrd"><option value="">— produtos avulsos —</option>${ords.map((o) => `<option value="${o.id}" ${o.id === calda.ordem ? "selected" : ""}>${o.codigo} · ${esc(ref("talhoes", o.talhaoId))} · ${dt(o.data)}</option>`).join("")}</select></label>
        <label class="field"><span>Capacidade do tanque (L)</span><input id="cTq" type="number" min="1" step="any" value="${calda.tanque}"></label>
        <label class="field"><span>Volume de calda (L/ha)</span><input id="cVol" type="number" min="1" step="any" value="${calda.volume}"></label>
        <div class="field"><span>Produtos</span><div id="cIt"></div><button type="button" class="btn ghost sm" id="cAdd">${icon("plus")}Adicionar produto</button></div>
      </form></div><div id="cOut"></div></section>`;
    const out = () => {
      const tq = Number(view.querySelector("#cTq").value), vol = Number(view.querySelector("#cVol").value);
      calda.tanque = tq; calda.volume = vol;
      const o = Store.get("ordens", calda.ordem);
      const itens = calda.itens.filter((i) => i.produtoId && Number(i.dose) > 0);
      const el = view.querySelector("#cOut");
      if (!itens.length || !(tq > 0) || !(vol > 0)) { el.innerHTML = `<div class="card">${UI.emptyState("Selecione uma ordem ou informe produtos e doses para montar a sequência.")}</div>`; return; }
      const haTq = tq / vol, area = o ? o.areaPlanejada : null, nTq = area ? Math.ceil(area / haTq) : null;
      const usados = new Set();
      const etapas = ORDEM_FORM.map((g) => ({ g: g.g, ps: itens.filter((i) => { const p = Store.get("produtos", i.produtoId); if (usados.has(i.produtoId) || !g.test(p)) return false; usados.add(i.produtoId); return true; }) })).filter((e) => e.ps.length);
      const resto = itens.filter((i) => !usados.has(i.produtoId)); if (resto.length) etapas.push({ g: "Outros (consultar bula)", ps: resto });
      const pares = []; for (let a = 0; a < itens.length; a++) for (let b = a + 1; b < itens.length; b++) pares.push([itens[a].produtoId, itens[b].produtoId, Store.compat(itens[a].produtoId, itens[b].produtoId)]);
      const bloqueio = pares.some((p) => p[2].status === "Incompatível");
      el.innerHTML = `<div class="card"><div class="card-h"><h3>Resumo por tanque</h3>${o ? `<a class="link" href="#/ordens/${o.id}">${o.codigo}</a>` : ""}</div>
        <div class="mini-kpis tight"><div class="mk"><span>Área por tanque</span><b>${nf(haTq, 2)} ha</b></div><div class="mk"><span>Nº de tanques</span><b>${nTq ? nTq + " (" + nf(area, 1) + " ha)" : "—"}</b></div><div class="mk"><span>Calda total</span><b>${area ? nf(area * vol) + " L" : "—"}</b></div></div>
        ${bloqueio ? `<div class="check bad">${icon("x")}Há combinação registrada como incompatível. Não prepare esta calda sem revisão do responsável técnico.</div>` : ""}
        <ol class="steps"><li><b>Água</b><span>Abasteça 50% a 70% do tanque com água limpa e ligue a agitação.</span></li>
        ${etapas.map((e) => `<li><b>${esc(e.g)}</b>${e.ps.map((i) => { const p = Store.get("produtos", i.produtoId); return `<span class="step-p"><span>${esc(p.nome)} <small class="muted">${p.formulacao}</small></span><em>${nf(i.dose * haTq, 2)} ${p.unidade} por tanque</em></span>`; }).join("")}<small class="muted">Adicione um produto por vez, com agitação, aguardando a homogeneização.</small></li>`).join("")}
        <li><b>Completar</b><span>Complete o volume com água mantendo a agitação até o fim da aplicação.</span></li></ol></div>
        <div class="card"><h3 class="card-t">${icon("link")}Compatibilidade registrada</h3>${pares.length ? pares.map(([a, b, c]) => `<div class="check ${c.status === "Compatível" ? "ok" : c.status === "Incompatível" ? "bad" : c.status === "Condicionada" ? "warn" : "mute"}">${badge(c.status)} ${esc(ref("produtos", a))} + ${esc(ref("produtos", b))}${c.condicao ? " — " + esc(c.condicao) : ""}${c.status === "Não avaliado" ? " — ausência de informação não significa compatibilidade" : ""}</div>`).join("") : '<p class="muted">Apenas um produto.</p>'}
        <p class="foot-note">Teste físico de calda (garrafa) ajuda a observar separação de fases, mas não garante eficácia nem segurança agronômica. <a href="#/compatibilidade">Registrar teste</a></p></div>`;
    };
    const drawIt = () => {
      view.querySelector("#cIt").innerHTML = calda.itens.map((i, k) => { const p = Store.get("produtos", i.produtoId);
        return `<div class="item-row compact" data-k="${k}"><select data-c="produtoId"><option value="">Produto…</option>${S().produtos.filter((x) => !["Fertilizante", "Semente", "Combustível"].includes(x.tipo)).map((x) => `<option value="${x.id}" ${x.id === i.produtoId ? "selected" : ""}>${esc(x.nome)} (${x.formulacao})</option>`).join("")}</select>
          <div class="inline"><input data-c="dose" type="number" step="any" min="0" value="${i.dose}" placeholder="dose"><em>${p ? p.unidade + "/ha" : ""}</em></div><button type="button" class="icon-btn" data-rm="${k}">${icon("trash")}</button></div>`; }).join("") || '<p class="muted">Nenhum produto.</p>';
      view.querySelectorAll("[data-c]").forEach((el) => el.oninput = el.onchange = (e) => { calda.itens[+el.closest(".item-row").dataset.k][el.dataset.c] = el.value; if (e.type === "change" && el.dataset.c === "produtoId") drawIt(); out(); });
      view.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => { calda.itens.splice(+b.dataset.rm, 1); drawIt(); out(); });
    };
    view.querySelector("#cOrd").onchange = (e) => { const o = Store.get("ordens", e.target.value); calda.ordem = e.target.value; if (o) { calda.itens = o.itens.map((i) => ({ produtoId: i.produtoId, dose: i.dose })); view.querySelector("#cVol").value = o.volumeCalda || 100; } drawIt(); out(); };
    view.querySelector("#cTq").oninput = out; view.querySelector("#cVol").oninput = out;
    view.querySelector("#cAdd").onclick = () => { calda.itens.push({ produtoId: "", dose: "" }); calda.ordem = ""; view.querySelector("#cOrd").value = ""; drawIt(); };
    drawIt(); out();
  };

  /* =======================================================================
     COMPATIBILIDADE DE CALDA
     ======================================================================= */
  let compatTab = "matriz";
  Screens.compatibilidade = function (view) {
    const ps = S().produtos.filter((p) => [...Store.DEFENSIVOS, "Adjuvante"].includes(p.tipo));
    const tone = { "Compatível": "ok", "Incompatível": "bad", "Condicionada": "warn", "Não avaliado": "mute" };
    view.innerHTML = App.pageHead("Compatibilidade de calda", "Quatro estados: compatível, incompatível, condicionada e não avaliado. Ausência de informação nunca é tratada como compatibilidade.",
      compatTab === "testes" ? `<button class="btn primary" id="nt">${icon("plus")}Registrar teste físico</button>` : "")
      + `<div class="seg"><button data-t="matriz" class="${compatTab === "matriz" ? "on" : ""}">Matriz</button><button data-t="lista" class="${compatTab === "lista" ? "on" : ""}">Registros</button><button data-t="testes" class="${compatTab === "testes" ? "on" : ""}">Testes físicos</button></div>
      <div id="cc"></div>`;
    const cc = view.querySelector("#cc");
    if (compatTab === "matriz") {
      cc.innerHTML = `<div class="card"><div class="legend">${Object.keys(tone).map((k) => `<span>${badge(k)}</span>`).join("")}</div>
        <div class="table-wrap"><table class="matrix"><thead><tr><th></th>${ps.map((p) => `<th><span class="vt">${esc(p.nome)}</span></th>`).join("")}</tr></thead>
        <tbody>${ps.map((a, i) => `<tr><th>${esc(a.nome)}</th>${ps.map((b, j) => j <= i ? `<td class="mx-off"></td>` : (() => { const c = Store.compat(a.id, b.id); return `<td class="mx mx-${tone[c.status]}" data-a="${a.id}" data-b="${b.id}" title="${esc(a.nome + " + " + b.nome + ": " + c.status)}">${c.status === "Compatível" ? "✓" : c.status === "Incompatível" ? "✕" : c.status === "Condicionada" ? "!" : "?"}</td>`; })()).join("")}</tr>`).join("")}</tbody></table></div>
        <p class="foot-note">Clique em uma célula para registrar ou revisar a informação. Toda alteração exige fonte e fica na auditoria.</p></div>`;
      cc.querySelectorAll("[data-a]").forEach((td) => td.onclick = () => editarCompat(td.dataset.a, td.dataset.b));
    } else if (compatTab === "lista") {
      cc.innerHTML = `<div class="card flush">${table([
        { label: "Produtos", render: (c) => `<b>${esc(ref("produtos", c.a))}</b> + <b>${esc(ref("produtos", c.b))}</b>` }, { label: "Situação", render: (c) => badge(c.status) },
        { label: "Fonte", k: "fonte" }, { label: "Condição", render: (c) => `<span class="wrap">${esc(c.condicao || "—")}</span>` }], S().compatibilidade, { onRow: (c) => editarCompat(c.a, c.b), empty: "Nenhuma informação registrada." })}</div>`;
    } else {
      cc.innerHTML = `<div class="note">${icon("info")}O teste físico de calda registra apenas o comportamento visual da mistura. Ele não é garantia de eficácia nem de segurança agronômica.</div><div class="card flush">${table([
        { label: "Data", render: (t) => dt(t.data) }, { label: "Produtos", k: "produtos" }, { label: "Resultado observado", render: (t) => `<span class="wrap">${esc(t.resultado)}</span>` }, { label: "Responsável", k: "responsavel" }], S().testesCalda, { empty: "Nenhum teste registrado." })}</div>`;
      view.querySelector("#nt").onclick = () => modal({ title: "Registrar teste físico de calda", size: "md",
        body: UI.formHTML(testeFields, {}), actions: [{ label: "Cancelar" }, { label: "Registrar", cls: "primary", onClick: (b) => { const d = UI.readForm(b, testeFields); d.obs = "Teste físico — não garante eficácia nem segurança agronômica."; Store.create("testesCalda", d); toast("Teste registrado."); App.render(); } }] });
    }
    view.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { compatTab = b.dataset.t; Screens.compatibilidade(view); });
  };
  const testeFields = [{ k: "data", label: "Data", type: "date", required: true, def: () => Store.today() }, { k: "responsavel", label: "Responsável", type: "select", options: () => S().funcionarios.map((f) => f.nome), required: true },
    { k: "produtos", label: "Produtos testados", required: true, span: 2 }, { k: "resultado", label: "Resultado observado", type: "textarea", required: true, span: 2 }];
  function editarCompat(a, b) {
    const atual = S().compatibilidade.find((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a));
    const fields = [
      { k: "status", label: "Situação", type: "select", options: ["Compatível", "Incompatível", "Condicionada", "Não avaliado"], required: true },
      { k: "fonte", label: "Fonte da informação", span: 2, help: "Bula, informação do fabricante, teste interno… Obrigatória exceto para 'Não avaliado'.", validate: (v, o) => o.status !== "Não avaliado" && !v ? "Informe a fonte" : "" },
      { k: "condicao", label: "Condição / observação", type: "textarea", span: 2, validate: (v, o) => o.status === "Condicionada" && !v ? "Descreva a condição" : "" },
    ];
    modal({ title: ref("produtos", a) + " + " + ref("produtos", b), size: "md", body: UI.formHTML(fields, atual || { status: "Não avaliado" }),
      actions: [{ label: "Cancelar" }, { label: "Salvar", cls: "primary", onClick: (bd) => {
        const d = UI.readForm(bd, fields);
        if (d.status === "Não avaliado") { if (atual) { S().compatibilidade = S().compatibilidade.filter((c) => c !== atual); Store.audit("Exclusão", "compatibilidade", atual.id, atual, null); Store.save(); } }
        else if (atual) Store.update("compatibilidade", atual.id, d); else Store.create("compatibilidade", Object.assign({ a, b }, d));
        toast("Compatibilidade registrada."); App.render(); } }] });
  }

  /* =======================================================================
     CALENDÁRIO AGRÍCOLA
     ======================================================================= */
  const cal = { ref: null, tipos: { ordens: true, planejamento: true, manutencoes: true, financeiro: true, tarefas: true, outros: true } };
  Screens.calendario = function (view) {
    const hoje = new Date(Store.today() + "T12:00:00");
    if (!cal.ref) cal.ref = new Date(hoje.getFullYear(), hoje.getMonth(), 1, 12);
    const y = cal.ref.getFullYear(), m = cal.ref.getMonth();
    const ev = [];
    if (cal.tipos.ordens) S().ordens.filter((o) => o.status !== "Cancelada").forEach((o) => ev.push({ d: o.conclusao || o.data, t: o.codigo + " · " + ref("talhoes", o.talhaoId), c: "ord", l: "ordens/" + o.id }));
    if (cal.tipos.planejamento) S().planejamento.filter((p) => p.status === "Planejada").forEach((p) => ev.push({ d: p.dataPrevista, t: p.atividade + " · " + ref("talhoes", p.talhaoId), c: "pla", l: "planejamento/" + p.id }));
    if (cal.tipos.manutencoes) S().manutencoes.filter((x) => x.status !== "Cancelada").forEach((x) => ev.push({ d: x.data, t: ref("maquinas", x.maquinaId) + ": " + x.descricao, c: "man", l: "manutencoes/" + x.id }));
    if (cal.tipos.financeiro) S().lancamentos.filter((x) => x.status === "Aberto").forEach((x) => ev.push({ d: x.vencimento, t: (x.tipo === "Pagar" ? "Pagar: " : "Receber: ") + x.descricao, c: "fin", l: "lancamentos/" + x.id }));
    if (cal.tipos.tarefas) S().tarefas.filter((x) => x.status !== "Concluída").forEach((x) => ev.push({ d: x.prazo, t: x.titulo, c: "tar", l: "tarefas/" + x.id }));
    if (cal.tipos.outros) { S().contratos.filter((x) => x.status === "Contratado").forEach((x) => ev.push({ d: x.entrega, t: "Entrega " + x.codigo, c: "out", l: "contratos/" + x.id })); S().compras.filter((x) => ["Solicitada", "Aprovada"].includes(x.status)).forEach((x) => ev.push({ d: x.previsao, t: "Receber " + x.codigo, c: "out", l: "compras/" + x.id })); }
    const first = new Date(y, m, 1, 12), start = new Date(first); start.setDate(1 - first.getDay());
    const dias = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
    const nomes = { ordens: "Ordens", planejamento: "Planejamento", manutencoes: "Manutenção", financeiro: "Financeiro", tarefas: "Tarefas", outros: "Compras e entregas" };
    const cls = { ordens: "ord", planejamento: "pla", manutencoes: "man", financeiro: "fin", tarefas: "tar", outros: "out" };
    const doMes = ev.filter((e) => e.d && e.d.slice(0, 7) === `${y}-${String(m + 1).padStart(2, "0")}`).sort((a, b) => a.d.localeCompare(b.d));
    view.innerHTML = App.pageHead("Calendário agrícola", "Operações, manutenções, vencimentos e prazos em uma só agenda.", `<a class="btn primary" href="#/ordens/nova">${icon("plus")}Nova ordem</a>`)
      + `<div class="card"><div class="cal-h"><button class="icon-btn" id="prev" aria-label="Mês anterior">${icon("back")}</button><h3>${["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"][m]} de ${y}</h3><button class="icon-btn" id="next" aria-label="Próximo mês">${icon("back", "flip")}</button><button class="btn sm ghost" id="hoje">Hoje</button>
        <div class="cal-f">${Object.keys(nomes).map((k) => `<label class="chk ev-${cls[k]}"><input type="checkbox" data-tp="${k}" ${cal.tipos[k] ? "checked" : ""}><i></i>${nomes[k]}</label>`).join("")}</div></div>
        <div class="cal-grid">${["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => `<div class="cal-wd">${d}</div>`).join("")}
        ${dias.map((d) => { const k = iso(d); const es = ev.filter((e) => e.d === k); return `<div class="cal-d ${d.getMonth() !== m ? "out" : ""} ${k === Store.today() ? "today" : ""}"><span class="cal-n">${d.getDate()}</span>${es.slice(0, 3).map((e) => `<a href="#/${e.l}" class="ev ev-${e.c}" title="${esc(e.t)}">${esc(e.t)}</a>`).join("")}${es.length > 3 ? `<small class="muted">+${es.length - 3}</small>` : ""}</div>`; }).join("")}</div></div>
      <div class="card only-m-block"><h3 class="card-t">Agenda do mês</h3>${doMes.length ? `<ul class="mov-list">${doMes.map((e) => `<li><a href="#/${e.l}"><span><i class="dot ev-${e.c}"></i>${esc(e.t)}</span><em>${dtShort(e.d)}</em></a></li>`).join("")}</ul>` : UI.emptyState("Sem eventos neste mês.")}</div>`;
    view.querySelector("#prev").onclick = () => { cal.ref = new Date(y, m - 1, 1, 12); Screens.calendario(view); };
    view.querySelector("#next").onclick = () => { cal.ref = new Date(y, m + 1, 1, 12); Screens.calendario(view); };
    view.querySelector("#hoje").onclick = () => { cal.ref = null; Screens.calendario(view); };
    view.querySelectorAll("[data-tp]").forEach((c) => c.onchange = () => { cal.tipos[c.dataset.tp] = c.checked; Screens.calendario(view); });
  };
})();
