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
