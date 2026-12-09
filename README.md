# Campo — Gestão Agrícola (protótipo funcional v1)

Interface SaaS de gestão administrativa e operacional para proprietários e gerentes de fazenda.
HTML5, CSS3 e JavaScript puro, sem dependências externas. Todos os dados são **fictícios**.

## Como executar
Abra `index.html` no navegador (duplo clique).

Ou acesse pela internet (GitHub Pages): **https://agrobusinessbr.github.io/campo-gestao-agricola/**

O sistema tem dois modos:
- **Demonstração**: botão *Conhecer o sistema* na tela de login. Dados fictícios salvos só no navegador de quem acessa.
- **Google Planilhas**: a planilha da fazenda é o banco de dados, compartilhado pela equipe. Veja abaixo.

## Banco de dados no Google Planilhas

### 1. Criar a planilha e a API (feito uma vez, pelo proprietário)
1. Crie uma planilha em branco no Google Drive (ex.: "Campo — Fazenda Modelo").
2. Menu **Extensões → Apps Script**. Apague o conteúdo do arquivo `Código.gs` e cole todo o conteúdo de [`apps-script/Code.gs`](apps-script/Code.gs). Salve.
3. No seletor de funções, escolha **setup** e clique em **▶ Executar**. Autorize o acesso à planilha quando o Google pedir.
   - O setup cria uma aba para cada cadastro e as abas `config`, `usuarios` e `sessoes`.
   - O acesso inicial aparece no *Registro de execução*: usuário **admin** e uma **senha provisória**.
4. Clique em **Implantar → Nova implantação → tipo "App da Web"**:
   - *Executar como*: **Eu**
   - *Quem pode acessar*: **Qualquer pessoa**
   - Clique em **Implantar** e copie a **URL do App da Web** (termina em `/exec`).

> O acesso "Qualquer pessoa" é necessário para o sistema conversar com a planilha. A proteção é feita pelo **login com usuário e senha**: sem uma sessão válida, a API não entrega nem grava nada.

### 2. Conectar o sistema
Cole a URL em `js/config.js` (`apiUrl`). Assim a tela inicial pede só **usuário e senha**.
Entre com **admin** e a senha provisória; o sistema pede para criar uma senha pessoal.

Para começar com exemplos, use **Importar dados de demonstração** (aparece enquanto a planilha não tem talhões).

### 3. Equipe e perfis
Em **Administração → Usuários e acesso** (somente Proprietário):
- **Novo usuário**: nome, login, perfil (**Proprietário** ou **Gerente**) e uma senha provisória. O sistema mostra a mensagem pronta para enviar (link, usuário e senha).
- No primeiro acesso a pessoa cria a própria senha.
- Para bloquear alguém, desmarque **Acesso ativo**. Para quem esqueceu a senha, preencha **Redefinir senha**.
- Cada pessoa pode trocar a própria senha pelo link **Senha** no topo da tela.

Segurança: as senhas ficam na planilha apenas como hash com sal; 5 tentativas erradas bloqueiam o usuário por 10 minutos; a sessão dura 30 dias no aparelho (botão **Sair** encerra).
Perdeu a senha do admin? No Apps Script, execute **redefinirSenhaAdmin** e veja a nova senha provisória no registro.

### Regras garantidas pela planilha
- Gravações com trava: duas pessoas não gravam ao mesmo tempo.
- Saída e reserva de estoque só passam se o lote tiver saldo **na planilha** no momento da gravação.
- Movimentações de estoque e auditoria não podem ser alteradas nem excluídas.
- Somente o Proprietário exclui registros, altera os dados da empresa e gerencia usuários.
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
