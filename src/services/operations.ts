import type { FjordDatabase } from '../database/db';
import { DEFAULT_SETTINGS, initializeDemoData } from '../database/seed';
import type { BackupFile, CreateOrderInput, Customer, Expense, Order, OrderStatus, Product, RestaurantSettings } from '../types';
import { isRestaurantOpen } from '../utils/operations';
import { getModuleValidationIssues, isFulfillmentAvailable, normalizeModuleConfiguration } from '../modules/moduleConfig';

const uid = (prefix: string) => `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
const normalizePhone = (phone: string) => phone.replace(/\D/g, '');

export async function saveProduct(db: FjordDatabase, input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>, id?: string): Promise<Product> {
  if (!input.name.trim() || !input.category.trim()) throw new Error('Informe o nome e a categoria do produto.');
  if (!Number.isSafeInteger(input.priceCents) || input.priceCents < 0) throw new Error('O preço deve ser um valor válido em reais.');
  const now = new Date().toISOString();
  const previous = id ? await db.products.get(id) : undefined;
  const product: Product = { ...input, id: id ?? uid('prod'), createdAt: previous?.createdAt ?? now, updatedAt: now };
  await db.products.put(product);
  return product;
}

export async function duplicateProduct(db: FjordDatabase, source: Product): Promise<Product> {
  return saveProduct(db, { ...source, name: `${source.name} (cópia)`, available: false, featured: false });
}

export async function saveCustomer(db: FjordDatabase, input: Omit<Customer, 'id' | 'createdAt'>, id?: string): Promise<Customer> {
  const phone = normalizePhone(input.phone);
  if (!input.name.trim() || phone.length < 10) throw new Error('Informe nome e telefone com DDD.');
  const existing = await db.customers.where('phone').equals(phone).first();
  if (existing && existing.id !== id) throw new Error('Já existe um cliente cadastrado com esse telefone.');
  const previous = id ? await db.customers.get(id) : undefined;
  const customer: Customer = { ...input, phone, id: id ?? uid('cli'), createdAt: previous?.createdAt ?? new Date().toISOString() };
  await db.customers.put(customer);
  return customer;
}

export async function createOrder(db: FjordDatabase, input: CreateOrderInput): Promise<Order> {
  if (input.items.length === 0) throw new Error('Adicione ao menos um produto ao pedido.');
  if ((input.fulfillment === 'delivery' || input.fulfillment === 'pickup') && !input.customerName?.trim()) throw new Error('Informe um nome ou identificação para este pedido.');
  if (input.fulfillment === 'delivery' && !input.address.trim()) throw new Error('Informe o endereço para entrega.');
  if (input.items.some((item) => !Number.isInteger(item.quantity) || item.quantity <= 0)) throw new Error('As quantidades devem ser números inteiros positivos.');
  return db.transaction('rw', db.products, db.orders, db.customers, db.settings, db.meta, async () => {
    const settingRecord = await db.settings.get('restaurant');
    const settings = settingRecord?.value ?? DEFAULT_SETTINGS;
    if (!isRestaurantOpen(settings)) throw new Error('A loja está fechada e não pode receber novos pedidos.');
    if (!isFulfillmentAvailable(input.fulfillment, settings.modules)) throw new Error('Esta modalidade está desativada. Revise os módulos e modalidades em Configurações.');
    const products = await db.products.bulkGet(input.items.map((item) => item.productId));
    const items = input.items.map((line) => {
      const product = products.find((candidate) => candidate?.id === line.productId);
      if (!product || !product.available) throw new Error('Um produto ficou indisponível. Revise o carrinho e tente novamente.');
      return {
        productId: product.id,
        name: product.name,
        category: product.category,
        quantity: line.quantity,
        unitPriceCents: product.priceCents,
        unitCostCents: product.costCents,
        note: (line.note ?? '').trim(),
      };
    });
    const subtotalCents = items.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0);
    const discountCents = input.discountCents ?? 0;
    if (discountCents < 0 || discountCents > subtotalCents) throw new Error('O desconto precisa ficar entre zero e o subtotal.');
    if (subtotalCents - discountCents < settings.minimumOrderCents) throw new Error(`O pedido mínimo é ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(settings.minimumOrderCents / 100)}.`);
    const deliveryFeeCents = input.fulfillment === 'delivery' ? Math.max(0, input.deliveryFeeCents ?? settings.defaultDeliveryFeeCents) : 0;
    const totalCents = Math.max(0, subtotalCents + deliveryFeeCents - discountCents);
    const received = input.paymentReceivedCents;
    if (input.paymentMethod === 'cash' && (received === undefined || received < totalCents)) throw new Error('O valor recebido em dinheiro precisa cobrir o total do pedido.');
    const customer = input.customerId ? await db.customers.get(input.customerId) : undefined;
    const now = new Date().toISOString();
    const numberMeta = await db.meta.get('next-order-number');
    const number = typeof numberMeta?.value === 'number' ? numberMeta.value : 1189;
    const order: Order = {
      id: uid('ped'), number,
      customerId: customer?.id ?? input.customerId,
      customerName: customer?.name ?? (input.customerName?.trim() || (input.fulfillment === 'counter' ? 'Venda no balcão' : input.fulfillment === 'dine_in' ? 'Consumo presencial' : '')),
      phone: customer?.phone ?? normalizePhone(input.phone),
      address: input.fulfillment === 'delivery' ? (customer?.address || input.address.trim()) : '',
      neighborhood: customer?.neighborhood ?? input.neighborhood.trim(),
      fulfillment: input.fulfillment,
      paymentMethod: input.paymentMethod,
      paymentReceivedCents: input.paymentMethod === 'cash' ? received : undefined,
      changeCents: input.paymentMethod === 'cash' ? (received ?? totalCents) - totalCents : undefined,
      items, subtotalCents, deliveryFeeCents, discountCents, totalCents,
      status: 'new', notes: (input.notes ?? '').trim(), createdAt: now, updatedAt: now,
      history: [{ status: 'new', at: now }],
    };
    await db.orders.add(order);
    await db.meta.put({ key: 'next-order-number', value: number + 1 });
    return order;
  });
}

export async function advanceOrder(db: FjordDatabase, id: string): Promise<Order> {
  return db.transaction('rw', db.orders, async () => {
    const order = await db.orders.get(id);
    if (!order) throw new Error('O pedido não foi encontrado.');
    let next: OrderStatus;
    if (order.status === 'new') next = 'preparing';
    else if (order.status === 'preparing') next = 'ready';
    else if (order.status === 'ready') next = order.fulfillment === 'delivery' ? 'out_for_delivery' : 'completed';
    else if (order.status === 'out_for_delivery') next = 'completed';
    else throw new Error('Pedidos concluídos ou cancelados não podem ser reabertos.');
    const now = new Date().toISOString();
    const updated: Order = { ...order, status: next, updatedAt: now, completedAt: next === 'completed' ? now : order.completedAt, history: [...order.history, { status: next, at: now }] };
    await db.orders.put(updated);
    return updated;
  });
}

export async function cancelOrder(db: FjordDatabase, id: string, reason: string): Promise<Order> {
  if (!reason.trim()) throw new Error('Informe o motivo do cancelamento.');
  return db.transaction('rw', db.orders, async () => {
    const order = await db.orders.get(id);
    if (!order || ['completed', 'cancelled'].includes(order.status)) throw new Error('Somente pedidos ativos podem ser cancelados.');
    const now = new Date().toISOString();
    const updated: Order = { ...order, status: 'cancelled', cancelReason: reason.trim(), updatedAt: now, history: [...order.history, { status: 'cancelled', at: now, note: reason.trim() }] };
    await db.orders.put(updated);
    return updated;
  });
}

export async function saveExpense(db: FjordDatabase, input: Omit<Expense, 'id'>): Promise<Expense> {
  if (!input.description.trim() || !Number.isSafeInteger(input.amountCents) || input.amountCents <= 0) throw new Error('Informe uma descrição e um valor maior que zero.');
  const expense = { ...input, description: input.description.trim(), id: uid('desp') };
  await db.expenses.add(expense);
  return expense;
}

export async function saveRestaurantSettings(db: FjordDatabase, settings: RestaurantSettings): Promise<void> {
  if (!settings.name.trim()) throw new Error('Informe o nome do restaurante.');
  if (settings.minimumOrderCents < 0 || settings.defaultDeliveryFeeCents < 0) throw new Error('Valores financeiros não podem ser negativos.');
  const modules = normalizeModuleConfiguration(settings.modules);
  const issue = getModuleValidationIssues(modules)[0];
  if (issue) throw new Error(issue);
  await db.transaction('rw', db.settings, db.orders, db.meta, async () => {
    const current = (await db.settings.get('restaurant'))?.value ?? DEFAULT_SETTINGS;
    const setupComplete = (await db.meta.get('module-setup-complete'))?.value === true;
    if (setupComplete) {
      const activeOrders = await db.orders.where('status').anyOf('new', 'preparing', 'ready', 'out_for_delivery').toArray();
      const disabledModes = (Object.keys(current.modules.modes) as Array<keyof typeof current.modules.modes>).filter((mode) => current.modules.modes[mode] && !modules.modes[mode]);
      const affectedMode: Record<keyof typeof current.modules.modes, string> = {
        dine_in: 'presencial', counter: 'balcão', delivery: 'delivery', pickup: 'retirada',
      };
      const openOrder = activeOrders.find((order) => disabledModes.includes(order.fulfillment));
      if (openOrder) throw new Error(`Conclua ou cancele os pedidos ativos de ${affectedMode[openOrder.fulfillment]} antes de desativar essa modalidade.`);
      const disabledOperations = (['delivery', 'pickup'] as const).filter((feature) => current.modules.features[feature] && !modules.features[feature]);
      const openOperationOrder = activeOrders.find((order) => disabledOperations.includes(order.fulfillment as 'delivery' | 'pickup'));
      if (openOperationOrder) throw new Error(`Conclua ou cancele os pedidos ativos de ${affectedMode[openOperationOrder.fulfillment]} antes de desativar esse módulo.`);
      if ((current.modules.features.tables && !modules.features.tables) || (current.modules.features.tabs && !modules.features.tabs)) {
        const openDineIn = activeOrders.find((order) => order.fulfillment === 'dine_in');
        if (openDineIn) throw new Error('Conclua ou cancele os pedidos presenciais ativos antes de desativar Mesas e salão ou Comandas.');
      }
    }
    await db.settings.put({ key: 'restaurant', value: { ...settings, modules } });
  });
}

export async function clearAndRestoreDemo(db: FjordDatabase): Promise<void> {
  await db.transaction('rw', [db.products, db.customers, db.orders, db.expenses, db.settings, db.meta], async () => {
    await Promise.all([db.products.clear(), db.customers.clear(), db.orders.clear(), db.expenses.clear(), db.settings.clear(), db.meta.clear()]);
  });
  await initializeDemoData(db);
  await db.meta.put({ key: 'module-setup-complete', value: true });
}

export async function exportBackup(db: FjordDatabase): Promise<BackupFile> {
  const record = await db.settings.get('restaurant');
  return {
    format: 'fjord-fogo-demo', version: 2, exportedAt: new Date().toISOString(),
    products: await db.products.toArray(), customers: await db.customers.toArray(), orders: await db.orders.toArray(),
    expenses: await db.expenses.toArray(), settings: record?.value ?? DEFAULT_SETTINGS,
  };
}

function isBackup(value: unknown): value is BackupFile {
  if (!value || typeof value !== 'object') return false;
  const backup = value as Partial<BackupFile>;
  const settings = backup.settings;
  const isRecordWithId = (item: unknown): item is { id: string } => Boolean(item) && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string';
  return backup.format === 'fjord-fogo-demo' && (backup.version === 1 || backup.version === 2)
    && Array.isArray(backup.products) && backup.products.every(isRecordWithId)
    && Array.isArray(backup.customers) && backup.customers.every(isRecordWithId)
    && Array.isArray(backup.orders) && backup.orders.every(isRecordWithId)
    && Array.isArray(backup.expenses) && backup.expenses.every(isRecordWithId)
    && Boolean(settings) && typeof settings?.name === 'string' && Array.isArray(settings?.categories)
    && Boolean(settings?.openingHours) && typeof settings?.minimumOrderCents === 'number';
}

export async function importBackup(db: FjordDatabase, raw: unknown): Promise<void> {
  if (!isBackup(raw)) throw new Error('Arquivo inválido ou versão de backup não compatível. A base atual foi preservada.');
  const ids = new Set(raw.customers.map((customer) => customer.id));
  if (raw.orders.some((order) => order.customerId && !ids.has(order.customerId))) throw new Error('Backup contém pedido vinculado a cliente inexistente. A base atual foi preservada.');
  await db.transaction('rw', [db.products, db.customers, db.orders, db.expenses, db.settings, db.meta], async () => {
    await Promise.all([db.products.clear(), db.customers.clear(), db.orders.clear(), db.expenses.clear(), db.settings.clear(), db.meta.clear()]);
    await Promise.all([
      db.products.bulkPut(raw.products), db.customers.bulkPut(raw.customers), db.orders.bulkPut(raw.orders),
      db.expenses.bulkPut(raw.expenses), db.settings.put({ key: 'restaurant', value: { ...raw.settings, modules: normalizeModuleConfiguration(raw.settings.modules) } }),
      db.meta.put({ key: 'seed-version', value: 2 }),
      db.meta.put({ key: 'next-order-number', value: Math.max(1189, ...raw.orders.map((order) => order.number + 1)) }),
      db.meta.put({ key: 'dummy-recipes-imported', value: true }),
      db.meta.put({ key: 'module-setup-complete', value: true }),
    ]);
  });
}

export async function exportOrdersCsv(db: FjordDatabase, from: string, to: string): Promise<string> {
  const orders = await db.orders.toArray();
  const filtered = orders.filter((order) => order.completedAt && order.completedAt.slice(0, 10) >= from && order.completedAt.slice(0, 10) <= to);
  const header = ['pedido', 'concluído em', 'cliente', 'status', 'modalidade', 'pagamento', 'subtotal', 'desconto', 'taxa de entrega', 'total'];
  const rows = filtered.map((order) => [
    order.number, new Date(order.completedAt!).toLocaleString('pt-BR'), order.customerName, order.status,
    order.fulfillment, order.paymentMethod, (order.subtotalCents / 100).toFixed(2).replace('.', ','),
    (order.discountCents / 100).toFixed(2).replace('.', ','), (order.deliveryFeeCents / 100).toFixed(2).replace('.', ','),
    (order.totalCents / 100).toFixed(2).replace('.', ','),
  ]);
  return `\uFEFF${[header, ...rows].map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(';')).join('\r\n')}`;
}


export async function clearOperationalData(db: FjordDatabase): Promise<void> {
  await db.transaction('rw', db.products, db.customers, db.orders, db.expenses, db.meta, async () => {
    await Promise.all([db.products.clear(), db.customers.clear(), db.orders.clear(), db.expenses.clear()]);
    await Promise.all([
      db.meta.put({ key: 'seed-version', value: 2 }),
      db.meta.put({ key: 'next-order-number', value: 1189 }),
      db.meta.put({ key: 'dummy-recipes-imported', value: true }),
    ]);
  });
}
