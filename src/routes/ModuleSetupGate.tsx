import { Navigate, Outlet } from 'react-router-dom';
import { useRestaurantData } from '../hooks/useRestaurantData';

export default function ModuleSetupGate() {
  const { ready, moduleSetupReady, moduleSetupComplete } = useRestaurantData();
  if (!ready || !moduleSetupReady) return <div className="auth-loading" role="status"><span className="spinner" /> Preparando o estabelecimento…</div>;
  if (!moduleSetupComplete) return <Navigate to="/configuracao-inicial" replace />;
  return <Outlet />;
}
