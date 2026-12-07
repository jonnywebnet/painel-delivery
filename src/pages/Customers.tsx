import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { saveCustomer } from '../services/operations';
import type { Customer } from '../types';
import { formatBRL, formatDate } from '../utils/operations';

interface CustomerFormState { name: string; phone: string; address: string; neighborhood: string; complement: string; notes: string }
const empty: CustomerFormState = { name: '', phone: '', address: '', neighborhood: '', complement: '', notes: '' };

export default function Customers() {
  const { db, customers, orders } = useRestaurantData();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Customer | null>(null);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [values, setValues] = useState<CustomerFormState>(empty);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const visible = useMemo(() => customers.filter((customer) => `${customer.name} ${customer.phone} ${customer.neighborhood}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')), [customers, query]);
  const clientOrders = selected ? orders.filter((order) => order.customerId === selected.id) : [];
  const completed = clientOrders.filter((order) => order.status === 'completed');
  const spent = completed.reduce((sum, order) => sum + order.totalCents, 0);
  const lastOrder = [...completed].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))[0];

  useEffect(() => {
    if (params.get('new') !== '1') return;
    openForm();
    const next = new URLSearchParams(params);
    next.delete('new');
    setParams(next, { replace: true });
  }, [params, setParams]);

  function openForm(customer?: Customer) {
    setEditing(customer ?? null);
    setValues(customer ? { name: customer.name, phone: customer.phone, address: customer.address, neighborhood: customer.neighborhood, complement: customer.complement, notes: customer.notes } : empty);
    setFormOpen(true); setError('');
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      const customer = await saveCustomer(db, values, editing?.id);
      setNotice(editing ? 'Cadastro atualizado.' : 'Cliente cadastrado.'); setSelected(customer); setFormOpen(false);
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível salvar o cliente.'); }
    finally { setSaving(false); }
  }

  function repeat(orderId: string) {
    const order = orders.find((item) => item.id === orderId);
    if (!order) return;
    navigate('/novo-pedido', { state: { customerId: selected?.id, items: order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })) } });
  }

  return (
    <main className="app-main">
      <div className="topbar"><div><span className="date-label">RELACIONAMENTO</span><h1>Clientes</h1></div><button className="button button-primary" type="button" onClick={() => openForm()}><Icon name="plus" /> Novo cliente</button></div>
      {notice && <p className="success-message" role="status">{notice}</p>}{error && !formOpen && <p className="error-message" role="alert">{error}</p>}
      <div className="customers-layout"><section className="panel customers-panel"><div className="panel-heading"><div><span className="section-kicker">Base de relacionamento</span><h2>{customers.length} clientes</h2></div></div><label className="search-box" htmlFor="customer-search"><Icon name="search" /><span className="sr-only">Buscar cliente</span><input id="customer-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nome, telefone ou bairro…" /></label>
        <div className="customer-list">{visible.map((customer) => <button className={`customer-row ${selected?.id === customer.id ? 'selected' : ''}`} key={customer.id} type="button" onClick={() => setSelected(customer)}><span className="customer-avatar">{customer.name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><span><strong>{customer.name}</strong><small>{customer.phone} · {customer.neighborhood || 'Bairro não informado'}</small></span><Icon name="chevron" /></button>)}{!visible.length && <p className="empty-hint">Nenhum cliente corresponde à busca.</p>}</div>
      </section>
      <section className="panel customer-detail"><div className="panel-heading"><div><span className="section-kicker">Ficha do cliente</span><h2>{selected?.name ?? 'Selecione um cliente'}</h2></div>{selected && <button className="button button-secondary" type="button" onClick={() => openForm(selected)}><Icon name="edit" /> Editar</button>}</div>
        {!selected ? <div className="empty-state"><div className="empty-icon"><Icon name="users" /></div><p>Escolha uma pessoa da lista para ver dados, histórico e compras.</p></div> : <>
          <div className="customer-address"><strong>{selected.phone}</strong><span>{[selected.address, selected.complement, selected.neighborhood].filter(Boolean).join(' · ') || 'Endereço não cadastrado'}</span>{selected.notes && <small>Observações: {selected.notes}</small>}</div>
          <div className="customer-stats"><div><span>Total consumido</span><strong>{formatBRL(spent)}</strong></div><div><span>Pedidos concluídos</span><strong>{completed.length}</strong></div><div><span>Ticket médio</span><strong>{completed.length ? formatBRL(Math.round(spent / completed.length)) : formatBRL(0)}</strong></div></div>
          <p className="field-hint">Última compra: {lastOrder?.completedAt ? formatDate(lastOrder.completedAt, { dateStyle: 'medium', timeStyle: 'short' }) : 'Ainda sem compras concluídas.'}</p>
          <h3>Histórico de pedidos</h3><div className="customer-history">{clientOrders.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12).map((order) => <article className="customer-history-row" key={order.id}><div><strong>#{order.number} · {formatDate(order.createdAt, { dateStyle: 'short', timeStyle: 'short' })}</strong><small>{order.items.map((item) => `${item.quantity}× ${item.name}`).join(', ')}</small></div><span>{formatBRL(order.totalCents)}</span>{order.status === 'completed' && <button className="text-button" type="button" onClick={() => repeat(order.id)}>Repetir pedido</button>}</article>)}{!clientOrders.length && <p className="empty-hint">Este cliente ainda não tem pedidos.</p>}</div>
        </>}
      </section></div>
      {formOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setFormOpen(false); }}><section className="modal-card ops-modal" role="dialog" aria-modal="true" aria-labelledby="customer-form-title"><div className="modal-header"><div><span className="section-kicker">Cadastro</span><h2 id="customer-form-title">{editing ? 'Editar cliente' : 'Novo cliente'}</h2></div><button type="button" className="icon-button" onClick={() => setFormOpen(false)} aria-label="Fechar"><Icon name="close" /></button></div><form className="ops-form-grid" onSubmit={(event) => void submit(event)}>
        <div className="field"><label htmlFor="client-name">Nome completo</label><input id="client-name" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} required /></div><div className="field"><label htmlFor="client-phone">Telefone com DDD</label><input id="client-phone" value={values.phone} onChange={(event) => setValues({ ...values, phone: event.target.value })} inputMode="tel" required /></div><div className="field"><label htmlFor="client-address">Endereço</label><input id="client-address" value={values.address} onChange={(event) => setValues({ ...values, address: event.target.value })} /></div><div className="field"><label htmlFor="client-neighborhood">Bairro</label><input id="client-neighborhood" value={values.neighborhood} onChange={(event) => setValues({ ...values, neighborhood: event.target.value })} /></div><div className="field"><label htmlFor="client-complement">Complemento</label><input id="client-complement" value={values.complement} onChange={(event) => setValues({ ...values, complement: event.target.value })} /></div><div className="field"><label htmlFor="client-notes">Observações</label><input id="client-notes" value={values.notes} onChange={(event) => setValues({ ...values, notes: event.target.value })} /></div>{error && <p className="error-message field-wide" role="alert">{error}</p>}<div className="modal-actions field-wide"><button className="button button-secondary" type="button" onClick={() => setFormOpen(false)}>Cancelar</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar cliente'}</button></div>
      </form></section></div>}
    </main>
  );
}
