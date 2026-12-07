import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { advanceOrder, cancelOrder, recordOrderPayment } from '../services/operations';
import type { Order, OrderStatus, PaymentMethod, PaymentStatus } from '../types';
import { elapsedMinutes, formatBRL, formatDate, FULFILLMENT_LABELS, getNextActionLabel, getNextStatus, parseBRLToCents, PAYMENT_LABELS, STATUS_LABELS } from '../utils/operations';
import { getAvailableFulfillments } from '../modules/moduleConfig';
import { getOrderPaymentStatus, getPaidCents, getPaymentBalance, PAYMENT_STATUS_LABELS } from '../utils/orderPayments';

const boardStatuses: OrderStatus[] = ['new', 'preparing', 'ready', 'out_for_delivery', 'completed'];
const activeStatuses = new Set<OrderStatus>(['new', 'preparing', 'ready', 'out_for_delivery']);

export default function Orders() {
  const { db, orders, settings } = useRestaurantData();
  const canCreateOrder = getAvailableFulfillments(settings.modules).length > 0;
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<'kanban' | 'list'>(settings.defaultOrderView);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(params.get('status') ?? 'all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [fulfillmentFilter, setFulfillmentFilter] = useState('all');
  const [historyOnly, setHistoryOnly] = useState(false);
  const [detail, setDetail] = useState<Order | null>(null);
  const [entryMethod, setEntryMethod] = useState<PaymentMethod>('pix');
  const [entryAmount, setEntryAmount] = useState('');
  const [confirmUnverified, setConfirmUnverified] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [draggedId, setDraggedId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => { const orderId = params.get('order'); if (orderId) setDetail(orders.find((order) => order.id === orderId) ?? null); }, [params, orders]);
  useEffect(() => { setStatusFilter(params.get('status') ?? 'all'); }, [params]);
  useEffect(() => {
    if (!detail) return;
    setEntryMethod(detail.paymentMethod);
    setEntryAmount((getPaymentBalance(detail) / 100).toFixed(2).replace('.', ','));
    setConfirmUnverified(false);
  }, [detail?.id, detail?.paymentStatus, detail?.payments?.length, detail?.totalCents]);

  const filtered = useMemo(() => [...orders].filter((order) => {
    const history = order.status === 'completed' || order.status === 'cancelled';
    if (historyOnly !== history) return false;
    const matchesSearch = `${order.number} ${order.customerName} ${order.phone}`.toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR'));
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'active' ? activeStatuses.has(order.status) : order.status === statusFilter);
    const matchesPaymentStatus = paymentStatusFilter === 'all' || getOrderPaymentStatus(order) === paymentStatusFilter;
    return matchesSearch && matchesStatus && matchesPaymentStatus && (paymentFilter === 'all' || order.paymentMethod === paymentFilter) && (fulfillmentFilter === 'all' || order.fulfillment === fulfillmentFilter);
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [orders, query, statusFilter, paymentFilter, paymentStatusFilter, fulfillmentFilter, historyOnly]);

  async function advance(order: Order) {
    try { const updated = await advanceOrder(db, order.id); setNotice(`Pedido #${updated.number}: ${STATUS_LABELS[updated.status]}.`); setError(''); }
    catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível avançar o pedido.'); }
  }

  async function cancel(order: Order) {
    const reason = window.prompt(`Motivo do cancelamento do pedido #${order.number}:`);
    if (reason === null) return;
    try { await cancelOrder(db, order.id, reason); setNotice(`Pedido #${order.number} cancelado; a receita não será contabilizada.`); setError(''); }
    catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível cancelar o pedido.'); }
  }

  async function handleRegisterPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail) return;
    setSavingPayment(true); setError(''); setNotice('');
    try {
      const amountCents = parseBRLToCents(entryAmount);
      const updated = await recordOrderPayment(db, detail.id, { method: entryMethod, amountCents, confirmUnverified });
      setDetail(updated);
      setNotice(`Recebimento de ${formatBRL(amountCents)} registrado no pedido #${updated.number}.`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível registrar o recebimento.'); }
    finally { setSavingPayment(false); }
  }

  async function handleDrop(target: OrderStatus) {
    if (!draggedId) return;
    const order = orders.find((item) => item.id === draggedId);
    setDraggedId('');
    if (!order || getNextStatus(order) !== target) { setError('Esse pedido só pode avançar uma etapa por vez.'); return; }
    await advance(order);
  }

  function openDetails(order: Order) { setDetail(order); setParams((current) => { const next = new URLSearchParams(current); next.set('order', order.id); return next; }); }
  function closeDetails() { setDetail(null); setParams((current) => { const next = new URLSearchParams(current); next.delete('order'); return next; }); }

  function repeatOrder(order: Order) {
    navigate('/novo-pedido', { state: { customerSnapshot: { name: order.customerName, phone: order.phone, address: order.address, neighborhood: order.neighborhood }, fulfillment: order.fulfillment, items: order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })) } });
  }

  function orderCard(order: Order) {
    const elapsed = elapsedMinutes(order.createdAt);
    const estimated = settings.averagePrepMinutes + (order.fulfillment === 'delivery' ? settings.averageDeliveryMinutes : 0);
    const late = activeStatuses.has(order.status) && elapsed > estimated;
    const next = getNextStatus(order);
    return <article className={`order-card ${late ? 'order-late' : ''}`} key={order.id} draggable={activeStatuses.has(order.status)} onDragStart={() => setDraggedId(order.id)} onDragEnd={() => setDraggedId('')}>
      <div className="order-card-head"><strong>#{order.number}</strong><span className={`status-pill status-${order.status}`}>{STATUS_LABELS[order.status]}</span></div>
      <strong className="order-customer">{order.customerName}</strong><p className="order-lines">{order.items.map((item) => `${item.quantity}× ${item.name}`).join(' · ')}</p>
      {order.notes && <p className="order-note">Obs.: {order.notes}</p>}
      {order.tableReference && <p className="order-note">Mesa: {order.tableReference}</p>}
      <div className="order-meta"><span><Icon name="clock" /> {elapsed} min{late ? ' · Atrasado' : ''}</span><span>{FULFILLMENT_LABELS[order.fulfillment]}</span></div>
      <div className="order-meta"><span>{PAYMENT_LABELS[order.paymentMethod]} · {PAYMENT_STATUS_LABELS[getOrderPaymentStatus(order)]}</span><strong>{formatBRL(order.totalCents)}</strong></div>
      <div className="order-actions"><button className="button button-secondary" type="button" onClick={() => openDetails(order)}>Detalhes</button>{next && <button className="button button-primary" type="button" onClick={() => void advance(order)}>{getNextActionLabel(order)}</button>}{activeStatuses.has(order.status) && <button className="icon-button danger-icon" type="button" onClick={() => void cancel(order)} aria-label={`Cancelar pedido ${order.number}`} title="Cancelar pedido"><Icon name="close" /></button>}</div>
    </article>;
  }

  return (
    <main className="app-main">
      <div className="topbar"><div><span className="date-label">PRODUÇÃO E ENTREGA</span><h1>Pedidos</h1></div>{canCreateOrder && <Link className="button button-primary" to="/novo-pedido"><Icon name="plus" /> Novo pedido</Link>}</div>
      <section className="orders-toolbar"><label className="search-box" htmlFor="order-search"><Icon name="search" /><span className="sr-only">Buscar pedido</span><input id="order-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar cliente, telefone ou número…" /></label>
        <label className="select-box"><span className="sr-only">Filtrar status</span><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setParams((current) => { const next = new URLSearchParams(current); if (event.target.value === 'all') next.delete('status'); else next.set('status', event.target.value); return next; }); }}><option value="all">Todos os status</option><option value="active">Em andamento</option>{boardStatuses.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}<option value="cancelled">Cancelados</option></select><Icon name="chevron" /></label>
        <label className="select-box"><span className="sr-only">Forma de pagamento informada</span><select value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)}><option value="all">Todas as formas informadas</option>{Object.entries(PAYMENT_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select><Icon name="chevron" /></label>
        <label className="select-box"><span className="sr-only">Estado do pagamento</span><select value={paymentStatusFilter} onChange={(event) => setPaymentStatusFilter(event.target.value as 'all' | PaymentStatus)}><option value="all">Todos os estados financeiros</option>{Object.entries(PAYMENT_STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select><Icon name="chevron" /></label>
        <label className="select-box"><span className="sr-only">Modalidade</span><select value={fulfillmentFilter} onChange={(event) => setFulfillmentFilter(event.target.value)}><option value="all">Todas as modalidades</option>{Object.entries(FULFILLMENT_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select><Icon name="chevron" /></label>
      </section>
      <div className="orders-mode"><div className="view-toggle"><button type="button" aria-pressed={!historyOnly} onClick={() => setHistoryOnly(false)}>Ativos</button><button type="button" aria-pressed={historyOnly} onClick={() => setHistoryOnly(true)}>Histórico</button></div><div className="view-toggle"><button type="button" aria-pressed={view === 'kanban'} onClick={() => setView('kanban')}>Kanban</button><button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</button></div><span className="results-line">{filtered.length} pedidos</span></div>
      {error && <p className="error-message" role="alert">{error}</p>}{notice && <p className="success-message" role="status"><Icon name="check" />{notice}</p>}
      {view === 'kanban' ? historyOnly ? <div className="kanban-board history-board">{['completed', 'cancelled'].map((status) => <section className={`kanban-column column-${status}`} key={status}><div className="kanban-heading"><h2>{STATUS_LABELS[status as OrderStatus]}</h2><span>{filtered.filter((order) => order.status === status).length}</span></div>{filtered.filter((order) => order.status === status).map(orderCard)}{!filtered.some((order) => order.status === status) && <p className="kanban-empty">Nenhum pedido nesta etapa.</p>}</section>)}</div> : <div className="kanban-board">{boardStatuses.filter((status) => status !== 'completed').map((status) => <section className={`kanban-column column-${status}`} key={status} onDragOver={(event) => event.preventDefault()} onDrop={() => void handleDrop(status)}><div className="kanban-heading"><h2>{STATUS_LABELS[status]}</h2><span>{filtered.filter((order) => order.status === status).length}</span></div>{filtered.filter((order) => order.status === status).map(orderCard)}{filtered.every((order) => order.status !== status) && <p className="kanban-empty">Nenhum pedido nesta etapa.</p>}</section>)}</div> : <div className="orders-list">{filtered.map((order) => <div key={order.id} className="order-list-row">{orderCard(order)}{order.status === 'cancelled' && order.cancelReason && <small>Motivo: {order.cancelReason}</small>}</div>)}{!filtered.length && <div className="empty-state"><h2>Nenhum pedido encontrado</h2><p>Altere os filtros{canCreateOrder ? ' ou registre um novo pedido.' : '.'}</p>{canCreateOrder && <Link to="/novo-pedido" className="button button-primary">Registrar pedido</Link>}</div>}</div>}
      {detail && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDetails(); }}>
          <section className="modal-card ops-modal" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
            <div className="modal-header"><div><span className="section-kicker">{formatDate(detail.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}</span><h2 id="order-detail-title">Pedido #{detail.number}</h2></div><button className="icon-button" type="button" onClick={closeDetails} aria-label="Fechar"><Icon name="close" /></button></div>
            <p><strong>{detail.customerName}</strong> · {FULFILLMENT_LABELS[detail.fulfillment]} · {PAYMENT_LABELS[detail.paymentMethod]}</p>
            {detail.tableReference && <p>Mesa: {detail.tableReference}</p>}
            {detail.address && <p>{detail.address}{detail.neighborhood ? ` · ${detail.neighborhood}` : ''}</p>}
            <div className="detail-lines">{detail.items.map((line, index) => <div key={`${line.productId}-${index}`}><span>{line.quantity}× {line.name}{line.note && <small> · {line.note}</small>}</span><strong>{formatBRL(line.unitPriceCents * line.quantity)}</strong></div>)}</div>
            <p className="order-note">{detail.notes || 'Sem observações.'}</p>
            <div className="detail-total"><span>Total do pedido</span><strong>{formatBRL(detail.totalCents)}</strong></div>
            <section className="payment-detail">
              <div className="payment-detail-heading"><h3>Recebimentos</h3><span className={`payment-status payment-${getOrderPaymentStatus(detail)}`}>{PAYMENT_STATUS_LABELS[getOrderPaymentStatus(detail)]}</span></div>
              <div className="payment-totals"><span>Recebido <strong>{formatBRL(getPaidCents(detail))}</strong></span><span>Saldo <strong>{formatBRL(getPaymentBalance(detail))}</strong></span></div>
              {detail.payments.length ? <ul className="payment-ledger">{detail.payments.map((payment) => <li key={payment.id}><span>{PAYMENT_LABELS[payment.method]} · {formatDate(payment.recordedAt, { dateStyle: 'short', timeStyle: 'short' })}</span><strong>{formatBRL(payment.amountCents)}</strong></li>)}</ul> : <p className="field-hint">Nenhum recebimento confirmado foi registrado.</p>}
              {getOrderPaymentStatus(detail) === 'unverified' && <p className="warning-note">Este pedido veio de dados anteriores sem conciliação financeira. Confira os registros externos antes de adicionar recebimentos.</p>}
              {detail.status !== 'cancelled' && getPaymentBalance(detail) > 0 && <form className="payment-entry-form" onSubmit={(event) => void handleRegisterPayment(event)}>
                {getOrderPaymentStatus(detail) === 'unverified' && <label className="check-line"><input type="checkbox" checked={confirmUnverified} onChange={(event) => setConfirmUnverified(event.target.checked)} /> Conferi o histórico; este recebimento ainda não está registrado</label>}
                <div className="pos-two-col"><div className="field"><label htmlFor="payment-entry-method">Forma recebida</label><select id="payment-entry-method" value={entryMethod} onChange={(event) => setEntryMethod(event.target.value as PaymentMethod)}>{Object.entries(PAYMENT_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div><div className="field"><label htmlFor="payment-entry-amount">Valor recebido (R$)</label><input id="payment-entry-amount" inputMode="decimal" value={entryAmount} onChange={(event) => setEntryAmount(event.target.value)} required /></div></div>
                <button className="button button-secondary" type="submit" disabled={savingPayment || (getOrderPaymentStatus(detail) === 'unverified' && !confirmUnverified)}>{savingPayment ? 'Registrando…' : 'Registrar recebimento'}</button>
              </form>}
            </section>
            <h3>Histórico do pedido</h3><ol className="history-timeline">{detail.history.map((event, index) => <li key={`${event.status}-${index}`}><strong>{STATUS_LABELS[event.status]}</strong><time>{formatDate(event.at, { dateStyle: 'short', timeStyle: 'short' })}</time>{event.note && <small>{event.note}</small>}</li>)}</ol>
            {detail.status === 'cancelled' && <p className="error-message">Cancelado: {detail.cancelReason}</p>}
            {detail.status === 'completed' && canCreateOrder && <button className="button button-secondary button-full" type="button" onClick={() => repeatOrder(detail)}>Repetir pedido com os dados históricos</button>}
          </section>
        </div>
      )}
    </main>
  );
}
