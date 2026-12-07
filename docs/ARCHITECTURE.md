# Arquitetura atual e evolução modular

## Estado auditado

O repositório usa React 19, TypeScript, Vite, React Router DOM 7, Axios, Dexie 4 e `dexie-react-hooks`. A aplicação não tem backend de negócio: produtos, clientes, pedidos, despesas, configurações e metadados ficam em IndexedDB separado por perfil (`visitor` ou `user-<id>`). Não há sincronização entre dispositivos.

### Rotas encontradas

- `/login` — autenticação e entrada como visitante.
- `/` — Visão geral.
- `/pedidos` — quadro Kanban/lista, detalhes, histórico e transições existentes.
- `/novo-pedido` — PDV/formulário local, agora protegido pelo módulo `pos`.
- `/cardapio` — catálogo local.
- `/clientes` — página local existente; sua remoção pertence à fase 3, não a esta etapa.
- `/financeiro` — vendas concluídas, despesas e CSV.
- `/configuracoes` — preferências, categorias, backup e restauração.
- `/configuracao-inicial` — assistente apenas para perfis novos.

As rotas operacionais ficam dentro de `ProtectedRoute`, `ModuleSetupGate` e `AppShell`. O acesso direto a `/novo-pedido` também passa por `FeatureRoute`; quando PDV ou todas as modalidades operacionais estão indisponíveis, o acesso retorna a Configurações.

## Camadas e responsabilidades

- `src/App.tsx`: composição, carregamento lazy e rotas.
- `src/components/AppShell.tsx` e `Header.tsx`: navegação, identidade, avisos e shell responsivo.
- `src/hooks/useRestaurantData.ts`: seleciona o perfil, inicializa dados e observa tabelas via `useLiveQuery`.
- `src/database/db.ts`: schema/versionamento Dexie.
- `src/database/seed.ts`: defaults e dados locais de demonstração.
- `src/services/operations.ts`: escrita e regras locais para pedidos, produtos, clientes, despesas, configurações e backup.
- `src/modules/moduleConfig.ts`: catálogo tipado, defaults, normalização, dependências, disponibilidade e navegação visível.
- `src/pages/*`: páginas e fluxos existentes.

A auditoria encontrou acesso Dexie direto em `Settings.tsx` (consulta/transferência de categoria) e `Menu.tsx` (exclusão de produto), além do hook. Essa exceção antecede esta fase e deve ser considerada em futuras refatorações de serviços.

## Modelo de configuração

`RestaurantSettings.modules` contém:

- `modes`: `dine_in`, `counter`, `delivery`, `pickup`.
- `features`: `tables`, `tabs`, `pos`, `kitchen`, `inventory`, `delivery`, `pickup`, `employees`.

Os cinco módulos fundamentais de navegação existentes permanecem disponíveis. O PDV é uma entrada configurável; Delivery e Retirada restringem a criação do respectivo pedido. Os módulos Mesas, Comandas, Cozinha, Estoque e Funcionários podem ser preparados nas configurações, mas suas páginas operacionais pertencem às fases posteriores e ainda não são anunciadas como prontas.

Dependências verificadas centralmente:

- Mesas e salão exige modalidade presencial.
- Comandas exige Mesas e salão.
- Operação de Delivery/Retirada exige o canal correspondente.
- PDV exige uma modalidade disponível para criar pedidos.
- Cozinha e Estoque não dependem de Delivery.

A configuração é atualizada em Configurações e aplicada ao salvar. As regras também são verificadas no serviço `createOrder`, não apenas nos controles visuais. Pedidos antigos continuam consultáveis.

## Persistência, migração e backup

A base local chega à versão 3 do Dexie. A v3 mantém os stores e índices existentes, normaliza a configuração dos módulos de cada registro `restaurant` e marca instalações com configurações existentes como já iniciadas. Instalações novas recebem `module-setup-complete=false` e passam pelo assistente inicial. A migração não limpa ou substitui configurações nem pedidos.

Backups agora são exportados na versão 2. Importação continua aceitando versão 1 e aplica defaults modulares quando `modules` não existe; a substituição de dados permanece transacional e com confirmação já existente. Importar backup/restaurar demonstração não força novamente o assistente.

Ao desativar canal/módulo relevante depois da configuração inicial, o serviço verifica pedidos em andamento e bloqueia a operação até sua conclusão/cancelamento. Desativar não apaga registros. Na configuração inicial, a verificação de pedidos abertos é dispensada para permitir escolher canais antes do início da operação; os pedidos seedados nesse primeiro uso são dados de demonstração.

## Pedido de balcão na fase 1

O tipo de modalidade ganhou `counter`, com preço/fotografia já preservados no modelo atual. O formulário apresenta apenas modalidades habilitadas. Balcão não exige nome ou contato e recebe um identificador legível local (“Venda no balcão”) quando o nome é omitido. Delivery requer nome e endereço; retirada requer nome/identificação; telefone é opcional. Essa extensão habilita a configuração e o bloqueio de canais, mas não substitui a reestruturação de pedidos prevista na fase 2.

## Responsividade e deploy

O CSS existente usa breakpoints em torno de 400, 540, 600, 760 e 1050 px; o menu lateral muda em telas menores. Os novos cartões de seleção quebram para uma coluna até 600 px. O build continua sendo `tsc -b && vite build`; a configuração existente de Vercel não foi alterada.

## Testes e limitações

`npm test` executa testes nativos do Node para defaults/normalização, canais disponíveis, dependências e navegação. `npm run build` valida TypeScript e bundle. A sessão validou compilação e regras isoladas, mas não executou uma inspeção interativa de navegador/tablet; a migração também não foi exercitada em IndexedDB real automatizado nesta fase. Controles locais de interface não são autorização segura multiusuário; backend e autenticação real permanecem futuros.
