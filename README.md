# Fjord & Fogo 2.0 — Painel do restaurante

Projeto acadêmico de Laboratório de Programação Front End, desenvolvido com React, TypeScript e Vite.

**Responsável:** Jhonatan Gomes
**Repositório:** https://github.com/jonnywebnet/painel-delivery

## Visão geral

Painel operacional responsivo para restaurante, com uma demonstração funcional que não exige backend próprio nem serviço pago. A interface está em português brasileiro e foi organizada para uso em celular e desktop.

### Módulos

- **Visão geral:** indicadores de pedidos e faturamento concluídos, gráficos locais, produtos mais vendidos, alertas e controle de abertura da loja.
- **Pedidos e PDV:** criação de pedidos, busca e filtros, quadro Kanban e lista, detalhes e histórico de status, cancelamento com motivo e cálculo de descontos, entrega, pagamento e troco.
- **Cardápio:** catálogo local pesquisável, edição, disponibilidade e categorias; receitas do DummyJSON podem ser importadas como complemento.
- **Cadastro opcional:** a tela de gestão de Clientes foi retirada; cada pedido guarda seus próprios dados e a repetição usa o snapshot histórico com preços e disponibilidade atuais.
- **Financeiro:** intervalo personalizado, vendas apenas de pedidos concluídos, pagamentos, categorias, despesas operacionais, estimativa de custos e exportação CSV para planilha.
- **Configurações:** dados do restaurante, horários semanais, abertura manual, taxas e pedido mínimo, preferências visuais, categorias, simulador e backup JSON.
- **Modalidades e módulos:** configuração inicial de atendimento presencial, balcão, delivery e retirada; módulos opcionais são controlados centralmente, sem expor funções futuras como se já estivessem prontas.

## Começar

Requer Node.js 20 ou superior e npm. Instale as dependências e inicie o Vite:

```bash
npm install
npm run dev
```

Para executar a autenticação remota e a importação complementar de receitas, crie um `.env` na raiz com:

```env
VITE_API_URL=https://dummyjson.com
```

O arquivo `.env.example` contém esse exemplo. Sem a API, o catálogo e a operação local continuam disponíveis; a autenticação DummyJSON e a importação de receitas exigem conectividade.

### Acesso

- **Entrar como visitante:** disponível na tela de login; é o caminho recomendado para experimentar a operação local.
- **Conta DummyJSON:** usuário `emilys`, senha `emilyspass` (depende da API pública).

Perfis locais recém-criados passam por uma configuração inicial de nome e modalidades. Perfis existentes são migrados preservando as preferências e os registros armazenados.

O visitante e cada perfil autenticado usam uma base operacional IndexedDB separada. Os dados persistem no navegador atual, mas não são sincronizados entre dispositivos ou navegadores.

## Dados e demonstração

A primeira abertura semeia produtos, clientes, pedidos históricos e despesas fictícias. O catálogo local é mantido caso a DummyJSON esteja indisponível. A importação remota é complementar e pode adicionar receitas em português ao cardápio. A tela de Clientes foi retirada sem apagar registros locais: a tabela segue no IndexedDB e nos backups por compatibilidade, enquanto cada pedido preserva seu próprio snapshot de nome, contato e endereço.

Os pedidos são armazenados com fotografia dos itens e dos valores na criação. A receita financeira só é contabilizada quando o pedido é concluído; pedidos cancelados ficam fora do faturamento. Custos de produto são estimativas informadas no catálogo e são destacados quando faltam. Despesas classificadas como ingredientes, no formulário, não são deduzidas novamente como custo de produto na estimativa de resultado.

O simulador pode criar pedidos de demonstração na mesma fila dos pedidos manuais. O controle automático só opera quando habilitado, a loja está aberta e a sessão permanece ativa; desligue-o para parar a geração.

## Backup e privacidade local

Em **Configurações**, exporte um backup JSON completo ou importe um arquivo Fjord & Fogo validado. A importação substitui os dados daquele perfil e pede confirmação. A tela também permite restaurar a demonstração ou limpar os registros locais. Guarde os backups fora do navegador: limpar o armazenamento do site ou usar outro perfil de navegador pode apagar ou ocultar os dados.

Nenhum pagamento é processado. O Pix, dinheiro e cartões são apenas formas de registro na demonstração. Não há integração de entrega, sincronização em nuvem nem API de negócio persistente; a camada de operações está concentrada em `src/services/operations.ts` para facilitar uma futura substituição por API própria.

## Verificação e publicação

```bash
npm run build
npm test
npm run preview
```

`npm run build` executa a verificação TypeScript e gera a aplicação em `dist/`. `npm test` executa testes nativos do Node para módulos, pagamentos e compatibilidade de snapshots em backups. O projeto usa React Router e inclui uma regra de reescrita para o Vercel; configure `VITE_API_URL` nas variáveis de ambiente da plataforma apenas se desejar usar DummyJSON.

O build e a suíte automatizada devem ser complementados por uma abertura local com o fluxo visitante. Confira também onboarding, navegação, formulários e largura de 375 px. Para a entrega acadêmica, envie o ZIP individual pelo AVA e exclua `node_modules`.

## Tecnologias

React 19, TypeScript, Vite, React Router DOM, Axios, Dexie e `dexie-react-hooks`.
