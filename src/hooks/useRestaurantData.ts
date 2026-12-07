import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../contexts/AuthContext';
import { getDatabase } from '../database/db';
import { initializeDemoData } from '../database/seed';
import type { Customer, Expense, Order, Product, RestaurantSettings } from '../types';
import { DEFAULT_SETTINGS } from '../database/seed';

export interface RestaurantData {
  db: ReturnType<typeof getDatabase>;
  profileKey: string;
  ready: boolean;
  moduleSetupComplete: boolean;
  moduleSetupReady: boolean;
  products: Product[];
  customers: Customer[];
  orders: Order[];
  expenses: Expense[];
  settings: RestaurantSettings;
}

export function useRestaurantData(): RestaurantData {
  const { user } = useAuth();
  const profileKey = user?.isDemo ? 'visitor' : `user-${user?.id ?? 'visitor'}`;
  const db = useMemo(() => getDatabase(profileKey), [profileKey]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    setReady(false);
    void initializeDemoData(db).finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, [db]);

  const products = useLiveQuery(() => db.products.toArray(), [db], []);
  const customers = useLiveQuery(() => db.customers.toArray(), [db], []);
  const orders = useLiveQuery(() => db.orders.toArray(), [db], []);
  const expenses = useLiveQuery(() => db.expenses.toArray(), [db], []);
  const settingsRow = useLiveQuery(() => db.settings.get('restaurant'), [db]);
  const setupState = useLiveQuery(async () => ({ complete: (await db.meta.get('module-setup-complete'))?.value === true }), [db]);

  return { db, profileKey, ready, moduleSetupReady: setupState !== undefined, moduleSetupComplete: setupState?.complete ?? false, products, customers, orders, expenses, settings: settingsRow?.value ?? DEFAULT_SETTINGS };
}
