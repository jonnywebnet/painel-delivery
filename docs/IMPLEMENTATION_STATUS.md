# Status de implementação

**Branch:** `feat/modular-restaurant-management`
**Base auditada:** `origin/main` / `7af64597d80b5b8304a4fb310816d1928504dddb`
**Fase atual:** Fase 3 concluída tecnicamente. `npm test` (11/11), `npm run build` e `git diff --check` aprovados. As validações visuais das fases 1–3 e a migração/importação em IndexedDB real continuam pendentes; a autorização para iniciar a Fase 3 não conclui essas validações.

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
- Implementado Dexie v3 sem alteração de stores; migração normaliza a configuração sem limpar dados e marca instalações antigas como configuradas.
- Backups exportam versão 2 e importações mantêm compatibilidade com versão 1 sem apagar a nova configuração por ausência do campo.
- Bloqueada desativação de canais, salão/comandas quando houver pedidos relevantes em andamento após o onboarding.
- Atualizadas telas existentes para respeitar disponibilidade de criação, preservando filtros/históricos antigos.
- Criados cinco testes de unidade sem dependências novas.

### Fase 2 — Pedido central, andamento e recebimentos

- Reutilizado o pedido existente para modalidades mesa/presencial, balcão, delivery e retirada; o estado operacional do pedido permanece independente do estado financeiro.
- Incluída referência manual de mesa para pedidos presenciais quando o módulo Mesas está ativo. Não foi criada gestão de cadastro, ocupação ou áreas; isso permanece na fase de salão.
- Adicionados estado financeiro `pending`, `partially_paid`, `paid` e `unverified`, trilha de recebimentos com método/valor/data, saldo restante e registro de pagamentos parciais ou integrais.
- Dinheiro informado no PDV registra o total devido como recebido somente quando o valor em dinheiro informado cobre o pedido; outras formas só geram recebimento quando há confirmação explícita. O troco não é contado como receita.
- Validações no serviço rejeitam recebimentos inválidos/excedentes, recebimentos em pedidos cancelados, conciliação de legado sem confirmação e referência de mesa fora do canal presencial/módulo habilitado.
- Filtros de pedidos distinguem método informado de estado do pagamento. Detalhes exibem ledger, valor recebido, saldo e ação de recebimento.
- Financeiro mantém vendas por data de conclusão e mostra recebimentos registrados por data/método, saldos pendentes e valores legados sem conciliação; CSV inclui campos operacionais e financeiros separados.
- Pedidos legados sem trilha de recebimento migram como `unverified`, sem inferir que foram pagos ou estão pendentes. Dados locais não são apagados.
- Implementada migração Dexie v4, backup exportado v3 e importação compatível com v1/v2/v3, normalizando os estados e validando a trilha nova.
- Adicionados testes de soma/saldo, estados financeiros, incongruência legada e limites de recebimento.

### Fase 3 — Cadastro opcional e preservação do histórico

- Removida a página de Clientes da navegação e das rotas carregadas; o endereço antigo `/clientes` redireciona para `/pedidos`.
- Removida a dependência do PDV, dos simuladores e do hook de dados na tabela de clientes. `CreateOrderInput` não aceita novo vínculo `customerId`; cada pedido novo grava seus próprios dados.
- A repetição de pedido concluído parte do snapshot histórico de nome, telefone, endereço e bairro e aplica preços/disponibilidade atuais dos produtos.
- A tabela Dexie `customers`, o campo opcional `Order.customerId` em registros legados e a coleção `customers` em backups foram preservados. Não houve limpeza de dados, migração de schema ou alteração da versão Dexie v4.
- Importação de backup remove apenas referências `customerId` sem cadastro correspondente, sem alterar o restante do pedido; há teste automatizado para preservar snapshot e registro original.
- Nenhuma dependência foi adicionada.

## Arquivos criados/alterados

- `docs/MASTER_PLAN.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/ARCHITECTURE.md`, `docs/CHANGELOG.md`, `README.md`
- `tests/moduleConfig.test.mjs`, `tests/orderPayments.test.mjs`, `tests/orderCustomers.test.mjs`
- `src/App.tsx`, `src/types.ts`
- `src/modules/moduleConfig.ts`, `src/utils/orderPayments.ts`, `src/utils/orderCustomers.ts`
- `src/database/db.ts`, `src/database/seed.ts`
- `src/hooks/useRestaurantData.ts`
- `src/services/operations.ts`, `src/utils/operations.ts`
- `src/components/AppShell.tsx`, `src/components/Header.tsx`, `src/components/ModuleSettings.tsx`
- `src/routes/FeatureRoute.tsx`, `src/routes/ModuleSetupGate.tsx`
- Páginas de Configurações, PDV, Pedidos, Financeiro, Visão geral, Cardápio e onboarding atualizadas; `src/pages/Customers.tsx` removido.
- A remoção da página não removeu tabela/store, registros locais ou snapshots históricos.

## Decisões técnicas

- Reutilizar `settings` key/value do Dexie em vez de criar tabela redundante; versões Dexie 3 e 4 mantêm stores atuais.
- Usar catálogo/serviço puro em `moduleConfig.ts` para defaults, dependências e rotas visíveis; manter validação no serviço de operações além da UI.
- Não criar páginas falsas de Mesas, Comandas, Cozinha, Estoque ou Funcionários nesta fase.
- A referência de mesa nesta fase é texto manual de até 40 caracteres em pedido presencial; cadastro e ocupação pertencem à fase 4.
- Recebimentos são registros locais de confirmação humana, não transações de gateway, integração bancária ou prova externa de liquidação.
- Não registrar como pago histórico anterior sem ledger. Backup v1/v2 migra sem recebimentos comprovados; versão 3 valida e normaliza o novo ledger.
- Remover a interface `/clientes`, mas preservar `db.customers`, a compatibilidade de backup e os snapshots de pedidos legados; não criar migração destrutiva.
- Pedidos novos não recebem `customerId`. A repetição consulta os dados salvos no próprio pedido; preço e disponibilidade dos itens continuam atuais.
- Manter pacote de dependências; testes usam `node:test` e o TypeScript já instalado.
- Receita de vendas continua baseada em pedidos concluídos; o painel de recebimentos apresenta valores brutos registrados por data do recebimento e não desconta estornos.

## Problemas encontrados / limitações conhecidas

- Não há processamento de pagamentos, conciliação bancária, reembolso/estorno no ledger ou sincronização entre dispositivos. Estornos feitos fora do app devem ser conciliados externamente; o painel de recebimentos é bruto.
- A migração v4 e importação de backup foram revisadas no código e compiladas, mas não exercitadas em banco IndexedDB real com dados locais; manter backup externo antes de qualquer teste manual.
- A interface não foi exercitada em navegador/tablet nesta sessão. Revisar desktop e larguras de 1280, 768 e 375 px antes de publicar; isso inclui o PDV ajustado na Fase 3.
- Há operações de categoria e exclusão de produto acessando Dexie diretamente em páginas existentes; documentadas como dívida técnica, sem refatoração ampla nesta fase.
- Controles locais são apenas funcionais na mesma base/perfil e não constituem segurança multiusuário nem sincronização.

## Testes realizados

- `npm test` — 11 testes aprovados, 0 falhas (5 de módulos/navegação, 1 de referência em backup e 5 de pagamentos/financeiro).
- `npm run build` — aprovado (TypeScript + Vite, bundle de produção).
- `git diff --check` — sem erros de whitespace; Git exibiu apenas avisos de conversão LF/CRLF no Windows.
- Não foram executados testes visuais manuais, teste de integração Dexie em navegador, importação real de backups nem publicação/deploy.

## Tarefas pendentes

- Revisão visual manual nos tamanhos desktop, 1280, 768 e 375 px, incluindo modo escuro.
- Validar migração de um banco legado e importação/exportação de backups v1/v2/v3 em IndexedDB real, após cópia externa dos dados.
- Não fazer merge em `main` sem autorização.

## Próxima tarefa recomendada

Após registrar o commit desta fase, parar e solicitar autorização explícita antes de iniciar a Fase 4. As validações visuais e em IndexedDB real devem permanecer abertas até serem executadas.
