import type { Order, OrderPayment, PaymentStatus } from '../types';

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pendente',
  partially_paid: 'Parcial',
  paid: 'Pago',
  unverified: 'Não conciliado',
};

export function sumPayments(payments: readonly OrderPayment[] | undefined): number {
  return (payments ?? []).reduce((sum, payment) => {
    const amount = payment?.amountCents;
    return Number.isSafeInteger(amount) && amount > 0 ? sum + amount : sum;
  }, 0);
}

export function getPaidCents(order: Pick<Order, 'payments'>): number {
  return sumPayments(order.payments);
}

export function getPaymentBalance(order: Pick<Order, 'totalCents' | 'payments'>): number {
  if (!Number.isSafeInteger(order.totalCents) || order.totalCents < 0) return 0;
  return Math.max(0, order.totalCents - getPaidCents(order));
}

export function isPaymentAmountWithinBalance(amountCents: number, balanceCents: number): boolean {
  return Number.isSafeInteger(amountCents) && amountCents > 0
    && Number.isSafeInteger(balanceCents) && balanceCents > 0
    && amountCents <= balanceCents;
}

export function derivePaymentStatus(
  totalCents: number,
  payments: readonly OrderPayment[] | undefined,
  emptyStatus: 'pending' | 'unverified' = 'pending',
): PaymentStatus {
  const entries = payments ?? [];
  if (!Number.isSafeInteger(totalCents) || totalCents < 0
    || !entries.every((payment) => Boolean(payment) && typeof payment === 'object'
      && Number.isSafeInteger(payment.amountCents) && payment.amountCents > 0)) return 'unverified';
  const paidCents = sumPayments(entries);
  if (!Number.isSafeInteger(paidCents) || paidCents > totalCents) return 'unverified';
  if (totalCents === 0 || paidCents === totalCents) return 'paid';
  if (paidCents > 0) return 'partially_paid';
  return emptyStatus;
}

export function getOrderPaymentStatus(order: Pick<Order, 'totalCents' | 'payments' | 'paymentStatus'>): PaymentStatus {
  if (order.payments?.length) return derivePaymentStatus(order.totalCents, order.payments);
  if (!Number.isSafeInteger(order.totalCents) || order.totalCents < 0) return 'unverified';
  if (order.totalCents === 0) return 'paid';
  return order.paymentStatus === 'pending' ? 'pending' : 'unverified';
}
