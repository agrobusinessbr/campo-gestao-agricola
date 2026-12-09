/* =========================================================================
   ui.js — Componentes de interface reutilizáveis
   (ícones, formatação, modais, toasts, formulários, tabelas e gráficos SVG)
   ========================================================================= */
(function () {
  /* ---------------- formatação ---------------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (n, dec = 0) => (Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const brl = (n, dec = 2) => "R$ " + nf(n, dec);
  const brlK = (n) => Math.abs(n) >= 1e6 ? "R$ " + nf(n / 1e6, 2) + " mi" : Math.abs(n) >= 1e4 ? "R$ " + nf(n / 1e3, 1) + " mil" : brl(n);
  const dt = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return `${d}/${m}/${y}`; };
  const dtShort = (s) => { if (!s) return "—"; const [, m, d] = String(s).slice(0, 10).split("-"); return `${d}/${m}`; };
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const diasAte = (s) => Math.round((new Date(s + "T12:00:00") - new Date(new Date().toISOString().slice(0, 10) + "T12:00:00")) / 864e5);

  /* ---------------- ícones lineares (24×24, stroke) ---------------- */
  const P = {
    dashboard: "M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z",
    alert: "M12 3 2 20h20L12 3zM12 10v4M12 17h.01",
    cloud: "M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18z",
    farm: "M3 21V10l9-6 9 6v11M9 21v-6h6v6",
    grid: "M4 4h16v16H4zM4 12h16M12 4v16",
    sprout: "M12 21v-9M12 12c0-4 3-7 8-7 0 5-3 7-8 7zM12 14c0-3-2-5-7-5 0 4 2 5 7 5z",
    calendar: "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5",
    clipboard: "M9 4h6v3H9zM7 5H5v16h14V5h-2M8 12h8M8 16h5",
    flask: "M9 3h6M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4A1.5 1.5 0 0 0 20 19l-6-10V3M7 14h10",
    link: "M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1",
    book: "M4 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4zM20 4h-5a1 1 0 0 0-1 1",
    box: "M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7M12 11v10",
    layers: "M12 3 2 8l10 5 10-5-10-5zM2 13l10 5 10-5M2 17.5l10 5 10-5",
    swap: "M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7",
    cart: "M3 4h2l2.4 11h10.2L20 7H6.2M9 20h.01M17 20h.01",
    truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01",
    beaker: "M6 3h12M8 3v6l-3 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-3-9V3",
    leaf: "M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7",
    receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3",
    history: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2",
    tractor: "M5 17a3 3 0 1 0 0-.01M17 17.5a2.5 2.5 0 1 0 0-.01M4 14V7h6l2 5h6v5h-2M10 7V4",
    tool: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z",
    fuel: "M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3",
    users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7M22 21v-1a6 6 0 0 0-4-5.6",
    check: "M4 12l5 5L20 6",
    checkSq: "M4 4h16v16H4zM8 12l3 3 5-6",
    money: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9v.01M18 15v.01",
    arrows: "M7 7h10l-3-3M17 17H7l3 3",
    chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    pie: "M12 3a9 9 0 1 0 9 9h-9z M14 2.5V10h7.5A8 8 0 0 0 14 2.5z",
    target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01",
    trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
    harvest: "M12 2v20M12 6c-2 0-4 1-4 3 2 0 4-1 4-3zm0 0c2 0 4 1 4 3-2 0-4-1-4-3zM12 11c-2 0-4 1-4 3 2 0 4-1 4-3zm0 0c2 0 4 1 4 3-2 0-4-1-4-3z",
    silo: "M6 21V8a6 6 0 0 1 12 0v13M4 21h16M6 12h12M6 16h12",
    handshake: "M2 12l4-4 4 2 3-2 4 1 5 3M2 12l5 5 2-1 2 2 2-1 2 1 3-3 4-3",
    map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14",
    sat: "M5 19l4-4M8 8l8 8M13 3l8 8-3 3-8-8zM3 13l8 8-2 2-8-8z",
    spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
    bot: "M5 9h14v10H5zM12 5v4M9 13h.01M15 13h.01M9 16h6M12 3a1 1 0 1 0 0 2",
    file: "M6 3h8l5 5v13H6zM14 3v5h5",
    report: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h4",
    shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z",
    gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
    plus: "M12 5v14M5 12h14",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5",
    x: "M6 6l12 12M18 6 6 18",
    edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
    back: "M15 18l-6-6 6-6",
    menu: "M4 6h16M4 12h16M4 18h16",
    download: "M12 4v12M7 11l5 5 5-5M5 20h14",
    filter: "M4 5h16l-6 8v6l-4-2v-4z",
    info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01",
    dollar: "M12 3v18M17 7a4 4 0 0 0-4-2h-2a3 3 0 0 0 0 6h2a3 3 0 0 1 0 6h-2a4 4 0 0 1-4-2",
    drop: "M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z",
    wind: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8",
    rain: "M7 15h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 6.5 4.25 4.25 0 0 0 7 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3",
    sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
    play: "M7 4l13 8-13 8z",
    lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
    print: "M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z",
    send: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
    upload: "M12 20V8M7 13l5-5 5 5M5 4h14",
  };
  const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || P.info}"/></svg>`;

  /* ---------------- status badges ---------------- */
  const TONS = {
    ok: ["Concluída", "Concluído", "Pago", "Recebido", "Recebida", "Ativo", "Ativa", "Operando", "Compatível", "Disponível", "Entregue", "Em produção", "Encerrada", "Entrada", "Devolução", "Vigente"],
    warn: ["Planejada", "Agendada", "Aberto", "Solicitada", "A fazer", "Condicionada", "Reserva", "Média", "Pousio", "Em revisão", "Atenção", "Ajuste", "Vence em breve"],
    info: ["Liberada", "Em execução", "Em andamento", "Aprovada", "Contratado", "Ordem gerada", "Liberação de reserva", "Informativo", "Baixa"],
    bad: ["Cancelada", "Incompatível", "Em manutenção", "Atrasada", "Atrasado", "Vencido", "Vencida", "Alta", "Crítico", "Saída", "Inativo"],
    mute: ["Não avaliado", "Arquivado"],
  };
  const tom = (s) => Object.keys(TONS).find((k) => TONS[k].includes(s)) || "mute";
  const badge = (s, t) => `<span class="badge b-${t || tom(s)}">${esc(s)}</span>`;

  /* ---------------- toasts ---------------- */
  function toast(msg, type = "ok") {
    const box = document.getElementById("toasts");
    const el = document.createElement("div");
    el.className = "toast t-" + type;
    el.innerHTML = icon(type === "ok" ? "check" : type === "err" ? "alert" : "info") + `<span>${esc(msg).replace(/\n/g, "<br>")}</span>`;
    box.appendChild(el);
    setTimeout(() => el.classList.add("out"), type === "err" ? 6000 : 3200);
    setTimeout(() => el.remove(), type === "err" ? 6500 : 3700);
  }

  /* ---------------- modal ---------------- */
  function modal({ title, body, actions = [], size = "", onOpen }) {
    const root = document.getElementById("modal-root");
    const wrap = document.createElement("div");
    wrap.className = "modal-wrap";
    wrap.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header><h3>${esc(title)}</h3><button class="icon-btn" data-x aria-label="Fechar">${icon("x")}</button></header>
      <div class="modal-body">${body}</div>
      ${actions.length ? `<footer>${actions.map((a, i) => `<button class="btn ${a.cls || ""}" data-a="${i}">${a.icon ? icon(a.icon) : ""}${esc(a.label)}</button>`).join("")}</footer>` : ""}
    </div>`;
    const close = () => { wrap.classList.add("out"); setTimeout(() => wrap.remove(), 160); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    wrap.addEventListener("mousedown", (e) => { if (e.target === wrap) close(); });
    wrap.querySelector("[data-x]").onclick = close;
    wrap.querySelectorAll("[data-a]").forEach((b) => b.onclick = async () => {
      const a = actions[+b.dataset.a];
      if (!a.onClick) return close();
      try {
        b.disabled = true; b.classList.add("loading");
        const r = await a.onClick(wrap.querySelector(".modal-body"), close);
        if (r !== false) close();
      } catch (err) { toast(err.message || String(err), "err"); }
      finally { b.disabled = false; b.classList.remove("loading"); }
    });
    root.appendChild(wrap);
    const first = wrap.querySelector("input,select,textarea");
    if (first) setTimeout(() => first.focus(), 50);
    if (onOpen) onOpen(wrap.querySelector(".modal-body"), close);
    return close;
  }
  const confirmar = (msg, { titulo = "Confirmar ação", ok = "Confirmar", perigo = false } = {}) =>
    new Promise((res) => {
      let done = false;
      modal({ title: titulo, body: `<p class="confirm-msg">${esc(msg).replace(/\n/g, "<br>")}</p>`, size: "sm",
        actions: [{ label: "Voltar", onClick: () => { done = true; res(false); } }, { label: ok, cls: perigo ? "danger" : "primary", onClick: () => { done = true; res(true); } }] });
      // fechar pelo X / ESC = cancelar
      const obs = new MutationObserver(() => { if (!document.querySelector(".modal-wrap") && !done) { res(false); obs.disconnect(); } });
      obs.observe(document.getElementById("modal-root"), { childList: true });
    });

  /* ---------------- formulários ----------------
     field = {k, label, type: text|number|date|select|textarea|ref|money|file, options, ref, required, min, max, step, span, help, show(rec)} */
  function optionsFor(f, val) {
    let opts = [];
    if (f.ref) opts = Store.list(f.ref).map((r) => [r.id, r[f.refLabel || "nome"] || r.codigo || r.numero || r.id]);
    else opts = (typeof f.options === "function" ? f.options() : f.options || []).map((o) => Array.isArray(o) ? o : [o, o]);
    const blank = f.required ? `<option value="">Selecione…</option>` : `<option value="">${f.blank || "—"}</option>`;
    return blank + opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? "selected" : ""}>${esc(l)}</option>`).join("");
  }
  function fieldHTML(f, rec = {}) {
    const v = rec[f.k] != null ? rec[f.k] : (f.def != null ? (typeof f.def === "function" ? f.def() : f.def) : "");
    const req = f.required ? "required" : "";
    const id = "f_" + f.k;
    let input;
    if (f.type === "select" || f.ref) input = `<select id="${id}" name="${f.k}" ${req}>${optionsFor(f, v)}</select>`;
    else if (f.type === "textarea") input = `<textarea id="${id}" name="${f.k}" rows="3" ${req}>${esc(v)}</textarea>`;
    else if (f.type === "file") input = `<input id="${id}" name="${f.k}" type="file"><small class="muted">${v ? "Atual: " + esc(v) : ""}</small>`;
    else {
      const t = f.type === "money" ? "number" : f.type || "text";
      const step = f.step || (f.type === "money" ? "0.01" : t === "number" ? "any" : "");
      input = `<input id="${id}" name="${f.k}" type="${t}" value="${esc(v)}" ${req} ${f.min != null ? `min="${f.min}"` : ""} ${f.max != null ? `max="${f.max}"` : ""} ${step ? `step="${step}"` : ""} ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ""}>`;
    }
    return `<label class="field ${f.span ? "span-" + f.span : ""}" for="${id}"><span>${esc(f.label)}${f.required ? ' <i class="req">*</i>' : ""}</span>${input}${f.help ? `<small class="help">${esc(f.help)}</small>` : ""}<em class="err-msg"></em></label>`;
  }
  const formHTML = (fields, rec) => `<form class="form-grid" novalidate>${fields.filter((f) => !f.hideForm).map((f) => fieldHTML(f, rec)).join("")}</form>`;
  /* Lê e valida. Lança erro se inválido (mostrando mensagens nos campos). */
  function readForm(scope, fields) {
    const out = {}; let ok = true;
    fields.filter((f) => !f.hideForm).forEach((f) => {
      const el = scope.querySelector(`[name="${f.k}"]`);
      if (!el) return;
      const lab = el.closest(".field"); lab.classList.remove("invalid");
      let v = f.type === "file" ? (el.files[0] ? el.files[0].name : null) : el.value.trim();
      let msg = "";
      if (f.required && (v === "" || v == null)) msg = "Campo obrigatório";
      if (!msg && (f.type === "number" || f.type === "money") && v !== "") {
        v = Number(v);
        if (isNaN(v)) msg = "Número inválido";
        else if (f.min != null && v < f.min) msg = "Mínimo " + f.min;
        else if (f.max != null && v > f.max) msg = "Máximo " + f.max;
      }
      if (!msg && f.validate) msg = f.validate(v, out) || "";
      if (msg) { ok = false; lab.classList.add("invalid"); lab.querySelector(".err-msg").textContent = msg; }
      if (f.type === "file") { if (v) out[f.k] = v; } else out[f.k] = v;
    });
    if (!ok) throw new Error("Revise os campos destacados.");
    return out;
  }

  /* ---------------- tabela ---------------- */
  function table(cols, rows, { onRow, empty = "Nenhum registro encontrado.", foot } = {}) {
    if (!rows.length) return emptyState(empty);
    const id = "tb" + Math.random().toString(36).slice(2, 7);
    setTimeout(() => {
      const t = document.getElementById(id); if (!t || !onRow) return;
      t.querySelectorAll("tbody tr[data-i]").forEach((tr) => { tr.classList.add("clickable"); tr.onclick = (e) => { if (!e.target.closest("button,a,input")) onRow(rows[+tr.dataset.i]); }; });
    });
    return `<div class="table-wrap"><table id="${id}"><thead><tr>${cols.map((c) => `<th class="${c.num ? "num" : ""}">${esc(c.label)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((r, i) => `<tr data-i="${i}">${cols.map((c) => `<td class="${c.num ? "num" : ""}" data-label="${esc(c.label)}"><span class="tdv">${c.render ? c.render(r) : esc(r[c.k])}</span></td>`).join("")}</tr>`).join("")}</tbody>
      ${foot ? `<tfoot><tr>${foot}</tr></tfoot>` : ""}</table></div>`;
  }
  const emptyState = (msg, actionHTML = "") => `<div class="empty">${icon("box")}<p>${esc(msg)}</p>${actionHTML}</div>`;

  /* ---------------- gráficos SVG (sem bibliotecas) ---------------- */
  const C = { g1: "#47785D", g2: "#9DBFA8", sand: "#E9B978", blue: "#91A9B9", terra: "#C68F7D", dark: "#263B31", soft: "#DCE9DF" };
  const PALETA = [C.g1, C.sand, C.blue, C.terra, C.g2, C.dark];
  function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return ([1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find((x) => n <= x)) * p; }
  /* Barras verticais (agrupadas ou empilhadas) */
  function bars({ labels, series, height = 220, fmtY = (v) => nf(v), stacked = false }) {
    const W = 600, H = height, pl = 52, pr = 10, pt = 14, pb = 28;
    const tot = labels.map((_, i) => stacked ? series.reduce((a, s) => a + (s.values[i] || 0), 0) : Math.max(...series.map((s) => s.values[i] || 0)));
    const mraw = Math.max(...tot, 0), inteiros = series.every((s) => s.values.every((v) => Number.isInteger(v)));
    const max = inteiros && mraw <= 20 ? Math.max(4, Math.ceil(mraw / 4) * 4) : niceMax(mraw);
    const cw = (W - pl - pr) / labels.length, bw = stacked ? Math.min(34, cw * 0.55) : series.length === 1 ? Math.min(44, cw * 0.45) : Math.min(22, (cw * 0.7) / series.length);
    const y = (v) => pt + (H - pt - pb) * (1 - v / max);
    let g = "";
    for (let k = 0; k <= 4; k++) { const v = (max / 4) * k; g += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${pl - 8}" y="${y(v) + 4}" class="axis" text-anchor="end">${fmtY(v)}</text>`; }
    labels.forEach((l, i) => {
      const cx = pl + cw * i + cw / 2;
      if (stacked) {
        let acc = 0;
        series.forEach((s) => { const v = s.values[i] || 0; if (!v) return; g += `<rect x="${cx - bw / 2}" y="${y(acc + v)}" width="${bw}" height="${y(acc) - y(acc + v)}" fill="${s.color}" rx="2"><title>${esc(s.name)} · ${esc(l)}: ${fmtY(v)}</title></rect>`; acc += v; });
      } else {
        series.forEach((s, j) => { const v = s.values[i] || 0; const x = cx - (bw * series.length) / 2 + j * bw; g += `<rect x="${x + 1}" y="${y(v)}" width="${bw - 2}" height="${Math.max(0, y(0) - y(v))}" fill="${s.color}" rx="3"><title>${esc(s.name)} · ${esc(l)}: ${fmtY(v)}</title></rect>`; });
      }
      g += `<text x="${cx}" y="${H - 8}" class="axis" text-anchor="middle">${esc(l)}</text>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>` + legend(series);
  }
  function line({ labels, series, height = 220, fmtY = (v) => nf(v), area = true }) {
    const W = 600, H = height, pl = 52, pr = 14, pt = 14, pb = 28;
    const max = niceMax(Math.max(...series.flatMap((s) => s.values), 0));
    const x = (i) => pl + ((W - pl - pr) * i) / Math.max(1, labels.length - 1);
    const y = (v) => pt + (H - pt - pb) * (1 - v / max);
    let g = "";
    for (let k = 0; k <= 4; k++) { const v = (max / 4) * k; g += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${pl - 8}" y="${y(v) + 4}" class="axis" text-anchor="end">${fmtY(v)}</text>`; }
    labels.forEach((l, i) => g += `<text x="${x(i)}" y="${H - 8}" class="axis" text-anchor="middle">${esc(l)}</text>`);
    series.forEach((s) => {
      const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
      if (area) g += `<polygon points="${x(0)},${y(0)} ${pts} ${x(s.values.length - 1)},${y(0)}" fill="${s.color}" opacity=".10"/>`;
      g += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="6 5"' : ""}/>`;
      s.values.forEach((v, i) => g += `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="#fff" stroke="${s.color}" stroke-width="2"><title>${esc(s.name)} · ${esc(labels[i])}: ${fmtY(v)}</title></circle>`);
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>` + legend(series);
  }
  function donut(items, { center = "", sub = "", fmtV = (v) => nf(v) } = {}) {
    const tot = items.reduce((a, i) => a + i.value, 0);
    if (!tot) return emptyState("Sem dados no período.");
    let a0 = -Math.PI / 2, g = "";
    const R = 70, r = 46, cx = 90, cy = 90;
    items.forEach((it) => {
      const a1 = a0 + (it.value / tot) * Math.PI * 2 - 0.0001;
      const lg = a1 - a0 > Math.PI ? 1 : 0;
      const p = (rad, ang) => `${cx + rad * Math.cos(ang)},${cy + rad * Math.sin(ang)}`;
      g += `<path d="M${p(R, a0)} A${R},${R} 0 ${lg} 1 ${p(R, a1)} L${p(r, a1)} A${r},${r} 0 ${lg} 0 ${p(r, a0)}Z" fill="${it.color}"><title>${esc(it.label)}: ${fmtV(it.value)}</title></path>`;
      a0 = a1 + 0.0001;
    });
    return `<div class="donut"><svg viewBox="0 0 180 180" class="donut-svg">${g}<text x="90" y="88" text-anchor="middle" class="donut-c">${esc(center)}</text><text x="90" y="106" text-anchor="middle" class="axis">${esc(sub)}</text></svg>
      <ul class="donut-leg">${items.map((it) => `<li><i style="background:${it.color}"></i><span>${esc(it.label)}</span><b>${nf((it.value / tot) * 100, 0)}%</b><small>${fmtV(it.value)}</small></li>`).join("")}</ul></div>`;
  }
  function hbars(items, { fmtV = (v) => nf(v), max } = {}) {
    if (!items.length) return emptyState("Sem dados.");
    const m = max || Math.max(...items.map((i) => i.value), 1);
    return `<div class="hbars">${items.map((it) => `<div class="hb"><span class="hb-l">${esc(it.label)}</span><div class="hb-t"><div class="hb-f" style="width:${Math.max(1, (it.value / m) * 100)}%;background:${it.color || C.g1}"></div>${it.marker != null ? `<div class="hb-m" style="left:${Math.min(100, (it.marker / m) * 100)}%" title="Planejado"></div>` : ""}</div><b class="hb-v">${fmtV(it.value)}</b></div>`).join("")}</div>`;
  }
  /* Mini gráfico de tendência com escala mínimo–máximo */
  function spark(values, color = C.blue) {
    const W = 240, H = 56, mn = Math.min(...values), mx = Math.max(...values), rg = mx - mn || 1;
    const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - 4 - ((v - mn) / rg) * (H - 8)}`).join(" ");
    return `<svg class="chart spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polygon points="0,${H} ${pts} ${W},${H}" fill="${color}" opacity=".12"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  }
  const legend = (series) => series.length > 1 ? `<div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join("")}</div>` : "";

  /* ---------------- CSV export e impressão ---------------- */
  const emMoldura = () => { try { return window.self !== window.top; } catch (e) { return true; } };
  function imprimir() { if (emMoldura()) return toast("Impressão indisponível nesta visualização. Execute o sistema localmente (index.html) para imprimir.", "info"); window.print(); }
  function csv(nome, cols, rows) {
    const linhas = [cols.map((c) => c.label).join(";")].concat(rows.map((r) => cols.map((c) => `"${String(c.csv ? c.csv(r) : r[c.k] ?? "").replace(/"/g, '""')}"`).join(";")));
    if (emMoldura()) { // download bloqueado quando a página roda incorporada: copia o CSV
      try { navigator.clipboard.writeText(linhas.join("\n")).then(() => toast("CSV copiado para a área de transferência (download indisponível nesta visualização).", "info"), () => toast("Exportação indisponível nesta visualização. Execute localmente para baixar o CSV.", "err")); } catch (e) { toast("Exportação indisponível nesta visualização.", "err"); }
      return;
    }
    const blob = new Blob(["﻿" + linhas.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome + ".csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  window.UI = { esc, nf, brl, brlK, dt, dtShort, MESES, diasAte, icon, badge, tom, toast, modal, confirmar, fieldHTML, formHTML, readForm, optionsFor, table, emptyState, bars, line, donut, hbars, spark, legend, C, PALETA, csv, imprimir, emMoldura };
})();
