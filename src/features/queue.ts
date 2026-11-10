import type { Order, OrderStatus } from '../domain/types';

export const QUEUE_ORDER: OrderStatus[] = ['PENDING_REVIEW', 'AWAITING_CUSTOMER_APPROVAL', 'CONFIRMED'];
/** Antrean kasir: hanya status aktif, urut tertua dulu per status. */
export function queueGroups(orders: Order[]) {
  return QUEUE_ORDER.map((status) => ({
    status, orders: orders.filter((o) => o.status === status).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  }));
}
export const sourceLabel = (o: Order): string => (o.source === 'CUSTOMER' ? 'Self-Service' : 'Kasir');
export function isCustomerCancellable(o: Order): boolean { return o.status === 'PENDING_REVIEW' || o.status === 'AWAITING_CUSTOMER_APPROVAL'; }
