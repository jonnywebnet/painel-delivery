import { Navigate, Outlet } from 'react-router-dom';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { getAvailableFulfillments, isFeatureEnabled } from '../modules/moduleConfig';
import type { FeatureModule } from '../types';

interface FeatureRouteProps {
  feature: FeatureModule;
}

export default function FeatureRoute({ feature }: FeatureRouteProps) {
  const { ready, settings } = useRestaurantData();
  if (!ready) return <div className="app-main page-state" role="status"><span className="spinner" /> Carregando módulos…</div>;
  const configuration = settings.modules;
  const enabled = isFeatureEnabled(feature, configuration);
  const hasAvailableMode = feature !== 'pos' || getAvailableFulfillments(configuration).length > 0;
  if (!enabled || !hasAvailableMode) return <Navigate to="/configuracoes?module=disabled" replace />;
  return <Outlet />;
}
