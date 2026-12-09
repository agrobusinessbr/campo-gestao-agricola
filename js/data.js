/* =========================================================================
   CAMPO — Gestão Agrícola
   data.js — DADOS DEMONSTRATIVOS (FICTÍCIOS)
   -------------------------------------------------------------------------
   Todos os registros abaixo são fictícios e servem apenas para demonstrar
   o funcionamento da interface. Nomes de produtos são genéricos
   ("Herbicida A", "Fungicida B"...) e NÃO representam recomendações.
   INTEGRAÇÃO FUTURA: substituir por carga inicial vinda da API/PostgreSQL.
   ========================================================================= */
(function () {
  const hoje = new Date();
  const d = (offsetDias) => {
    const x = new Date(hoje);
    x.setDate(x.getDate() + offsetDias);
    return x.toISOString().slice(0, 10);
  };
  const mes = (offsetMes, dia = 10) => {
    const x = new Date(hoje.getFullYear(), hoje.getMonth() + offsetMes, dia);
    return x.toISOString().slice(0, 10);
  };

  window.CAMPO_SEED = () => ({
    version: 3,
    empresa: { nome: "Agropecuária Modelo Ltda. (fictícia)", cnpj: "00.000.000/0001-00", unidadeArea: "ha" },

    /* ---------------- PROPRIEDADE ---------------- */
    fazendas: [
      { id: "faz1", nome: "Fazenda Modelo", municipio: "Rio Verde", uf: "GO", areaTotal: 720, areaProdutiva: 587.5, responsavel: "Carlos Mendes", car: "GO-5218805-XXXX", status: "Ativa" },
      { id: "faz2", nome: "Sítio Boa Vista", municipio: "Jataí", uf: "GO", areaTotal: 160, areaProdutiva: 128, responsavel: "Ana Ribeiro", car: "GO-5211909-XXXX", status: "Ativa" },
    ],
    unidades: [
      { id: "un1", fazendaId: "faz1", nome: "Sede / Galpão de insumos", tipo: "Armazém de insumos", obs: "Depósito principal com controle de acesso" },
      { id: "un2", fazendaId: "faz1", nome: "Lavoura Norte", tipo: "Área agrícola", obs: "Talhões 01 a 03" },
      { id: "un3", fazendaId: "faz2", nome: "Lavoura Única", tipo: "Área agrícola", obs: "" },
    ],
    safras: [
      { id: "sf1", nome: "Safra 2026/27", cultura: "Soja", inicio: mes(-2, 1), fim: mes(4, 30), status: "Em andamento", metaProdutividade: 68 },
      { id: "sf2", nome: "Safrinha 2027", cultura: "Milho", inicio: mes(3, 1), fim: mes(8, 30), status: "Planejada", metaProdutividade: 120 },
      { id: "sf0", nome: "Safra 2025/26", cultura: "Soja", inicio: mes(-14, 1), fim: mes(-8, 30), status: "Encerrada", metaProdutividade: 65 },
    ],
    culturas: [
      { id: "cu1", nome: "Soja", unidadeProducao: "sc 60 kg", ciclo: "110–130 dias" },
      { id: "cu2", nome: "Milho", unidadeProducao: "sc 60 kg", ciclo: "120–150 dias" },
    ],
    talhoes: [
      { id: "t1", fazendaId: "faz1", nome: "Talhão 01", area: 212.4, culturaAtual: "Soja", safraId: "sf1", solo: "Argiloso", status: "Em produção", poly: "40,40 260,30 280,190 60,210" },
      { id: "t2", fazendaId: "faz1", nome: "Talhão 02", area: 198.6, culturaAtual: "Soja", safraId: "sf1", solo: "Misto", status: "Em produção", poly: "290,30 520,50 500,200 290,190" },
      { id: "t3", fazendaId: "faz1", nome: "Talhão 03", area: 176.5, culturaAtual: "Soja", safraId: "sf1", solo: "Argiloso", status: "Em produção", poly: "60,225 280,205 300,360 80,380" },
      { id: "t4", fazendaId: "faz2", nome: "Talhão BV-01", area: 128, culturaAtual: "Pousio", safraId: "", solo: "Arenoso", status: "Pousio", poly: "315,210 505,215 520,370 320,375" },
    ],
    planejamento: [
      { id: "pl1", safraId: "sf1", talhaoId: "t1", atividade: "Dessecação", dataPrevista: mes(-2, 5), custoPlanejado: 18500, status: "Concluída" },
      { id: "pl2", safraId: "sf1", talhaoId: "t1", atividade: "Plantio", dataPrevista: mes(-2, 15), custoPlanejado: 96000, status: "Concluída" },
      { id: "pl3", safraId: "sf1", talhaoId: "t2", atividade: "Plantio", dataPrevista: mes(-2, 18), custoPlanejado: 89500, status: "Concluída" },
      { id: "pl4", safraId: "sf1", talhaoId: "t3", atividade: "Plantio", dataPrevista: mes(-2, 20), custoPlanejado: 80000, status: "Concluída" },
      { id: "pl5", safraId: "sf1", talhaoId: "t1", atividade: "Aplicação fungicida", dataPrevista: d(6), custoPlanejado: 32000, status: "Planejada" },
      { id: "pl6", safraId: "sf1", talhaoId: "t2", atividade: "Aplicação herbicida pós", dataPrevista: d(2), custoPlanejado: 21000, status: "Planejada" },
      { id: "pl7", safraId: "sf1", talhaoId: "t3", atividade: "Colheita", dataPrevista: mes(3, 10), custoPlanejado: 42000, status: "Planejada" },
    ],

    /* ---------------- INSUMOS ---------------- */
    fornecedores: [
      { id: "fo1", nome: "Distribuidora Cerrado Insumos (fictícia)", cnpj: "11.111.111/0001-11", contato: "Marcos", telefone: "(64) 99999-0001", cidade: "Rio Verde/GO" },
      { id: "fo2", nome: "AgroSul Comercial (fictícia)", cnpj: "22.222.222/0001-22", contato: "Juliana", telefone: "(64) 99999-0002", cidade: "Jataí/GO" },
      { id: "fo3", nome: "Posto Rodovia (fictício)", cnpj: "33.333.333/0001-33", contato: "Pedro", telefone: "(64) 99999-0003", cidade: "Rio Verde/GO" },
    ],
    produtos: [
      { id: "p1", nome: "Herbicida A", tipo: "Herbicida", formulacao: "SL", unidade: "L", ingrediente: "Ingrediente ativo X (fictício)", estoqueMinimo: 200, custoMedio: 38.5, carenciaDias: 30, reentradaHoras: 24, registro: "MAPA 0000-DEMO" },
      { id: "p2", nome: "Herbicida B", tipo: "Herbicida", formulacao: "WG", unidade: "kg", ingrediente: "Ingrediente ativo Y (fictício)", estoqueMinimo: 100, custoMedio: 92, carenciaDias: 60, reentradaHoras: 24, registro: "MAPA 0001-DEMO" },
      { id: "p3", nome: "Fungicida A", tipo: "Fungicida", formulacao: "SC", unidade: "L", ingrediente: "Ingrediente ativo Z (fictício)", estoqueMinimo: 150, custoMedio: 121, carenciaDias: 30, reentradaHoras: 48, registro: "MAPA 0002-DEMO" },
      { id: "p4", nome: "Fungicida B", tipo: "Fungicida", formulacao: "EC", unidade: "L", ingrediente: "Ingrediente ativo W (fictício)", estoqueMinimo: 80, custoMedio: 146, carenciaDias: 21, reentradaHoras: 24, registro: "MAPA 0003-DEMO" },
      { id: "p5", nome: "Inseticida A", tipo: "Inseticida", formulacao: "OD", unidade: "L", ingrediente: "Ingrediente ativo V (fictício)", estoqueMinimo: 60, custoMedio: 210, carenciaDias: 14, reentradaHoras: 24, registro: "MAPA 0004-DEMO" },
      { id: "p6", nome: "Adjuvante óleo", tipo: "Adjuvante", formulacao: "EC", unidade: "L", ingrediente: "Óleo vegetal (fictício)", estoqueMinimo: 100, custoMedio: 18, carenciaDias: 0, reentradaHoras: 0, registro: "—" },
      { id: "p7", nome: "Condicionador de calda", tipo: "Adjuvante", formulacao: "SL", unidade: "L", ingrediente: "Redutor de pH (fictício)", estoqueMinimo: 40, custoMedio: 24, carenciaDias: 0, reentradaHoras: 0, registro: "—" },
      { id: "p8", nome: "KCl 60%", tipo: "Fertilizante", formulacao: "Sólido", unidade: "kg", ingrediente: "Cloreto de potássio", estoqueMinimo: 5000, custoMedio: 3.1, carenciaDias: 0, reentradaHoras: 0, registro: "—" },
      { id: "p9", nome: "Semente Soja Cultivar X", tipo: "Semente", formulacao: "—", unidade: "kg", ingrediente: "—", estoqueMinimo: 0, custoMedio: 7.8, carenciaDias: 0, reentradaHoras: 0, registro: "RNC demo" },
      { id: "p10", nome: "Diesel S10", tipo: "Combustível", formulacao: "—", unidade: "L", ingrediente: "—", estoqueMinimo: 3000, custoMedio: 6.05, carenciaDias: 0, reentradaHoras: 0, registro: "—" },
    ],
    lotes: [
      { id: "l1", produtoId: "p1", codigo: "HA-2611-07", validade: mes(14), fornecedorId: "fo1", local: "Galpão A" },
      { id: "l2", produtoId: "p2", codigo: "HB-2603-11", validade: d(25), fornecedorId: "fo1", local: "Galpão A" },
      { id: "l3", produtoId: "p3", codigo: "FA-2609-02", validade: mes(18), fornecedorId: "fo2", local: "Galpão A" },
      { id: "l4", produtoId: "p4", codigo: "FB-2607-05", validade: mes(10), fornecedorId: "fo2", local: "Galpão A" },
      { id: "l5", produtoId: "p5", codigo: "IA-2608-01", validade: mes(12), fornecedorId: "fo2", local: "Galpão B" },
      { id: "l6", produtoId: "p6", codigo: "OL-2610-09", validade: mes(20), fornecedorId: "fo1", local: "Galpão B" },
      { id: "l7", produtoId: "p7", codigo: "CC-2605-03", validade: mes(8), fornecedorId: "fo1", local: "Galpão B" },
      { id: "l8", produtoId: "p8", codigo: "KCL-2609", validade: mes(36), fornecedorId: "fo1", local: "Barracão" },
      { id: "l9", produtoId: "p10", codigo: "TANQUE-01", validade: mes(6), fornecedorId: "fo3", local: "Tanque diesel" },
      { id: "l10", produtoId: "p3", codigo: "FA-2512-09", validade: d(-5), fornecedorId: "fo2", local: "Galpão A" },
    ],
    /* Movimentações: o saldo é SEMPRE calculado a partir delas (não há campo "saldo" editável). */
    movimentacoes: [
      { id: "m1", data: mes(-3, 2), tipo: "Entrada", produtoId: "p1", loteId: "l1", qtd: 1000, origem: "Compra CP-0031", usuario: "Carlos Mendes", obs: "" },
      { id: "m2", data: mes(-3, 2), tipo: "Entrada", produtoId: "p2", loteId: "l2", qtd: 120, origem: "Compra CP-0031", usuario: "Carlos Mendes", obs: "" },
      { id: "m3", data: mes(-3, 5), tipo: "Entrada", produtoId: "p3", loteId: "l3", qtd: 600, origem: "Compra CP-0032", usuario: "Carlos Mendes", obs: "" },
      { id: "m4", data: mes(-3, 5), tipo: "Entrada", produtoId: "p4", loteId: "l4", qtd: 240, origem: "Compra CP-0032", usuario: "Carlos Mendes", obs: "" },
      { id: "m5", data: mes(-3, 5), tipo: "Entrada", produtoId: "p5", loteId: "l5", qtd: 150, origem: "Compra CP-0032", usuario: "Carlos Mendes", obs: "" },
      { id: "m6", data: mes(-3, 6), tipo: "Entrada", produtoId: "p6", loteId: "l6", qtd: 400, origem: "Compra CP-0031", usuario: "Carlos Mendes", obs: "" },
      { id: "m7", data: mes(-3, 6), tipo: "Entrada", produtoId: "p7", loteId: "l7", qtd: 90, origem: "Compra CP-0031", usuario: "Carlos Mendes", obs: "" },
      { id: "m8", data: mes(-3, 8), tipo: "Entrada", produtoId: "p8", loteId: "l8", qtd: 30000, origem: "Compra CP-0030", usuario: "Carlos Mendes", obs: "" },
      { id: "m9", data: mes(-1, 3), tipo: "Entrada", produtoId: "p10", loteId: "l9", qtd: 15000, origem: "Compra CP-0034", usuario: "Carlos Mendes", obs: "" },
      { id: "m10", data: mes(-12, 3), tipo: "Entrada", produtoId: "p3", loteId: "l10", qtd: 40, origem: "Saldo safra anterior", usuario: "Carlos Mendes", obs: "" },
      { id: "m11", data: mes(-2, 6), tipo: "Saída", produtoId: "p1", loteId: "l1", qtd: 637, origem: "OP-0251", usuario: "João Pereira", obs: "Consumo real confirmado" },
      { id: "m12", data: mes(-1, 12), tipo: "Saída", produtoId: "p2", loteId: "l2", qtd: 55, origem: "OP-0258", usuario: "João Pereira", obs: "Consumo real confirmado" },
      { id: "m13", data: mes(-1, 12), tipo: "Saída", produtoId: "p6", loteId: "l6", qtd: 88, origem: "OP-0258", usuario: "João Pereira", obs: "Consumo real confirmado" },
      { id: "m14", data: mes(-1, 13), tipo: "Devolução", produtoId: "p2", loteId: "l2", qtd: 0, origem: "OP-0258", usuario: "João Pereira", obs: "Sem sobra" },
      { id: "m15", data: mes(-1, 20), tipo: "Ajuste", produtoId: "p7", loteId: "l7", qtd: -2, origem: "Inventário", usuario: "Carlos Mendes", obs: "Embalagem danificada — justificativa registrada" },
      { id: "m16", data: d(-1), tipo: "Reserva", produtoId: "p1", loteId: "l1", qtd: 297.9, origem: "OP-0262", usuario: "Carlos Mendes", obs: "Reserva para ordem liberada" },
      { id: "m17", data: d(-1), tipo: "Reserva", produtoId: "p7", loteId: "l7", qtd: 19.86, origem: "OP-0262", usuario: "Carlos Mendes", obs: "Reserva para ordem liberada" },
      { id: "m18", data: mes(-1, 15), tipo: "Saída", produtoId: "p10", loteId: "l9", qtd: 4200, origem: "Abastecimentos", usuario: "João Pereira", obs: "" },
    ],
    compras: [
      { id: "c1", codigo: "CP-0035", fornecedorId: "fo2", data: d(-3), previsao: d(4), status: "Aprovada", itens: [{ produtoId: "p3", qtd: 300, preco: 119 }, { produtoId: "p4", qtd: 60, preco: 144 }], obs: "" },
      { id: "c2", codigo: "CP-0036", fornecedorId: "fo1", data: d(-1), previsao: d(10), status: "Solicitada", itens: [{ produtoId: "p2", qtd: 80, preco: 90 }], obs: "Repor estoque mínimo" },
      { id: "c0", codigo: "CP-0034", fornecedorId: "fo3", data: mes(-1, 1), previsao: mes(-1, 3), status: "Recebida", itens: [{ produtoId: "p10", qtd: 15000, preco: 6.05 }], obs: "" },
    ],

    /* ---------------- OPERAÇÕES ---------------- */
    ordens: [
      { id: "o1", codigo: "OP-0251", tipo: "Pulverização", talhaoId: "t1", safraId: "sf1", data: mes(-2, 6), responsavel: "João Pereira", maquinaId: "mq2", areaPlanejada: 212.4, areaRealizada: 212.4, volumeCalda: 100, status: "Concluída", conclusao: mes(-2, 6),
        itens: [{ produtoId: "p1", dose: 3, loteId: "l1", qtdPlanejada: 637.2, qtdRealizada: 637 }], obs: "Dessecação pré-plantio", receituarioId: "r1",
        historico: [{ data: mes(-2, 4), usuario: "Carlos Mendes", acao: "Ordem criada" }, { data: mes(-2, 5), usuario: "Carlos Mendes", acao: "Ordem liberada — reserva de estoque" }, { data: mes(-2, 6), usuario: "João Pereira", acao: "Consumo real confirmado — baixa de estoque" }] },
      { id: "o2", codigo: "OP-0258", tipo: "Pulverização", talhaoId: "t3", safraId: "sf1", data: mes(-1, 12), responsavel: "João Pereira", maquinaId: "mq2", areaPlanejada: 176.5, areaRealizada: 176, volumeCalda: 120, status: "Concluída", conclusao: mes(-1, 12),
        itens: [{ produtoId: "p2", dose: 0.3, loteId: "l2", qtdPlanejada: 52.95, qtdRealizada: 55 }, { produtoId: "p6", dose: 0.5, loteId: "l6", qtdPlanejada: 88.25, qtdRealizada: 88 }], obs: "", receituarioId: "r2",
        historico: [{ data: mes(-1, 10), usuario: "Carlos Mendes", acao: "Ordem criada" }, { data: mes(-1, 11), usuario: "Carlos Mendes", acao: "Ordem liberada — reserva de estoque" }, { data: mes(-1, 12), usuario: "João Pereira", acao: "Consumo real confirmado — baixa de estoque" }] },
      { id: "o3", codigo: "OP-0262", tipo: "Pulverização", talhaoId: "t2", safraId: "sf1", data: d(2), responsavel: "João Pereira", maquinaId: "mq2", areaPlanejada: 198.6, areaRealizada: null, volumeCalda: 100, status: "Liberada",
        itens: [{ produtoId: "p1", dose: 1.5, loteId: "l1", qtdPlanejada: 297.9, qtdRealizada: null }, { produtoId: "p7", dose: 0.1, loteId: "l7", qtdPlanejada: 19.86, qtdRealizada: null }], obs: "Herbicida pós-emergente", receituarioId: "r3",
        historico: [{ data: d(-2), usuario: "Carlos Mendes", acao: "Ordem criada" }, { data: d(-1), usuario: "Carlos Mendes", acao: "Ordem liberada — reserva de estoque" }] },
      { id: "o4", codigo: "OP-0263", tipo: "Pulverização", talhaoId: "t1", safraId: "sf1", data: d(6), responsavel: "João Pereira", maquinaId: "mq2", areaPlanejada: 212.4, areaRealizada: null, volumeCalda: 120, status: "Planejada",
        itens: [{ produtoId: "p3", dose: 0.6, loteId: "l3", qtdPlanejada: 127.44, qtdRealizada: null }, { produtoId: "p6", dose: 0.5, loteId: "l6", qtdPlanejada: 106.2, qtdRealizada: null }], obs: "", receituarioId: "",
        historico: [{ data: d(0), usuario: "Carlos Mendes", acao: "Ordem criada" }] },
      { id: "o5", codigo: "OP-0260", tipo: "Adubação", talhaoId: "t2", safraId: "sf1", data: d(-4), responsavel: "Rafael Souza", maquinaId: "mq1", areaPlanejada: 198.6, areaRealizada: null, volumeCalda: 0, status: "Planejada",
        itens: [{ produtoId: "p8", dose: 100, loteId: "l8", qtdPlanejada: 19860, qtdRealizada: null }], obs: "Cobertura potássica (planejamento do responsável técnico)", receituarioId: "",
        historico: [{ data: d(-9), usuario: "Carlos Mendes", acao: "Ordem criada" }] },
    ],
    caderno: [
      { id: "cd1", data: mes(-1, 18), talhaoId: "t2", tipo: "Ocorrência operacional", descricao: "Chuva interrompeu operação na metade do talhão.", registradoPor: "João Pereira" },
      { id: "cd2", data: d(-6), talhaoId: "t1", tipo: "Visita técnica", descricao: "Visita do agrônomo responsável. Laudo arquivado em Documentos.", registradoPor: "Carlos Mendes" },
    ],
    compatibilidade: [
      { id: "cp1", a: "p1", b: "p7", status: "Compatível", fonte: "Bula do fabricante (exemplo)", condicao: "" },
      { id: "cp2", a: "p2", b: "p6", status: "Compatível", fonte: "Teste físico interno OP-0258", condicao: "" },
      { id: "cp3", a: "p3", b: "p6", status: "Condicionada", fonte: "Informação técnica do fabricante (exemplo)", condicao: "Somente com agitação contínua e calda preparada no dia." },
      { id: "cp4", a: "p4", b: "p2", status: "Incompatível", fonte: "Bula do fabricante (exemplo)", condicao: "Formação de precipitado." },
      { id: "cp5", a: "p3", b: "p5", status: "Condicionada", fonte: "Teste físico interno", condicao: "Respeitar ordem de adição; volume mínimo de 100 L/ha." },
    ],
    testesCalda: [
      { id: "tc1", data: mes(-1, 11), produtos: "Herbicida B + Adjuvante óleo", resultado: "Sem separação de fases após 30 min", responsavel: "João Pereira", obs: "Teste físico de garrafa — não garante eficácia nem segurança agronômica." },
    ],

    /* ---------------- GESTÃO AGRONÔMICA ---------------- */
    analises: [
      { id: "as1", talhaoId: "t1", data: mes(-5, 10), laboratorio: "Laboratório Solo Demo", ph: 5.6, mo: 3.1, p: 18, k: 0.32, v: 58, laudo: "LAB-2026-0112" },
      { id: "as2", talhaoId: "t2", data: mes(-5, 10), laboratorio: "Laboratório Solo Demo", ph: 5.2, mo: 2.6, p: 11, k: 0.21, v: 46, laudo: "LAB-2026-0113" },
      { id: "as3", talhaoId: "t3", data: mes(-5, 12), laboratorio: "Laboratório Solo Demo", ph: 5.8, mo: 3.4, p: 22, k: 0.36, v: 62, laudo: "LAB-2026-0114" },
    ],
    adubacoes: [
      { id: "ad1", talhaoId: "t1", safraId: "sf1", produtoId: "p8", dose: 100, epoca: "Cobertura V4", responsavelTecnico: "Eng. Agr. Paula Lima (fictícia)", status: "Planejada" },
      { id: "ad2", talhaoId: "t2", safraId: "sf1", produtoId: "p8", dose: 100, epoca: "Cobertura V4", responsavelTecnico: "Eng. Agr. Paula Lima (fictícia)", status: "Ordem gerada" },
    ],
    receituarios: [
      { id: "r1", numero: "RA-2026-0081", data: mes(-2, 3), agronomo: "Eng. Agr. Paula Lima (fictícia)", crea: "CREA-GO 0000/D", talhaoId: "t1", produtos: "Herbicida A", validade: mes(1, 3), arquivo: "receituario_RA0081.pdf" },
      { id: "r2", numero: "RA-2026-0095", data: mes(-1, 9), agronomo: "Eng. Agr. Paula Lima (fictícia)", crea: "CREA-GO 0000/D", talhaoId: "t3", produtos: "Herbicida B, Adjuvante óleo", validade: mes(2, 9), arquivo: "receituario_RA0095.pdf" },
      { id: "r3", numero: "RA-2026-0110", data: d(-3), agronomo: "Eng. Agr. Paula Lima (fictícia)", crea: "CREA-GO 0000/D", talhaoId: "t2", produtos: "Herbicida A, Condicionador de calda", validade: d(27), arquivo: "receituario_RA0110.pdf" },
    ],

    /* ---------------- MÁQUINAS E EQUIPE ---------------- */
    maquinas: [
      { id: "mq1", nome: "Trator 01", tipo: "Trator", marca: "Marca A", modelo: "7200", ano: 2019, horimetro: 6420, status: "Operando" },
      { id: "mq2", nome: "Pulverizador 01", tipo: "Pulverizador autopropelido", marca: "Marca B", modelo: "3030", ano: 2021, horimetro: 3150, status: "Operando" },
      { id: "mq3", nome: "Colheitadeira 01", tipo: "Colheitadeira", marca: "Marca A", modelo: "S680", ano: 2018, horimetro: 4890, status: "Em manutenção" },
      { id: "mq4", nome: "Caminhão 01", tipo: "Caminhão", marca: "Marca C", modelo: "24.280", ano: 2016, horimetro: 0, status: "Operando" },
    ],
    implementos: [
      { id: "im1", nome: "Plantadeira 18 linhas", tipo: "Plantadeira", maquinaId: "mq1", status: "Disponível" },
      { id: "im2", nome: "Distribuidor a lanço", tipo: "Distribuidor", maquinaId: "mq1", status: "Disponível" },
      { id: "im3", nome: "Plataforma 35 pés", tipo: "Plataforma de corte", maquinaId: "mq3", status: "Em revisão" },
    ],
    manutencoes: [
      { id: "mn1", maquinaId: "mq3", tipo: "Preventiva", descricao: "Revisão pré-colheita", data: d(-2), previsao: d(5), custo: 18400, status: "Em andamento", horimetro: 4890 },
      { id: "mn2", maquinaId: "mq1", tipo: "Preventiva", descricao: "Troca de óleo e filtros 6500 h", data: d(3), previsao: d(3), custo: 2300, status: "Agendada", horimetro: 6500 },
      { id: "mn3", maquinaId: "mq2", tipo: "Corretiva", descricao: "Substituição de bicos", data: mes(-1, 8), previsao: mes(-1, 8), custo: 1650, status: "Concluída", horimetro: 3090 },
      { id: "mn4", maquinaId: "mq4", tipo: "Preventiva", descricao: "Revisão freios", data: d(-6), previsao: d(-3), custo: 3100, status: "Agendada", horimetro: 0 },
    ],
    abastecimentos: [
      { id: "ab1", maquinaId: "mq1", data: d(-8), litros: 320, valor: 1936, horimetro: 6402, operador: "Rafael Souza" },
      { id: "ab2", maquinaId: "mq2", data: d(-5), litros: 280, valor: 1694, horimetro: 3140, operador: "João Pereira" },
      { id: "ab3", maquinaId: "mq1", data: d(-2), litros: 300, valor: 1815, horimetro: 6418, operador: "Rafael Souza" },
    ],
    funcionarios: [
      { id: "f1", nome: "Carlos Mendes", funcao: "Gerente de fazenda", perfil: "Gerente", telefone: "(64) 98888-0001", admissao: "2019-03-01", status: "Ativo" },
      { id: "f2", nome: "João Pereira", funcao: "Operador de pulverizador", perfil: "Operador", telefone: "(64) 98888-0002", admissao: "2021-07-12", status: "Ativo" },
      { id: "f3", nome: "Rafael Souza", funcao: "Tratorista", perfil: "Operador", telefone: "(64) 98888-0003", admissao: "2022-02-01", status: "Ativo" },
      { id: "f4", nome: "Ana Ribeiro", funcao: "Administrativo / Financeiro", perfil: "Administrativo", telefone: "(64) 98888-0004", admissao: "2020-09-15", status: "Ativo" },
    ],
    tarefas: [
      { id: "tf1", titulo: "Conferir inventário do Galpão A", responsavel: "Carlos Mendes", prazo: d(1), prioridade: "Alta", status: "A fazer" },
      { id: "tf2", titulo: "Calibrar pulverizador antes da OP-0262", responsavel: "João Pereira", prazo: d(1), prioridade: "Alta", status: "Em andamento" },
      { id: "tf3", titulo: "Enviar notas fiscais à contabilidade", responsavel: "Ana Ribeiro", prazo: d(4), prioridade: "Média", status: "A fazer" },
      { id: "tf4", titulo: "Limpeza do barracão de grãos", responsavel: "Rafael Souza", prazo: d(-1), prioridade: "Baixa", status: "Concluída" },
    ],

    /* ---------------- FINANCEIRO ---------------- */
    lancamentos: [
      { id: "lc1", tipo: "Pagar", descricao: "Compra CP-0031 — insumos", categoria: "Insumos", valor: 64800, vencimento: mes(-2, 10), status: "Pago", safraId: "sf1", talhaoId: "" },
      { id: "lc2", tipo: "Pagar", descricao: "Compra CP-0032 — defensivos", categoria: "Insumos", valor: 139500, vencimento: mes(-1, 10), status: "Pago", safraId: "sf1", talhaoId: "" },
      { id: "lc3", tipo: "Pagar", descricao: "Sementes soja", categoria: "Sementes", valor: 128000, vencimento: mes(-2, 15), status: "Pago", safraId: "sf1", talhaoId: "" },
      { id: "lc4", tipo: "Pagar", descricao: "Folha de pagamento", categoria: "Mão de obra", valor: 38500, vencimento: mes(0, 5), status: "Pago", safraId: "sf1", talhaoId: "" },
      { id: "lc5", tipo: "Pagar", descricao: "Diesel CP-0034", categoria: "Combustível", valor: 90750, vencimento: d(3), status: "Aberto", safraId: "sf1", talhaoId: "" },
      { id: "lc6", tipo: "Pagar", descricao: "Revisão colheitadeira", categoria: "Manutenção", valor: 18400, vencimento: d(12), status: "Aberto", safraId: "sf1", talhaoId: "" },
      { id: "lc7", tipo: "Pagar", descricao: "Arrendamento Talhão 03", categoria: "Arrendamento", valor: 52000, vencimento: d(-2), status: "Aberto", safraId: "sf1", talhaoId: "t3" },
      { id: "lc8", tipo: "Receber", descricao: "Venda antecipada — contrato VD-014", categoria: "Venda de grãos", valor: 210000, vencimento: mes(1, 20), status: "Aberto", safraId: "sf1", talhaoId: "", contratoId: "vd3" },
      { id: "lc9", tipo: "Receber", descricao: "Venda soja safra 25/26 — saldo", categoria: "Venda de grãos", valor: 186000, vencimento: mes(-1, 25), status: "Recebido", safraId: "sf0", talhaoId: "" },
      { id: "lc10", tipo: "Pagar", descricao: "Folha de pagamento", categoria: "Mão de obra", valor: 38500, vencimento: mes(1, 5), status: "Aberto", safraId: "sf1", talhaoId: "" },
      { id: "lc11", tipo: "Receber", descricao: "Venda milho safrinha (estoque)", categoria: "Venda de grãos", valor: 74000, vencimento: mes(-2, 22), status: "Recebido", safraId: "sf0", talhaoId: "" },
      /* Safra 2025/26 (encerrada) — custos consolidados importados do histórico */
      { id: "lh1", tipo: "Pagar", descricao: "Insumos aplicados — safra 25/26 (importação de histórico)", categoria: "Outros", valor: 1385000, vencimento: mes(-11, 20), status: "Pago", safraId: "sf0", talhaoId: "" },
      { id: "lh2", tipo: "Pagar", descricao: "Sementes safra 25/26", categoria: "Sementes", valor: 262000, vencimento: mes(-14, 15), status: "Pago", safraId: "sf0", talhaoId: "" },
      { id: "lh3", tipo: "Pagar", descricao: "Mão de obra safra 25/26", categoria: "Mão de obra", valor: 410000, vencimento: mes(-10, 5), status: "Pago", safraId: "sf0", talhaoId: "" },
      { id: "lh4", tipo: "Pagar", descricao: "Combustível e manutenção safra 25/26", categoria: "Manutenção", valor: 298000, vencimento: mes(-9, 28), status: "Pago", safraId: "sf0", talhaoId: "" },
      { id: "lh5", tipo: "Pagar", descricao: "Arrendamento Talhão 03 — 25/26", categoria: "Arrendamento", valor: 52000, vencimento: mes(-12, 10), status: "Pago", safraId: "sf0", talhaoId: "t3" },
      { id: "lh6", tipo: "Receber", descricao: "Contrato VD-012 — Trading X", categoria: "Venda de grãos", valor: 2560000, vencimento: mes(-7, 20), status: "Recebido", safraId: "sf0", talhaoId: "", contratoId: "vd1" },
      { id: "lh7", tipo: "Receber", descricao: "Contrato VD-013 — Cooperativa Y", categoria: "Venda de grãos", valor: 1244500, vencimento: mes(-6, 15), status: "Recebido", safraId: "sf0", talhaoId: "", contratoId: "vd2" },
    ],
    orcamento: [
      { id: "or1", safraId: "sf1", categoria: "Insumos", valorPlanejado: 245000 },
      { id: "or2", safraId: "sf1", categoria: "Sementes", valorPlanejado: 120000 },
      { id: "or3", safraId: "sf1", categoria: "Mão de obra", valorPlanejado: 231000 },
      { id: "or4", safraId: "sf1", categoria: "Combustível", valorPlanejado: 95000 },
      { id: "or5", safraId: "sf1", categoria: "Manutenção", valorPlanejado: 40000 },
      { id: "or6", safraId: "sf1", categoria: "Arrendamento", valorPlanejado: 52000 },
    ],

    /* ---------------- PRODUÇÃO ---------------- */
    armazens: [
      { id: "az1", nome: "Silo 01 — Fazenda Modelo", tipo: "Próprio", capacidadeSc: 40000, local: "Fazenda Modelo" },
      { id: "az2", nome: "Cooperativa (terceiro)", tipo: "Terceiro", capacidadeSc: 999999, local: "Rio Verde/GO" },
    ],
    colheitas: [
      { id: "ch1", safraId: "sf0", talhaoId: "t1", data: mes(-9, 12), area: 212.4, producaoSc: 13800, umidade: 13.5, armazemId: "az1" },
      { id: "ch2", safraId: "sf0", talhaoId: "t2", data: mes(-9, 16), area: 198.6, producaoSc: 11900, umidade: 14, armazemId: "az1" },
      { id: "ch3", safraId: "sf0", talhaoId: "t3", data: mes(-9, 20), area: 176.5, producaoSc: 11300, umidade: 13.8, armazemId: "az2" },
    ],
    contratos: [
      { id: "vd1", codigo: "VD-012", comprador: "Trading X (fictícia)", safraId: "sf0", qtdSc: 20000, preco: 128, entrega: mes(-7, 15), status: "Entregue", armazemId: "az1" },
      { id: "vd2", codigo: "VD-013", comprador: "Cooperativa Y (fictícia)", safraId: "sf0", qtdSc: 9500, preco: 131, entrega: mes(-6, 10), status: "Entregue", armazemId: "az2" },
      { id: "vd3", codigo: "VD-014", comprador: "Trading X (fictícia)", safraId: "sf1", qtdSc: 1600, preco: 131.25, entrega: mes(4, 15), status: "Contratado", armazemId: "az1" },
    ],

    /* ---------------- ADMINISTRAÇÃO ---------------- */
    documentos: [
      { id: "dc1", nome: "CAR — Fazenda Modelo", tipo: "Ambiental", vinculo: "Fazenda Modelo", validade: mes(24), arquivo: "car_fazenda_modelo.pdf" },
      { id: "dc2", nome: "Licença de armazenamento de defensivos", tipo: "Licença", vinculo: "Sede / Galpão de insumos", validade: d(20), arquivo: "licenca_deposito.pdf" },
      { id: "dc3", nome: "Contrato de arrendamento Talhão 03", tipo: "Contrato", vinculo: "Talhão 03", validade: mes(10), arquivo: "arrendamento_t03.pdf" },
    ],
    auditoria: [],
    config: { perfil: "Proprietário", usuario: "Carlos Mendes", fazendaAtiva: "todas", safraAtiva: "sf1" },
  });
})();
