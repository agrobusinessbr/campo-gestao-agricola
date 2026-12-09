# Campo — Gestão Agrícola (protótipo funcional v1)

Interface SaaS de gestão administrativa e operacional para proprietários e gerentes de fazenda.
HTML5, CSS3 e JavaScript puro, sem dependências externas. Todos os dados são **fictícios**.

## Como executar
Abra `index.html` no navegador (duplo clique). Não precisa de servidor nem de internet.
Os dados ficam salvos no navegador (localStorage). Para voltar aos dados de demonstração, use
**Administração → Configurações → Restaurar dados de demonstração**.

## Estrutura
```
index.html            estrutura base e ordem de carregamento
styles.css            identidade visual (tema claro oficial), componentes e responsividade
js/data.js            dados demonstrativos (fictícios)
js/store.js           camada de dados e REGRAS DE NEGÓCIO (estoque, ordens, custos, permissões, auditoria)
js/ui.js              componentes: ícones, modais, formulários, tabelas, gráficos SVG, toasts
js/modules.js         menu lateral e definições dos cadastros (campos, colunas, filtros, validações)
js/screens-ops.js     Dashboard, Central de Decisões, Clima e mercado, Ordens, Preparo e Compatibilidade de calda, Calendário
js/screens-gestao.js  Estoque, Movimentações, Compras, Histórico de manejo, Financeiro, Produção, Mapas, IA, Administração
js/app.js             núcleo: layout, rotas (#/modulo/id), telas genéricas de listagem/detalhe/cadastro
```

## Regras de negócio implementadas
- Estoque controlado por **movimentações e lotes** (entrada, saída, reserva, liberação de reserva, devolução, ajuste justificado). Saldo nunca é digitado.
- Ordem: Planejada → Liberada (**reserva**) → Em execução → Concluída (**baixa pelo consumo real**). Cancelamento libera reservas.
- Quantidade = dose × área; planejado e realizado separados; área realizada recalcula a sugestão de consumo.
- Compatibilidade com 4 estados; **ausência de informação não é compatibilidade**; incompatível bloqueia a liberação.
- Preparo de calda com sequência orientativa por formulação (bula e responsável técnico prevalecem).
- Teste físico de calda registrado sem caráter de garantia.
- Carência e reentrada como controles separados.
- Custo médio ponderado recalculado a cada entrada.
- Custos sem dupla contagem: compras são aquisição (estoque); custo = consumo confirmado + abastecimentos + despesas operacionais.
- Dashboard 100% calculado; sem variação percentual quando não há histórico; filtro de talhão não afeta estoque, clima e dólar.
- Perfis Proprietário e Gerente (gerente não exclui, não aprova compras, não edita orçamento, não vê rentabilidade).
- Auditoria de todas as operações; movimentações e ordens liberadas não são sobrescritas.
- Assistente de IA não gera recomendações técnicas.

## Pontos de integração futura
Procure por `// API:` e `INTEGRAÇÃO FUTURA` no código:
- `store.js` — cada operação indica o endpoint REST correspondente (PostgreSQL).
- `screens-ops.js` — `clima()` e `dolar()`: previsão do tempo e cotações.
- `screens-gestao.js` — Mapas (GeoJSON/PostGIS, imagens de satélite) e `responder()` do assistente (modelo de linguagem).
- `modules.js` — campos de arquivo (armazenamento de documentos).
