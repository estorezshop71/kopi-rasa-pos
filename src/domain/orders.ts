// State machine pesanan + siklus meja + pembayaran (Schema.md §6–§8).
// Semua fungsi murni: menerima World, mengembalikan World baru, atau melempar DomainError.
import { DomainError } from './errors';
import { calcChange, calcTotals, isMoney, TAX_RATE } from './money';
import type {
  Actor, Ctx, DiningTable, Order, OrderItem, OrderSource, OrderType, PaymentMethod,
  Product, Role, Transaction, World,
} from './types';

export const MAX_QTY = 99;
export const MAX_REASON = 200;
export const MAX_CUSTOMER_NAME = 40;

export interface CartLine { productId: string; quantity: number }
export interface NewOrderInput {
  lines: CartLine[]; orderType: OrderType; tableId?: string | null; customerName?: string;
}

// ---------- helper ----------
function requireRole(actor: Actor | undefined, roles: Role[]): Actor {
  if (!actor || !roles.includes(actor.role)) throw new DomainError('FORBIDDEN', 'ROLE_NOT_ALLOWED');
  return actor;
}
function getOrder(w: World, id: string): Order {
  const o = w.orders.find((x) => x.id === id);
  if (!o) throw new DomainError('NOT_FOUND', 'ORDER_NOT_FOUND');
  return o;
}
function putOrder(w: World, o: Order): World {
  return { ...w, orders: w.orders.map((x) => (x.id === o.id ? o : x)) };
}
function putTable(w: World, t: DiningTable): World {
  return { ...w, tables: w.tables.map((x) => (x.id === t.id ? t : x)) };
}
function cleanReason(raw: string | undefined, field: string): string {
  const v = (raw ?? '').trim();
  if (!v) throw new DomainError('VALIDATION', 'REASON_REQUIRED', { field });
  if (v.length > MAX_REASON) throw new DomainError('VALIDATION', 'REASON_TOO_LONG', { field });
  return v;
}
function cleanCustomerName(raw: string | undefined): string | undefined {
  const v = (raw ?? '').trim();
  if (!v) return undefined;
  if (v.length > MAX_CUSTOMER_NAME) throw new DomainError('VALIDATION', 'CUSTOMER_NAME_TOO_LONG');
  return v;
}
function isSellable(p: Product): boolean {
  return p.isActive && p.availability === 'AVAILABLE';
}
/** I-09/I-10: melepas meja milik order tertentu (jika masih terhubung). */
function releaseTableOf(w: World, o: Order): World {
  if (o.orderType !== 'DINE_IN' || !o.tableId) return w;
  const t = w.tables.find((x) => x.id === o.tableId);
  if (!t || t.currentOrderId !== o.id) return w;
  return putTable(w, { ...t, status: 'AVAILABLE', currentOrderId: null });
}

function buildItems(products: Product[], lines: CartLine[]): OrderItem[] {
  if (lines.length === 0) throw new DomainError('VALIDATION', 'CART_EMPTY');
  const merged = new Map<string, number>();
  for (const l of lines) {
    if (!Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > MAX_QTY)
      throw new DomainError('VALIDATION', 'QUANTITY_INVALID', { productId: l.productId });
    merged.set(l.productId, (merged.get(l.productId) ?? 0) + l.quantity);
  }
  const unavailable: string[] = [];
  const items: OrderItem[] = [];
  for (const [productId, quantity] of merged) {
    const p = products.find((x) => x.id === productId);
    if (!p) throw new DomainError('NOT_FOUND', 'PRODUCT_NOT_FOUND', { productId });
    if (!isSellable(p)) { unavailable.push(productId); continue; }
    if (quantity > MAX_QTY) throw new DomainError('VALIDATION', 'QUANTITY_INVALID', { productId });
    items.push({
      productId, productName: p.name, unitPrice: p.price, quantity, subtotal: p.price * quantity,
    });
  }
  if (unavailable.length > 0)
    throw new DomainError('VALIDATION', 'ITEM_UNAVAILABLE', { productIds: unavailable });
  return items;
}

function pad4(n: number): string {
  return String(n).padStart(4, '0');
}

function createOrder(
  w: World, input: NewOrderInput, ctx: Ctx, source: OrderSource, actor: Actor | undefined,
): World {
  const customerName = cleanCustomerName(input.customerName);
  const items = buildItems(w.products, input.lines);

  let tableId: string | null = null;
  let tableNumber: number | null = null;
  const id = ctx.newId();
  let next = w;
  if (input.orderType === 'DINE_IN') {
    if (!input.tableId) throw new DomainError('VALIDATION', 'TABLE_REQUIRED');
    const t = w.tables.find((x) => x.id === input.tableId);
    if (!t) throw new DomainError('NOT_FOUND', 'TABLE_NOT_FOUND');
    if (t.status !== 'AVAILABLE') throw new DomainError('CONFLICT', 'TABLE_NOT_AVAILABLE');
    tableId = t.id; tableNumber = t.number;
    next = putTable(next, { ...t, status: 'RESERVED', currentOrderId: id });
  }

  const taxRate = w.settings.taxEnabled ? TAX_RATE : 0;
  const totals = calcTotals(items, taxRate);
  const counter = w.orderCounter + 1;
  const order: Order = {
    id, orderNumber: `TRX-${pad4(counter)}`, orderType: input.orderType, source,
    tableId, tableNumber, items, ...totals, taxRate,
    status: source === 'CASHIER' ? 'CONFIRMED' : 'PENDING_REVIEW', // A-01
    createdAt: ctx.now, updatedAt: ctx.now,
  };
  if (customerName) order.customerName = customerName;
  if (source === 'CASHIER' && actor) order.cashierId = actor.userId;
  return { ...next, orders: [...next.orders, order], orderCounter: counter };
}

// ---------- aksi customer ----------
export function submitCustomerOrder(w: World, input: NewOrderInput, ctx: Ctx): World {
  return createOrder(w, input, ctx, 'CUSTOMER', undefined);
}

export function approveChanges(w: World, orderId: string, ctx: Ctx): World {
  const o = getOrder(w, orderId);
  if (o.status !== 'AWAITING_CUSTOMER_APPROVAL' || !o.proposedChanges)
    throw new DomainError('INVALID_TRANSITION', 'NOT_AWAITING_APPROVAL');
  const removed = new Set(o.proposedChanges.removedProductIds);
  const items = o.items.filter((i) => !removed.has(i.productId));
  if (items.length === 0) throw new DomainError('VALIDATION', 'CART_EMPTY');
  const { proposedChanges: _drop, ...rest } = o;
  void _drop;
  return putOrder(w, {
    ...rest, items, ...calcTotals(items, o.taxRate), // A-13: pakai taxRate snapshot
    status: 'PENDING_REVIEW', updatedAt: ctx.now,    // A-03
  });
}

export function cancelOrder(w: World, orderId: string, ctx: Ctx): World {
  const o = getOrder(w, orderId);
  if (o.status !== 'PENDING_REVIEW' && o.status !== 'AWAITING_CUSTOMER_APPROVAL')
    throw new DomainError('INVALID_TRANSITION', 'CANNOT_CANCEL_IN_STATUS', { status: o.status }); // A-02
  const { proposedChanges: _drop, ...rest } = o;
  void _drop;
  return releaseTableOf(putOrder(w, { ...rest, status: 'CANCELLED', updatedAt: ctx.now }), o);
}

// ---------- aksi kasir ----------
export function createWalkInOrder(w: World, input: NewOrderInput, ctx: Ctx, actor: Actor | undefined): World {
  const a = requireRole(actor, ['CASHIER']);
  return createOrder(w, input, ctx, 'CASHIER', a);
}

export function confirmOrder(w: World, orderId: string, ctx: Ctx, actor: Actor | undefined): World {
  const a = requireRole(actor, ['CASHIER']);
  const o = getOrder(w, orderId);
  if (o.status !== 'PENDING_REVIEW') throw new DomainError('INVALID_TRANSITION', 'NOT_PENDING_REVIEW');
  const unavailable = o.items
    .filter((i) => { const p = w.products.find((x) => x.id === i.productId); return !p || !isSellable(p); })
    .map((i) => i.productId);
  if (unavailable.length > 0) throw new DomainError('VALIDATION', 'ITEM_UNAVAILABLE', { productIds: unavailable });
  return putOrder(w, { ...o, status: 'CONFIRMED', cashierId: a.userId, updatedAt: ctx.now });
}

export function rejectOrder(w: World, orderId: string, reason: string, ctx: Ctx, actor: Actor | undefined): World {
  requireRole(actor, ['CASHIER']);
  const o = getOrder(w, orderId);
  if (o.status !== 'PENDING_REVIEW') throw new DomainError('INVALID_TRANSITION', 'NOT_PENDING_REVIEW');
  const rejectionReason = cleanReason(reason, 'rejectionReason');
  return releaseTableOf(putOrder(w, { ...o, status: 'REJECTED', rejectionReason, updatedAt: ctx.now }), o);
}

export function proposeRemoval(
  w: World, orderId: string, removedProductIds: string[], note: string | undefined, ctx: Ctx, actor: Actor | undefined,
): World {
  const a = requireRole(actor, ['CASHIER']);
  const o = getOrder(w, orderId);
  if (o.status !== 'PENDING_REVIEW') throw new DomainError('INVALID_TRANSITION', 'NOT_PENDING_REVIEW');
  const ids = [...new Set(removedProductIds)];
  if (ids.length === 0) throw new DomainError('VALIDATION', 'NO_ITEMS_PROPOSED');
  if (!ids.every((id) => o.items.some((i) => i.productId === id)))
    throw new DomainError('VALIDATION', 'PROPOSED_ITEM_NOT_IN_ORDER');
  if (ids.length >= o.items.length) throw new DomainError('VALIDATION', 'CANNOT_REMOVE_ALL_ITEMS'); // A-04
  const n = (note ?? '').trim();
  if (n.length > MAX_REASON) throw new DomainError('VALIDATION', 'REASON_TOO_LONG', { field: 'note' });
  return putOrder(w, {
    ...o, status: 'AWAITING_CUSTOMER_APPROVAL', updatedAt: ctx.now,
    proposedChanges: {
      removedProductIds: ids, ...(n ? { note: n } : {}), proposedAt: ctx.now, proposedByUserId: a.userId,
    },
  });
}

export function withdrawProposal(w: World, orderId: string, ctx: Ctx, actor: Actor | undefined): World {
  requireRole(actor, ['CASHIER']);
  const o = getOrder(w, orderId);
  if (o.status !== 'AWAITING_CUSTOMER_APPROVAL')
    throw new DomainError('INVALID_TRANSITION', 'NOT_AWAITING_APPROVAL');
  const { proposedChanges: _drop, ...rest } = o;
  void _drop;
  return putOrder(w, { ...rest, status: 'PENDING_REVIEW', updatedAt: ctx.now });
}

export function releaseTable(w: World, tableId: string, actor: Actor | undefined): World {
  requireRole(actor, ['CASHIER']);
  const t = w.tables.find((x) => x.id === tableId);
  if (!t) throw new DomainError('NOT_FOUND', 'TABLE_NOT_FOUND');
  if (t.status !== 'OCCUPIED') throw new DomainError('INVALID_TRANSITION', 'TABLE_NOT_OCCUPIED'); // A-16
  return putTable(w, { ...t, status: 'AVAILABLE', currentOrderId: null });
}

export function setProductAvailability(
  w: World, productId: string, availability: Product['availability'], ctx: Ctx, actor: Actor | undefined,
): World {
  requireRole(actor, ['CASHIER', 'BACK_OFFICE']);
  const p = w.products.find((x) => x.id === productId);
  if (!p) throw new DomainError('NOT_FOUND', 'PRODUCT_NOT_FOUND');
  return { ...w, products: w.products.map((x) => (x.id === productId ? { ...x, availability, updatedAt: ctx.now } : x)) };
}

// ---------- pembayaran ----------
export interface PayInput { orderId: string; method: PaymentMethod; amountReceived?: number }

export function payOrder(w: World, input: PayInput, ctx: Ctx, actor: Actor | undefined): World {
  const a = requireRole(actor, ['CASHIER']);
  const o = getOrder(w, input.orderId);
  if (w.transactions.some((t) => t.orderId === o.id)) throw new DomainError('CONFLICT', 'ALREADY_PAID');
  if (o.status !== 'CONFIRMED') throw new DomainError('INVALID_TRANSITION', 'ORDER_NOT_CONFIRMED', { status: o.status });

  let amountReceived: number;
  if (input.method === 'CASH') {
    if (!isMoney(input.amountReceived)) throw new DomainError('VALIDATION', 'AMOUNT_INVALID');
    if (input.amountReceived < o.total) throw new DomainError('VALIDATION', 'CASH_SHORT', { shortBy: o.total - input.amountReceived });
    amountReceived = input.amountReceived;
  } else {
    amountReceived = o.total; // simulasi: tanpa kembalian
  }
  const tx: Transaction = {
    id: ctx.newId(), orderId: o.id, orderNumber: o.orderNumber, paymentMethod: input.method,
    amountDue: o.total, amountReceived, change: input.method === 'CASH' ? calcChange(amountReceived, o.total) : 0,
    paidAt: ctx.now, cashierId: a.userId,
  };
  let next = putOrder(w, { ...o, status: 'COMPLETED', completedAt: ctx.now, updatedAt: ctx.now });
  if (o.orderType === 'DINE_IN' && o.tableId) {
    const t = next.tables.find((x) => x.id === o.tableId);
    if (t && t.currentOrderId === o.id) next = putTable(next, { ...t, status: 'OCCUPIED' });
  }
  return { ...next, transactions: [...next.transactions, tx] };
}

// ---------- pemeriksa invarian (Schema.md §5) ----------
export function checkInvariants(w: World): string[] {
  const errs: string[] = [];
  const money = (n: number) => Number.isSafeInteger(n) && n >= 0;
  for (const o of w.orders) {
    const tag = `order ${o.orderNumber}`;
    if (![o.subtotal, o.taxAmount, o.total, ...o.items.flatMap((i) => [i.unitPrice, i.subtotal])].every(money)) errs.push(`I-01 ${tag}`);
    if (o.items.length < 1) errs.push(`I-02 ${tag}`);
    if (!o.items.every((i) => Number.isInteger(i.quantity) && i.quantity >= 1)) errs.push(`I-03 ${tag}`);
    if ((o.orderType === 'DINE_IN') !== (o.tableId !== null)) errs.push(`I-04 ${tag}`);
    const sub = o.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    if (sub !== o.subtotal || o.total !== o.subtotal + o.taxAmount) errs.push(`I-05 ${tag}`);
    const txCount = w.transactions.filter((t) => t.orderId === o.id).length;
    if ((o.status === 'COMPLETED') !== (txCount === 1) || txCount > 1) errs.push(`I-06 ${tag}`);
    if (o.status === 'REJECTED' && !(o.rejectionReason ?? '').trim()) errs.push(`I-08 ${tag}`);
    if (o.taxRate !== 0 && o.taxRate !== TAX_RATE) errs.push(`I-14 ${tag}`);
  }
  for (const t of w.tables) {
    if ((t.status !== 'AVAILABLE') !== (t.currentOrderId !== null)) errs.push(`I-09 meja ${t.number}`);
  }
  const refs = w.tables.map((t) => t.currentOrderId).filter((x): x is string => x !== null);
  if (new Set(refs).size !== refs.length) errs.push('I-10 order dipakai >1 meja');
  for (const t of w.transactions) {
    if (![t.amountDue, t.amountReceived, t.change].every(money)) errs.push(`I-01 trx ${t.orderNumber}`);
  }
  return errs;
}
