import Dexie, { type Table } from 'dexie';
import type { Customer, Expense, MetaRecord, Order, OrderPayment, Product, StoredSetting } from '../types';
import { normalizeModuleConfiguration } from '../modules/moduleConfig';
import { derivePaymentStatus } from '../utils/orderPayments';

export class FjordDatabase extends Dexie {
  products!: Table<Product, string>;
  customers!: Table<Customer, string>;
  orders!: Table<Order, string>;
  expenses!: Table<Expense, string>;
  settings!: Table<StoredSetting, string>;
  meta!: Table<MetaRecord, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      products: 'id, category, available, name',
      customers: 'id, phone, name',
      orders: 'id, number, status, createdAt, customerId',
      expenses: 'id, date, category',
      settings: '&key',
      meta: '&key',
    });
    this.version(2).stores({
      products: 'id, category, available, name, createdAt, featured',
      customers: 'id, phone, name, createdAt',
      orders: 'id, number, status, createdAt, completedAt, customerId, paymentMethod, fulfillment',
      expenses: 'id, date, category',
      settings: '&key',
      meta: '&key',
    });
    this.version(3).stores({
      products: 'id, category, available, name, createdAt, featured',
      customers: 'id, phone, name, createdAt',
      orders: 'id, number, status, createdAt, completedAt, customerId, paymentMethod, fulfillment',
      expenses: 'id, date, category',
      settings: '&key',
      meta: '&key',
    }).upgrade(async (transaction) => {
      const settings = transaction.table('settings');
      const meta = transaction.table('meta');
      await settings.toCollection().modify((setting: StoredSetting) => {
        setting.value = { ...setting.value, modules: normalizeModuleConfiguration(setting.value?.modules) };
      });
      if (await settings.get('restaurant')) await meta.put({ key: 'module-setup-complete', value: true });
    });
    this.version(4).stores({
      products: 'id, category, available, name, createdAt, featured',
      customers: 'id, phone, name, createdAt',
      orders: 'id, number, status, createdAt, completedAt, customerId, paymentMethod, paymentStatus, fulfillment',
      expenses: 'id, date, category',
      settings: '&key',
      meta: '&key',
    }).upgrade(async (transaction) => {
      await transaction.table('orders').toCollection().modify((order: Record<string, unknown>) => {
        const payments = Array.isArray(order.payments) ? order.payments : [];
        order.payments = payments;
        if (payments.length) order.paymentStatus = derivePaymentStatus(Number(order.totalCents), payments as OrderPayment[]);
        else order.paymentStatus = order.totalCents === 0 ? 'paid' : 'unverified';
        if (typeof order.tableReference !== 'string') order.tableReference = '';
      });
    });
  }
}

const databases = new Map<string, FjordDatabase>();

export function getDatabase(profileKey: string): FjordDatabase {
  const safeKey = profileKey.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  const name = `fjord-fogo-${safeKey || 'visitor'}`;
  const existing = databases.get(name);
  if (existing) return existing;
  const database = new FjordDatabase(name);
  databases.set(name, database);
  return database;
}
