import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { saveRestaurantSettings } from '../services/operations';
import type { Order } from '../types';
import { formatBRL, formatDate, getGreeting, isRestaurantOpen, isSameLocalDay, STATUS_LABELS } from '../utils/operations';
import { endOfLocalDay, getPeriodRange, startOfLocalDay } from '../utils/finance';
import { getAvailableFulfillments } from '../modules/moduleConfig';
import { fallbackImage } from '../utils/productImage';

type Period = 'today' | '7d' | '30d' | 'month';
const periodLabels: Record<Period, string> = { today: 'Hoje', '7d': 'Últimos 7 dias', '30d': 'Últimos 30 dias', month: 'Mês atual' };
const activeStatuses = new Set(['new', 'preparing', 'ready', 'out_for_delivery']);

function graphPoints(orders: Order[], period: Period, now = new Date()) {
  const [start, end] = getPeriodRange(period, now);
  if (period === 'today') {
    return Array.from({ length: 12 }, (_, index) => {
      const hour = index * 2;
      const value = orders.filter((order) => order.status === 'completed' && order.completedAt && isSameLocalDay(order.completedAt, now) && new Date(order.completedAt).getHours() >= hour && new Date(order.completedAt).getHours() < hour + 2).reduce((sum, order) => sum + order.totalCents, 0);
      return { label: `${String(hour).padStart(2, '0')}h`, value };
    });
  }
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000) + 1);
  return Array.from({ length: Math.min(days, 31) }, (_, index) => {
    const day = new Date(start); day.setDate(day.getDate() + index);
    const value = orders.filter((order) => order.status === 'completed' && order.completedAt && isSameLocalDay(order.completedAt, day)).reduce((sum, order) => sum + order.totalCents, 0);
    return { label: new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(day), value };
  });
}

export default function Overview() {
  const { db, products, orders, settings } = useRestaurantData();
  const [period, setPeriod] = useState<Period>('7d');
  const [error, setError] = useState('');
  const now = new Date();
  const isOpen = isRestaurantOpen(settings, now);
  const canCreateOrder = getAvailableFulfillments(settings.modules).length > 0;
  const todayOrders = orders.filter((order) => isSameLocalDay(order.createdAt, now));
  const completedToday = orders.filter((order) => order.status === 'completed' && order.completedAt && isSameLocalDay(order.completedAt, now));
  const revenueToday = completedToday.reduce((sum, order) => sum + order.totalCents, 0);
  const activeOrders = orders.filter((order) => activeStatuses.has(order.status));
  const points = useMemo(() => graphPoints(orders, period, now), [orders, period]);
  const maxPoint = Math.max(1, ...points.map((point) => point.value));
  const polyline = points.map((point, index) => `${points.length === 1 ? 50 : (index / (points.length - 1)) * 100},${29 - (point.value / maxPoint) * 25}`).join(' ');
  const [from, to] = getPeriodRange(period, now);
  const sold = new Map<string, { quantity: number; revenue: number }>();
  orders.filter((order) => order.status === 'completed' && order.completedAt && new Date(order.completedAt) >= from && new Date(order.completedAt) <= to).forEach((order) => order.items.forEach((line) => {
    const row = sold.get(line.productId) ?? { quantity: 0, revenue: 0 };
    row.quantity += line.quantity; row.revenue += line.quantity * line.unitPriceCents; sold.set(line.productId, row);
  }));
  const bestSellers = [...sold.entries()].sort((a, b) => b[1].quantity - a[1].quantity).slice(0, 5);
  const recentOrders = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const overdue = activeOrders.filter((order) => {
    const elapsed = Date.now() - new Date(order.createdAt).getTime();
    const allowance = (order.status === 'out_for_delivery' ? settings.averagePrepMinutes + settings.averageDeliveryMinutes : settings.averagePrepMinutes) * 60000;
    return elapsed > allowance;
  });

  async function toggleStore() {
    try { await saveRestaurantSettings(db, { ...settings, manualOpen: !isOpen }); setError(''); }
    catch { setError('Não foi possível atualizar o funcionamento da loja.'); }
  }

  return (
    <main className="app-main">
      <div className="topbar"><div><span className="date-label">{formatDate(now, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</span><h1>{getGreeting(now)}, {settings.name}</h1></div><button className={`store-status ${isOpen ? 'store-open' : 'store-closed'}`} type="button" onClick={() => void toggleStore()} aria-label={`Loja ${isOpen ? 'aberta' : 'fechada'}; clique para ${isOpen ? 'fechar' : 'abrir'}`}><span />{isOpen ? 'Aberto agora' : 'Fechado'} · Alterar</button></div>
      {error && <p className="error-message" role="alert">{error}</p>}
      <section className="hero-banner"><div><span className="eyebrow light">{settings.name} · operação do turno</span><h2>O sabor começa<br /><em>na organização.</em></h2><p>Veja o que precisa de atenção e acompanhe os resultados da casa.</p></div>{canCreateOrder ? <Link className="button button-light" to="/novo-pedido"><Icon name="plus" /> Registrar pedido</Link> : <Link className="button button-light" to="/configuracoes">Configurar atendimento</Link>}</section>
      <section className="metric-grid" aria-label="Indicadores do dia">
        <Link className="metric-card metric-click" to="/financeiro"><div className="metric-icon green"><Icon name="wallet" /></div><div><span>Faturamento concluído hoje</span><strong>{formatBRL(revenueToday)}</strong><small>{completedToday.length} pedidos concluídos</small></div></Link>
        <Link className="metric-card metric-click" to="/pedidos"><div className="metric-icon orange"><Icon name="receipt" /></div><div><span>Pedidos recebidos hoje</span><strong>{todayOrders.length}</strong><small>{todayOrders.filter((order) => order.status === 'new').length} aguardando confirmação</small></div></Link>
        <Link className="metric-card metric-click" to="/financeiro"><div className="metric-icon purple"><Icon name="trend" /></div><div><span>Ticket médio do dia</span><strong>{completedToday.length ? formatBRL(Math.round(revenueToday / completedToday.length)) : formatBRL(0)}</strong><small>calculado sobre concluídos</small></div></Link>
        <Link className="metric-card metric-click" to="/pedidos?status=active"><div className="metric-icon blue"><Icon name="clock" /></div><div><span>Em andamento</span><strong>{activeOrders.length}</strong><small>inclui pedidos de outros dias</small></div></Link>
      </section>
      <div className="dashboard-grid">
        <section className="panel chart-panel"><div className="panel-heading"><div><span className="section-kicker">Vendas concluídas</span><h2>Faturamento e movimento</h2></div><label className="sr-only" htmlFor="overview-period">Período do gráfico</label><select id="overview-period" className="compact-select" value={period} onChange={(event) => setPeriod(event.target.value as Period)}>{Object.entries(periodLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
          <div className="chart-summary"><strong>{formatBRL(points.reduce((sum, point) => sum + point.value, 0))}</strong><span>{periodLabels[period]}</span></div><div className="svg-chart" role="img" aria-label={`Faturamento diário, ${periodLabels[period]}`}><svg viewBox="0 0 100 32" preserveAspectRatio="none"><polyline points={polyline} fill="none" stroke="currentColor" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />{points.map((point, index) => <circle key={`${point.label}-${index}`} cx={points.length === 1 ? 50 : (index / (points.length - 1)) * 100} cy={29 - (point.value / maxPoint) * 25} r="0.8"><title>{point.label}: {formatBRL(point.value)}</title></circle>)}</svg></div><div className="chart-axis">{points.filter((_, index) => index % Math.max(1, Math.ceil(points.length / 6)) === 0).map((point, index) => <span key={`${point.label}-${index}`}>{point.label}</span>)}</div>
        </section>
        <section className="panel alerts-panel"><div className="panel-heading"><div><span className="section-kicker">Atenção do turno</span><h2>Pendências</h2></div><Icon name="bell" /></div>
          {todayOrders.some((order) => order.status === 'new') && <Link className="alert-row alert-warning" to="/pedidos?status=new"><strong>{todayOrders.filter((order) => order.status === 'new').length} pedido(s) aguardando confirmação</strong><span>Revisar fila <Icon name="arrow" /></span></Link>}
          {overdue.length > 0 && <Link className="alert-row alert-danger" to="/pedidos?status=active"><strong>{overdue.length} pedido(s) acima da estimativa</strong><span>Ver atrasos <Icon name="arrow" /></span></Link>}
          {products.some((product) => !product.available) && <Link className="alert-row alert-neutral" to="/cardapio"><strong>{products.filter((product) => !product.available).length} produto(s) pausados</strong><span>Revisar catálogo <Icon name="arrow" /></span></Link>}
          {orders.some((order) => order.status === 'ready' && order.fulfillment !== 'delivery') && <Link className="alert-row alert-warning" to="/pedidos?status=ready"><strong>Retirada ou consumo pronto</strong><span>Confirmar entrega ao cliente <Icon name="arrow" /></span></Link>}
          {!isOpen && <Link className="alert-row alert-danger" to="/configuracoes"><strong>Loja fechada para novos pedidos</strong><span>Ver funcionamento <Icon name="arrow" /></span></Link>}
          {todayOrders.every((order) => order.status !== 'new') && !overdue.length && !products.some((product) => !product.available) && isOpen && <p className="empty-hint">Tudo em dia por aqui.</p>}
        </section>
        <section className="panel recent-panel"><div className="panel-heading"><div><span className="section-kicker">Acompanhe de perto</span><h2>Pedidos recentes</h2></div><Link to="/pedidos" className="text-link">Ver todos <Icon name="arrow" /></Link></div>
          {!recentOrders.length ? <p className="empty-hint">Ainda não há pedidos.</p> : <div className="recent-list">{recentOrders.map((order) => <Link className="recent-order-row" key={order.id} to={`/pedidos?order=${order.id}`}><span className="order-avatar">{String(order.number).slice(-2)}</span><span className="recent-copy"><strong>#{order.number} · {order.customerName}</strong><small>{order.items.reduce((sum, item) => sum + item.quantity, 0)} itens · {formatDate(order.createdAt, { hour: '2-digit', minute: '2-digit' })}</small></span><strong>{formatBRL(order.totalCents)}</strong><span className={`status-pill status-${order.status}`}>{STATUS_LABELS[order.status]}</span></Link>)}</div>}
        </section>
        <section className="panel best-panel"><div className="panel-heading"><div><span className="section-kicker">Mais vendidos</span><h2>Preferidos no período</h2></div><Link to="/cardapio" className="text-link">Cardápio <Icon name="arrow" /></Link></div>
          {!bestSellers.length ? <p className="empty-hint">As vendas concluídas aparecerão aqui.</p> : <div className="best-list">{bestSellers.map(([id, item]) => { const product = products.find((candidate) => candidate.id === id); if (!product) return null; return <div className="best-row" key={id}><img src={product.image || fallbackImage} alt="" /><span><strong>{product.name}</strong><small>{item.quantity} un. · {product.category}</small></span><b>{formatBRL(item.revenue)}</b></div>; })}</div>}
        </section>
      </div>
      <p className="demo-data-note">Demonstração: indicadores calculados a partir dos pedidos e despesas salvos neste navegador. {settings.manualOpen !== null && 'O status da loja está sendo controlado manualmente.'}</p>
    </main>
  );
}
