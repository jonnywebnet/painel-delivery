import type { Fulfillment, Order, OrderStatus, RestaurantSettings } from '../types';

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Novo pedido',
  preparing: 'Em preparo',
  ready: 'Pronto',
  out_for_delivery: 'Saiu para entrega',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

export const FULFILLMENT_LABELS: Record<Fulfillment, string> = {
  delivery: 'Entrega',
  pickup: 'Retirada',
  dine_in: 'Consumo local',
  counter: 'Balcão',
};

export const PAYMENT_LABELS = { pix: 'Pix', cash: 'Dinheiro', credit: 'Crédito', debit: 'Débito' } as const;
export const EXPENSE_CATEGORIES = ['Ingredientes', 'Energia', 'Água', 'Embalagens', 'Transporte', 'Manutenção', 'Outras despesas'];
export const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export function formatBRL(cents: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

export function parseBRLToCents(value: string): number {
  const normalized = value.trim().replace(/\./g, '').replace(',', '.');
  const amount = Number(normalized);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('pt-BR', options ?? { day: '2-digit', month: 'long', year: 'numeric' }).format(parsed);
}

export function isSameLocalDay(left: Date | string, right = new Date()): boolean {
  const a = typeof left === 'string' ? new Date(left) : left;
  return a.getFullYear() === right.getFullYear() && a.getMonth() === right.getMonth() && a.getDate() === right.getDate();
}

export function isRestaurantOpen(settings: RestaurantSettings, at = new Date()): boolean {
  if (settings.manualOpen !== null) return settings.manualOpen;
  const hours = settings.openingHours[WEEKDAYS[at.getDay()]];
  if (!hours || hours.closed) return false;
  const current = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
  return current >= hours.open && current <= hours.close;
}

export function getGreeting(at = new Date()): string {
  if (at.getHours() < 12) return 'Bom dia';
  if (at.getHours() < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function getNextStatus(order: Order): OrderStatus | null {
  if (order.status === 'new') return 'preparing';
  if (order.status === 'preparing') return 'ready';
  if (order.status === 'ready') return order.fulfillment === 'delivery' ? 'out_for_delivery' : 'completed';
  if (order.status === 'out_for_delivery') return 'completed';
  return null;
}

export function getNextActionLabel(order: Order): string {
  const next = getNextStatus(order);
  if (order.status === 'new') return 'Aceitar e iniciar preparo';
  if (order.status === 'preparing') return 'Marcar como pronto';
  if (order.status === 'ready' && order.fulfillment === 'delivery') return 'Despachar';
  if (order.status === 'ready' && order.fulfillment === 'pickup') return 'Confirmar retirada';
  if (order.status === 'ready' && order.fulfillment === 'dine_in') return 'Confirmar serviço';
  if (order.status === 'ready' && order.fulfillment === 'counter') return 'Concluir venda';
  if (next === 'completed' && order.status === 'out_for_delivery') return 'Confirmar entrega';
  return 'Pedido finalizado';
}

export function elapsedMinutes(date: string, now = Date.now()): number {
  return Math.max(0, Math.floor((now - new Date(date).getTime()) / 60000));
}

export function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}
