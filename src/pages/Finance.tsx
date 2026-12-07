import { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { saveExpense, exportOrdersCsv } from '../services/operations';
import { downloadTextFile, localDateInputValue } from '../utils/download';
import { getFinancialSummary } from '../utils/finance';
import { EXPENSE_CATEGORIES, formatBRL, parseBRLToCents, PAYMENT_LABELS } from '../utils/operations';
import { getOrderPaymentStatus, getPaymentBalance, PAYMENT_STATUS_LABELS } from '../utils/orderPayments';

export default function Finance() {
  const { db, orders, expenses } = useRestaurantData();
  const today = localDateInputValue();
  const [from, setFrom] = useState(() => { const date = new Date(); date.setDate(date.getDate() - 29); return localDateInputValue(date); });
  const [to, setTo] = useState(today);
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(today);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T23:59:59.999`);
  const summary = useMemo(() => getFinancialSummary(orders, expenses, start, end), [orders, expenses, from, to]);
  const periodOrders = orders.filter((order) => order.status === 'completed' && order.completedAt && new Date(order.completedAt) >= start && new Date(order.completedAt) <= end);
  const recordedPayments = orders.flatMap((order) => order.payments ?? []).filter((payment) => {
    const at = new Date(payment.recordedAt);
    return at >= start && at <= end;
  });
  const paymentTotals = Object.entries(PAYMENT_LABELS).map(([method, label]) => ({
    method, label, cents: recordedPayments.filter((payment) => payment.method === method).reduce((sum, payment) => sum + payment.amountCents, 0),
  }));
  const recordedPaymentsCents = paymentTotals.reduce((sum, item) => sum + item.cents, 0);
  const pendingCompletedCents = periodOrders.filter((order) => ['pending', 'partially_paid'].includes(getOrderPaymentStatus(order)))
    .reduce((sum, order) => sum + getPaymentBalance(order), 0);
  const unverifiedCompletedCents = periodOrders.filter((order) => getOrderPaymentStatus(order) === 'unverified')
    .reduce((sum, order) => sum + getPaymentBalance(order), 0);
  const categoryTotals = new Map<string, number>();
  periodOrders.forEach((order) => order.items.forEach((line) => categoryTotals.set(line.category, (categoryTotals.get(line.category) ?? 0) + line.quantity * line.unitPriceCents)));
  const maxCategory = Math.max(1, ...categoryTotals.values());
  const periodExpenses = expenses.filter((expense) => expense.date >= from && expense.date <= to).sort((a, b) => b.date.localeCompare(a.date));

  async function handleExpense(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      await saveExpense(db, { description, category, amountCents: parseBRLToCents(amount), date: expenseDate, includesProductCost: category === 'Ingredientes' });
      setDescription(''); setAmount(''); setNotice('Despesa registrada.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível registrar a despesa.'); }
    finally { setSaving(false); }
  }

  async function handleExport() {
    try { const csv = await exportOrdersCsv(db, from, to); downloadTextFile(`fjord-fogo-financeiro-${from}-${to}.csv`, csv, 'text/csv;charset=utf-8'); setNotice('CSV exportado com separador compatível com Excel em português.'); }
    catch { setError('Não foi possível exportar o CSV.'); }
  }

  return (
    <main className="app-main">
      <div className="topbar"><div><span className="date-label">CONTROLE DE RESULTADOS</span><h1>Financeiro</h1></div><button className="button button-secondary" type="button" onClick={() => void handleExport()}><Icon name="download" /> Exportar CSV</button></div>
      <section className="panel finance-filter"><div><span className="section-kicker">Período personalizado</span><p>Vendas são reconhecidas na conclusão; recebimentos entram pela data em que foram registrados.</p></div><div className="date-range"><label htmlFor="finance-from">De</label><input id="finance-from" type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} /><label htmlFor="finance-to">Até</label><input id="finance-to" type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} /></div></section>
      {notice && <p className="success-message" role="status"><Icon name="check" />{notice}</p>}{error && <p className="error-message" role="alert">{error}</p>}
      <section className="finance-metrics"><article><span>Faturamento bruto de produtos</span><strong>{formatBRL(summary.grossProductsCents)}</strong></article><article><span>Descontos concedidos</span><strong>− {formatBRL(summary.discountsCents)}</strong></article><article><span>Taxas de entrega recebidas</span><strong>{formatBRL(summary.deliveryFeesCents)}</strong></article><article><span>Vendas líquidas</span><strong>{formatBRL(summary.revenueCents)}</strong></article><article><span>Custos estimados dos itens</span><strong>− {formatBRL(summary.costsCents)}</strong></article><article><span>Despesas operacionais</span><strong>− {formatBRL(summary.expensesCents)}</strong></article><article className="finance-result"><span>Resultado estimado</span><strong>{formatBRL(summary.resultCents)}</strong></article><article><span>Ticket médio</span><strong>{formatBRL(summary.averageTicketCents)}</strong></article></section>
      <div className="finance-grid"><section className="panel"><div className="panel-heading"><div><span className="section-kicker">Recebimentos registrados no período</span><h2>Formas de pagamento</h2></div></div><div className="finance-breakdown">{paymentTotals.map((item) => <div className="finance-breakdown-row" key={item.method}><span>{item.label}</span><strong>{formatBRL(item.cents)}</strong><div className="progress-track"><span style={{ width: `${recordedPaymentsCents ? item.cents / recordedPaymentsCents * 100 : 0}%` }} /></div></div>)}</div><p className="field-hint">Total bruto registrado: {formatBRL(recordedPaymentsCents)} · Cancelamentos: {summary.cancellations}</p><p className="field-hint">Pedidos concluídos com pagamento {PAYMENT_STATUS_LABELS.pending.toLocaleLowerCase('pt-BR')} ou parcial: {formatBRL(pendingCompletedCents)}.</p><p className="warning-note">Pedidos legados concluídos sem conciliação: {formatBRL(unverifiedCompletedCents)}. Não são presumidos como pagos nem pendentes. Estornos ainda devem ser conciliados externamente.</p></section>
        <section className="panel"><div className="panel-heading"><div><span className="section-kicker">Mix de vendas</span><h2>Faturamento por categoria</h2></div></div><div className="finance-breakdown">{[...categoryTotals.entries()].sort((a, b) => b[1] - a[1]).map(([name, cents]) => <div className="finance-breakdown-row" key={name}><span>{name}</span><strong>{formatBRL(cents)}</strong><div className="progress-track"><span style={{ width: `${cents / maxCategory * 100}%` }} /></div></div>)}{!categoryTotals.size && <p className="empty-hint">Sem vendas concluídas neste período.</p>}</div></section>
      </div>
      <div className="finance-grid"><section className="panel"><div className="panel-heading"><div><span className="section-kicker">Nova saída</span><h2>Registrar despesa</h2></div></div><form className="expense-form" onSubmit={(event) => void handleExpense(event)}><div className="field"><label htmlFor="expense-description">Descrição</label><input id="expense-description" value={description} onChange={(event) => setDescription(event.target.value)} required placeholder="Ex.: compra de ingredientes" /></div><div className="field"><label htmlFor="expense-category">Categoria</label><select id="expense-category" value={category} onChange={(event) => setCategory(event.target.value)}>{EXPENSE_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></div><div className="field"><label htmlFor="expense-amount">Valor (R$)</label><input id="expense-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} required placeholder="0,00" /></div><div className="field"><label htmlFor="expense-date">Data</label><input id="expense-date" type="date" value={expenseDate} onChange={(event) => setExpenseDate(event.target.value)} required /></div><label className="check-line field-wide"><input type="checkbox" checked={category === 'Ingredientes'} readOnly /> Ingredientes já estão no custo estimado dos produtos</label><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Registrar despesa'}</button></form></section>
        <section className="panel"><div className="panel-heading"><div><span className="section-kicker">Saídas operacionais</span><h2>Despesas do período</h2></div></div><div className="expense-list">{periodExpenses.map((expense) => <article className="expense-row" key={expense.id}><span><strong>{expense.description}</strong><small>{expense.category} · {expense.date}{expense.includesProductCost ? ' · custo de insumo' : ''}</small></span><b>{formatBRL(expense.amountCents)}</b></article>)}{!periodExpenses.length && <p className="empty-hint">Nenhuma despesa registrada neste período.</p>}</div></section></div>
      {summary.missingCosts > 0 && <p className="warning-note">{summary.missingCosts} item(ns) vendido(s) não têm custo estimado informado; o resultado pode estar superestimado. Custos de ingredientes já contabilizados não são deduzidos novamente como despesa adicional.</p>}
    </main>
  );
}
