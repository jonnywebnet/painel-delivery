import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import type { IconName } from './Icon';

interface HeaderProps {
  userName: string;
  restaurantName: string;
  pendingCount: number;
  isDemo: boolean;
  isOpen: boolean;
  onLogout: () => void;
  children: React.ReactNode;
}

const navigation: Array<{ to: string; label: string; icon: IconName; end?: boolean; badge?: boolean }> = [
  { to: '/', label: 'Visão geral', icon: 'grid', end: true },
  { to: '/pedidos', label: 'Pedidos', icon: 'receipt', badge: true },
  { to: '/cardapio', label: 'Cardápio', icon: 'menu' },
  { to: '/clientes', label: 'Clientes', icon: 'users' },
  { to: '/financeiro', label: 'Financeiro', icon: 'wallet' },
  { to: '/configuracoes', label: 'Configurações', icon: 'settings' },
];

const pageLabels: Record<string, string> = {
  '/': 'Visão geral', '/pedidos': 'Pedidos', '/novo-pedido': 'Ponto de venda', '/cardapio': 'Cardápio',
  '/clientes': 'Clientes', '/financeiro': 'Financeiro', '/configuracoes': 'Configurações',
};

export default function Header({ userName, restaurantName, pendingCount, isDemo, isOpen, onLogout, children }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const page = location.pathname;
  const initials = userName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const pageName = pageLabels[page] ?? 'Painel';
  const action = page === '/cardapio'
    ? { label: 'Novo item', to: '/cardapio?new=1', icon: 'plus' as const }
    : page === '/clientes'
      ? { label: 'Novo cliente', to: '/clientes?new=1', icon: 'plus' as const }
      : page === '/configuracoes'
        ? null
        : { label: page === '/novo-pedido' ? 'Ver pedidos' : 'Novo pedido', to: page === '/novo-pedido' ? '/pedidos' : '/novo-pedido', icon: page === '/novo-pedido' ? 'receipt' as const : 'plus' as const };

  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/cardapio?q=${encodeURIComponent(value)}` : '/cardapio');
    setMobileOpen(false);
  }

  return <>
    <aside className={`app-sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <Link className="brand-lockup" to="/" aria-label="Painel Delivery — início" onClick={() => setMobileOpen(false)}>
        <span className="brand-mark"><Icon name="utensils" /></span>
        <span className="brand-copy"><strong>Painel Delivery</strong><small>Gestão do restaurante</small></span>
      </Link>
      <nav className="main-nav" aria-label="Navegação principal">
        <p className="nav-label">MENU PRINCIPAL</p>
        {navigation.map((item) => <NavLink key={item.to} to={item.to} end={item.end} title={item.label} onClick={() => setMobileOpen(false)} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          <Icon name={item.icon} /><span>{item.label}</span>{item.badge && pendingCount > 0 && <small className="nav-count">{pendingCount}</small>}
        </NavLink>)}
      </nav>
      <div className="sidebar-footer">
        {isDemo && <div className="demo-sidebar-note"><Icon name="store" /> Ambiente de demonstração</div>}
        <div className="sidebar-restaurant"><span className="restaurant-avatar"><Icon name="store" /></span><span className="restaurant-copy"><strong>{restaurantName}</strong><small><i className={isOpen ? 'status-dot' : 'status-dot closed'} />{isOpen ? 'Recebendo pedidos' : 'Loja fechada'}</small></span><Icon name="chevron" /></div>
      </div>
    </aside>
    {mobileOpen && <button className="sidebar-scrim" type="button" aria-label="Fechar menu" onClick={() => setMobileOpen(false)} />}
    <div className="workspace-frame">
      <header className="site-header">
        <button className="mobile-menu-toggle icon-button" type="button" onClick={() => setMobileOpen((open) => !open)} aria-expanded={mobileOpen} aria-label={mobileOpen ? 'Fechar navegação' : 'Abrir navegação'}><Icon name={mobileOpen ? 'close' : 'menu'} /></button>
        <div className="header-context"><span>PAINEL</span><strong>{pageName}</strong></div>
        <form className="global-search" onSubmit={search} role="search"><Icon name="search" /><input aria-label="Buscar no cardápio" placeholder="Buscar no cardápio..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>Enter</kbd></form>
        <div className="header-actions">
          {action && <Link className="button button-primary header-primary" to={action.to}><Icon name={action.icon} /> <span>{action.label}</span></Link>}
          <Link className="header-notifications" to="/pedidos" aria-label={`${pendingCount} pedidos aguardando`} title="Pedidos aguardando"><Icon name="bell" />{pendingCount > 0 && <i />}</Link>
          <div className="account-menu-wrap">
            <button className="account-trigger" type="button" aria-expanded={accountOpen} onClick={() => setAccountOpen((open) => !open)}><span className="avatar">{initials}</span><span className="account-copy"><strong>{userName}</strong><small>{isDemo ? 'Visitante' : 'Administrador'}</small></span><Icon name="chevron" /></button>
            {accountOpen && <div className="account-popover"><strong>{restaurantName}</strong><Link to="/configuracoes" onClick={() => setAccountOpen(false)}><Icon name="settings" /> Configurações</Link><button type="button" onClick={() => { setAccountOpen(false); onLogout(); }}><Icon name="logout" /> Sair da conta</button></div>}
          </div>
        </div>
      </header>
      <div className="mobile-session-bar"><span>{restaurantName} · {isDemo ? 'Demonstração local' : 'Administrador'}</span><span className="mobile-store-state"><i className={isOpen ? 'status-dot' : 'status-dot closed'} />{isOpen ? 'Aberta' : 'Fechada'}</span></div>
      <div className="app-content">{children}</div>
    </div>
  </>;
}
