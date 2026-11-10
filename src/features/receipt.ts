// View-model struk (PRD §6.6, Design.md §5.6). Tanpa alamat/QR/loyalty.
import { formatRupiah, formatTanggalWIB } from '../lib/format';
import type { AppSettings, Order, PaymentMethod, Transaction } from '../domain/types';

export const METHOD_LABEL: Record<PaymentMethod, string> = { CASH: 'Tunai', QRIS_SIM: 'QRIS (Simulasi)', DEBIT_SIM: 'Debit (Simulasi)' };

export function buildReceipt(order: Order, tx: Transaction, settings: AppSettings, cashierName: string) {
  const isCash = tx.paymentMethod === 'CASH';
  return {
    businessName: settings.businessName, number: tx.orderNumber, paidAt: formatTanggalWIB(tx.paidAt), cashier: cashierName,
    service: order.orderType === 'DINE_IN' ? `Meja ${String(order.tableNumber ?? '').padStart(2, '0')} (Dine In)` : 'Takeaway',
    lines: order.items.map((i) => ({
      label: `${i.quantity}x ${i.productName}`, unit: i.quantity > 1 ? `@ ${formatRupiah(i.unitPrice)}` : null, amount: formatRupiah(i.subtotal),
    })),
    subtotal: formatRupiah(order.subtotal),
    tax: order.taxAmount > 0 || order.taxRate > 0 ? { label: 'PPN (11%)', amount: formatRupiah(order.taxAmount) } : null,
    total: formatRupiah(order.total), method: METHOD_LABEL[tx.paymentMethod],
    received: isCash ? formatRupiah(tx.amountReceived) : null, change: isCash ? formatRupiah(tx.change) : null,
  };
}
