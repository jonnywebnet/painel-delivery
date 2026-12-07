# Changelog

## 2026-12-07 — Fase 0 e Fase 1

### Adicionado

- Assistente de configuração inicial para perfis recém-criados, com nome do estabelecimento e seleção independente de atendimento presencial, balcão, delivery e retirada.
- Configuração central e tipada de modalidades e módulos opcionais; controles em Configurações, validação de dependências e exibição condicional do PDV na navegação.
- Venda de balcão no formulário existente sem exigir nome ou contato.
- Proteção da rota do PDV e validação das modalidades no serviço local.
- Migração Dexie v3 e compatibilidade de importação de backup v1; exportação agora usa backup v2.
- Testes `node:test` para defaults, normalização, dependências, canais e navegação.
- Documentação de plano, arquitetura, status e changelog.

### Preservado

- Dados e históricos locais; nenhum store foi apagado ou renomeado.
- Instalações anteriores não recebem o assistente inicial após a migração.
- Identidade visual, stack, estratégia de deploy e dependências de runtime.
- Rotas fundamentais atuais e pedidos históricos, inclusive de canais desligados.

### Limites desta entrega

Mesas, Comandas, Cozinha, Estoque e Funcionários aparecem como opções de configuração, mas suas funcionalidades operacionais pertencem às fases futuras explicitadas na interface/documentação. Não há sincronização, backend, processamento de pagamentos ou segurança multiusuário real.

## 2026-12-07 — Fase 2

### Adicionado

- Referência manual de mesa em pedidos presenciais, condicionada ao módulo Mesas; cadastro, mapa e ocupação continuam fora desta fase.
- Estado financeiro separado do estado operacional e trilha de recebimentos com método, valor, data, saldo e registro parcial/integral.
- Confirmação explícita para registrar recebimento não monetário no PDV; dinheiro só registra valor recebido quando cobre o total, sem contar troco como receita.
- Filtros financeiros e ledger no detalhe do pedido; Financeiro separa data da venda concluída da data do recebimento e expõe pendências/legados não conciliados.
- Migração Dexie v4, exportação de backup v3, importação compatível com v1/v2/v3 e novas colunas no CSV.
- Cinco testes de regras puras para pagamentos, além dos cinco testes existentes de módulos; `npm test` totaliza 10/10.

### Preservado

- Pedidos e stores existentes; a migração não apaga dados nem cria outro fluxo de pedido.
- Compatibilidade de leitura de backups antigos sem declarar como pagos os valores sem ledger.
- Stack, identidade visual e persistência local, sem backend, gateway ou dependência nova.

### Limites desta entrega

Recebimentos são registros locais confirmados pelo operador e não comprovantes de liquidação. Não há gateway, conciliação bancária, sincronização ou estorno/reembolso no ledger; valores recebidos apresentados no gráfico são brutos e reversões externas precisam de conciliação fora do app. Validação visual manual e teste de migração/importação em IndexedDB real permaneciam pendentes ao encerrar a Fase 2.

## 2026-12-07 — Fase 3

### Alterado

- Removida a tela de gestão de Clientes da navegação e das rotas; a URL antiga `/clientes` redireciona ao histórico de pedidos.
- PDV e simuladores deixaram de consultar/salvar cadastros. Os campos de cada pedido são capturados diretamente e não é obrigatório criar um perfil reutilizável.
- Repetição de pedidos concluídos usa o snapshot histórico de contato/local e preços/disponibilidade atuais dos itens.
- Backups com referências `customerId` órfãs limpam somente essa referência inválida, preservando o restante do pedido.

### Preservado

- Nenhum registro foi apagado. O store Dexie `customers`, referências de pedidos legados e a compatibilidade de backups continuam presentes.
- Pedidos existentes mantêm seus snapshots de cliente, modalidade, valores, itens, pagamentos e andamento; não houve migração de schema.
- Stack, persistência local, estilos da aplicação e dependências existentes.

### Validação registrada ao encerrar a Fase 3

`npm test` (11/11), `npm run build` e `git diff --check` passaram. As validações visuais e de IndexedDB foram então transferidas para a etapa de estabilização 3.5.

## 2026-12-07 — Fase 3.5 — estabilização intermediária (com pendências)

### Correção

- Corrigido o warning React de imagem sem origem (`src=""`) com o utilitário compartilhado `src/utils/productImage.ts`, aplicado em Cardápio, Visão geral e PDV.
- Depois da correção, o console apresentou apenas logs de conexão do Vite e a mensagem informativa padrão do React DevTools; não houve warning de imagem nem erro React observado.

### Validações executadas

- Migração real Dexie/IndexedDB v2→v3→v4 exercitada em perfil visitor sintético. Pedido legado `#1301`, snapshot de endereço e cinco eventos históricos foram preservados; sem ledger, ficou `Não conciliado`, recebido R$ 0,00 e saldo R$ 28,00.
- Importação v1 executada pela interface e confirmada. Exportação subsequente v3 apresentou 1 produto, 0 clientes, 1 pedido e 1 despesa; o pedido `#1301` manteve dados/histórico e ficou sem referência de cliente órfã.
- Importação v2 executada no mesmo perfil sintético e a interface exibiu “Backup validado e importado com sucesso”.
- Exportação v3 real concluída pela interface. O fixture v3 restaurável foi inspecionado localmente: versão 3, 13 produtos, 1 cliente, 5 pedidos (`#1301` e `#1400`–`#1403`), 2 despesas e módulos/modalidades habilitados.
- O pedido histórico foi verificado na interface após recarga: endereço/bairro, total R$ 28,00, R$ 0,00 recebido, saldo R$ 28,00 e cinco mudanças de estado foram exibidos.
- Foram exercitadas as modalidades Consumo local (mesa manual), Balcão, Entrega e Retirada sem criar cadastro reutilizável. Valores sintéticos: R$ 10,00 para Consumo local/Balcão/Retirada; Entrega R$ 10,00 + taxa R$ 8,00. Financeiro conferido, inclusive despesa sintética de R$ 3,00.
- Ativação/desativação de módulos, dependências inválidas, configuração reaberta após salvar, repetição de pedido com snapshot histórico e persistência após recarregar foram exercitados no perfil sintético.
- Exibição manual feita apenas em viewport 586×592 px, incluindo Configurações, Pedidos/histórico e detalhes; não representa validação completa de desktop/tablet/celular.
- `npm test`: 11/11; `npm run build`: aprovado; `git diff --check`: aprovado, com avisos informativos LF/CRLF do Windows.

### Limitações e pendências explícitas

- O usuário confirmou que aceitou a confirmação do fixture v3. O upload e uma leitura subsequente do navegador terminaram em `ACTION_IN_DOUBT`/`browser_target_cleanup_terminal`; a aba não foi reutilizada e o estado persistido após essa confirmação não pôde ser verificado independentemente. A aceitação do diálogo não é registrada como prova de importação concluída.
- O navegador integrado não permitiu redimensionamento para 1280, 768 e 375 px. É necessária uma sessão/viewport redimensionável para concluir a revisão responsiva.
- Um fixture legado sem o marcador `dummy-recipes-imported` fez o mecanismo de demonstração existente importar 12 receitas como produtos; isso não criou pedidos nem motivou alteração permanente de integração. O backup v3 contém os produtos resultantes.
- Nenhuma alteração foi feita em `main`, não houve push/merge, e a Fase 4 não foi iniciada.
