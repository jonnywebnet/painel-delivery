import type { Expense, Order } from '../types';

export interface FinancialSummary {
  grossProductsCents: number;
  discountsCents: number;
  deliveryFeesCents: number;
  revenueCents: number;
  costsCents: number;
  expensesCents: number;
  resultCents: number;
  averageTicketCents: number;
  cancellations: number;
  missingCosts: number;
}

export function getFinancialSummary(orders: Order[], expenses: Expense[], from: Date, to: Date): FinancialSummary {
  const completed = orders.filter((order) => order.status === 'completed' && order.completedAt)
    .filter((order) => { const at = new Date(order.completedAt!); return at >= from && at <= to; });
  const filteredExpenses = expenses.filter((expense) => { const at = new Date(`${expense.date}T00:00:00`); return at >= from && at <= to; });
  const grossProductsCents = completed.reduce((sum, order) => sum + order.subtotalCents, 0);
  const discountsCents = completed.reduce((sum, order) => sum + order.discountCents, 0);
  const deliveryFeesCents = completed.reduce((sum, order) => sum + order.deliveryFeeCents, 0);
  const revenueCents = completed.reduce((sum, order) => sum + order.totalCents, 0);
  const costLines = completed.flatMap((order) => order.items);
  const costsCents = costLines.reduce((sum, line) => sum + (line.unitCostCents ?? 0) * line.quantity, 0);
  const missingCosts = costLines.filter((line) => line.unitCostCents === undefined).length;
  const expensesCents = filteredExpenses.filter((expense) => !expense.includesProductCost).reduce((sum, expense) => sum + expense.amountCents, 0);
  return {
    grossProductsCents, discountsCents, deliveryFeesCents, revenueCents, costsCents,
    expensesCents, resultCents: revenueCents - costsCents - expensesCents,
    averageTicketCents: completed.length ? Math.round(revenueCents / completed.length) : 0,
    cancellations: orders.filter((order) => order.status === 'cancelled' && new Date(order.createdAt) >= from && new Date(order.createdAt) <= to).length,
    missingCosts,
  };
}

export function startOfLocalDay(date = new Date()): Date {
  const day = new Date(date); day.setHours(0, 0, 0, 0); return day;
}

export function endOfLocalDay(date = new Date()): Date {
  const day = new Date(date); day.setHours(23, 59, 59, 999); return day;
}

export function getPeriodRange(period: 'today' | '7d' | '30d' | 'month', now = new Date()): [Date, Date] {
  const end = endOfLocalDay(now);
  if (period === 'today') return [startOfLocalDay(now), end];
  if (period === 'month') return [new Date(now.getFullYear(), now.getMonth(), 1), end];
  const days = period === '7d' ? 7 : 30;
  const start = startOfLocalDay(now); start.setDate(start.getDate() - days + 1);
  return [start, end];
}
