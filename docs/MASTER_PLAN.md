# Plano mestre — gestão modular de estabelecimentos gastronômicos

## Objetivo

Evoluir o painel existente — sem reconstruí-lo — para atender operações presenciais, balcão, delivery, retirada e combinações híbridas. Delivery permanece um módulo opcional. A interface, a stack e os dados existentes devem ser preservados.

## Regras de execução

- Trabalhar na branch `feat/modular-restaurant-management`; não fazer merge em `main` sem autorização.
- Auditar a versão mais recente de `main` antes de alterações; preservar funcionalidades, dados e identidade visual.
- Implementar uma fase por vez, testar, documentar e registrar o commit antes de avançar.
- Não introduzir backend, banco remoto, gateways, serviços pagos ou dependências sem necessidade e autorização.
- Não apagar dados ao desativar módulos. Bloquear a desativação quando houver operações abertas relevantes.
- Os módulos configurados para fases futuras são apenas preparação; não apresentar telas não implementadas como funcionais.
- Manter a limitação explícita da aplicação local: IndexedDB pertence ao navegador/perfil e não sincroniza dispositivos.
- A cada duas ou três fases, executar uma etapa de estabilização antes de adicionar funcionalidades novas.

## Stack e direção visual

Manter React, TypeScript, Vite, React Router, Axios, Dexie/IndexedDB, serviços locais e o fluxo de deploy já existente na Vercel. Componentes de tela devem consultar dados via hooks/serviços onde já exista essa camada. Preservar o painel claro, a tipografia, a navegação lateral, as superfícies e a identidade atual; novas configurações usam a cor laranja como destaque sem reformular a marca.

## Sequência de implementação

| Fase | Escopo | Situação |
|---|---|---|
| 0 | Auditoria, mapa de páginas/serviços/schema e build-base | Concluída |
| 1 | Configuração inicial e sistema centralizado de módulos, dependências, rotas e modalidades | Concluída; configuração, ativação/desativação e persistência revisadas na validação 3.5 em perfil sintético |
| 2 | Pedido central para mesa, balcão, delivery e retirada; estados e pagamentos separados | Concluída; modalidades, recebimentos, histórico legado e consistência financeira exercitados em perfil sintético |
| 3 | Remover dependência de clientes sem apagar histórico | Concluída; pedidos sem cadastro reutilizável, repetição e snapshot histórico revisados |
| 3.5 | Estabilização integrada das Fases 1–3: interface, migração IndexedDB, backups, finanças e regressões | Executada com pendências documentadas: confirmação v3 aceita manualmente sem verificação posterior da interface; larguras 1280/768/375 px ainda não avaliadas |
| 4 | Áreas, mesas, ocupação e fluxos de salão | Futuro; aguardar autorização explícita |
| 5 | Comandas, fechamento e evolução do PDV | Futuro |
| 6 | KDS/cozinha e preparo por item | Futuro |
| 7 | Estoque, ficha técnica e baixa idempotente | Futuro |
| 8 | Operação interna de delivery e retirada | Futuro |
| 9 | Funcionários e demonstração local de funções | Futuro |
| 10 | Revisão do financeiro integrado, sem duplicidade | Futuro |
| 11 | Visão geral adaptada aos módulos habilitados | Futuro |
| 12 | Configurações centralizadas, backup e revisão final | Futuro |

## Critérios de qualidade

- `npm run build` passa ao final de cada fase.
- `npm test` cobre regras puras críticas já automatizadas; registrar testes manuais adicionais quando executados.
- Não usar indicadores fictícios para simular operações reais.
- Respeitar separação por perfil local, preservar pedidos históricos e aceitar backups legados.
- Revisar desktop e larguras de 1280, 768 e 375 px antes de declarar responsividade visual validada. Na Fase 3.5, só foi possível observar viewport de 586×592 px; os breakpoints exigidos continuam pendentes.
- Registrar, em `IMPLEMENTATION_STATUS.md`, fase, tarefas, arquivos, decisões, problemas, testes e próxima tarefa.

## Escopo futuro explicitamente excluído

Consumidor público, marketplace, cardápio público em tempo real, QR code de terceiros, aplicativo/rastreamento GPS para entregadores, pagamentos online, backend Django, PostgreSQL, autenticação multiusuário real, sincronização entre dispositivos, assinaturas/comissões, integração fiscal, iFood e aplicativo nativo não fazem parte desta etapa.
