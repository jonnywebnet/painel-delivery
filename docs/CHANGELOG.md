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

Recebimentos são registros locais confirmados pelo operador e não comprovantes de liquidação. Não há gateway, conciliação bancária, sincronização ou estorno/reembolso no ledger; valores recebidos apresentados no gráfico são brutos e reversões externas precisam de conciliação fora do app. Validação visual manual e teste de migração/importação em IndexedDB real permanecem pendentes.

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

### Validação e limites

`npm test` (11/11), `npm run build` e `git diff --check` passaram. Revisão visual e teste de importação/migração usando IndexedDB real continuam pendentes, inclusive para as fases anteriores.
