# Arquitetura atual e evolução modular

## Estado auditado

O repositório usa React 19, TypeScript, Vite, React Router DOM 7, Axios, Dexie 4 e `dexie-react-hooks`. A aplicação não tem backend de negócio: produtos, clientes, pedidos, despesas, configurações e metadados ficam em IndexedDB separado por perfil (`visitor` ou `user-<id>`). Não há sincronização entre dispositivos.

### Rotas encontradas

- `/login` — autenticação e entrada como visitante.
- `/` — Visão geral.
- `/pedidos` — quadro Kanban/lista, detalhes, histórico e transições existentes.
- `/novo-pedido` — PDV/formulário local, agora protegido pelo módulo `pos`.
- `/cardapio` — catálogo local.
- `/clientes` — rota legada redirecionada para `/pedidos`; a página de gestão foi removida na fase 3.
- `/financeiro` — vendas concluídas, recebimentos registrados, despesas e CSV.
- `/configuracoes` — preferências, categorias, backup e restauração.
- `/configuracao-inicial` — assistente apenas para perfis novos.

As rotas operacionais ficam dentro de `ProtectedRoute`, `ModuleSetupGate` e `AppShell`. O acesso direto a `/novo-pedido` também passa por `FeatureRoute`; quando PDV ou todas as modalidades operacionais estão indisponíveis, o acesso retorna a Configurações.

## Camadas e responsabilidades

- `src/App.tsx`: composição, carregamento lazy e rotas.
- `src/components/AppShell.tsx` e `Header.tsx`: navegação, identidade, avisos e shell responsivo.
- `src/hooks/useRestaurantData.ts`: seleciona o perfil, inicializa dados e observa produtos, pedidos, despesas e configurações via `useLiveQuery`.
- `src/database/db.ts`: schema/versionamento Dexie.
- `src/database/seed.ts`: defaults e dados locais de demonstração.
- `src/services/operations.ts`: escrita e regras locais para pedidos, produtos, despesas, configurações e backup; cadastros de clientes persistem para compatibilidade, sem gestão na interface.
- `src/modules/moduleConfig.ts`: catálogo tipado, defaults, normalização, dependências, disponibilidade e navegação visível.
- `src/utils/orderPayments.ts`: regras puras para ledger, saldo, limites e estados financeiros.
- `src/pages/*`: páginas e fluxos existentes.

A auditoria encontrou acesso Dexie direto em `Settings.tsx` (consulta/transferência de categoria) e `Menu.tsx` (exclusão de produto), além do hook. Essa exceção antecede esta fase e deve ser considerada em futuras refatorações de serviços.

## Modelo de configuração

`RestaurantSettings.modules` contém:

- `modes`: `dine_in`, `counter`, `delivery`, `pickup`.
- `features`: `tables`, `tabs`, `pos`, `kitchen`, `inventory`, `delivery`, `pickup`, `employees`.

As cinco páginas fundamentais restantes permanecem disponíveis; Clientes saiu da navegação na fase 3. O PDV é uma entrada configurável; Delivery e Retirada restringem a criação do respectivo pedido. Os módulos Mesas, Comandas, Cozinha, Estoque e Funcionários podem ser preparados nas configurações, mas suas páginas operacionais pertencem às fases posteriores e ainda não são anunciadas como prontas.

Dependências verificadas centralmente:

- Mesas e salão exige modalidade presencial.
- Comandas exige Mesas e salão.
- Operação de Delivery/Retirada exige o canal correspondente.
- PDV exige uma modalidade disponível para criar pedidos.
- Cozinha e Estoque não dependem de Delivery.

A configuração é atualizada em Configurações e aplicada ao salvar. As regras também são verificadas no serviço `createOrder`, não apenas nos controles visuais. Pedidos antigos continuam consultáveis.

## Persistência, migração e backup

A base local está na versão 4 do Dexie. A v3 manteve os stores e índices existentes, normalizou a configuração dos módulos e marcou instalações antigas como já iniciadas. A v4 mantém os stores, adiciona índice de `paymentStatus` e migra pedidos antigos sem trilha de recebimentos para `unverified`; pedidos sem valor devido ficam `paid`. Referências de mesa antigas recebem string vazia. Nenhum pedido ou store é apagado pela migração.

Backups são exportados na versão 3. Importação aceita versões 1, 2 e 3. Backups legados sem ledger não inventam pagamentos: valores devidos são marcados como não conciliados, enquanto versões recentes são normalizadas a partir da trilha validada. A substituição é transacional e exige a confirmação já existente.

Na estabilização 3.5, a migração de schema v2→v3→v4 foi exercitada em IndexedDB real do perfil visitor sintético. O pedido legado `#1301` permaneceu com snapshot/endereço e cinco eventos históricos; sem ledger, continuou `unverified`, recebido R$ 0,00 e saldo R$ 28,00. A importação do backup v1 foi confirmada na interface e uma exportação subsequente v3 mostrou 1 produto, 0 clientes, 1 pedido e 1 despesa, preservando o pedido `#1301` e removendo apenas a referência órfã de cliente. A interface também confirmou a importação v2.

Uma exportação v3 real foi concluída e inspecionada: o fixture contém 13 produtos, 1 cliente, 5 pedidos (`#1301`, `#1400`–`#1403`) e 2 despesas. O usuário confirmou que aceitou a confirmação da importação v3, mas a aba do navegador ficou em `ACTION_IN_DOUBT` com `browser_target_cleanup_terminal` antes de uma verificação posterior da interface. Portanto, a aceitação do diálogo é registrada, mas o resultado persistido da importação v3 não é declarado verificado.

## Pedido, andamento e recebimentos — fase 2

O `Order` existente continua sendo o centro do fluxo para presencial/mesa, balcão, delivery e retirada. O status operacional (`new`, `preparing`, `ready`, `out_for_delivery`, `completed`, `cancelled`) é independente do status financeiro (`pending`, `partially_paid`, `paid`, `unverified`). O andamento existente não foi duplicado.

`tableReference` é texto local manual de até 40 caracteres e só pode ser gravado em pedido presencial quando Mesas está habilitado. Não há cadastro de mesas, mapa de salão, ocupação, comanda nem reserva; essas funções ficam para a fase 4.

`payments` armazena cada recebimento confirmado (`id`, método, valor em centavos e data ISO). Dinheiro no PDV registra como recebido até o total do pedido quando o valor informado cobre a venda; Pix/crédito/débito só registram recebimento com confirmação explícita. O troco informado não é somado como receita. No detalhe, o operador pode registrar recebimentos parciais; o serviço valida saldo positivo, limite do pedido e proteção de pedidos cancelados. Histórico legado requer confirmação manual de conciliação antes de adicionar recebimento.

No Financeiro, vendas continuam sendo reconhecidas pela data de conclusão e receitas/custos calculados usam pedidos concluídos. O quadro de formas de pagamento apresenta valores brutos do ledger pela data efetiva do registro. Pendências e pedidos legados não conciliados são expostos separadamente. Não há suporte a reembolso/estorno no ledger; valores exibidos como recebidos são brutos e reversões externas devem ser conciliadas fora do app. O CSV separa status operacional, estado financeiro, modalidade, mesa, forma informada, recebimentos e valor recebido.

Os recebimentos são registros locais de confirmação humana: não são gateway, conciliação bancária ou comprovante de liquidação. Dados não sincronizam e não constituem autorização multiusuário.

## Pedido de balcão na fase 1

O tipo de modalidade ganhou `counter`, com preço/fotografia já preservados no modelo atual. O formulário apresenta apenas modalidades habilitadas. Balcão não exige nome ou contato e recebe um identificador legível local (“Venda no balcão”) quando o nome é omitido. Delivery requer nome e endereço; retirada requer nome/identificação; telefone é opcional. A fase 2 preserva esse comportamento e acrescenta o ledger desacoplado do andamento operacional.

## Cadastro opcional e preservação do histórico — fase 3

A interface de gerenciamento `/clientes` foi removida e a rota legada redireciona para `/pedidos`. O PDV e os simuladores não consultam nem gravam a tabela `customers`; cada pedido novo guarda seu próprio nome/identificação, telefone, endereço de entrega e bairro. `CreateOrderInput` não aceita `customerId`, impedindo vínculos novos acidentais.

Não houve exclusão de dados nem migração Dexie: a tabela local `customers`, o campo opcional `Order.customerId` em pedidos antigos e a coleção `customers` no formato de backup foram mantidos para preservar instalações e arquivos existentes. A repetição de pedido concluído usa o snapshot do pedido original, com preços e disponibilidade atuais do cardápio. Ao importar backup, somente `customerId` sem cadastro correspondente é removido; os demais campos históricos não são alterados.

## Estabilização 3.5 — resultados e limites

Em viewport 586×592 px, as telas de Configurações, Pedidos/histórico e detalhe do pedido foram inspecionadas; em validações anteriores da mesma sessão também foram exercitados PDV, Financeiro, módulos e repetição de pedido. Foram criados pedidos sintéticos sem cadastro reutilizável nas modalidades Consumo local (mesa manual), Balcão, Entrega e Retirada. Entrega somou R$ 10,00 de itens e taxa de R$ 8,00; as demais modalidades totalizaram R$ 10,00 cada. A consistência financeira foi conferida com ledger, saldo legado e uma despesa sintética de R$ 3,00.

Quando o marcador `dummy-recipes-imported` faltou na base legada de teste, o mecanismo existente importou 12 receitas de demonstração como produtos; não criou pedidos e não houve alteração permanente da integração. A exportação v3 subsequente preservou esses produtos.

A aplicação foi observada somente em 586×592 px. Não foi possível redimensionar a janela do navegador integrado para 1280, 768 e 375 px; logo, responsividade desktop/tablet/celular nesses breakpoints não está validada. O console após a correção do `src` vazio mostrou somente logs de conexão do Vite e a mensagem informativa padrão do React DevTools, sem warning de imagem.

## Responsividade e deploy

O CSS existente usa breakpoints em torno de 400, 540, 600, 760 e 1050 px; o menu lateral muda em telas menores. A correção visual desta estabilização centraliza o placeholder SVG e evita `img src=""` em `Menu.tsx`, `Overview.tsx` e `NewOrder.tsx`. A configuração existente de Vercel não foi alterada.

## Testes e limitações

`npm test` executa testes nativos do Node para defaults/normalização, dependências/canais/navegação, snapshots de clientes órfãos e regras de pagamentos divididos, saldo, estados, legado e limite de recebimentos. Na revisão 3.5, 11/11 testes passaram; `npm run build` passou e `git diff --check` não apontou erros de whitespace (Git apenas avisou sobre conversão LF/CRLF no Windows). A importação v3 teve confirmação manual aceita, mas não foi verificada visualmente após o bloqueio terminal do alvo do navegador. Não houve publicação, deploy ou merge.
