// Type guard runtime untuk data dari localStorage (data bisa dimodifikasi di luar aplikasi).
import type {
  AppSettings, Category, DiningTable, Order, Product, Transaction, User,
} from '../domain/types';

type R = Record<string, unknown>;
const rec = (x: unknown): x is R => typeof x === 'object' && x !== null && !Array.isArray(x);
const s = (x: unknown): x is string => typeof x === 'string';
const n = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const b = (x: unknown): x is boolean => typeof x === 'boolean';
const oneOf = (x: unknown, vals: readonly string[]): boolean => s(x) && vals.includes(x);
const arr = <T>(g: (x: unknown) => x is T) => (x: unknown): x is T[] => Array.isArray(x) && x.every(g);

export interface Meta { schemaVersion: number; seededAt: string; orderCounter: number }
export const isMeta = (x: unknown): x is Meta =>
  rec(x) && n(x.schemaVersion) && s(x.seededAt) && n(x.orderCounter) && Number.isInteger(x.orderCounter) && x.orderCounter >= 0;

const isCategory = (x: unknown): x is Category =>
  rec(x) && s(x.id) && s(x.name) && b(x.isActive) && s(x.createdAt) && s(x.updatedAt);
const isProduct = (x: unknown): x is Product =>
  rec(x) && s(x.id) && s(x.name) && n(x.price) && s(x.categoryId) && s(x.image) &&
  oneOf(x.availability, ['AVAILABLE', 'SOLD_OUT']) && b(x.isActive) && s(x.createdAt) && s(x.updatedAt);
const isTable = (x: unknown): x is DiningTable =>
  rec(x) && s(x.id) && n(x.number) && oneOf(x.status, ['AVAILABLE', 'RESERVED', 'OCCUPIED']) &&
  (x.currentOrderId === null || s(x.currentOrderId));
const isOrderItem = (x: unknown): boolean =>
  rec(x) && s(x.productId) && s(x.productName) && n(x.unitPrice) && n(x.quantity) && n(x.subtotal);
const isOrder = (x: unknown): x is Order =>
  rec(x) && s(x.id) && s(x.orderNumber) && oneOf(x.orderType, ['DINE_IN', 'TAKE_AWAY']) &&
  oneOf(x.source, ['CUSTOMER', 'CASHIER']) && (x.tableId === null || s(x.tableId)) &&
  Array.isArray(x.items) && x.items.every(isOrderItem) && n(x.subtotal) && n(x.taxRate) && n(x.taxAmount) && n(x.total) &&
  oneOf(x.status, ['PENDING_REVIEW', 'AWAITING_CUSTOMER_APPROVAL', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED']) &&
  s(x.createdAt) && s(x.updatedAt);
const isTransaction = (x: unknown): x is Transaction =>
  rec(x) && s(x.id) && s(x.orderId) && s(x.orderNumber) && oneOf(x.paymentMethod, ['CASH', 'QRIS_SIM', 'DEBIT_SIM']) &&
  n(x.amountDue) && n(x.amountReceived) && n(x.change) && s(x.paidAt) && s(x.cashierId);
const isUser = (x: unknown): x is User =>
  rec(x) && s(x.id) && s(x.username) && s(x.displayName) && s(x.demoPassword) &&
  oneOf(x.role, ['CASHIER', 'BACK_OFFICE', 'SUPER_ADMIN']) && b(x.isActive) && s(x.createdAt) && s(x.updatedAt);
const isSettings = (x: unknown): x is AppSettings =>
  rec(x) && s(x.businessName) && b(x.taxEnabled) && x.taxRate === 0.11 && s(x.updatedAt);

export const guards = {
  users: arr(isUser), categories: arr(isCategory), products: arr(isProduct), tables: arr(isTable),
  orders: arr(isOrder), transactions: arr(isTransaction), settings: isSettings,
};
