import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductForm from '../components/ProductForm';
import type { ProductFormValues } from '../components/ProductForm';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { duplicateProduct, saveProduct } from '../services/operations';
import type { Product } from '../types';
import { formatBRL, isRestaurantOpen, isSameLocalDay } from '../utils/operations';
import { getAvailableFulfillments } from '../modules/moduleConfig';

const PAGE_SIZE = 5;
const fallbackImage = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120" viewBox="0 0 160 120"><rect width="160" height="120" fill="#fff4eb"/><path d="M46 76h68l-7-28H53z" fill="#f97316" opacity=".18"/><circle cx="80" cy="57" r="19" fill="#f97316" opacity=".25"/><path d="M49 81h62" stroke="#f97316" stroke-width="5" stroke-linecap="round" opacity=".45"/></svg>')}`;

type ProductFilter = 'all' | 'available' | 'paused';

export default function Menu() {
  const { db, products, orders, settings } = useRestaurantData();
  const canCreateOrder = getAvailableFulfillments(settings.modules).length > 0;
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [category, setCategory] = useState('Todas');
  const [availability, setAvailability] = useState<ProductFilter>('all');
  const [sort, setSort] = useState('name');
  const [view, setView] = useState<'grid' | 'list'>(settings.defaultMenuView);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | null>(null);
  const [viewing, setViewing] = useState<Product | null>(null);
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (params.get('q') !== null) setSearch(params.get('q') ?? '');
    if (params.get('new') === '1') {
      setEditing(null); setFormOpen(true);
      const next = new URLSearchParams(params); next.delete('new'); setParams(next, { replace: true });
    }
  }, [params, setParams]);
  useEffect(() => setPage(1), [search, category, availability, sort]);

  const completedOrders = useMemo(() => orders.filter((order) => order.status === 'completed'), [orders]);
  const sales = useMemo(() => {
    const counts = new Map<string, number>();
    completedOrders.forEach((order) => order.items.forEach((line) => counts.set(line.productId, (counts.get(line.productId) ?? 0) + line.quantity)));
    return counts;
  }, [completedOrders]);
  const todayOrders = orders.filter((order) => isSameLocalDay(order.createdAt));
  const completedToday = orders.filter((order) => order.status === 'completed' && order.completedAt && isSameLocalDay(order.completedAt));
  const revenueToday = completedToday.reduce((total, order) => total + order.totalCents, 0);
  const averageToday = completedToday.length ? Math.round(revenueToday / completedToday.length) : 0;
  const bestSeller = [...sales.entries()].sort((a, b) => b[1] - a[1])[0];
  const bestProduct = bestSeller ? products.find((product) => product.id === bestSeller[0]) : undefined;
  const categorySales = new Map<string, number>();
  completedOrders.forEach((order) => order.items.forEach((line) => categorySales.set(line.category || 'Sem categoria', (categorySales.get(line.category || 'Sem categoria') ?? 0) + line.quantity)));
  const categoryMax = Math.max(1, ...categorySales.values());
  const restaurantOpen = isRestaurantOpen(settings);
  const hourlySales = Array.from({ length: 7 }, (_, index) => {
    const startHour = 9 + index * 2;
    const amount = completedToday.filter((order) => { const hour = new Date(order.completedAt ?? order.createdAt).getHours(); return hour >= startHour && hour < startHour + 2; }).reduce((total, order) => total + order.totalCents, 0);
    return { label: `${String(startHour).padStart(2, '0')}h`, amount };
  });
  const chartMax = Math.max(1, ...hourlySales.map((item) => item.amount));
  const visible = useMemo(() => products.filter((product) => {
    const text = `${product.name} ${product.description} ${product.category}`.toLocaleLowerCase('pt-BR');
    return text.includes(search.trim().toLocaleLowerCase('pt-BR')) && (category === 'Todas' || product.category === category) && (availability === 'all' || (availability === 'available' ? product.available : !product.available));
  }).sort((a, b) => sort === 'price-low' ? a.priceCents - b.priceCents : sort === 'price-high' ? b.priceCents - a.priceCents : sort === 'sales' ? (sales.get(b.id) ?? 0) - (sales.get(a.id) ?? 0) : a.name.localeCompare(b.name, 'pt-BR')), [products, search, category, availability, sort, sales]);
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const pageItems = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function save(values: ProductFormValues) {
    setSaving(true); setError(''); setNotice('');
    try { await saveProduct(db, values, editing?.id); setNotice(editing ? 'Produto atualizado.' : 'Produto adicionado ao catálogo.'); setFormOpen(false); setEditing(null); }
    catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível salvar o produto.'); }
    finally { setSaving(false); }
  }

  async function toggleProduct(product: Product) {
    const { id, createdAt: _createdAt, updatedAt: _updatedAt, ...values } = product;
    try { await saveProduct(db, { ...values, available: !product.available }, id); setNotice(product.available ? 'Produto pausado.' : 'Produto reativado.'); setError(''); }
    catch (err) { setError(err instanceof Error ? err.message : 'Falha ao atualizar produto.'); }
  }

  async function remove(product: Product) {
    if (!window.confirm(`Excluir “${product.name}” do catálogo? Os pedidos antigos preservam seu histórico.`)) return;
    try { await db.products.delete(product.id); setNotice('Produto removido.'); setError(''); }
    catch { setError('Não foi possível excluir o produto. Tente novamente.'); }
  }

  async function copy(product: Product) {
    try { await duplicateProduct(db, product); setNotice(`Cópia de “${product.name}” criada e pausada.`); setError(''); }
    catch { setError('Não foi possível duplicar o produto.'); }
  }

  function openEdit(product: Product) { setEditing(product); setFormOpen(true); setActionMenu(null); }

  return <main className="app-main menu-page">
    <div className="topbar page-titlebar"><div><span className="date-label">GESTÃO DO RESTAURANTE</span><h1>Cardápio</h1><p>Gerencie os itens, categorias e disponibilidade do seu cardápio.</p></div>{canCreateOrder && <Link className="button button-secondary menu-pos-link" to="/novo-pedido"><Icon name="cart" /> Abrir PDV</Link>}</div>
    {notice && <p className="success-message" role="status"><Icon name="check" />{notice}</p>}{error && <p className="error-message" role="alert">{error}</p>}
    <section className="menu-metrics" aria-label="Indicadores do cardápio">
      <article className="menu-metric"><span className="metric-icon green"><Icon name="check" /></span><div><small>Itens ativos</small><strong>{products.filter((product) => product.available).length}</strong><span className="metric-caption">de {products.length} produtos no catálogo</span></div></article>
      <article className="menu-metric"><span className="metric-icon orange"><Icon name="layers" /></span><div><small>Categorias</small><strong>{settings.categories.length}</strong><span className="metric-caption">categorias configuradas</span></div></article>
      <article className="menu-metric"><span className="metric-icon coral"><Icon name="flame" /></span><div><small>Mais pedido</small><strong className="metric-product-name">{bestProduct?.name ?? 'Sem vendas'}</strong><span className="metric-caption">{bestProduct ? `${bestSeller?.[1]} unidade(s) · pedidos concluídos` : 'Dados aparecem após concluir pedidos'}</span></div></article>
      <article className="menu-metric"><span className="metric-icon purple"><Icon name="chart" /></span><div><small>Ticket médio hoje</small><strong>{formatBRL(averageToday)}</strong><span className="metric-caption">{completedToday.length} concluídos hoje</span></div></article>
    </section>

    <div className="menu-workspace">
      <section className="catalog-panel" aria-label="Catálogo de produtos">
        <div className="catalog-toolbar">
          <div className="category-tabs" role="group" aria-label="Filtrar por categoria">
            <button type="button" className={category === 'Todas' ? 'category-tab selected' : 'category-tab'} onClick={() => setCategory('Todas')}>Todos <span>{products.length}</span></button>
            {settings.categories.map((item) => <button key={item} type="button" className={category === item ? 'category-tab selected' : 'category-tab'} onClick={() => setCategory(item)}>{item} <span>{products.filter((product) => product.category === item).length}</span></button>)}
          </div>
          <button className="button button-primary catalog-add" type="button" onClick={() => { setEditing(null); setFormOpen(true); }}><Icon name="plus" /> Novo item</button>
        </div>
        <div className="catalog-filters">
          <label className="search-box catalog-search" htmlFor="product-search"><Icon name="search" /><span className="sr-only">Buscar produtos</span><input id="product-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar no cardápio..." /></label>
          <label className="filter-select"><span className="sr-only">Disponibilidade</span><Icon name="filter" /><select value={availability} onChange={(event) => setAvailability(event.target.value as ProductFilter)}><option value="all">Disponibilidade</option><option value="available">Disponíveis</option><option value="paused">Pausados</option></select><Icon name="chevron" /></label>
          <label className="filter-select sort-select"><span className="sr-only">Ordenação</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="name">Nome</option><option value="price-low">Menor preço</option><option value="price-high">Maior preço</option><option value="sales">Mais pedidos</option></select><Icon name="chevron" /></label>
          <div className="catalog-view-toggle" role="group" aria-label="Modo de visualização"><button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')} title="Lista"><Icon name="receipt" /></button><button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')} title="Grade"><Icon name="grid" /></button></div>
        </div>
        <div className={`catalog-table ${view === 'grid' ? 'catalog-grid-view' : ''}`} role="table" aria-label="Produtos do cardápio">
          <div className="catalog-head" role="row"><span role="columnheader">Item</span><span role="columnheader">Categoria</span><span role="columnheader">Preço</span><span role="columnheader">Disponibilidade</span><span className="sr-only">Ações</span></div>
          {pageItems.map((product) => <article className={`catalog-row ${!product.available ? 'product-paused' : ''}`} role="row" key={product.id}>
            <div className="catalog-product-cell" role="cell"><img src={product.image || fallbackImage} alt={product.name} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallbackImage; }} /><span><strong>{product.name}</strong><small>{product.description || product.cuisine || 'Sem descrição'}</small></span></div>
            <span className="catalog-category" role="cell"><Icon name="category" />{product.category}</span>
            <strong className="catalog-price" role="cell">{formatBRL(product.priceCents)}</strong>
            <span className={`availability-pill ${product.available ? 'is-available' : 'is-unavailable'}`} role="cell"><i />{product.available ? 'Disponível' : 'Pausado'}</span>
            <div className="catalog-actions"><button className="icon-button action-trigger" type="button" aria-label={`Ações para ${product.name}`} aria-expanded={actionMenu === product.id} onClick={() => setActionMenu((current) => current === product.id ? null : product.id)}><Icon name="more" /></button>
              {actionMenu === product.id && <div className="product-action-menu"><button type="button" onClick={() => { setViewing(product); setActionMenu(null); }}><Icon name="eye" /> Visualizar</button><button type="button" onClick={() => openEdit(product)}><Icon name="edit" /> Editar</button><button type="button" onClick={() => { void toggleProduct(product); setActionMenu(null); }}><Icon name="pause" />{product.available ? 'Pausar item' : 'Reativar item'}</button><button type="button" className="danger-action" onClick={() => { setActionMenu(null); void remove(product); }}><Icon name="trash" /> Excluir</button><button type="button" onClick={() => { void copy(product); setActionMenu(null); }}><Icon name="copy" /> Duplicar</button></div>}
            </div>
          </article>)}
          {!pageItems.length && <div className="catalog-empty"><span className="empty-icon"><Icon name="menu" /></span><strong>{products.length ? 'Nenhum item encontrado' : 'Seu cardápio está vazio'}</strong><p>{products.length ? 'Altere os filtros para encontrar um produto.' : 'Adicione seu primeiro item ao catálogo.'}</p>{!products.length && <button className="button button-primary" type="button" onClick={() => setFormOpen(true)}>Adicionar item</button>}</div>}
        </div>
        <div className="catalog-pagination"><span>Exibindo {visible.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, visible.length)} de {visible.length} itens</span><nav aria-label="Paginação do catálogo"><button type="button" className="pagination-arrow" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} aria-label="Página anterior"><Icon name="chevron" /></button>{Array.from({ length: pageCount }, (_, index) => index + 1).slice(Math.max(0, Math.min(page - 3, pageCount - 5)), Math.max(5, Math.min(pageCount, page + 2))).map((number) => <button key={number} type="button" className={page === number ? 'page-number current' : 'page-number'} aria-current={page === number ? 'page' : undefined} onClick={() => setPage(number)}>{number}</button>)}<button type="button" className="pagination-arrow next" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)} aria-label="Próxima página"><Icon name="chevron" /></button></nav>
        </div>
      </section>

      <aside className="menu-insights" aria-label="Resumo e desempenho">
        <section className="insight-card store-card"><div className="insight-card-heading"><strong>Loja</strong><span className={`store-chip ${!restaurantOpen ? 'closed' : ''}`}><i />{restaurantOpen ? 'Aberta' : 'Fechada'}</span></div><Link className="store-summary" to="/configuracoes"><span className="store-summary-icon"><Icon name="store" /></span><span><strong>{settings.name}</strong><small>{restaurantOpen ? 'Recebendo pedidos' : 'Não recebendo pedidos'}</small></span><Icon name="chevron" /></Link></section>
        <section className="insight-card performance-card"><div className="insight-card-heading"><strong>Desempenho de hoje</strong><Link to="/financeiro">Ver relatório <Icon name="arrow" /></Link></div><div className="today-stats"><div><span><Icon name="cart" /> Pedidos</span><strong>{todayOrders.length}</strong></div><div><span><Icon name="wallet" /> Faturamento</span><strong>{formatBRL(revenueToday)}</strong></div><div><span><Icon name="chart" /> Ticket médio</span><strong>{formatBRL(averageToday)}</strong></div></div>
          {completedToday.length ? <><div className="performance-chart" role="img" aria-label="Faturamento por faixa de horário dos pedidos concluídos hoje"><div className="chart-y-labels"><span>{formatBRL(chartMax)}</span><span>{formatBRL(Math.round(chartMax / 2))}</span><span>R$ 0</span></div><div className="chart-bars">{hourlySales.map((item) => <div className="chart-bar-column" key={item.label} title={`${item.label}: ${formatBRL(item.amount)}`}><span style={{ height: `${Math.max(item.amount ? 8 : 2, item.amount / chartMax * 100)}%` }} /><small>{item.label}</small></div>)}</div></div><p className="chart-footnote">Valores calculados sobre pedidos concluídos.</p></> : <div className="insight-empty"><Icon name="chart" /><span>Sem vendas concluídas hoje.</span></div>}
        </section>
        <section className="insight-card category-performance"><div className="insight-card-heading"><strong>Categorias mais pedidas</strong><Link to="/pedidos">Pedidos <Icon name="arrow" /></Link></div>
          {categorySales.size ? [...categorySales.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, amount]) => <div className="category-performance-row" key={name}><span>{name}</span><div className="category-track"><i style={{ width: `${amount / categoryMax * 100}%` }} /></div><strong>{amount}</strong></div>) : <div className="insight-empty"><span>Os dados aparecem após concluir pedidos com itens.</span></div>}
          <p className="chart-footnote">Unidades em pedidos concluídos · {completedOrders.length} pedido(s) na base</p>
        </section>
        <section className="management-tip"><span className="tip-heading"><Icon name="bulb" /> Dica de gestão</span><strong>{products.some((product) => !product.image) ? 'Uma boa foto ajuda a vender.' : bestProduct ? `${bestProduct.name} é o campeão de pedidos.` : 'Conheça seus produtos mais pedidos.'}</strong><p>{products.some((product) => !product.image) ? 'Complete os itens sem imagem para deixar o catálogo mais atrativo.' : bestProduct ? `${bestSeller?.[1]} unidade(s) vendidas em pedidos concluídos. Use esse dado para planejar o estoque.` : 'Conclua os primeiros pedidos para acompanhar o desempenho real do cardápio.'}</p><Link to="/configuracoes">Ver configurações <Icon name="arrow" /></Link></section>
      </aside>
    </div>
    {formOpen && <ProductForm product={editing} categories={settings.categories} saving={saving} onSubmit={save} onCancel={() => { if (!saving) { setFormOpen(false); setEditing(null); } }} />}
    {viewing && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewing(null); }}><section className="modal-card product-preview" role="dialog" aria-modal="true" aria-labelledby="product-preview-title"><div className="modal-header"><div><span className="section-kicker">{viewing.category}</span><h2 id="product-preview-title">{viewing.name}</h2></div><button className="icon-button" type="button" aria-label="Fechar" onClick={() => setViewing(null)}><Icon name="close" /></button></div><img src={viewing.image || fallbackImage} alt={viewing.name} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallbackImage; }} /><p>{viewing.description || 'Sem descrição cadastrada.'}</p><div className="product-preview-meta"><strong>{formatBRL(viewing.priceCents)}</strong><span>{viewing.prepMinutes} min de preparo</span><span className={`availability-pill ${viewing.available ? 'is-available' : 'is-unavailable'}`}><i />{viewing.available ? 'Disponível' : 'Pausado'}</span></div><div className="modal-actions"><button className="button button-secondary" type="button" onClick={() => setViewing(null)}>Fechar</button><button className="button button-primary" type="button" onClick={() => { setViewing(null); openEdit(viewing); }}><Icon name="edit" /> Editar item</button></div></section></div>}
  </main>;
}
