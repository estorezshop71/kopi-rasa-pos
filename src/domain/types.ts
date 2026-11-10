// Tipe domain — mengikuti Schema.md §2–§3. Tanpa React/DOM.
export type Role = 'CASHIER' | 'BACK_OFFICE' | 'SUPER_ADMIN';
export type OrderType = 'DINE_IN' | 'TAKE_AWAY';
export type OrderSource = 'CUSTOMER' | 'CASHIER';
export type OrderStatus =
  | 'PENDING_REVIEW' | 'AWAITING_CUSTOMER_APPROVAL' | 'CONFIRMED'
  | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
export type TableStatus = 'AVAILABLE' | 'RESERVED' | 'OCCUPIED';
export type Availability = 'AVAILABLE' | 'SOLD_OUT';
export type PaymentMethod = 'CASH' | 'QRIS_SIM' | 'DEBIT_SIM';

export interface Category { id: string; name: string; isActive: boolean; createdAt: string; updatedAt: string }
export interface Product {
  id: string; name: string; price: number; categoryId: string; image: string;
  availability: Availability; isActive: boolean; createdAt: string; updatedAt: string;
}
export interface DiningTable {
  id: string; number: number; capacity?: number; status: TableStatus; currentOrderId: string | null;
}
export interface OrderItem {
  productId: string; productName: string; unitPrice: number; quantity: number; subtotal: number;
}
export interface ProposedChanges {
  removedProductIds: string[]; note?: string; proposedAt: string; proposedByUserId: string;
}
export interface Order {
  id: string; orderNumber: string; orderType: OrderType; source: OrderSource;
  tableId: string | null; tableNumber: number | null; customerName?: string;
  items: OrderItem[]; subtotal: number; taxRate: number; taxAmount: number; total: number;
  status: OrderStatus; rejectionReason?: string; proposedChanges?: ProposedChanges;
  cashierId?: string; createdAt: string; updatedAt: string; completedAt?: string;
}
export interface Transaction {
  id: string; orderId: string; orderNumber: string; paymentMethod: PaymentMethod;
  amountDue: number; amountReceived: number; change: number; paidAt: string; cashierId: string;
}
export interface User {
  id: string; username: string; displayName: string; demoPassword: string;
  role: Role; isActive: boolean; createdAt: string; updatedAt: string;
}
export interface AppSettings {
  businessName: string; businessLogo?: string; taxEnabled: boolean; taxRate: 0.11; updatedAt: string;
}

/** Potret seluruh state yang dibutuhkan aturan bisnis. Fungsi domain tidak memutasi World. */
export interface World {
  products: Product[]; tables: DiningTable[]; orders: Order[];
  transactions: Transaction[]; settings: AppSettings; orderCounter: number;
}
export interface Ctx { now: string; newId: () => string }
export interface Actor { userId: string; role: Role }
