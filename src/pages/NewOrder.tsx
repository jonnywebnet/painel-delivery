import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { createOrder, saveCustomer } from '../services/operations';
import type { Fulfillment, PaymentMethod, Product } from '../types';
import { formatBRL, FULFILLMENT_LABELS, isRestaurantOpen, parseBRLToCents } from '../utils/operations';
import { getAvailableFulfillments } from '../modules/moduleConfig';

interface CartLine { quantity: number; note: string }
interface RepeatState { customerId?: string; items?: Array<{ productId: string; quantity: number }> }

export default function NewOrder() {
  const { db, products, customers, settings } = useRestaurantData();
  const availableFulfillments = getAvailableFulfillments(settings.modules);
  const location = useLocation();
  const navigate = useNavigate();
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [tableReference, setTableReference] = useState('');
  const [fulfillment, setFulfillment] = useState<Fulfillment>(availableFulfillments[0] ?? 'delivery');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [deliveryFee, setDeliveryFee] = useState((settings.defaultDeliveryFeeCents / 100).toFixed(2).replace('.', ','));
  const [discount, setDiscount] = useState('0,00');
  const [received, setReceived] = useState('');
  const [notes, setNotes] = useState('');
  const [saveCustomerToo, setSaveCustomerToo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (availableFulfillments.length && !availableFulfillments.includes(fulfillment)) setFulfillment(availableFulfillments[0]);
  }, [availableFulfillments, fulfillment]);

  useEffect(() => {
    const state = location.state as RepeatState | null;
    if (!state?.items?.length) return;
    const customer = state.customerId ? customers.find((item) => item.id === state.customerId) : undefined;
    if (customer) { setCustomerId(customer.id); setCustomerName(customer.name); setPhone(customer.phone); setAddress(customer.address); setNeighborhood(customer.neighborhood); }
    const next: Record<string, CartLine> = {};
    const unavailable: string[] = [];
    state.items.forEach((line) => {
      const product = products.find((item) => item.id === line.productId);
      if (!product || !product.available) unavailable.push(product?.name ?? line.productId);
      else next[line.productId] = { quantity: Math.max(1, Math.trunc(line.quantity)), note: '' };
    });
    setCart(next);
    setNotice(unavailable.length ? `Itens removidos ou pausados: ${unavailable.join(', ')}. Confira o novo carrinho.` : 'Pedido anterior carregado com os preços e disponibilidade atuais. Confira antes de confirmar.');
    navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate, products, customers]);

  const filtered = useMemo(() => products.filter((product) => product.available && (category === 'Todas' || product.category === category) && `${product.name} ${product.description}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))), [products, category, query]);
  const cartLines = Object.entries(cart).flatMap(([id, line]) => { const product = products.find((item) => item.id === id); return product ? [{ product, ...line }] : []; });
  const subtotal = cartLines.reduce((sum, line) => sum + line.product.priceCents * line.quantity, 0);
  const discountCents = parseBRLToCents(discount);
  const deliveryFeeCents = fulfillment === 'delivery' ? parseBRLToCents(deliveryFee) : 0;
  const total = Math.max(0, subtotal - discountCents + deliveryFeeCents);
  const change = parseBRLToCents(received) - total;
  const isOpen = isRestaurantOpen(settings);

  function updateCart(product: Product, delta: number) {
    setCart((current) => {
      const existing = current[product.id];
      const quantity = (existing?.quantity ?? 0) + delta;
      if (quantity <= 0) { const next = { ...current }; delete next[product.id]; return next; }
      return { ...current, [product.id]: { quantity, note: existing?.note ?? '' } };
    });
  }

  function selectCustomer(id: string) {
    setCustomerId(id);
    const customer = customers.find((item) => item.id === id);
    if (customer) { setCustomerName(customer.name); setPhone(customer.phone); setAddress(customer.address); setNeighborhood(customer.neighborhood); }
    else if (!id) { setCustomerName(''); setPhone(''); setAddress(''); setNeighborhood(''); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSubmitting(true);
    try {
      let savedCustomerId = customerId || undefined;
      if (saveCustomerToo && !customerId && customerName.trim() && phone.trim()) {
        const saved = await saveCustomer(db, { name: customerName, phone, address, neighborhood, complement: '', notes: '' });
        savedCustomerId = saved.id;
      }
      const order = await createOrder(db, {
        customerId: savedCustomerId, customerName, phone, address, neighborhood, fulfillment, tableReference,
        paymentMethod, paymentConfirmed: paymentMethod !== 'cash' && paymentConfirmed,
        paymentReceivedCents: paymentMethod === 'cash' ? parseBRLToCents(received) : undefined,
        deliveryFeeCents, discountCents, items: cartLines.map((line) => ({ productId: line.product.id, quantity: line.quantity, note: line.note })), notes,
      });
      navigate(`/pedidos?order=${encodeURIComponent(order.id)}`, { replace: true });
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível registrar o pedido. Tente novamente.'); }
    finally { setSubmitting(false); }
  }

  return (
    <main className="app-main">
      <div className="topbar"><div><span className="date-label">PONTO DE VENDA</span><h1>Novo pedido</h1></div><Link className="button button-secondary" to="/pedidos">Voltar aos pedidos</Link></div>
      {!isOpen && <p className="error-message" role="status">A loja está fechada. Reabra em Visão geral para aceitar novas vendas; pedidos existentes podem continuar sendo finalizados.</p>}
      {notice && <p className="success-message" role="status">{notice}</p>}{error && <p className="error-message" role="alert">{error}</p>}
      <div className="pos-layout">
        <section className="panel pos-catalog"><div className="panel-heading"><div><span className="section-kicker">Catálogo disponível</span><h2>Escolha os produtos</h2></div><span className="results-line">{filtered.length} itens</span></div>
          <div className="pos-filters"><label className="search-box" htmlFor="pos-search"><Icon name="search" /><span className="sr-only">Buscar produto</span><input id="pos-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar no cardápio…" /></label><label className="sr-only" htmlFor="pos-category">Categoria</label><select id="pos-category" value={category} onChange={(event) => setCategory(event.target.value)}><option>Todas</option>{settings.categories.map((item) => <option key={item}>{item}</option>)}</select></div>
          <div className="pos-product-grid">{filtered.map((product) => <button className="pos-product" type="button" key={product.id} onClick={() => updateCart(product, 1)}><img src={product.image} alt="" loading="lazy" /><span><strong>{product.name}</strong><small>{product.category}</small><b>{formatBRL(product.priceCents)}</b></span><span className="pos-add"><Icon name="plus" /></span></button>)}</div>
          {!filtered.length && <p className="empty-hint">Nenhum produto disponível para esses filtros.</p>}
        </section>
        <form className="panel pos-summary" onSubmit={handleSubmit}><div className="panel-heading"><div><span className="section-kicker">Conferência da venda</span><h2>Carrinho <span className="cart-count">{cartLines.reduce((sum, line) => sum + line.quantity, 0)}</span></h2></div></div>
          {cartLines.length === 0 ? <p className="empty-hint">Adicione itens do catálogo para iniciar.</p> : <div className="cart-lines">{cartLines.map(({ product, quantity, note }) => <article className="cart-line" key={product.id}><div className="cart-line-top"><span><strong>{product.name}</strong><small>{formatBRL(product.priceCents)} un.</small></span><strong>{formatBRL(product.priceCents * quantity)}</strong></div><div className="cart-line-controls"><div className="quantity-control"><button type="button" aria-label={`Diminuir ${product.name}`} onClick={() => updateCart(product, -1)}>−</button><span>{quantity}</span><button type="button" aria-label={`Aumentar ${product.name}`} onClick={() => updateCart(product, 1)}>+</button></div><button className="text-button danger-text" type="button" onClick={() => updateCart(product, -quantity)}>Remover</button></div><label className="sr-only" htmlFor={`note-${product.id}`}>Observação para {product.name}</label><input id={`note-${product.id}`} className="item-note-input" value={note} onChange={(event) => setCart((current) => ({ ...current, [product.id]: { ...current[product.id], note: event.target.value } }))} placeholder="Observação do item (opcional)" /></article>)}</div>}
          <div className="field"><label htmlFor="pos-customer">Cliente cadastrado</label><select id="pos-customer" value={customerId} onChange={(event) => selectCustomer(event.target.value)}><option value="">Novo cliente ou venda avulsa</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone}</option>)}</select></div>
          {!customerId && <><div className="field"><label htmlFor="pos-name">{fulfillment === 'counter' ? 'Nome para identificação (opcional)' : 'Nome ou identificação'}{(fulfillment === 'delivery' || fulfillment === 'pickup') ? ' · obrigatório' : ''}</label><input id="pos-name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} required={fulfillment === 'delivery' || fulfillment === 'pickup'} /></div><div className="field"><label htmlFor="pos-phone">Telefone (opcional)</label><input id="pos-phone" value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" /></div>{customerName.trim() && phone.trim() && <label className="check-line"><input type="checkbox" checked={saveCustomerToo} onChange={(event) => setSaveCustomerToo(event.target.checked)} /> Cadastrar cliente para próximas compras</label>}</>}
          <div className="field"><label htmlFor="fulfillment">Modalidade</label><select id="fulfillment" value={fulfillment} onChange={(event) => setFulfillment(event.target.value as Fulfillment)}>{availableFulfillments.map((mode) => <option key={mode} value={mode}>{FULFILLMENT_LABELS[mode]}</option>)}</select></div>
          {fulfillment === 'dine_in' && settings.modules.features.tables && <div className="field"><label htmlFor="table-reference">Identificação da mesa</label><input id="table-reference" value={tableReference} onChange={(event) => setTableReference(event.target.value)} maxLength={40} placeholder="Ex.: Mesa 4" /><small className="field-hint">Referência manual no pedido; cadastro e ocupação de mesas serão tratados na fase de salão.</small></div>}
          {fulfillment === 'delivery' && <div className="pos-two-col"><div className="field"><label htmlFor="pos-address">Endereço de entrega</label><input id="pos-address" value={address} onChange={(event) => setAddress(event.target.value)} required /></div><div className="field"><label htmlFor="pos-neighborhood">Bairro</label><input id="pos-neighborhood" value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)} /></div></div>}
          <div className="field"><label htmlFor="payment-method">Forma de pagamento informada</label><select id="payment-method" value={paymentMethod} onChange={(event) => { setPaymentMethod(event.target.value as PaymentMethod); setPaymentConfirmed(false); }}><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="credit">Crédito</option><option value="debit">Débito</option></select></div>
          {paymentMethod === 'cash' ? <div className="field"><label htmlFor="cash-received">Valor recebido em dinheiro (R$)</label><input id="cash-received" inputMode="decimal" value={received} onChange={(event) => setReceived(event.target.value)} placeholder="60,00" required/><small className={change < 0 ? 'validation-text' : 'field-hint'}>{change < 0 ? 'O valor recebido não cobre o total.' : `Troco: ${formatBRL(Math.max(0, change))}. O valor devido será registrado como recebido.`}</small></div> : <label className="check-line"><input type="checkbox" checked={paymentConfirmed} onChange={(event) => setPaymentConfirmed(event.target.checked)} /> Confirmo que o pagamento foi recebido neste atendimento</label>}
          <div className="pos-two-col"><div className="field"><label htmlFor="pos-discount">Desconto (R$)</label><input id="pos-discount" inputMode="decimal" value={discount} onChange={(event) => setDiscount(event.target.value)} /></div>{fulfillment === 'delivery' && <div className="field"><label htmlFor="pos-fee">Taxa de entrega (R$)</label><input id="pos-fee" inputMode="decimal" value={deliveryFee} onChange={(event) => setDeliveryFee(event.target.value)} /></div>}</div>
          <div className="field"><label htmlFor="order-notes">Observações do pedido</label><textarea id="order-notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Instruções para a cozinha ou entrega" /></div>
          <div className="bill-lines"><div><span>Subtotal</span><strong>{formatBRL(subtotal)}</strong></div><div><span>Desconto</span><strong>− {formatBRL(discountCents)}</strong></div>{fulfillment === 'delivery' && <div><span>Entrega</span><strong>{formatBRL(deliveryFeeCents)}</strong></div>}<div className="bill-total"><span>Total</span><strong>{formatBRL(total)}</strong></div></div>
          <button className="button button-primary button-full" type="submit" disabled={submitting || !isOpen || cartLines.length === 0 || (paymentMethod === 'cash' && change < 0)}>{submitting ? 'Registrando…' : 'Confirmar pedido'}</button>
          <p className="field-hint">Os dados operacionais são salvos localmente neste navegador.</p>
        </form>
      </div>
    </main>
  );
}
