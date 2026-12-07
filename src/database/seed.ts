import type { FjordDatabase } from './db';
import type { Customer, Expense, Order, OrderLine, Product, RestaurantSettings } from '../types';
import { getRecipes } from '../services/recipes';
import { WEEKDAYS } from '../utils/operations';
import { DEFAULT_MODULE_CONFIGURATION } from '../modules/moduleConfig';

const images = [
  '/images/nordic/gravlax.jpg',
  '/images/nordic/smorrebrod.jpg',
  '/images/nordic/almondegas.jpg',
  '/images/nordic/sopa-salmao.jpg',
  '/images/nordic/canela.jpg',
];

const catalog: Array<[string, string, string, number]> = [
  ['Salmão do Fiorde', 'Pratos principais', 'Salmão grelhado, purê de raízes e endro fresco.', 3990],
  ['Almôndegas da Casa', 'Pratos principais', 'Almôndegas artesanais com molho cremoso e batatas.', 3290],
  ['Bacalhau à Islandesa', 'Pratos principais', 'Bacalhau assado, legumes e molho de manteiga.', 4290],
  ['Ensopado de Raízes', 'Pratos principais', 'Carne cozida lentamente com raízes e ervas.', 3590],
  ['Truta do Norte', 'Pratos principais', 'Truta na manteiga de limão com cevada cremosa.', 3790],
  ['Hambúrguer Aurora', 'Hambúrgueres', 'Blend da casa, queijo, cebola caramelizada e pão brioche.', 3190],
  ['Fogo & Floresta', 'Hambúrgueres', 'Hambúrguer defumado com cogumelos e molho de zimbro.', 3690],
  ['Burger do Fiorde', 'Hambúrgueres', 'Carne, queijo suave, rúcula e maionese de endro.', 3390],
  ['Smash Nórdico', 'Hambúrgueres', 'Dois discos smash, picles artesanal e molho da casa.', 2990],
  ['Veggie Boreal', 'Hambúrgueres', 'Hambúrguer de grão-de-bico, folhas e creme de ervas.', 2790],
  ['Pizza Cogumelos do Norte', 'Pizzas', 'Cogumelos, queijo, cebola roxa e tomilho.', 4290],
  ['Pizza Gravlax', 'Pizzas', 'Salmão curado, creme de ervas e limão.', 4690],
  ['Pizza Aurora', 'Pizzas', 'Queijo, tomate assado e manjericão fresco.', 3890],
  ['Pizza Floresta', 'Pizzas', 'Cogumelos, cebola caramelizada e queijo defumado.', 4390],
  ['Pizza Raízes', 'Pizzas', 'Legumes assados, queijo e molho de tomate da casa.', 3990],
  ['Batatas Rústicas', 'Porções', 'Batatas douradas com maionese de endro.', 1690],
  ['Arenque da Casa', 'Porções', 'Arenque marinado com pão de centeio tostado.', 2490],
  ['Tábua do Fiorde', 'Porções', 'Seleção de pães, queijos e conservas artesanais.', 3290],
  ['Cogumelos na Brasa', 'Porções', 'Cogumelos grelhados, alho e ervas frescas.', 2190],
  ['Pão de Centeio', 'Porções', 'Pão escuro da casa com manteiga temperada.', 1290],
  ['Limonada de Frutas Vermelhas', 'Bebidas', 'Limão, frutas vermelhas e água com gás.', 1190],
  ['Chá Gelado de Hibisco', 'Bebidas', 'Infusão de hibisco, laranja e especiarias.', 990],
  ['Suco de Maçã', 'Bebidas', 'Suco integral de maçãs selecionadas.', 1090],
  ['Água com Gás', 'Bebidas', 'Água mineral naturalmente gaseificada.', 690],
  ['Café de Cardamomo', 'Bebidas', 'Café coado com toque aromático de cardamomo.', 890],
  ['Kanelbullar', 'Sobremesas', 'Rolo de canela e cardamomo assado na casa.', 1490],
  ['Creme de Cardamomo', 'Sobremesas', 'Creme leve, café e crocante de castanhas.', 1690],
  ['Torta de Mirtilo', 'Sobremesas', 'Torta artesanal de frutas silvestres.', 1790],
  ['Bolo de Mel', 'Sobremesas', 'Bolo macio com mel e especiarias nórdicas.', 1590],
  ['Pudim de Baunilha', 'Sobremesas', 'Pudim artesanal com calda de frutas.', 1490],
  ['Combo Aurora', 'Combos', 'Hambúrguer Aurora, batatas e bebida.', 4590],
  ['Combo do Fiorde', 'Combos', 'Salmão do Fiorde, bebida e sobremesa mini.', 5290],
  ['Combo Floresta', 'Combos', 'Burger Fogo & Floresta com batatas rústicas.', 4890],
  ['Combo para Dois', 'Combos', 'Duas pizzas individuais e duas bebidas.', 7990],
  ['Combo Café & Canela', 'Combos', 'Café de cardamomo e Kanelbullar.', 1990],
];

const customerNames = [
  'Ana Clara Ribeiro', 'Bruno Martins', 'Camila Souza', 'Daniel Oliveira', 'Eduarda Ferreira',
  'Felipe Costa', 'Gabriela Alves', 'Henrique Lima', 'Isabela Rocha', 'João Pedro Santos',
  'Karen Nunes', 'Lucas Carvalho', 'Mariana Gomes', 'Nicolas Barros', 'Olívia Cardoso',
  'Pedro Henrique', 'Rafaela Moraes', 'Samuel Freitas', 'Tatiane Mendes', 'Vinícius Moreira',
  'Aline Castro', 'Bianca Teixeira', 'Caio Farias', 'Débora Pires', 'Enzo Ribeiro',
  'Fernanda Dias', 'Gustavo Melo', 'Helena Azevedo', 'Igor Batista', 'Juliana Campos',
  'Leonardo Reis', 'Maitê Andrade', 'Otávio Cunha', 'Paula Xavier', 'Renato Vieira',
];

export const DEFAULT_SETTINGS: RestaurantSettings = {
  name: 'Fjord & Fogo',
  phone: '(11) 4000-2026',
  address: 'Rua das Palmeiras, 120 · São Paulo, SP',
  logoUrl: '',
  description: 'Sabores nórdicos, fogo de lenha e ingredientes de origem.',
  openingHours: Object.fromEntries(WEEKDAYS.map((day, index) => [day, { open: '11:30', close: '22:00', closed: index === 1 }])) as RestaurantSettings['openingHours'],
  manualOpen: null,
  averagePrepMinutes: 30,
  averageDeliveryMinutes: 40,
  minimumOrderCents: 2500,
  defaultDeliveryFeeCents: 800,
  theme: 'light',
  defaultOrderView: 'kanban',
  defaultMenuView: 'list',
  visualNotifications: true,
  simulatorEnabled: false,
  categories: ['Pratos principais', 'Hambúrgueres', 'Pizzas', 'Porções', 'Bebidas', 'Sobremesas', 'Combos'],
  modules: DEFAULT_MODULE_CONFIGURATION,
};

function makeId(prefix: string, n: number): string {
  return `${prefix}-${n.toString(36).padStart(4, '0')}`;
}

function localDate(daysAgo: number, hour: number, minute: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date;
}

function makeCustomers(): Customer[] {
  return customerNames.map((name, index) => ({
    id: makeId('cli', index + 1),
    name,
    phone: `1198${String(index + 1).padStart(7, '0')}`,
    address: `Rua ${['das Flores', 'do Sol', 'Aurora', 'do Bosque', 'das Acácias'][index % 5]}, ${40 + index}`,
    neighborhood: ['Centro', 'Vila Nova', 'Jardins', 'Pinheiros', 'Moema'][index % 5],
    complement: index % 4 === 0 ? 'Apto. 12' : '',
    notes: index % 7 === 0 ? 'Prefere receber talheres.' : '',
    createdAt: localDate(35 - (index % 30), 10, 0).toISOString(),
  }));
}

function makeProducts(at: string): Product[] {
  return catalog.map(([name, category, description, priceCents], index) => ({
    id: makeId('prod', index + 1),
    name,
    description,
    image: images[index % images.length],
    category,
    cuisine: 'Nórdica',
    priceCents,
    costCents: Math.round(priceCents * (0.3 + (index % 5) * 0.025)),
    prepMinutes: 12 + (index * 7) % 28,
    available: index !== 17 && index !== 29,
    featured: [0, 5, 10, 25, 30].includes(index),
    createdAt: at,
    updatedAt: at,
  }));
}

function snapshot(items: Array<{ product: Product; quantity: number }>): OrderLine[] {
  return items.map(({ product, quantity }) => ({
    productId: product.id,
    name: product.name,
    category: product.category,
    quantity,
    unitPriceCents: product.priceCents,
    unitCostCents: product.costCents,
    note: '',
  }));
}

function buildOrder(
  number: number,
  customer: Customer,
  products: Product[],
  created: Date,
  status: Order['status'],
  fulfillment: Order['fulfillment'],
  paymentMethod: Order['paymentMethod'],
): Order {
  const first = products[(number * 7) % products.length];
  const second = products[(number * 11 + 3) % products.length];
  const lines = snapshot([
    { product: first, quantity: 1 + number % 2 },
    ...(number % 3 === 0 ? [{ product: second, quantity: 1 }] : []),
  ]);
  const subtotalCents = lines.reduce((sum, line) => sum + line.quantity * line.unitPriceCents, 0);
  const deliveryFeeCents = fulfillment === 'delivery' ? 800 : 0;
  const discountCents = number % 6 === 0 ? Math.min(500, Math.floor(subtotalCents / 10)) : 0;
  const totalCents = subtotalCents + deliveryFeeCents - discountCents;
  const completedAt = status === 'completed' ? new Date(created.getTime() + (25 + number % 35) * 60000).toISOString() : undefined;
  const history: Order['history'] = [{ status: 'new', at: created.toISOString() }];
  if (status !== 'new') history.push({ status: 'preparing', at: new Date(created.getTime() + 5 * 60000).toISOString() });
  if (status === 'ready' || status === 'out_for_delivery' || status === 'completed') history.push({ status: 'ready', at: new Date(created.getTime() + 22 * 60000).toISOString() });
  if (status === 'out_for_delivery' || (status === 'completed' && fulfillment === 'delivery')) history.push({ status: 'out_for_delivery', at: new Date(created.getTime() + 26 * 60000).toISOString() });
  if (status === 'completed') history.push({ status, at: completedAt! });
  return {
    id: makeId('ped', number), number, customerId: customer.id, customerName: customer.name, phone: customer.phone,
    address: fulfillment === 'delivery' ? customer.address : '', neighborhood: customer.neighborhood,
    fulfillment, paymentMethod, paymentStatus: status === 'completed' ? 'paid' : 'pending',
    payments: status === 'completed' ? [{ id: `pag-seed-${number}`, method: paymentMethod, amountCents: totalCents, recordedAt: completedAt! }] : [],
    paymentReceivedCents: status === 'completed' && paymentMethod === 'cash' ? totalCents + 1000 : undefined,
    changeCents: status === 'completed' && paymentMethod === 'cash' ? 1000 : undefined, tableReference: '', items: lines, subtotalCents, deliveryFeeCents,
    discountCents, totalCents, status, notes: number % 9 === 0 ? 'Sem cebola, por favor.' : '',
    createdAt: created.toISOString(), updatedAt: (completedAt ?? created.toISOString()), completedAt, history,
  };
}

function makeOrders(customers: Customer[], products: Product[]): Order[] {
  const orders: Order[] = [];
  for (let i = 0; i < 180; i += 1) {
    const day = 1 + (i % 30);
    const hour = i % 2 === 0 ? 11 + (i % 4) : 18 + (i % 4);
    const created = localDate(day, hour, (i * 13) % 60);
    const fulfillment = (['delivery', 'pickup', 'dine_in'] as const)[i % 3];
    const payment = (['pix', 'cash', 'credit', 'debit'] as const)[i % 4];
    orders.push(buildOrder(1001 + i, customers[i % customers.length], products, created, 'completed', fulfillment, payment));
  }
  const now = new Date();
  const activeStatuses: Order['status'][] = ['new', 'new', 'preparing', 'preparing', 'ready', 'ready', 'out_for_delivery', 'new'];
  activeStatuses.forEach((status, index) => {
    const fulfillment = index % 3 === 0 ? 'delivery' : index % 3 === 1 ? 'pickup' : 'dine_in';
    const created = new Date(now.getTime() - (8 + index * 9) * 60000);
    orders.push(buildOrder(1181 + index, customers[(index * 3) % customers.length], products, created, status, fulfillment, (['pix', 'cash', 'credit'] as const)[index % 3]));
  });
  return orders;
}

function makeExpenses(): Expense[] {
  const rows: Array<[string, string, number, boolean]> = [
    ['Compra semanal de salmão', 'Ingredientes', 184900, false], ['Conta de energia', 'Energia', 96500, false],
    ['Conta de água', 'Água', 38700, false], ['Embalagens kraft', 'Embalagens', 52400, false],
    ['Entrega de insumos', 'Transporte', 21500, false], ['Manutenção da chapa', 'Manutenção', 78000, false],
    ['Laticínios e queijos', 'Ingredientes', 112300, false], ['Gás da cozinha', 'Outras despesas', 49300, false],
    ['Legumes e ervas', 'Ingredientes', 74600, false], ['Caixas para delivery', 'Embalagens', 36100, false],
    ['Higienização da coifa', 'Manutenção', 43500, false], ['Frete de bebidas', 'Transporte', 16800, false],
    ['Reposição de temperos', 'Ingredientes', 28700, false], ['Material de limpeza', 'Outras despesas', 22400, false],
    ['Conta de energia', 'Energia', 102900, false], ['Pães e farinhas', 'Ingredientes', 42300, false],
    ['Sacolas e guardanapos', 'Embalagens', 19800, false], ['Filtro de água', 'Manutenção', 31500, false],
    ['Frutas da estação', 'Ingredientes', 36800, false], ['Conta de água', 'Água', 40200, false],
  ];
  return rows.map(([description, category, amountCents, includesProductCost], index) => ({
    id: makeId('desp', index + 1), description, category, amountCents,
    date: localDate(index % 28, 9, 0).toISOString().slice(0, 10), includesProductCost,
  }));
}

async function importInitialRecipes(db: FjordDatabase): Promise<void> {
  const imported = await db.meta.get('dummy-recipes-imported');
  if (imported) return;
  try {
    const response = await getRecipes();
    const now = new Date().toISOString();
    const products: Product[] = response.recipes.slice(0, 12).map((recipe) => ({
      id: `dummy-${recipe.id}`,
      name: recipe.name,
      description: `Receita importada do catálogo público (${recipe.cuisine}).`,
      image: recipe.image,
      category: 'Pratos principais',
      cuisine: recipe.cuisine,
      priceCents: 1500 + 50 * (recipe.prepTimeMinutes + recipe.cookTimeMinutes),
      prepMinutes: recipe.prepTimeMinutes + recipe.cookTimeMinutes,
      available: true,
      featured: false,
      createdAt: now,
      updatedAt: now,
    }));
    await db.transaction('rw', db.products, db.meta, async () => {
      const existing = new Set((await db.products.toArray()).map((product) => product.name.toLocaleLowerCase('pt-BR')));
      await db.products.bulkPut(products.filter((product) => !existing.has(product.name.toLocaleLowerCase('pt-BR'))));
      await db.meta.put({ key: 'dummy-recipes-imported', value: true });
    });
  } catch {
    // O catálogo local completo continua disponível sem a DummyJSON.
  }
}

export async function initializeDemoData(db: FjordDatabase): Promise<void> {
  const currentSeed = await db.meta.get('seed-version');
  if (!currentSeed) {
    const now = new Date().toISOString();
      const customers = makeCustomers();
      const products = makeProducts(now);
      const orders = makeOrders(customers, products);
      const expenses = makeExpenses();
      await db.transaction('rw', [db.products, db.customers, db.orders, db.expenses, db.settings, db.meta], async () => {
        if (await db.meta.get('seed-version')) return;
        await Promise.all([
          db.products.bulkPut(products),
          db.customers.bulkPut(customers),
          db.orders.bulkPut(orders),
          db.expenses.bulkPut(expenses),
          db.settings.put({ key: 'restaurant', value: DEFAULT_SETTINGS }),
        db.meta.put({ key: 'seed-version', value: 2 }),
        db.meta.put({ key: 'next-order-number', value: 1189 }),
        db.meta.put({ key: 'module-setup-complete', value: false }),
      ]);
    });
  }
  void importInitialRecipes(db);
}
