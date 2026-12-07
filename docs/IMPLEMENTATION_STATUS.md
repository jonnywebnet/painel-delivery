# Status de implementação

**Branch:** `feat/modular-restaurant-management`
**Base auditada:** `origin/main` / `7af64597d80b5b8304a4fb310816d1928504dddb`
**Fase atual:** Fase 3.5 — estabilização intermediária registrada com pendências técnicas. A Fase 4 não foi iniciada e nenhuma alteração foi mesclada em `main`.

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

### Fase 3.5 — Estabilização intermediária

- Corrigido o warning React de imagem vazia (`src=""`) com `src/utils/productImage.ts`, compartilhado por `Menu.tsx`, `Overview.tsx` e `NewOrder.tsx`.
- Console do navegador após a correção: logs de conexão do Vite e aviso informativo padrão do React DevTools; nenhum warning React/`src=""` nem erro foi observado.
- Migração de IndexedDB v2→v3→v4 exercitada em perfil visitor sintético. Pedido legado `#1301` preservou snapshot/endereço e cinco eventos históricos; payment status continuou não conciliado, com R$ 0,00 recebido e saldo R$ 28,00.
- Backup v1 importado pela interface. Exportação subsequente v3 confirmou 1 produto, 0 clientes, 1 pedido e 1 despesa; `#1301` preservou total, endereço, histórico e snapshot, sem a referência órfã de cliente.
- Backup v2 selecionado e confirmação exata aceita; a interface exibiu “Backup validado e importado com sucesso”.
- Backup v3 real exportado pela interface. O fixture v3 restaurável foi validado localmente como versão 3, 13 produtos, 1 cliente, 5 pedidos (`#1301`, `#1400`–`#1403`) e 2 despesas. O usuário informou que aceitou a confirmação de importação v3; entretanto, não houve verificação independente do estado posterior na interface (limitação descrita abaixo).
- Quatro pedidos sintéticos sem cadastro reutilizável cobriram Consumo local (mesa “Mesa Sintética 3”, R$ 10,00), Balcão (R$ 10,00), Entrega (itens R$ 10,00 + taxa R$ 8,00) e Retirada (R$ 10,00). Os pedidos de Entrega/Retirada exigiram identificação; Entrega também exigiu endereço.
- Financeiro conferido com os registros sintéticos; após incluir uma despesa de teste de R$ 3,00, os totais atualizaram corretamente. Status operacional permaneceu separado do ledger.
- Módulos/modalidades foram desligados e reativados; PDV ofereceu só Consumo local e Balcão enquanto Delivery/Retirada estavam desligados; combinação inválida foi rejeitada. Configuração persistiu após reabrir/recarregar Configurações.
- Repetir pedido preencheu dados históricos e duas unidades do item sem enviar novo pedido.
- Interface observada em viewport 586×592 px, incluindo Configurações, Pedidos/histórico e detalhe de `#1301`; não houve viewport desktop/tablet/celular nos tamanhos-alvo.
- O fixture legado sem `dummy-recipes-imported` acionou a importação existente de 12 receitas de demonstração como produtos. Nenhum pedido foi criado por isso; o backup v3 exportado preserva os produtos resultantes e nenhuma integração externa foi alterada.

## Arquivos criados/alterados

- Documentação: `docs/MASTER_PLAN.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/ARCHITECTURE.md`, `docs/CHANGELOG.md`.
- Testes: `tests/moduleConfig.test.mjs`, `tests/orderPayments.test.mjs`, `tests/orderCustomers.test.mjs`.
- Tipos, rotas, componentes e serviços existentes das Fases 1–3, incluindo `src/database/db.ts`, `src/database/seed.ts` e `src/services/operations.ts`.
- Correção 3.5: `src/utils/productImage.ts`, `src/pages/Menu.tsx`, `src/pages/NewOrder.tsx`, `src/pages/Overview.tsx`.
- Temporários de teste (`public/phase35-fixture.html` e `vite.phase35.config.ts`) foram removidos e não devem entrar no commit. Fixtures/backups sintéticos ficaram em `.work/phase35`, fora do commit.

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
- Placeholder de produto é compartilhado para evitar imagem sem origem nas telas testadas; não foi adicionada dependência.

## Problemas encontrados / limitações conhecidas

- Não há processamento de pagamentos, conciliação bancária, reembolso/estorno no ledger ou sincronização entre dispositivos. Estornos feitos fora do app devem ser conciliados externamente; o painel de recebimentos é bruto.
- O upload do fixture v3 expirou e uma leitura seguinte retornou `ACTION_IN_DOUBT` com `browser_target_cleanup_terminal`. O usuário confirmou que aceitou o diálogo exato de importação; o alvo ficou bloqueado e não foi acessado novamente. Assim, o aceite manual está registrado, mas o resultado persistido do v3 não foi verificado independentemente.
- A janela do navegador integrado não pôde ser redimensionada. Só se observou 586×592 px; faltam revisões visuais em 1280, 768 e 375 px para desktop/tablet/celular.
- A inicialização de demonstração pode importar 12 receitas quando falta o marcador `dummy-recipes-imported`; isso foi observado na base sintética. Não foram gerados pedidos por esse evento e nenhuma integração externa foi alterada.
- Há operações de categoria e exclusão de produto acessando Dexie diretamente em páginas existentes; documentadas como dívida técnica, sem refatoração ampla nesta fase.
- Controles locais são apenas funcionais na mesma base/perfil e não constituem segurança multiusuário nem sincronização.

## Testes realizados

- `npm test` — 11 testes aprovados, 0 falhas.
- `npm run build` — aprovado (TypeScript + Vite, bundle de produção).
- `git diff --check` — aprovado sem erros de whitespace; Git exibiu avisos informativos de conversão LF/CRLF no Windows.
- Browser console — sem erros ou warning de imagem após a correção; somente logs informativos do Vite/React DevTools.
- IndexedDB real e import/export manual — migração v2→v3→v4; importação v1 e exportação v3 verificadas; importação v2 confirmada pela mensagem da interface; exportação v3 real verificada; importação v3 sem verificação posterior independente por bloqueio terminal do navegador.
- Testes manuais: pedido histórico e ledger, quatro modalidades, cadastro opcional, módulos/dependências/persistência e cálculos financeiros; viewport observada 586×592 px.

## Tarefas pendentes

- Verificar independentemente o estado após a importação v3 em um destino de navegador novo, explicitamente autorizado e independente do alvo bloqueado; não reutilizar nem criar alias para a aba fenced.
- Revisar a responsividade nas larguras de 1280, 768 e 375 px; é necessário fornecer uma sessão/viewport que permita redimensionamento.
- Não fazer merge em `main` sem autorização.

## Próxima tarefa recomendada

Após registrar o commit local da Fase 3.5, parar. Não iniciar a Fase 4 sem autorização explícita. As duas pendências de validação acima devem permanecer abertas até serem executadas.
