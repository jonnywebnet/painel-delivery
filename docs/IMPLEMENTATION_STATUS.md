# Status de implementação

**Branch:** `feat/modular-restaurant-management`
**Base auditada:** `origin/main` / `7af64597d80b5b8304a4fb310816d1928504dddb`
**Fase atual:** Fase 1 concluída; `npm test` (5/5) e `npm run build` aprovados. Validação visual e migração em IndexedDB real permanecem pendentes; não iniciar a Fase 2 sem autorização.

## Tarefas concluídas

### Fase 0 — Auditoria e preparação

- Atualizada a referência de `origin/main`; working tree estava limpa e HEAD coincidia com a versão remota.
- Confirmada a stack: React 19, TypeScript, Vite, React Router 7, Axios, Dexie/IndexedDB e deploy existente na Vercel.
- Mapeadas rotas, páginas, serviços, hook central, stores/índices Dexie e uso do PDV/pedidos.
- Confirmada separação local por perfil e identificados acessos Dexie em Settings e Menu que ainda não foram movidos à camada de serviço.
- Build-base executado antes das alterações: sucesso.

### Fase 1 — Sistema de módulos

- Criados assistente inicial de modalidades para perfis novos e seção de módulos nas Configurações.
- Criada configuração central tipada para canais e módulos, com defaults compatíveis e dependências validadas.
- Adicionada entrada dinâmica de PDV, proteção de rota por URL e ocultação das ações de criação quando indisponíveis.
- Formulário do PDV filtra modalidades habilitadas, valida disponibilidade na camada de serviço e permite venda de balcão sem cadastro obrigatório.
- Modalidades presencial, balcão, delivery e retirada são independentes; Delivery/Retirada também dependem do módulo operacional correspondente.
- Implementado Dexie v3 sem alteração de stores: migração normaliza a configuração sem limpar dados e marca instalações antigas como configuradas.
- Backups exportam versão 2 e importações mantêm compatibilidade com versão 1 sem apagar a nova configuração por ausência do campo.
- Bloqueada desativação de canais, salão/comandas quando houver pedidos relevantes em andamento após o onboarding.
- Atualizadas telas existentes para respeitar disponibilidade de criação, preservando filtros/históricos antigos.
- Criados cinco testes de unidade sem dependências novas.
- Criados os documentos de plano, arquitetura, status e changelog.

## Arquivos criados/alterados

- `docs/MASTER_PLAN.md`
- `docs/IMPLEMENTATION_STATUS.md`
- `docs/ARCHITECTURE.md`
- `docs/CHANGELOG.md`
- `tests/moduleConfig.test.mjs`
- `package.json`, `README.md`
- `src/App.tsx`, `src/types.ts`, `src/styles.css`
- `src/modules/moduleConfig.ts`
- `src/database/db.ts`, `src/database/seed.ts`
- `src/hooks/useRestaurantData.ts`
- `src/services/operations.ts`, `src/utils/operations.ts`
- `src/components/AppShell.tsx`, `src/components/Header.tsx`, `src/components/ModuleSettings.tsx`
- `src/routes/FeatureRoute.tsx`, `src/routes/ModuleSetupGate.tsx`
- `src/pages/ModuleSetup.tsx`, `Settings.tsx`, `NewOrder.tsx`, `Orders.tsx`, `Overview.tsx`, `Menu.tsx`

## Decisões técnicas

- Reutilizar `settings` key/value do Dexie em vez de criar tabela redundante; a versão do banco sobe para 3.
- Usar um catálogo/serviço puro em `moduleConfig.ts` para defaults, dependências e rotas visíveis; manter a validação no serviço de operações além da UI.
- Não criar páginas falsas de Mesas, Comandas, Cozinha, Estoque ou Funcionários nesta fase. As opções ficam configuráveis com indicação clara da fase que entregará a operação.
- Permitir histórico e dados antigos mesmo com canal desativado; bloquear novos pedidos pelo canal inativo.
- Manter pacote de dependências; testes usam `node:test` e o TypeScript já instalado.
- Manter backup v1 importável e escrever backup v2.

## Problemas encontrados / limitações conhecidas

- Não havia suíte automatizada antes. Foi incluída cobertura unitária para regras modulares; fluxos que dependem de IndexedDB real ainda precisam de teste de integração dedicado.
- Interface não foi exercitada em navegador/tablet nesta sessão; o build e os testes de domínio passaram. Validar onboarding, 375 px, tablets, rota direta bloqueada, persistência e migração visualmente antes de publicação.
- Há operações de categoria e exclusão de produto acessando Dexie diretamente em páginas existentes; documentadas como dívida técnica, sem refatoração ampla nesta fase.
- Controles locais são apenas funcionais na mesma base/perfil e não constituem segurança multiusuário nem sincronização.

## Testes realizados

- Antes de alterar: `npm run build` — aprovado.
- Após implementação: `npm test` — 5 testes aprovados, 0 falhas.
- Após implementação: `npm run build` — aprovado (TypeScript + Vite).
- `git diff --check` — sem erros de whitespace; Git exibiu somente avisos usuais de conversão LF/CRLF no Windows.
- Revalidação final após a documentação: `npm test` — 5 aprovados, 0 falhas; `npm run build` — aprovado; `git diff --check` — sem erros.

## Tarefas pendentes

- Revisão visual manual nos tamanhos 1440, 1280, 768 e 375 px.
- Validação de migração em banco legado com dados reais e teste manual de import/export de backups v1/v2.
- Fase 2 (reestruturação central de pedidos) somente após autorização explícita do usuário.

## Próxima tarefa recomendada

Após o commit desta fase, solicitar autorização explícita do usuário antes de iniciar a Fase 2. Não iniciar outras fases sem essa autorização.
