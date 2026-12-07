import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import AppShell from './components/AppShell';
import ProtectedRoute from './routes/ProtectedRoute';
import FeatureRoute from './routes/FeatureRoute';
import ModuleSetupGate from './routes/ModuleSetupGate';

const Login = lazy(() => import('./pages/Login'));
const Overview = lazy(() => import('./pages/Overview'));
const Orders = lazy(() => import('./pages/Orders'));
const NewOrder = lazy(() => import('./pages/NewOrder'));
const Menu = lazy(() => import('./pages/Menu'));
const Customers = lazy(() => import('./pages/Customers'));
const Finance = lazy(() => import('./pages/Finance'));
const Settings = lazy(() => import('./pages/Settings'));
const ModuleSetup = lazy(() => import('./pages/ModuleSetup'));

function LoadingPage() {
  return <div className="auth-loading" role="status"><span className="spinner" /> Carregando módulo…</div>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<LoadingPage />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/configuracao-inicial" element={<ModuleSetup />} />
              <Route element={<ModuleSetupGate />}>
                <Route element={<AppShell />}>
                <Route path="/" element={<Overview />} />
                <Route path="/pedidos" element={<Orders />} />
                <Route element={<FeatureRoute feature="pos" />}>
                  <Route path="/novo-pedido" element={<NewOrder />} />
                </Route>
                <Route path="/cardapio" element={<Menu />} />
                <Route path="/clientes" element={<Customers />} />
                <Route path="/financeiro" element={<Finance />} />
                <Route path="/configuracoes" element={<Settings />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
