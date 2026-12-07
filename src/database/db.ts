import Dexie, { type Table } from 'dexie';
import type { Customer, Expense, MetaRecord, Order, Product, StoredSetting } from '../types';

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
