import { NavLink } from 'react-router-dom';
import Icon from './Icon';
import type { IconName } from './Icon';

interface HeaderProps {
  userName: string;
  restaurantName: string;
  pendingCount: number;
  isDemo: boolean;
  onLogout: () => void;
}

const navigation: Array<{ to: string; label: string; icon: IconName; end?: boolean; badge?: boolean }> = [
  { to: '/', label: 'Visão geral', icon: 'grid', end: true },
  { to: '/pedidos', label: 'Pedidos', icon: 'receipt', badge: true },
  { to: '/cardapio', label: 'Cardápio', icon: 'menu' },
  { to: '/clientes', label: 'Clientes', icon: 'users' },
  { to: '/financeiro', label: 'Financeiro', icon: 'wallet' },
  { to: '/configuracoes', label: 'Configurações', icon: 'settings' },
];

export default function Header({ userName, restaurantName, pendingCount, isDemo, onLogout }: HeaderProps) {
  const initials = userName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  return (
    <aside className="app-sidebar">
      <div className="brand-lockup"><div className="brand-mark" aria-hidden="true">FF</div><div><strong>{restaurantName}</strong><span>Painel do restaurante</span></div></div>
      <nav className="main-nav" aria-label="Navegação principal">
        <p className="nav-label">Operação</p>
        {navigation.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} title={item.label} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <Icon name={item.icon} /><span>{item.label}</span>{item.badge && pendingCount > 0 && <small className="nav-count">{pendingCount}</small>}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        {isDemo && <div className="demo-sidebar-note">Modo demonstração · dados locais</div>}
        <div className="user-profile"><span className="avatar">{initials}</span><div className="user-copy"><strong>{userName}</strong><span>{isDemo ? 'Visitante' : 'Administrador'}</span></div><button className="icon-button sidebar-logout" type="button" onClick={onLogout} aria-label="Sair da conta" title="Sair"><Icon name="logout" /></button></div>
      </div>
    </aside>
  );
}
