# Campo — Gestão Agrícola (protótipo funcional v1)

Interface SaaS de gestão administrativa e operacional para proprietários e gerentes de fazenda.
HTML5, CSS3 e JavaScript puro, sem dependências externas. Todos os dados são **fictícios**.

## Como executar
Abra `index.html` no navegador (duplo clique).

O sistema tem dois modos:
- **Demonstração** (padrão): dados fictícios salvos só no navegador. Não precisa de internet.
- **Google Planilhas**: a planilha da fazenda é o banco de dados, compartilhado pela equipe. Veja abaixo.

## Banco de dados no Google Planilhas

### 1. Criar a planilha e a API (feito uma vez, pelo proprietário)
1. Crie uma planilha em branco no Google Drive (ex.: "Campo — Fazenda Modelo").
2. Menu **Extensões → Apps Script**. Apague o conteúdo do arquivo `Código.gs` e cole todo o conteúdo de [`apps-script/Code.gs`](apps-script/Code.gs). Salve.
3. No seletor de funções, escolha **setup** e clique em **▶ Executar**. Autorize o acesso à planilha quando o Google pedir.
   - O setup cria uma aba para cada cadastro, a aba `config` e a aba `usuarios`.
   - A **chave de acesso do Proprietário** aparece no *Registro de execução* e também na aba `usuarios`.
4. Clique em **Implantar → Nova implantação → tipo "App da Web"**:
   - *Executar como*: **Eu**
   - *Quem pode acessar*: **Qualquer pessoa**
   - Clique em **Implantar** e copie a **URL do App da Web** (termina em `/exec`).

> O acesso "Qualquer pessoa" é necessário para o sistema conversar com a planilha. A proteção é feita pelas **chaves de acesso**: sem uma chave válida, a API não entrega nem grava nada.

### 2. Conectar o sistema
Abra o sistema → **Administração → Configurações → Conectar Google Planilha**, informe a URL e a chave.
Ou, para não precisar digitar a URL em cada aparelho, cole-a em `js/config.js` (`apiUrl`).

Para começar com exemplos, use **Importar dados de demonstração** (aparece enquanto a planilha não tem talhões).

### 3. Equipe e perfis
Na aba `usuarios`, cada linha é uma pessoa: `nome`, `perfil` (**Proprietário** ou **Gerente**), `chave` e `ativo` (sim/não).
Para gerar uma chave nova, execute a função **gerarChave** no Apps Script e copie do registro. Para bloquear alguém, coloque `não` em `ativo`.

### Regras garantidas pela planilha
- Gravações com trava: duas pessoas não gravam ao mesmo tempo.
- Saída e reserva de estoque só passam se o lote tiver saldo **na planilha** no momento da gravação.
- Movimentações de estoque e auditoria não podem ser alteradas nem excluídas.
- Somente o Proprietário exclui registros e altera os dados da empresa.
- Se a planilha recusar uma gravação, o sistema avisa e recarrega os dados corretos.
- Quando outra pessoa altera a planilha, o sistema mostra o aviso **Atualizar agora**.

### Atualizando o Apps Script
Depois de colar uma versão nova do `Code.gs`, vá em **Implantar → Gerenciar implantações → editar → Versão: Nova versão → Implantar**. A URL continua a mesma.

## Estrutura
```
index.html            estrutura base e ordem de carregamento
apps-script/Code.gs   API da Google Planilha (cole no Apps Script da planilha)
js/config.js          URL do App da Web (opcional) e intervalo de verificação
styles.css            identidade visual (tema claro oficial), componentes e responsividade
js/data.js            dados demonstrativos (fictícios)
js/store.js           REGRAS DE NEGÓCIO e sincronização com a planilha (estoque, ordens, custos, permissões, auditoria)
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
Procure por `INTEGRAÇÃO FUTURA` no código:
- `store.js` — toda leitura e gravação passa por aqui; para migrar a um banco PostgreSQL, basta trocar a API mantendo o mesmo formato de operações.
- `screens-ops.js` — `clima()` e `dolar()`: previsão do tempo e cotações.
- `screens-gestao.js` — Mapas (GeoJSON/PostGIS, imagens de satélite) e `responder()` do assistente (modelo de linguagem).
- `modules.js` — campos de arquivo (armazenamento de documentos).
