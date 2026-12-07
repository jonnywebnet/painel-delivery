import { useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import { useAuth } from '../contexts/AuthContext';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { createOrder } from '../services/operations';
import { isRestaurantOpen } from '../utils/operations';
import type { Fulfillment, PaymentMethod } from '../types';
import { getAvailableFulfillments } from '../modules/moduleConfig';

interface LockManagerLike { request: (name: string, options: { ifAvailable: boolean }, callback: (lock: unknown | null) => Promise<void>) => Promise<void> }

function SimulatorManager() {
  const { db, profileKey, products, settings } = useRestaurantData();
  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const availableFulfillments = getAvailableFulfillments(settings.modules);
    if (!settings.simulatorEnabled || !products.length || !availableFulfillments.length || !isRestaurantOpen(settings)) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let wake: (() => void) | null = null;
    const stopWait = () => { stopped = true; if (timer) clearTimeout(timer); wake?.(); wake = null; stopRef.current = null; };
    stopRef.current = stopWait;
    const delay = (ms: number) => new Promise<void>((resolve) => { wake = resolve; timer = setTimeout(() => { wake = null; resolve(); }, ms); });
    const run = async () => {
      while (!stopped) {
        await delay(30000 + Math.floor(Math.random() * 60001));
        if (stopped) break;
        const available = products.filter((product) => product.available);
        if (!available.length) break;
        const fulfillment: Fulfillment = availableFulfillments[Math.floor(Math.random() * availableFulfillments.length)];
        const paymentMethod: PaymentMethod = (['pix', 'cash', 'credit', 'debit'] as const)[Math.floor(Math.random() * 4)];
        const candidates = available.filter((product) => product.priceCents > 0 || settings.minimumOrderCents === 0);
        if (!candidates.length) break;
        const first = candidates[Math.floor(Math.random() * candidates.length)];
        const second = available[Math.floor(Math.random() * available.length)];
        const firstQuantity = Math.max(1, first.priceCents > 0 ? Math.ceil(settings.minimumOrderCents / first.priceCents) : 1);
        const lines = [{ productId: first.id, quantity: firstQuantity }, ...(Math.random() > 0.55 ? [{ productId: second.id, quantity: 1 }] : [])];
        try {
          const rough = lines.reduce((sum, line) => sum + (available.find((product) => product.id === line.productId)?.priceCents ?? 0) * line.quantity, 0) + (fulfillment === 'delivery' ? settings.defaultDeliveryFeeCents : 0);
          const order = await createOrder(db, { customerName: 'Pedido simulado', phone: '', address: fulfillment === 'delivery' ? 'Endereço de teste' : '', neighborhood: '', fulfillment, paymentMethod, paymentReceivedCents: paymentMethod === 'cash' ? rough + 2000 : undefined, items: lines, notes: Math.random() > 0.8 ? 'Pedido de demonstração · conferir observações.' : '' });
          window.dispatchEvent(new CustomEvent('app:notice', { detail: `Pedido simulado #${order.number} recebido.` }));
        } catch (error) { if (error instanceof Error && error.message.includes('fechada')) break; }
      }
    };
    const lockManager = (navigator as Navigator & { locks?: LockManagerLike }).locks;
    if (lockManager) void lockManager.request(`fjord-simulator-${profileKey}`, { ifAvailable: true }, async (lock) => { if (lock) await run(); }).catch(() => undefined);
    return () => stopWait();
  }, [db, profileKey, products, settings]);
  return null;
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const { orders, settings, ready } = useRestaurantData();
  const [notice, setNotice] = useState('');
  const pendingCount = orders.filter((order) => order.status === 'new').length;
  const isOpen = isRestaurantOpen(settings);
  const userName = `${user?.firstName ?? 'Visitante'} ${user?.lastName ?? ''}`.trim();

  useEffect(() => {
    const handler = (event: Event) => { setNotice((event as CustomEvent<string>).detail); window.setTimeout(() => setNotice(''), 4500); };
    window.addEventListener('app:notice', handler);
    return () => window.removeEventListener('app:notice', handler);
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = settings.theme; }, [settings.theme]);

  return <div className="app-layout">
    <Header userName={userName} restaurantName={settings.name} pendingCount={pendingCount} isDemo={Boolean(user?.isDemo)} isOpen={isOpen} modules={settings.modules} onLogout={logout}>
      {!ready ? <div className="app-main page-state" aria-live="polite"><span className="spinner" /> Preparando sua demonstração local…</div> : <Outlet />}
    </Header>
    {ready && <SimulatorManager />}
    {notice && <div className="toast" role="status">{notice}<button type="button" aria-label="Fechar aviso" onClick={() => setNotice('')}>×</button></div>}
    <span className="sr-only" aria-live="polite">{isOpen ? 'Loja aberta' : 'Loja fechada'}</span>
  </div>;
}
