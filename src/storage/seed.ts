// Seed deterministik (Schema.md §9). Seluruh data FIKTIF. Tanpa Math.random: PRNG ber-seed tetap.
import { createWalkInOrder, confirmOrder, payOrder, proposeRemoval, submitCustomerOrder } from '../domain/orders';
import { calcTotals, TAX_RATE } from '../domain/money';
import { rangeFor } from '../domain/reports';
import type {
  Actor, Category, Ctx, DiningTable, Order, PaymentMethod, Product, Transaction, User, World,
} from '../domain/types';
import type { AppState } from './state';

const DAY = 86400000, HOUR = 3600000;
const CASHIER_ID = 'user-kasir';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATEGORIES = [
  ['cat-coffee', 'Coffee'], ['cat-non-coffee', 'Non-Coffee'], ['cat-pastry', 'Pastry'], ['cat-meals', 'Meals'],
] as const;

// [id, nama, harga, kategori, availability, isActive]
const PRODUCTS: ReadonlyArray<readonly [string, string, number, string, 'AVAILABLE' | 'SOLD_OUT', boolean]> = [
  ['caramel-macchiato', 'Caramel Macchiato', 38000, 'cat-coffee', 'AVAILABLE', true],
  ['cold-brew-reserve', 'Cold Brew Reserve', 35000, 'cat-coffee', 'SOLD_OUT', true],
  ['espresso-shot', 'Espresso Shot', 15000, 'cat-coffee', 'AVAILABLE', true],
  ['americano', 'Americano', 25000, 'cat-coffee', 'AVAILABLE', true],
  ['oat-latte', 'Oat Latte', 34000, 'cat-coffee', 'AVAILABLE', true],
  ['filter-v60', 'Filter V60', 32000, 'cat-coffee', 'AVAILABLE', true],
  ['matcha-latte', 'Matcha Latte', 36000, 'cat-non-coffee', 'AVAILABLE', true],
  ['iced-chocolate', 'Iced Chocolate', 30000, 'cat-non-coffee', 'AVAILABLE', true],
  ['lemon-tea', 'Lemon Tea', 22000, 'cat-non-coffee', 'AVAILABLE', true],
  ['fresh-orange', 'Fresh Orange', 26000, 'cat-non-coffee', 'AVAILABLE', true],
  ['almond-croissant', 'Almond Croissant', 32000, 'cat-pastry', 'AVAILABLE', true],
  ['pain-au-chocolat', 'Pain au Chocolat', 30000, 'cat-pastry', 'AVAILABLE', true],
  ['banana-bread', 'Banana Bread', 24000, 'cat-pastry', 'SOLD_OUT', true],
  ['cheese-danish', 'Cheese Danish', 28000, 'cat-pastry', 'AVAILABLE', false],
  ['beef-panini', 'Beef Panini', 45000, 'cat-meals', 'AVAILABLE', true],
  ['truffle-fries', 'Truffle Fries', 28000, 'cat-meals', 'AVAILABLE', true],
  ['chicken-rice-bowl', 'Chicken Rice Bowl', 42000, 'cat-meals', 'AVAILABLE', true],
  ['spaghetti-aglio-olio', 'Spaghetti Aglio Olio', 40000, 'cat-meals', 'AVAILABLE', true],
];

export function buildSeed(nowIso: string): AppState {
  const rnd = mulberry32(20261109);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)] as T;

  const categories: Category[] = CATEGORIES.map(([id, name]) => ({ id, name, isActive: true, createdAt: nowIso, updatedAt: nowIso }));
  const products: Product[] = PRODUCTS.map(([id, name, price, categoryId, availability, isActive]) => ({
    id: `prod-${id}`, name, price, categoryId, image: `/images/products/${id}.jpg`,
    availability, isActive, createdAt: nowIso, updatedAt: nowIso,
  }));
  const tables: DiningTable[] = Array.from({ length: 10 }, (_, i) => ({
    id: `tbl-${String(i + 1).padStart(2, '0')}`, number: i + 1,
    capacity: i < 4 ? 2 : i < 8 ? 4 : 6, status: 'AVAILABLE' as const, currentOrderId: null,
  }));
  const mk = (id: string, username: string, displayName: string, demoPassword: string, role: User['role']): User =>
    ({ id, username, displayName, demoPassword, role, isActive: true, createdAt: nowIso, updatedAt: nowIso });
  const users: User[] = [
    mk(CASHIER_ID, 'kasir', 'Sarah W.', 'kasir123', 'CASHIER'),
    mk('user-backoffice', 'backoffice', 'Rian Pratama', 'backoffice123', 'BACK_OFFICE'),
    mk('user-superadmin', 'superadmin', 'Admin Utama', 'superadmin123', 'SUPER_ADMIN'),
  ];

  // ---- riwayat 30 hari (order COMPLETED + transaksi, konsisten dengan invarian) ----
  const sellable = products.filter((p) => p.isActive);
  const today = rangeFor('DAY', nowIso).startIso;
  const nowMs = Date.parse(nowIso);
  type Hist = { order: Omit<Order, 'orderNumber'>; tx: Omit<Transaction, 'orderNumber'> };
  const hist: Hist[] = [];
  for (let k = 30; k >= 0; k--) {
    const dayStart = Date.parse(today) - k * DAY;
    const winStart = dayStart + 8 * HOUR;
    const winEnd = Math.min(dayStart + 21 * HOUR, k === 0 ? nowMs : Infinity);
    if (winEnd <= winStart) continue;
    const count = 5 + Math.floor(rnd() * 21);
    for (let i = 0; i < count; i++) {
      const paidMs = Math.floor(winStart + rnd() * (winEnd - winStart));
      const chosen = new Set<Product>();
      const kinds = 1 + Math.floor(rnd() * 4);
      while (chosen.size < kinds) chosen.add(pick(sellable));
      const items = [...chosen].map((p) => {
        const quantity = 1 + Math.floor(rnd() * 2);
        return { productId: p.id, productName: p.name, unitPrice: p.price, quantity, subtotal: p.price * quantity };
      });
      const totals = calcTotals(items, TAX_RATE);
      const dine = rnd() < 0.6;
      const table = dine ? pick(tables) : null;
      const r = rnd();
      const method: PaymentMethod = r < 0.45 ? 'CASH' : r < 0.8 ? 'QRIS_SIM' : 'DEBIT_SIM';
      const received = method === 'CASH' ? Math.ceil(totals.total / 50000) * 50000 : totals.total;
      const paidAt = new Date(paidMs).toISOString();
      const createdAt = new Date(paidMs - (5 + Math.floor(rnd() * 25)) * 60000).toISOString();
      const oid = `ord-h-${String(hist.length + 1).padStart(4, '0')}`;
      hist.push({
        order: {
          id: oid, orderType: dine ? 'DINE_IN' : 'TAKE_AWAY', source: rnd() < 0.7 ? 'CUSTOMER' : 'CASHIER',
          tableId: table?.id ?? null, tableNumber: table?.number ?? null, items, ...totals, taxRate: TAX_RATE,
          status: 'COMPLETED', cashierId: CASHIER_ID, createdAt, updatedAt: paidAt, completedAt: paidAt,
        },
        tx: {
          id: `trx-h-${String(hist.length + 1).padStart(4, '0')}`, orderId: oid, paymentMethod: method,
          amountDue: totals.total, amountReceived: received, change: received - totals.total, paidAt, cashierId: CASHIER_ID,
        },
      });
    }
  }
  hist.sort((a, b) => a.tx.paidAt.localeCompare(b.tx.paidAt) || a.order.id.localeCompare(b.order.id));
  const orders: Order[] = [];
  const transactions: Transaction[] = [];
  hist.forEach((h, i) => {
    const orderNumber = `TRX-${String(i + 1).padStart(4, '0')}`;
    orders.push({ ...h.order, orderNumber });
    transactions.push({ ...h.tx, orderNumber });
  });

  let world: World = {
    products, tables, orders, transactions, orderCounter: hist.length,
    settings: { businessName: 'Kopi & Rasa', taxEnabled: true, taxRate: 0.11, updatedAt: nowIso },
  };

  // ---- pesanan demo workflow lewat fungsi domain (menjamin konsistensi meja & status) ----
  let k = 0;
  const ctx: Ctx = { now: nowIso, newId: () => `ord-demo-${++k}` };
  const cashier: Actor = { userId: CASHIER_ID, role: 'CASHIER' };
  const L = (p: string, quantity = 1) => ({ productId: `prod-${p}`, quantity });
  world = submitCustomerOrder(world, { lines: [L('caramel-macchiato'), L('almond-croissant')], orderType: 'DINE_IN', tableId: 'tbl-03', customerName: 'Budi' }, ctx);
  world = submitCustomerOrder(world, { lines: [L('caramel-macchiato'), L('espresso-shot'), L('almond-croissant')], orderType: 'DINE_IN', tableId: 'tbl-05' }, ctx);
  world = proposeRemoval(world, `ord-demo-2`, ['prod-espresso-shot'], 'Espresso Shot sedang habis', ctx, cashier);
  world = submitCustomerOrder(world, { lines: [L('almond-croissant', 2)], orderType: 'DINE_IN', tableId: 'tbl-06' }, ctx);
  world = confirmOrder(world, `ord-demo-3`, ctx, cashier);
  world = createWalkInOrder(world, { lines: [L('caramel-macchiato'), L('almond-croissant'), L('espresso-shot')], orderType: 'DINE_IN', tableId: 'tbl-07' }, ctx, cashier);
  world = payOrder(world, { orderId: `ord-demo-4`, method: 'CASH', amountReceived: 100000 }, { now: nowIso, newId: () => 'trx-demo-1' }, cashier);

  return { ...world, categories, users, seededAt: nowIso };
}
