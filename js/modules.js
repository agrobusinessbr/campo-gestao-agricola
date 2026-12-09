/* =========================================================================
   modules.js — Estrutura de navegação e definições dos cadastros
   -------------------------------------------------------------------------
   MENU: grupos e itens do menu lateral (módulos aprovados na conversa).
   DEFS: cadastros "genéricos" (listagem, filtros, cadastro, edição,
         detalhamento e exclusão) — renderizados por app.js.
   Telas com regras próprias ficam em screens.js.
   ========================================================================= */
(function () {
  const { esc, brl, nf, dt, badge } = UI;
  const ref = (c, id, k = "nome") => { const r = Store.get(c, id); return r ? r[k] || r.codigo || r.numero : "—"; };
  const opt = (arr) => arr;

  window.MENU = [
    { grupo: "Visão geral", itens: [
      { key: "dashboard", label: "Dashboard", icon: "dashboard" },
      { key: "decisoes", label: "Central de Decisões", icon: "alert", badge: () => Screens.contarAlertas() },
      { key: "clima", label: "Clima e mercado", icon: "cloud" },
    ] },
    { grupo: "Propriedade", itens: [
      { key: "fazendas", label: "Fazendas", icon: "farm" },
      { key: "unidades", label: "Unidades produtivas", icon: "layers" },
      { key: "talhoes", label: "Talhões", icon: "grid" },
      { key: "safras", label: "Safras", icon: "calendar" },
      { key: "culturas", label: "Culturas", icon: "sprout" },
      { key: "planejamento", label: "Planejamento agrícola", icon: "target" },
    ] },
    { grupo: "Operações", itens: [
      { key: "ordens", label: "Ordens de aplicação", icon: "clipboard" },
      { key: "calda", label: "Preparo de calda", icon: "flask" },
      { key: "compatibilidade", label: "Compatibilidade de calda", icon: "link" },
      { key: "caderno", label: "Caderno de campo", icon: "book" },
      { key: "calendario", label: "Calendário agrícola", icon: "calendar" },
    ] },
    { grupo: "Insumos", itens: [
      { key: "estoque", label: "Estoque", icon: "box" },
      { key: "produtos", label: "Produtos", icon: "beaker" },
      { key: "lotes", label: "Lotes e validade", icon: "layers" },
      { key: "movimentacoes", label: "Movimentações", icon: "swap" },
      { key: "compras", label: "Compras", icon: "cart" },
      { key: "fornecedores", label: "Fornecedores", icon: "truck" },
    ] },
    { grupo: "Gestão agronômica", itens: [
      { key: "analises", label: "Análise de solo", icon: "flask" },
      { key: "adubacoes", label: "Adubação", icon: "leaf" },
      { key: "receituarios", label: "Receituários", icon: "receipt" },
      { key: "historico", label: "Histórico de manejo", icon: "history" },
    ] },
    { grupo: "Máquinas e equipe", itens: [
      { key: "maquinas", label: "Máquinas", icon: "tractor" },
      { key: "implementos", label: "Implementos", icon: "tool" },
      { key: "manutencoes", label: "Manutenção", icon: "tool" },
      { key: "abastecimentos", label: "Abastecimento", icon: "fuel" },
      { key: "funcionarios", label: "Funcionários", icon: "users" },
      { key: "tarefas", label: "Tarefas", icon: "checkSq" },
    ] },
    { grupo: "Financeiro", itens: [
      { key: "custos", label: "Custos por talhão", icon: "pie" },
      { key: "lancamentos", label: "Contas a pagar e receber", icon: "money" },
      { key: "fluxo", label: "Fluxo de caixa", icon: "arrows" },
      { key: "orcamento", label: "Orçamento", icon: "target" },
      { key: "rentabilidade", label: "Rentabilidade", icon: "trend", perm: "rentabilidade" },
    ] },
    { grupo: "Produção", itens: [
      { key: "colheitas", label: "Colheita", icon: "harvest" },
      { key: "armazens", label: "Armazenamento", icon: "silo" },
      { key: "contratos", label: "Comercialização", icon: "handshake" },
      { key: "produtividade", label: "Produtividade", icon: "chart" },
    ] },
    { grupo: "Agricultura digital", itens: [
      { key: "mapas", label: "Mapas e camadas", icon: "map" },
    ] },
    { grupo: "Inteligência artificial", itens: [
      { key: "ia", label: "Assistente de gestão", icon: "bot" },
      { key: "analisesger", label: "Análises gerenciais", icon: "spark" },
    ] },
    { grupo: "Administração", itens: [
      { key: "documentos", label: "Documentos", icon: "file" },
      { key: "relatorios", label: "Relatórios", icon: "report" },
      { key: "usuarios", label: "Usuários e acesso", icon: "lock", perm: "usuarios.gerir" },
      { key: "auditoria", label: "Auditoria", icon: "shield" },
      { key: "config", label: "Configurações", icon: "gear" },
    ] },
  ];

  /* ------------------------------------------------------------------ */
  const UF = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
  const funcionarios = () => Store.list("funcionarios").map((f) => f.nome);

  window.DEFS = {
    /* ===================== PROPRIEDADE ===================== */
    fazendas: { titulo: "Fazendas", singular: "fazenda", sub: "Propriedades rurais administradas.",
      fields: [
        { k: "nome", label: "Nome", required: true, span: 2 },
        { k: "municipio", label: "Município", required: true },
        { k: "uf", label: "UF", type: "select", options: UF, required: true },
        { k: "areaTotal", label: "Área total (ha)", type: "number", min: 0, required: true },
        { k: "areaProdutiva", label: "Área produtiva (ha)", type: "number", min: 0, required: true, validate: (v, o) => v > o.areaTotal ? "Maior que a área total" : "" },
        { k: "responsavel", label: "Responsável", type: "select", options: funcionarios },
        { k: "car", label: "CAR" },
        { k: "status", label: "Situação", type: "select", options: ["Ativa", "Inativa"], def: "Ativa", required: true },
      ],
      cols: [
        { k: "nome", label: "Fazenda", render: (r) => `<b>${esc(r.nome)}</b>` },
        { k: "municipio", label: "Município", render: (r) => esc(r.municipio + "/" + r.uf) },
        { k: "areaTotal", label: "Área total", num: true, render: (r) => nf(r.areaTotal, 1) + " ha" },
        { k: "areaProdutiva", label: "Área produtiva", num: true, render: (r) => nf(r.areaProdutiva, 1) + " ha" },
        { k: "talhoes", label: "Talhões", num: true, render: (r) => Store.list("talhoes").filter((t) => t.fazendaId === r.id).length },
        { k: "status", label: "Situação", render: (r) => badge(r.status) },
      ],
      busca: ["nome", "municipio"], filtros: [{ k: "status", label: "Situação", options: ["Ativa", "Inativa"] }],
      detalhe: (r) => Screens.relacionados("Talhões desta fazenda", "talhoes", Store.list("talhoes").filter((t) => t.fazendaId === r.id), ["nome", "area", "culturaAtual", "status"]),
    },

    unidades: { titulo: "Unidades produtivas", singular: "unidade produtiva", sub: "Divisões internas da propriedade: áreas agrícolas, depósitos, sedes.",
      fields: [
        { k: "nome", label: "Nome", required: true, span: 2 },
        { k: "fazendaId", label: "Fazenda", ref: "fazendas", required: true },
        { k: "tipo", label: "Tipo", type: "select", options: ["Área agrícola", "Armazém de insumos", "Armazém de grãos", "Sede", "Oficina", "Outro"], required: true },
        { k: "obs", label: "Observações", type: "textarea", span: 2 },
      ],
      cols: [{ k: "nome", label: "Unidade", render: (r) => `<b>${esc(r.nome)}</b>` }, { k: "fazendaId", label: "Fazenda", render: (r) => esc(ref("fazendas", r.fazendaId)) }, { k: "tipo", label: "Tipo" }, { k: "obs", label: "Observações" }],
      busca: ["nome"], filtros: [{ k: "fazendaId", label: "Fazenda", ref: "fazendas" }],
    },

    talhoes: { titulo: "Talhões", singular: "talhão", sub: "Áreas de produção com cultura, safra e situação.",
      fields: [
        { k: "nome", label: "Nome", required: true },
        { k: "fazendaId", label: "Fazenda", ref: "fazendas", required: true },
        { k: "area", label: "Área (ha)", type: "number", min: 0.01, required: true },
        { k: "solo", label: "Textura do solo", type: "select", options: ["Argiloso", "Misto", "Arenoso"] },
        { k: "culturaAtual", label: "Cultura atual", type: "select", options: () => Store.list("culturas").map((c) => c.nome).concat(["Pousio"]) },
        { k: "safraId", label: "Safra", ref: "safras" },
        { k: "status", label: "Situação", type: "select", options: ["Em produção", "Pousio", "Em preparo", "Inativo"], required: true, def: "Em produção" },
      ],
      cols: [
        { k: "nome", label: "Talhão", render: (r) => `<b>${esc(r.nome)}</b>` },
        { k: "fazendaId", label: "Fazenda", render: (r) => esc(ref("fazendas", r.fazendaId)) },
        { k: "area", label: "Área", num: true, render: (r) => nf(r.area, 1) + " ha" },
        { k: "culturaAtual", label: "Cultura" },
        { k: "safraId", label: "Safra", render: (r) => esc(ref("safras", r.safraId)) },
        { k: "status", label: "Situação", render: (r) => badge(r.status) },
      ],
      busca: ["nome"], filtros: [{ k: "fazendaId", label: "Fazenda", ref: "fazendas" }, { k: "status", label: "Situação", options: ["Em produção", "Pousio", "Em preparo", "Inativo"] }],
      detalhe: (r) => Screens.detalheTalhao(r),
    },

    safras: { titulo: "Safras", singular: "safra", sub: "Ciclos produtivos e metas.",
      fields: [
        { k: "nome", label: "Nome", required: true, placeholder: "Safra 2026/27" },
        { k: "cultura", label: "Cultura", type: "select", options: () => Store.list("culturas").map((c) => c.nome), required: true },
        { k: "inicio", label: "Início", type: "date", required: true },
        { k: "fim", label: "Término", type: "date", required: true, validate: (v, o) => v < o.inicio ? "Antes do início" : "" },
        { k: "metaProdutividade", label: "Meta de produtividade (sc/ha)", type: "number", min: 0 },
        { k: "status", label: "Situação", type: "select", options: ["Planejada", "Em andamento", "Encerrada"], required: true, def: "Planejada" },
      ],
      cols: [
        { k: "nome", label: "Safra", render: (r) => `<b>${esc(r.nome)}</b>` }, { k: "cultura", label: "Cultura" },
        { k: "inicio", label: "Período", render: (r) => dt(r.inicio) + " a " + dt(r.fim) },
        { k: "metaProdutividade", label: "Meta", num: true, render: (r) => nf(r.metaProdutividade) + " sc/ha" },
        { k: "status", label: "Situação", render: (r) => badge(r.status) },
      ],
      busca: ["nome", "cultura"], filtros: [{ k: "status", label: "Situação", options: ["Planejada", "Em andamento", "Encerrada"] }],
    },

    culturas: { titulo: "Culturas", singular: "cultura", sub: "Culturas exploradas na propriedade.",
      fields: [{ k: "nome", label: "Nome", required: true }, { k: "unidadeProducao", label: "Unidade de produção", required: true, def: "sc 60 kg" }, { k: "ciclo", label: "Ciclo médio" }],
      cols: [{ k: "nome", label: "Cultura", render: (r) => `<b>${esc(r.nome)}</b>` }, { k: "unidadeProducao", label: "Unidade" }, { k: "ciclo", label: "Ciclo" }],
      busca: ["nome"],
    },

    planejamento: { titulo: "Planejamento agrícola", singular: "atividade planejada", sub: "Atividades previstas por safra e talhão, com custo planejado.",
      fields: [
        { k: "atividade", label: "Atividade", required: true, span: 2 },
        { k: "safraId", label: "Safra", ref: "safras", required: true, def: () => Store.state.config.safraAtiva },
        { k: "talhaoId", label: "Talhão", ref: "talhoes", required: true },
        { k: "dataPrevista", label: "Data prevista", type: "date", required: true },
        { k: "custoPlanejado", label: "Custo planejado (R$)", type: "money", min: 0, required: true },
        { k: "status", label: "Situação", type: "select", options: ["Planejada", "Em andamento", "Concluída", "Cancelada"], required: true, def: "Planejada" },
      ],
      cols: [
        { k: "dataPrevista", label: "Data", render: (r) => dt(r.dataPrevista) },
        { k: "atividade", label: "Atividade", render: (r) => `<b>${esc(r.atividade)}</b>` },
        { k: "talhaoId", label: "Talhão", render: (r) => esc(ref("talhoes", r.talhaoId)) },
        { k: "safraId", label: "Safra", render: (r) => esc(ref("safras", r.safraId)) },
        { k: "custoPlanejado", label: "Custo planejado", num: true, render: (r) => brl(r.custoPlanejado) },
        { k: "status", label: "Situação", render: (r) => badge(r.status) },
      ],
      ordenar: (a, b) => a.dataPrevista.localeCompare(b.dataPrevista),
      busca: ["atividade"], filtros: [{ k: "safraId", label: "Safra", ref: "safras" }, { k: "talhaoId", label: "Talhão", ref: "talhoes" }, { k: "status", label: "Situação", options: ["Planejada", "Em andamento", "Concluída", "Cancelada"] }],
      total: (rows) => ["Custo planejado total", brl(rows.reduce((a, r) => a + Number(r.custoPlanejado), 0))],
      acoes: (r) => r.status === "Planejada" ? [{ label: "Gerar ordem de aplicação", icon: "clipboard", onClick: () => App.go("ordens/nova?talhao=" + r.talhaoId) }] : [],
    },

    /* ===================== OPERAÇÕES ===================== */
    caderno: { titulo: "Caderno de campo", singular: "registro", sub: "Registros cronológicos das operações. Ordens concluídas entram automaticamente.",
      fields: [
        { k: "data", label: "Data", type: "date", required: true, def: () => Store.today() },
        { k: "talhaoId", label: "Talhão", ref: "talhoes", required: true },
        { k: "tipo", label: "Tipo", type: "select", options: ["Ocorrência operacional", "Visita técnica", "Operação manual", "Observação"], required: true },
        { k: "registradoPor", label: "Registrado por", type: "select", options: funcionarios, required: true },
        { k: "descricao", label: "Descrição", type: "textarea", required: true, span: 2 },
      ],
      fonte: () => Store.list("caderno").map((c) => Object.assign({ _manual: true }, c)).concat(
        Store.list("ordens").filter((o) => o.status === "Concluída").map((o) => ({ id: o.id, _ordem: true, data: o.conclusao, talhaoId: o.talhaoId, tipo: "Aplicação (" + o.tipo + ")", registradoPor: o.responsavel,
          descricao: o.codigo + " — " + o.itens.map((i) => ref("produtos", i.produtoId) + " " + nf(i.qtdRealizada, 2) + " " + (Store.get("produtos", i.produtoId) || {}).unidade).join(", ") + " · " + nf(o.areaRealizada, 1) + " ha" }))),
      ordenar: (a, b) => b.data.localeCompare(a.data),
      linkItem: (r) => r._ordem ? "ordens/" + r.id : null,
      cols: [
        { k: "data", label: "Data", render: (r) => dt(r.data) },
        { k: "talhaoId", label: "Talhão", render: (r) => esc(ref("talhoes", r.talhaoId)) },
        { k: "tipo", label: "Tipo", render: (r) => r._ordem ? badge(r.tipo, "info") : esc(r.tipo) },
        { k: "descricao", label: "Descrição", render: (r) => `<span class="wrap">${esc(r.descricao)}</span>` },
        { k: "registradoPor", label: "Responsável" },
      ],
      busca: ["descricao", "tipo"], filtros: [{ k: "talhaoId", label: "Talhão", ref: "talhoes" }],
    },

    /* ===================== INSUMOS ===================== */
    produtos: { titulo: "Produtos", singular: "produto", sub: "Cadastro de insumos. Saldos são calculados pelas movimentações dos lotes.",
      fields: [
        { k: "nome", label: "Nome comercial", required: true, span: 2 },
        { k: "tipo", label: "Tipo", type: "select", options: ["Herbicida", "Fungicida", "Inseticida", "Adjuvante", "Fertilizante", "Semente", "Combustível", "Outro"], required: true },
        { k: "formulacao", label: "Formulação", type: "select", options: ["WP", "WG", "SP", "SG", "SC", "SE", "EC", "EW", "OD", "SL", "CS", "Sólido", "—"], required: true, help: "Usada na sequência orientativa de preparo de calda." },
        { k: "unidade", label: "Unidade", type: "select", options: ["L", "kg", "un", "sc"], required: true },
        { k: "ingrediente", label: "Ingrediente ativo / composição" },
        { k: "registro", label: "Registro (MAPA)" },
        { k: "estoqueMinimo", label: "Estoque mínimo", type: "number", min: 0, required: true, def: 0 },
        { k: "custoMedio", label: "Custo médio (R$)", type: "money", min: 0, required: true, def: 0, help: "Recalculado automaticamente a cada entrada (média ponderada)." },
        { k: "carenciaDias", label: "Carência (dias)", type: "number", min: 0, def: 0, help: "Intervalo até a colheita." },
        { k: "reentradaHoras", label: "Reentrada (horas)", type: "number", min: 0, def: 0, help: "Intervalo para entrada de pessoas na área." },
      ],
      cols: [
        { k: "nome", label: "Produto", render: (r) => `<b>${esc(r.nome)}</b><small class="muted block">${esc(r.ingrediente || "")}</small>` },
        { k: "tipo", label: "Tipo" }, { k: "formulacao", label: "Form." },
        { k: "saldo", label: "Disponível", num: true, render: (r) => { const s = Store.saldoProduto(r.id); return `${nf(s.disponivel, 2)} ${r.unidade}`; } },
        { k: "custoMedio", label: "Custo médio", num: true, render: (r) => brl(r.custoMedio) + "/" + r.unidade },
        { k: "situacao", label: "Situação", render: (r) => { const s = Store.saldoProduto(r.id); return r.estoqueMinimo > 0 && s.disponivel < r.estoqueMinimo ? badge("Crítico") : badge("Disponível"); } },
      ],
      busca: ["nome", "ingrediente"], filtros: [{ k: "tipo", label: "Tipo", options: ["Herbicida", "Fungicida", "Inseticida", "Adjuvante", "Fertilizante", "Semente", "Combustível", "Outro"] }],
      detalhe: (r) => Screens.detalheProduto(r),
    },

    lotes: { titulo: "Lotes e validade", singular: "lote", sub: "Rastreabilidade por lote. Saldos derivados das movimentações.",
      fields: [
        { k: "produtoId", label: "Produto", ref: "produtos", required: true },
        { k: "codigo", label: "Código do lote", required: true },
        { k: "validade", label: "Validade", type: "date", required: true },
        { k: "fornecedorId", label: "Fornecedor", ref: "fornecedores" },
        { k: "local", label: "Local de armazenamento", def: "Galpão A" },
      ],
      novoAviso: "Um lote novo começa com saldo zero. Para lançar quantidade use Movimentações → Entrada ou o recebimento de compra.",
      cols: [
        { k: "codigo", label: "Lote", render: (r) => `<b>${esc(r.codigo)}</b>` },
        { k: "produtoId", label: "Produto", render: (r) => esc(ref("produtos", r.produtoId)) },
        { k: "validade", label: "Validade", render: (r) => { const d = UI.diasAte(r.validade); return dt(r.validade) + " " + (d < 0 ? badge("Vencido") : d <= 60 ? badge("Vence em breve") : ""); } },
        { k: "fisico", label: "Em estoque", num: true, render: (r) => nf(Store.saldoLote(r.id).fisico, 2) },
        { k: "res", label: "Reservado", num: true, render: (r) => nf(Store.saldoLote(r.id).reservado, 2) },
        { k: "disp", label: "Disponível", num: true, render: (r) => `<b>${nf(Store.saldoLote(r.id).disponivel, 2)}</b> ${(Store.get("produtos", r.produtoId) || {}).unidade || ""}` },
        { k: "local", label: "Local" },
      ],
      busca: ["codigo"], filtros: [{ k: "produtoId", label: "Produto", ref: "produtos" }, { k: "_val", label: "Validade", options: [["vencidos", "Vencidos"], ["60", "Vencem em 60 dias"]], fn: (r, v) => { const d = UI.diasAte(r.validade); return v === "vencidos" ? d < 0 : d >= 0 && d <= 60; } }],
      ordenar: (a, b) => a.validade.localeCompare(b.validade),
      detalhe: (r) => Screens.detalheLote(r),
    },

    fornecedores: { titulo: "Fornecedores", singular: "fornecedor", sub: "Empresas e contatos de compra.",
      fields: [
        { k: "nome", label: "Razão social / nome", required: true, span: 2 },
        { k: "cnpj", label: "CNPJ/CPF", required: true },
        { k: "contato", label: "Contato" }, { k: "telefone", label: "Telefone" }, { k: "cidade", label: "Cidade/UF" },
      ],
      cols: [{ k: "nome", label: "Fornecedor", render: (r) => `<b>${esc(r.nome)}</b>` }, { k: "cnpj", label: "CNPJ" }, { k: "contato", label: "Contato" }, { k: "telefone", label: "Telefone" }, { k: "cidade", label: "Cidade" }],
      busca: ["nome", "cnpj", "contato"],
      detalhe: (r) => Screens.relacionados("Compras deste fornecedor", "compras", Store.list("compras").filter((c) => c.fornecedorId === r.id), ["codigo", "data", "status"]),
    },

    /* ===================== GESTÃO AGRONÔMICA ===================== */
    analises: { titulo: "Análise de solo", singular: "análise de solo", sub: "Registro dos laudos laboratoriais por talhão (a interpretação é do responsável técnico).",
      fields: [
        { k: "talhaoId", label: "Talhão", ref: "talhoes", required: true },
        { k: "data", label: "Data da coleta", type: "date", required: true },
        { k: "laboratorio", label: "Laboratório", required: true }, { k: "laudo", label: "Nº do laudo" },
        { k: "ph", label: "pH (CaCl₂)", type: "number", min: 0, max: 14 }, { k: "mo", label: "M.O. (%)", type: "number", min: 0 },
        { k: "p", label: "P (mg/dm³)", type: "number", min: 0 }, { k: "k", label: "K (cmolc/dm³)", type: "number", min: 0 },
        { k: "v", label: "V (%)", type: "number", min: 0, max: 100 },
      ],
      cols: [
        { k: "data", label: "Data", render: (r) => dt(r.data) }, { k: "talhaoId", label: "Talhão", render: (r) => `<b>${esc(ref("talhoes", r.talhaoId))}</b>` },
        { k: "ph", label: "pH", num: true }, { k: "mo", label: "M.O. %", num: true }, { k: "p", label: "P", num: true }, { k: "k", label: "K", num: true }, { k: "v", label: "V %", num: true },
        { k: "laudo", label: "Laudo" },
      ],
      busca: ["laudo", "laboratorio"], filtros: [{ k: "talhaoId", label: "Talhão", ref: "talhoes" }],
    },

    adubacoes: { titulo: "Adubação", singular: "plano de adubação", sub: "Planos definidos pelo responsável técnico; o sistema converte em ordem operacional.",
      fields: [
        { k: "talhaoId", label: "Talhão", ref: "talhoes", required: true },
        { k: "safraId", label: "Safra", ref: "safras", required: true, def: () => Store.state.config.safraAtiva },
        { k: "produtoId", label: "Fertilizante", type: "select", options: () => Store.list("produtos").filter((p) => p.tipo === "Fertilizante").map((p) => [p.id, p.nome]), required: true },
        { k: "dose", label: "Dose (kg/ha)", type: "number", min: 0.01, required: true },
        { k: "epoca", label: "Época", required: true },
        { k: "responsavelTecnico", label: "Responsável técnico", required: true },
        { k: "status", label: "Situação", type: "select", options: ["Planejada", "Ordem gerada", "Concluída"], def: "Planejada", required: true },
      ],
      cols: [
        { k: "talhaoId", label: "Talhão", render: (r) => `<b>${esc(ref("talhoes", r.talhaoId))}</b>` },
        { k: "produtoId", label: "Fertilizante", render: (r) => esc(ref("produtos", r.produtoId)) },
        { k: "dose", label: "Dose", num: true, render: (r) => nf(r.dose) + " kg/ha" },
        { k: "total", label: "Total previsto", num: true, render: (r) => nf(r.dose * ((Store.get("talhoes", r.talhaoId) || {}).area || 0)) + " kg" },
        { k: "epoca", label: "Época" }, { k: "responsavelTecnico", label: "Resp. técnico" }, { k: "status", label: "Situação", render: (r) => badge(r.status) },
      ],
      busca: ["epoca"], filtros: [{ k: "talhaoId", label: "Talhão", ref: "talhoes" }, { k: "status", label: "Situação", options: ["Planejada", "Ordem gerada", "Concluída"] }],
      acoes: (r) => r.status === "Planejada" ? [{ label: "Gerar ordem", icon: "clipboard", onClick: () => {
        const t = Store.get("talhoes", r.talhaoId);
        const lote = Store.list("lotes").find((l) => l.produtoId === r.produtoId && Store.saldoLote(l.id).disponivel > 0);
        if (!lote) return UI.toast("Sem lote com saldo disponível para o fertilizante.", "err");
        const o = Store.salvarOrdem({ tipo: "Adubação", talhaoId: r.talhaoId, safraId: r.safraId, data: Store.today(), responsavel: Store.state.config.usuario, maquinaId: "", areaPlanejada: t.area, volumeCalda: 0, obs: "Gerada a partir do plano de adubação (" + r.epoca + ")", receituarioId: "", itens: [{ produtoId: r.produtoId, dose: r.dose, loteId: lote.id }] });
        Store.update("adubacoes", r.id, { status: "Ordem gerada" });
        UI.toast("Ordem " + o.codigo + " criada."); App.go("ordens/" + o.id);
      } }] : [],
    },

    receituarios: { titulo: "Receituários", singular: "receituário", sub: "Receituários agronômicos emitidos pelo responsável técnico, vinculáveis às ordens.",
      fields: [
        { k: "numero", label: "Número", required: true }, { k: "data", label: "Emissão", type: "date", required: true },
        { k: "agronomo", label: "Engenheiro agrônomo", required: true }, { k: "crea", label: "CREA", required: true },
        { k: "talhaoId", label: "Talhão", ref: "talhoes", required: true }, { k: "validade", label: "Validade", type: "date", required: true },
        { k: "produtos", label: "Produtos prescritos", span: 2, required: true },
        { k: "arquivo", label: "Arquivo (PDF)", type: "file", span: 2, help: "INTEGRAÇÃO FUTURA: upload para armazenamento de documentos." },
      ],
      cols: [
        { k: "numero", label: "Número", render: (r) => `<b>${esc(r.numero)}</b>` }, { k: "data", label: "Emissão", render: (r) => dt(r.data) },
        { k: "talhaoId", label: "Talhão", render: (r) => esc(ref("talhoes", r.talhaoId)) }, { k: "produtos", label: "Produtos" },
        { k: "validade", label: "Validade", render: (r) => UI.diasAte(r.validade) < 0 ? badge("Vencido") : badge("Vigente") },
        { k: "agronomo", label: "Agrônomo" },
      ],
      busca: ["numero", "produtos", "agronomo"], filtros: [{ k: "talhaoId", label: "Talhão", ref: "talhoes" }],
      detalhe: (r) => Screens.relacionados("Ordens vinculadas", "ordens", Store.list("ordens").filter((o) => o.receituarioId === r.id), ["codigo", "data", "status"]),
    },

    /* ===================== MÁQUINAS E EQUIPE ===================== */
    maquinas: { titulo: "Máquinas", singular: "máquina", sub: "Frota própria, horímetro e situação.",
      fields: [
        { k: "nome", label: "Identificação", required: true },
        { k: "tipo", label: "Tipo", type: "select", options: ["Trator", "Pulverizador autopropelido", "Colheitadeira", "Caminhão", "Utilitário", "Outro"], required: true },
        { k: "marca", label: "Marca" }, { k: "modelo", label: "Modelo" }, { k: "ano", label: "Ano", type: "number", min: 1950, max: 2100 },
        { k: "horimetro", label: "Horímetro (h)", type: "number", min: 0, def: 0 },
        { k: "status", label: "Situação", type: "select", options: ["Operando", "Em manutenção", "Parada", "Inativo"], required: true, def: "Operando" },
      ],
      cols: [
        { k: "nome", label: "Máquina", render: (r) => `<b>${esc(r.nome)}</b>` }, { k: "tipo", label: "Tipo" },
        { k: "modelo", label: "Marca/modelo", render: (r) => esc([r.marca, r.modelo, r.ano].filter(Boolean).join(" · ")) },
        { k: "horimetro", label: "Horímetro", num: true, render: (r) => nf(r.horimetro) + " h" },
        { k: "status", label: "Situação", render: (r) => badge(r.status) },
      ],
      busca: ["nome", "modelo"], filtros: [{ k: "status", label: "Situação", options: ["Operando", "Em manutenção", "Parada", "Inativo"] }],
      detalhe: (r) => Screens.relacionados("Manutenções", "manutencoes", Store.list("manutencoes").filter((m) => m.maquinaId === r.id), ["descricao", "data", "status"])
        + Screens.relacionados("Abastecimentos", "abastecimentos", Store.list("abastecimentos").filter((m) => m.maquinaId === r.id), ["data", "litros", "valor"]),
    },
    implementos: { titulo: "Implementos", singular: "implemento", sub: "Implementos e acoplamentos.",
      fields: [{ k: "nome", label: "Identificação", required: true }, { k: "tipo", label: "Tipo", required: true }, { k: "maquinaId", label: "Máquina vinculada", ref: "maquinas" }, { k: "status", label: "Situação", type: "select", options: ["Disponível", "Em uso", "Em revisão", "Inativo"], def: "Disponível", required: true }],
      cols: [{ k: "nome", label: "Implemento", render: (r) => `<b>${esc(r.nome)}</b>` }, { k: "tipo", label: "Tipo" }, { k: "maquinaId", label: "Máquina", render: (r) => esc(ref("maquinas", r.maquinaId)) }, { k: "status", label: "Situação", render: (r) => badge(r.status) }],
      busca: ["nome", "tipo"],
    },
    manutencoes: { titulo: "Manutenção", singular: "manutenção", sub: "Preventivas e corretivas, com custo e prazo.",
      fields: [
        { k: "maquinaId", label: "Máquina", ref: "maquinas", required: true },
        { k: "tipo", label: "Tipo", type: "select", options: ["Preventiva", "Corretiva"], required: true },
        { k: "descricao", label: "Descrição", required: true, span: 2 },
        { k: "data", label: "Início / agendamento", type: "date", required: true }, { k: "previsao", label: "Previsão de conclusão", type: "date" },
        { k: "horimetro", label: "Horímetro", type: "number", min: 0 }, { k: "custo", label: "Custo (R$)", type: "money", min: 0, def: 0 },
        { k: "status", label: "Situação", type: "select", options: ["Agendada", "Em andamento", "Concluída", "Cancelada"], required: true, def: "Agendada" },
      ],
      cols: [
        { k: "data", label: "Data", render: (r) => dt(r.data) }, { k: "maquinaId", label: "Máquina", render: (r) => `<b>${esc(ref("maquinas", r.maquinaId))}</b>` },
        { k: "descricao", label: "Descrição" }, { k: "tipo", label: "Tipo" }, { k: "custo", label: "Custo", num: true, render: (r) => brl(r.custo) },
        { k: "status", label: "Situação", render: (r) => r.status !== "Concluída" && r.status !== "Cancelada" && r.previsao && UI.diasAte(r.previsao) < 0 ? badge("Atrasada") : badge(r.status) },
      ],
      busca: ["descricao"], filtros: [{ k: "maquinaId", label: "Máquina", ref: "maquinas" }, { k: "status", label: "Situação", options: ["Agendada", "Em andamento", "Concluída", "Cancelada"] }],
      aposSalvar: (r) => { if (r.status === "Em andamento") { const m = Store.get("maquinas", r.maquinaId); if (m && m.status !== "Em manutenção") Store.update("maquinas", m.id, { status: "Em manutenção" }); } },
    },
    abastecimentos: { titulo: "Abastecimento", singular: "abastecimento", sub: "Consumo de combustível por máquina. Valor entra como custo de consumo.",
      fields: [
        { k: "maquinaId", label: "Máquina", ref: "maquinas", required: true }, { k: "data", label: "Data", type: "date", required: true, def: () => Store.today() },
        { k: "litros", label: "Litros", type: "number", min: 0.1, required: true },
        { k: "valor", label: "Valor (R$)", type: "money", min: 0, required: true, help: "Sugestão: litros × custo médio do diesel." },
        { k: "horimetro", label: "Horímetro", type: "number", min: 0 }, { k: "operador", label: "Operador", type: "select", options: funcionarios, required: true },
      ],
      cols: [
        { k: "data", label: "Data", render: (r) => dt(r.data) }, { k: "maquinaId", label: "Máquina", render: (r) => `<b>${esc(ref("maquinas", r.maquinaId))}</b>` },
        { k: "litros", label: "Litros", num: true, render: (r) => nf(r.litros, 1) + " L" }, { k: "valor", label: "Valor", num: true, render: (r) => brl(r.valor) },
        { k: "horimetro", label: "Horímetro", num: true, render: (r) => nf(r.horimetro) }, { k: "operador", label: "Operador" },
      ],
      busca: ["operador"], filtros: [{ k: "maquinaId", label: "Máquina", ref: "maquinas" }],
      total: (rows) => ["Total", nf(rows.reduce((a, r) => a + Number(r.litros), 0), 1) + " L · " + brl(rows.reduce((a, r) => a + Number(r.valor), 0))],
      aposSalvar: (r, novo) => {
        if (r.horimetro) { const m = Store.get("maquinas", r.maquinaId); if (m && r.horimetro > m.horimetro) Store.update("maquinas", m.id, { horimetro: r.horimetro }); }
        // Baixa do diesel no estoque (quando houver lote com saldo)
        if (novo) { const diesel = Store.list("produtos").find((p) => p.tipo === "Combustível"); const lote = diesel && Store.list("lotes").find((l) => l.produtoId === diesel.id && Store.saldoLote(l.id).disponivel >= r.litros);
          if (lote) Store.movimentar({ tipo: "Saída", loteId: lote.id, qtd: r.litros, origem: "Abastecimento " + ref("maquinas", r.maquinaId), data: r.data, obs: "Baixa automática" }); }
      },
    },
    funcionarios: { titulo: "Funcionários", singular: "funcionário", sub: "Equipe da propriedade e perfis de acesso.",
      fields: [
        { k: "nome", label: "Nome", required: true, span: 2 }, { k: "funcao", label: "Função", required: true },
        { k: "perfil", label: "Perfil", type: "select", options: ["Proprietário", "Gerente", "Administrativo", "Operador"], required: true },
        { k: "telefone", label: "Telefone" }, { k: "admissao", label: "Admissão", type: "date" },
        { k: "status", label: "Situação", type: "select", options: ["Ativo", "Inativo"], def: "Ativo", required: true },
      ],
      cols: [{ k: "nome", label: "Nome", render: (r) => `<b>${esc(r.nome)}</b>` }, { k: "funcao", label: "Função" }, { k: "perfil", label: "Perfil" }, { k: "telefone", label: "Telefone" }, { k: "status", label: "Situação", render: (r) => badge(r.status) }],
      busca: ["nome", "funcao"], filtros: [{ k: "perfil", label: "Perfil", options: ["Proprietário", "Gerente", "Administrativo", "Operador"] }],
      detalhe: (r) => Screens.relacionados("Tarefas", "tarefas", Store.list("tarefas").filter((t) => t.responsavel === r.nome), ["titulo", "prazo", "status"]),
    },
    tarefas: { titulo: "Tarefas", singular: "tarefa", sub: "Atividades atribuídas à equipe.", visao: "kanban",
      fields: [
        { k: "titulo", label: "Tarefa", required: true, span: 2 }, { k: "responsavel", label: "Responsável", type: "select", options: funcionarios, required: true },
        { k: "prazo", label: "Prazo", type: "date", required: true }, { k: "prioridade", label: "Prioridade", type: "select", options: ["Alta", "Média", "Baixa"], required: true, def: "Média" },
        { k: "status", label: "Situação", type: "select", options: ["A fazer", "Em andamento", "Concluída"], required: true, def: "A fazer" },
      ],
      cols: [
        { k: "titulo", label: "Tarefa", render: (r) => `<b>${esc(r.titulo)}</b>` }, { k: "responsavel", label: "Responsável" },
        { k: "prazo", label: "Prazo", render: (r) => dt(r.prazo) + (r.status !== "Concluída" && UI.diasAte(r.prazo) < 0 ? " " + badge("Atrasada") : "") },
        { k: "prioridade", label: "Prioridade", render: (r) => badge(r.prioridade) }, { k: "status", label: "Situação", render: (r) => badge(r.status) },
      ],
      busca: ["titulo", "responsavel"], filtros: [{ k: "responsavel", label: "Responsável", options: funcionarios }],
    },

    /* ===================== FINANCEIRO ===================== */
    lancamentos: { titulo: "Contas a pagar e receber", singular: "lançamento", sub: "Compras de insumos e combustível são aquisições (vão para o estoque); o custo é reconhecido no consumo.",
      fields: [
        { k: "tipo", label: "Tipo", type: "select", options: ["Pagar", "Receber"], required: true },
        { k: "descricao", label: "Descrição", required: true, span: 2 },
        { k: "categoria", label: "Categoria", type: "select", options: ["Insumos", "Sementes", "Combustível", "Mão de obra", "Serviços", "Manutenção", "Arrendamento", "Impostos", "Venda de grãos", "Outros"], required: true },
        { k: "valor", label: "Valor (R$)", type: "money", min: 0.01, required: true },
        { k: "vencimento", label: "Vencimento", type: "date", required: true },
        { k: "safraId", label: "Safra", ref: "safras", def: () => Store.state.config.safraAtiva },
        { k: "talhaoId", label: "Talhão (custo direto)", ref: "talhoes", blank: "Rateio por área" },
        { k: "status", label: "Situação", type: "select", options: ["Aberto", "Pago", "Recebido"], required: true, def: "Aberto", validate: (v, o) => (o.tipo === "Pagar" && v === "Recebido") || (o.tipo === "Receber" && v === "Pago") ? "Situação incompatível com o tipo" : "" },
      ],
      cols: [
        { k: "vencimento", label: "Vencimento", render: (r) => dt(r.vencimento) },
        { k: "descricao", label: "Descrição", render: (r) => `<b>${esc(r.descricao)}</b><small class="muted block">${esc(r.categoria)}${Store.CAT_AQUISICAO.includes(r.categoria) && r.tipo === "Pagar" ? " · aquisição" : ""}</small>` },
        { k: "tipo", label: "Tipo", render: (r) => r.tipo === "Pagar" ? '<span class="neg">A pagar</span>' : '<span class="pos">A receber</span>' },
        { k: "valor", label: "Valor", num: true, render: (r) => `<b class="${r.tipo === "Pagar" ? "neg" : "pos"}">${brl(r.valor)}</b>` },
        { k: "status", label: "Situação", render: (r) => r.status === "Aberto" && UI.diasAte(r.vencimento) < 0 ? badge("Atrasado") : badge(r.status) },
      ],
      ordenar: (a, b) => (a.status === "Aberto") !== (b.status === "Aberto") ? (a.status === "Aberto" ? -1 : 1) : a.status === "Aberto" ? a.vencimento.localeCompare(b.vencimento) : b.vencimento.localeCompare(a.vencimento),
      busca: ["descricao", "categoria"], filtros: [{ k: "tipo", label: "Tipo", options: ["Pagar", "Receber"] }, { k: "status", label: "Situação", options: ["Aberto", "Pago", "Recebido"] }, { k: "categoria", label: "Categoria", options: ["Insumos", "Sementes", "Combustível", "Mão de obra", "Serviços", "Manutenção", "Arrendamento", "Impostos", "Venda de grãos", "Outros"] }],
      kpis: (rows) => {
        const ab = rows.filter((r) => r.status === "Aberto");
        const pagar = ab.filter((r) => r.tipo === "Pagar").reduce((a, r) => a + r.valor, 0), receber = ab.filter((r) => r.tipo === "Receber").reduce((a, r) => a + r.valor, 0);
        const atras = ab.filter((r) => UI.diasAte(r.vencimento) < 0).reduce((a, r) => a + r.valor, 0);
        return [["A pagar em aberto", brl(pagar), "neg"], ["A receber em aberto", brl(receber), "pos"], ["Saldo previsto", brl(receber - pagar), receber - pagar >= 0 ? "pos" : "neg"], ["Em atraso", brl(atras), atras ? "neg" : ""]];
      },
      acoes: (r) => r.status === "Aberto" ? [{ label: r.tipo === "Pagar" ? "Registrar pagamento" : "Registrar recebimento", icon: "check", cls: "primary", onClick: async () => {
        if (!(await UI.confirmar(`Confirmar ${r.tipo === "Pagar" ? "pagamento" : "recebimento"} de ${brl(r.valor)} — ${r.descricao}?`))) return;
        Store.update("lancamentos", r.id, { status: r.tipo === "Pagar" ? "Pago" : "Recebido", baixadoEm: Store.today() }); UI.toast("Baixa registrada."); App.render();
      } }] : [],
    },
    orcamento: { titulo: "Orçamento", singular: "linha de orçamento", sub: "Orçamento por categoria e safra comparado ao realizado.", perm: "orcamento.editar",
      fields: [
        { k: "safraId", label: "Safra", ref: "safras", required: true, def: () => Store.state.config.safraAtiva },
        { k: "categoria", label: "Categoria", type: "select", options: ["Insumos", "Sementes", "Combustível", "Mão de obra", "Serviços", "Manutenção", "Arrendamento", "Impostos", "Outros"], required: true },
        { k: "valorPlanejado", label: "Valor orçado (R$)", type: "money", min: 0, required: true },
      ],
      custom: "orcamento",
    },

    /* ===================== PRODUÇÃO ===================== */
    colheitas: { titulo: "Colheita", singular: "registro de colheita", sub: "Produção colhida por talhão e destino de armazenagem.",
      fields: [
        { k: "safraId", label: "Safra", ref: "safras", required: true, def: () => Store.state.config.safraAtiva },
        { k: "talhaoId", label: "Talhão", ref: "talhoes", required: true }, { k: "data", label: "Data", type: "date", required: true, def: () => Store.today() },
        { k: "area", label: "Área colhida (ha)", type: "number", min: 0.01, required: true, validate: (v, o) => { const t = Store.get("talhoes", o.talhaoId); return t && v > t.area ? "Maior que a área do talhão" : ""; } },
        { k: "producaoSc", label: "Produção (sc 60 kg)", type: "number", min: 0, required: true },
        { k: "umidade", label: "Umidade (%)", type: "number", min: 0, max: 40 },
        { k: "armazemId", label: "Armazém de destino", ref: "armazens", required: true },
      ],
      validarExtra: (d) => {
        const ativo = Store.list("ordens").filter((o) => o.talhaoId === d.talhaoId && o.status === "Concluída").map(Store.prazosOrdem).find((p) => p && p.liberaColheita > d.data);
        return ativo ? "Carência vigente no talhão até " + dt(ativo.liberaColheita) + ". Colheita bloqueada." : "";
      },
      cols: [
        { k: "data", label: "Data", render: (r) => dt(r.data) }, { k: "talhaoId", label: "Talhão", render: (r) => `<b>${esc(ref("talhoes", r.talhaoId))}</b>` },
        { k: "safraId", label: "Safra", render: (r) => esc(ref("safras", r.safraId)) }, { k: "area", label: "Área", num: true, render: (r) => nf(r.area, 1) + " ha" },
        { k: "producaoSc", label: "Produção", num: true, render: (r) => nf(r.producaoSc) + " sc" }, { k: "prod", label: "sc/ha", num: true, render: (r) => `<b>${nf(r.producaoSc / r.area, 1)}</b>` },
        { k: "armazemId", label: "Armazém", render: (r) => esc(ref("armazens", r.armazemId)) },
      ],
      busca: [], filtros: [{ k: "safraId", label: "Safra", ref: "safras" }, { k: "talhaoId", label: "Talhão", ref: "talhoes" }],
      total: (rows) => ["Total colhido", nf(rows.reduce((a, r) => a + Number(r.producaoSc), 0)) + " sc"],
    },
    armazens: { titulo: "Armazenamento", singular: "armazém", sub: "Saldo = colheitas recebidas − contratos entregues.",
      fields: [{ k: "nome", label: "Nome", required: true, span: 2 }, { k: "tipo", label: "Tipo", type: "select", options: ["Próprio", "Terceiro"], required: true }, { k: "capacidadeSc", label: "Capacidade (sc)", type: "number", min: 1, required: true }, { k: "local", label: "Localização" }],
      cols: [
        { k: "nome", label: "Armazém", render: (r) => `<b>${esc(r.nome)}</b>` }, { k: "tipo", label: "Tipo" },
        { k: "saldo", label: "Saldo", num: true, render: (r) => nf(Store.saldoArmazem(r.id)) + " sc" },
        { k: "ocup", label: "Ocupação", render: (r) => r.capacidadeSc >= 999999 ? '<span class="muted">sem limite</span>' : `<div class="meter"><i style="width:${Math.min(100, (Store.saldoArmazem(r.id) / r.capacidadeSc) * 100)}%"></i></div> ${nf((Store.saldoArmazem(r.id) / r.capacidadeSc) * 100)}%` },
        { k: "local", label: "Local" },
      ],
      busca: ["nome"],
      detalhe: (r) => Screens.relacionados("Entradas (colheita)", "colheitas", Store.list("colheitas").filter((c) => c.armazemId === r.id), ["data", "producaoSc"]) + Screens.relacionados("Saídas (contratos)", "contratos", Store.list("contratos").filter((c) => c.armazemId === r.id), ["codigo", "qtdSc", "status"]),
    },
    contratos: { titulo: "Comercialização", singular: "contrato de venda", sub: "Contratos de venda de grãos; o recebimento gera conta a receber.",
      fields: [
        { k: "codigo", label: "Código", required: true }, { k: "comprador", label: "Comprador", required: true },
        { k: "safraId", label: "Safra", ref: "safras", required: true }, { k: "armazemId", label: "Armazém de origem", ref: "armazens", required: true },
        { k: "qtdSc", label: "Quantidade (sc)", type: "number", min: 1, required: true }, { k: "preco", label: "Preço (R$/sc)", type: "money", min: 0.01, required: true },
        { k: "entrega", label: "Data de entrega", type: "date", required: true },
        { k: "status", label: "Situação", type: "select", options: ["Contratado", "Entregue", "Cancelado"], def: "Contratado", required: true,
          validate: (v, o) => v === "Entregue" && Store.saldoArmazem(o.armazemId) < o.qtdSc ? "Saldo insuficiente no armazém" : "" },
      ],
      cols: [
        { k: "codigo", label: "Contrato", render: (r) => `<b>${esc(r.codigo)}</b>` }, { k: "comprador", label: "Comprador" },
        { k: "qtdSc", label: "Quantidade", num: true, render: (r) => nf(r.qtdSc) + " sc" }, { k: "preco", label: "Preço", num: true, render: (r) => brl(r.preco) + "/sc" },
        { k: "total", label: "Total", num: true, render: (r) => `<b>${brl(r.qtdSc * r.preco)}</b>` }, { k: "entrega", label: "Entrega", render: (r) => dt(r.entrega) },
        { k: "status", label: "Situação", render: (r) => badge(r.status) },
      ],
      busca: ["codigo", "comprador"], filtros: [{ k: "safraId", label: "Safra", ref: "safras" }, { k: "status", label: "Situação", options: ["Contratado", "Entregue", "Cancelado"] }],
      kpis: (rows) => { const v = rows.filter((r) => r.status !== "Cancelado"); const sc = v.reduce((a, r) => a + r.qtdSc, 0), tot = v.reduce((a, r) => a + r.qtdSc * r.preco, 0); return [["Volume contratado", nf(sc) + " sc", ""], ["Receita contratada", brl(tot), "pos"], ["Preço médio", brl(sc ? tot / sc : 0) + "/sc", ""]]; },
      acoes: (r) => r.status === "Contratado" && !Store.list("lancamentos").some((l) => l.contratoId === r.id) ? [{ label: "Gerar conta a receber", icon: "money", onClick: () => {
        Store.create("lancamentos", { tipo: "Receber", descricao: "Contrato " + r.codigo + " — " + r.comprador, categoria: "Venda de grãos", valor: Store.r2(r.qtdSc * r.preco), vencimento: r.entrega, status: "Aberto", safraId: r.safraId, talhaoId: "", contratoId: r.id });
        UI.toast("Conta a receber criada."); App.render(); } }] : [],
    },

    /* ===================== ADMINISTRAÇÃO ===================== */
    documentos: { titulo: "Documentos", singular: "documento", sub: "Licenças, contratos, laudos e certidões, com controle de validade.",
      fields: [
        { k: "nome", label: "Nome", required: true, span: 2 }, { k: "tipo", label: "Tipo", type: "select", options: ["Ambiental", "Licença", "Contrato", "Laudo", "Fiscal", "Outro"], required: true },
        { k: "vinculo", label: "Vínculo (fazenda, talhão…)" }, { k: "validade", label: "Validade", type: "date" },
        { k: "arquivo", label: "Arquivo", type: "file", span: 2, help: "INTEGRAÇÃO FUTURA: armazenamento de arquivos (S3/Drive). Nesta versão apenas o nome é registrado." },
      ],
      cols: [
        { k: "nome", label: "Documento", render: (r) => `<b>${esc(r.nome)}</b><small class="muted block">${esc(r.arquivo || "sem arquivo")}</small>` }, { k: "tipo", label: "Tipo" }, { k: "vinculo", label: "Vínculo" },
        { k: "validade", label: "Validade", render: (r) => !r.validade ? "—" : dt(r.validade) + " " + (UI.diasAte(r.validade) < 0 ? badge("Vencido") : UI.diasAte(r.validade) <= 30 ? badge("Vence em breve") : badge("Vigente")) },
      ],
      busca: ["nome", "vinculo"], filtros: [{ k: "tipo", label: "Tipo", options: ["Ambiental", "Licença", "Contrato", "Laudo", "Fiscal", "Outro"] }],
    },
  };
})();
