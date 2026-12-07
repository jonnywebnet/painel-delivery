import type { FeatureModule, Fulfillment, ModuleConfiguration, ServiceMode } from '../types';

export const DEFAULT_MODULE_CONFIGURATION: ModuleConfiguration = {
  modes: { dine_in: true, counter: true, delivery: true, pickup: true },
  features: {
    tables: false,
    tabs: false,
    pos: true,
    kitchen: false,
    inventory: false,
    delivery: true,
    pickup: true,
    employees: false,
  },
};

export const SERVICE_MODE_OPTIONS: Array<{ id: ServiceMode; label: string; description: string }> = [
  { id: 'dine_in', label: 'Atendimento presencial', description: 'Consumo local; mesas e salão podem ser ativados separadamente.' },
  { id: 'counter', label: 'Venda no balcão', description: 'Venda rápida sem exigir cadastro de cliente.' },
  { id: 'delivery', label: 'Delivery', description: 'Pedidos destinados à entrega no endereço informado.' },
  { id: 'pickup', label: 'Retirada', description: 'Pedidos que o consumidor retira no estabelecimento.' },
];

export const FEATURE_MODULE_OPTIONS: Array<{ id: FeatureModule; label: string; description: string }> = [
  { id: 'tables', label: 'Mesas e salão', description: 'Configuração preparada; operação de salão será entregue na fase 4.' },
  { id: 'tabs', label: 'Comandas', description: 'Depende de Mesas e salão; fluxo operacional será entregue na fase 5.' },
  { id: 'pos', label: 'PDV e registro de vendas', description: 'Habilita o formulário atual de criação de pedidos e vendas.' },
  { id: 'kitchen', label: 'Cozinha', description: 'Configuração preparada; painel de preparo será entregue na fase 6.' },
  { id: 'inventory', label: 'Estoque', description: 'Configuração preparada; operação de estoque será entregue na fase 7.' },
  { id: 'delivery', label: 'Operação de delivery', description: 'Controla a criação de novos pedidos de entrega.' },
  { id: 'pickup', label: 'Operação de retirada', description: 'Controla a criação de novos pedidos para retirada.' },
  { id: 'employees', label: 'Funcionários', description: 'Configuração preparada; gestão de funções será entregue na fase 9.' },
];

export const CORE_NAVIGATION = [
  { id: 'overview', to: '/', label: 'Visão geral', icon: 'grid', end: true },
  { id: 'orders', to: '/pedidos', label: 'Pedidos', icon: 'receipt', badge: true },
  { id: 'menu', to: '/cardapio', label: 'Cardápio', icon: 'menu' },
  { id: 'customers', to: '/clientes', label: 'Clientes', icon: 'users' },
  { id: 'finance', to: '/financeiro', label: 'Financeiro', icon: 'wallet' },
  { id: 'settings', to: '/configuracoes', label: 'Configurações', icon: 'settings' },
] as const;

export const FEATURE_NAVIGATION = [
  { id: 'pos', to: '/novo-pedido', label: 'PDV', icon: 'cart' },
] as const;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function normalizeModuleConfiguration(value: unknown): ModuleConfiguration {
  const source = asRecord(value);
  const modes = asRecord(source.modes);
  const features = asRecord(source.features);
  return {
    modes: {
      dine_in: booleanOr(modes.dine_in, DEFAULT_MODULE_CONFIGURATION.modes.dine_in),
      counter: booleanOr(modes.counter, DEFAULT_MODULE_CONFIGURATION.modes.counter),
      delivery: booleanOr(modes.delivery, DEFAULT_MODULE_CONFIGURATION.modes.delivery),
      pickup: booleanOr(modes.pickup, DEFAULT_MODULE_CONFIGURATION.modes.pickup),
    },
    features: {
      tables: booleanOr(features.tables, DEFAULT_MODULE_CONFIGURATION.features.tables),
      tabs: booleanOr(features.tabs, DEFAULT_MODULE_CONFIGURATION.features.tabs),
      pos: booleanOr(features.pos, DEFAULT_MODULE_CONFIGURATION.features.pos),
      kitchen: booleanOr(features.kitchen, DEFAULT_MODULE_CONFIGURATION.features.kitchen),
      inventory: booleanOr(features.inventory, DEFAULT_MODULE_CONFIGURATION.features.inventory),
      delivery: booleanOr(features.delivery, DEFAULT_MODULE_CONFIGURATION.features.delivery),
      pickup: booleanOr(features.pickup, DEFAULT_MODULE_CONFIGURATION.features.pickup),
      employees: booleanOr(features.employees, DEFAULT_MODULE_CONFIGURATION.features.employees),
    },
  };
}

export function isServiceModeEnabled(mode: ServiceMode, value: ModuleConfiguration | unknown): boolean {
  return normalizeModuleConfiguration(value).modes[mode];
}

export function isFeatureEnabled(feature: FeatureModule, value: ModuleConfiguration | unknown): boolean {
  const modules = normalizeModuleConfiguration(value);
  if (!modules.features[feature]) return false;
  if (feature === 'tables') return modules.modes.dine_in;
  if (feature === 'tabs') return modules.features.tables && modules.modes.dine_in;
  if (feature === 'delivery') return modules.modes.delivery;
  if (feature === 'pickup') return modules.modes.pickup;
  return true;
}

export function isFulfillmentAvailable(fulfillment: Fulfillment, value: ModuleConfiguration | unknown): boolean {
  const modules = normalizeModuleConfiguration(value);
  if (!modules.features.pos) return false;
  if (fulfillment === 'delivery') return modules.modes.delivery && modules.features.delivery;
  if (fulfillment === 'pickup') return modules.modes.pickup && modules.features.pickup;
  if (fulfillment === 'counter') return modules.modes.counter;
  return modules.modes.dine_in;
}

export function getAvailableFulfillments(value: ModuleConfiguration | unknown): Fulfillment[] {
  return (['dine_in', 'counter', 'delivery', 'pickup'] as const).filter((mode) => isFulfillmentAvailable(mode, value));
}

export function getModuleValidationIssues(value: ModuleConfiguration | unknown): string[] {
  const modules = normalizeModuleConfiguration(value);
  const issues: string[] = [];
  if (modules.features.tables && !modules.modes.dine_in) issues.push('Atendimento presencial precisa estar ativo para habilitar Mesas e salão.');
  if (modules.features.tabs && !modules.features.tables) issues.push('Ative Mesas e salão antes de habilitar Comandas.');
  if (modules.features.delivery && !modules.modes.delivery) issues.push('Ative a modalidade Delivery ou desative o módulo Operação de delivery.');
  if (modules.features.pickup && !modules.modes.pickup) issues.push('Ative a modalidade Retirada ou desative o módulo Operação de retirada.');
  if (modules.features.pos && !Object.values(modules.modes).some(Boolean)) issues.push('Ative ao menos uma modalidade de atendimento ou desative o PDV.');
  return issues;
}

export function getVisibleNavigation(value: ModuleConfiguration | unknown) {
  const modules = normalizeModuleConfiguration(value);
  return [...CORE_NAVIGATION, ...FEATURE_NAVIGATION.filter((item) => isFeatureEnabled(item.id, modules) && getAvailableFulfillments(modules).length > 0)];
}
