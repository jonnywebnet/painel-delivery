export interface User {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  image?: string;
  isDemo?: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResponse extends User {
  accessToken: string;
}

export interface Recipe {
  id: number;
  name: string;
  cuisine: string;
  image: string;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
}

export type RecipeInput = Omit<Recipe, 'id'>;

export interface RecipeListResponse {
  recipes: Recipe[];
  total: number;
  skip: number;
  limit: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  image: string;
  category: string;
  cuisine: string;
  priceCents: number;
  costCents?: number;
  prepMinutes: number;
  available: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  neighborhood: string;
  complement: string;
  notes: string;
  createdAt: string;
}

export type OrderStatus = 'new' | 'preparing' | 'ready' | 'out_for_delivery' | 'completed' | 'cancelled';
export type Fulfillment = 'delivery' | 'pickup' | 'dine_in' | 'counter';
export type ServiceMode = Fulfillment;
export type FeatureModule = 'tables' | 'tabs' | 'pos' | 'kitchen' | 'inventory' | 'delivery' | 'pickup' | 'employees';
export interface ModuleConfiguration {
  modes: Record<ServiceMode, boolean>;
  features: Record<FeatureModule, boolean>;
}
export type PaymentMethod = 'pix' | 'cash' | 'credit' | 'debit';
export type PaymentStatus = 'pending' | 'partially_paid' | 'paid' | 'unverified';

export interface OrderPayment {
  id: string;
  method: PaymentMethod;
  amountCents: number;
  recordedAt: string;
}

export interface OrderLine {
  productId: string;
  name: string;
  category: string;
  quantity: number;
  unitPriceCents: number;
  unitCostCents?: number;
  note: string;
}

export interface OrderEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  number: number;
  customerId?: string;
  customerName: string;
  phone: string;
  address: string;
  neighborhood: string;
  fulfillment: Fulfillment;
  tableReference?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  payments: OrderPayment[];
  paymentReceivedCents?: number;
  changeCents?: number;
  items: OrderLine[];
  subtotalCents: number;
  deliveryFeeCents: number;
  discountCents: number;
  totalCents: number;
  status: OrderStatus;
  notes: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  history: OrderEvent[];
}

export interface Expense {
  id: string;
  description: string;
  category: string;
  amountCents: number;
  date: string;
  includesProductCost: boolean;
}

export interface OpeningHours {
  open: string;
  close: string;
  closed: boolean;
}

export interface RestaurantSettings {
  name: string;
  phone: string;
  address: string;
  logoUrl: string;
  description: string;
  openingHours: Record<string, OpeningHours>;
  manualOpen: boolean | null;
  averagePrepMinutes: number;
  averageDeliveryMinutes: number;
  minimumOrderCents: number;
  defaultDeliveryFeeCents: number;
  theme: 'light' | 'dark';
  defaultOrderView: 'kanban' | 'list';
  defaultMenuView: 'grid' | 'list';
  visualNotifications: boolean;
  simulatorEnabled: boolean;
  categories: string[];
  modules: ModuleConfiguration;
}

export interface StoredSetting {
  key: string;
  value: RestaurantSettings;
}

export interface MetaRecord {
  key: string;
  value: string | number | boolean;
}

export interface CreateOrderInput {
  customerId?: string;
  customerName?: string;
  phone: string;
  address: string;
  neighborhood: string;
  fulfillment: Fulfillment;
  tableReference?: string;
  paymentMethod: PaymentMethod;
  paymentConfirmed?: boolean;
  paymentReceivedCents?: number;
  deliveryFeeCents?: number;
  discountCents?: number;
  items: Array<{ productId: string; quantity: number; note?: string }>;
  notes?: string;
}

export interface BackupFile {
  format: 'fjord-fogo-demo';
  version: 1 | 2 | 3;
  exportedAt: string;
  products: Product[];
  customers: Customer[];
  orders: Order[];
  expenses: Expense[];
  settings: RestaurantSettings;
}
