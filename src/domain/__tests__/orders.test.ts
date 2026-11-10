import { describe, it, expect } from 'vitest';
import {
  approveChanges, cancelOrder, checkInvariants, confirmOrder, createWalkInOrder, payOrder,
  proposeRemoval, rejectOrder, releaseTable, setProductAvailability, submitCustomerOrder,
} from '../orders';
import { DomainError } from '../errors';
import { backoffice, cashier, ctx, goldenLines, makeWorld } from './fixtures';

const reason = (fn: () => unknown): string => {
  try { fn(); } catch (e) { if (e instanceof DomainError) return `${e.code}:${e.reason}`; throw e; }
  return 'NO_ERROR';
};
const dineIn = (w = makeWorld()) =>
  submitCustomerOrder(w, { lines: goldenLines, orderType: 'DINE_IN', tableId: 't1' }, ctx());

describe('pengiriman pesanan customer', () => {
  it('Dine In: PENDING_REVIEW, meja RESERVED, total golden', () => {
    const w = dineIn();
    const o = w.orders[0]!;
    expect(o.status).toBe('PENDING_REVIEW'); expect(o.total).toBe(94350); expect(o.orderNumber).toBe('TRX-0001');
    expect(w.tables[0]!.status).toBe('RESERVED'); expect(w.tables[0]!.currentOrderId).toBe(o.id);
    expect(checkInvariants(w)).toEqual([]);
  });
  it('Take Away tidak memakai meja', () => {
    const w = submitCustomerOrder(makeWorld(), { lines: goldenLines, orderType: 'TAKE_AWAY', tableId: 't1' }, ctx());
    expect(w.orders[0]!.tableId).toBeNull(); expect(w.tables.every((t) => t.status === 'AVAILABLE')).toBe(true);
  });
  it('keranjang kosong, Dine In tanpa meja, meja tidak tersedia, item habis/nonaktif ditolak', () => {
    expect(reason(() => submitCustomerOrder(makeWorld(), { lines: [], orderType: 'TAKE_AWAY' }, ctx()))).toBe('VALIDATION:CART_EMPTY');
    expect(reason(() => submitCustomerOrder(makeWorld(), { lines: goldenLines, orderType: 'DINE_IN' }, ctx()))).toBe('VALIDATION:TABLE_REQUIRED');
    expect(reason(() => submitCustomerOrder(dineIn(), { lines: goldenLines, orderType: 'DINE_IN', tableId: 't1' }, ctx()))).toBe('CONFLICT:TABLE_NOT_AVAILABLE');
    expect(reason(() => submitCustomerOrder(makeWorld(), { lines: [{ productId: 'coldbrew', quantity: 1 }], orderType: 'TAKE_AWAY' }, ctx()))).toBe('VALIDATION:ITEM_UNAVAILABLE');
    expect(reason(() => submitCustomerOrder(makeWorld(), { lines: [{ productId: 'old', quantity: 1 }], orderType: 'TAKE_AWAY' }, ctx()))).toBe('VALIDATION:ITEM_UNAVAILABLE');
  });
  it('jumlah harus integer positif; item duplikat digabung', () => {
    expect(reason(() => submitCustomerOrder(makeWorld(), { lines: [{ productId: 'caramel', quantity: 0 }], orderType: 'TAKE_AWAY' }, ctx()))).toBe('VALIDATION:QUANTITY_INVALID');
    const w = submitCustomerOrder(makeWorld(), { lines: [{ productId: 'caramel', quantity: 1 }, { productId: 'caramel', quantity: 2 }], orderType: 'TAKE_AWAY' }, ctx());
    expect(w.orders[0]!.items).toHaveLength(1); expect(w.orders[0]!.items[0]!.quantity).toBe(3);
  });
  it('PPN nonaktif -> snapshot taxRate 0', () => {
    const base = makeWorld();
    const w = submitCustomerOrder({ ...base, settings: { ...base.settings, taxEnabled: false } }, { lines: goldenLines, orderType: 'TAKE_AWAY' }, ctx());
    expect(w.orders[0]!.taxAmount).toBe(0); expect(w.orders[0]!.total).toBe(85000);
  });
});

describe('review kasir', () => {
  it('confirm sukses; hanya kasir', () => {
    const w = dineIn(); const id = w.orders[0]!.id;
    expect(reason(() => confirmOrder(w, id, ctx(), undefined))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
    expect(reason(() => confirmOrder(w, id, ctx(), backoffice))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
    expect(confirmOrder(w, id, ctx(), cashier).orders[0]!.status).toBe('CONFIRMED');
  });
  it('confirm memvalidasi ulang ketersediaan', () => {
    let w = dineIn(); const id = w.orders[0]!.id;
    w = setProductAvailability(w, 'espresso', 'SOLD_OUT', ctx(), cashier);
    expect(reason(() => confirmOrder(w, id, ctx(), cashier))).toBe('VALIDATION:ITEM_UNAVAILABLE');
  });
  it('reject butuh alasan, melepas meja', () => {
    const w = dineIn(); const id = w.orders[0]!.id;
    expect(reason(() => rejectOrder(w, id, '   ', ctx(), cashier))).toBe('VALIDATION:REASON_REQUIRED');
    const r = rejectOrder(w, id, 'Dapur tutup', ctx(), cashier);
    expect(r.orders[0]!.status).toBe('REJECTED'); expect(r.tables[0]!.status).toBe('AVAILABLE'); expect(checkInvariants(r)).toEqual([]);
  });
  it('usul hapus -> setuju -> hitung ulang (G-8) -> kembali PENDING_REVIEW, meja tetap RESERVED', () => {
    let w = dineIn(); const id = w.orders[0]!.id;
    w = proposeRemoval(w, id, ['espresso'], 'Habis', ctx(), cashier);
    expect(w.orders[0]!.status).toBe('AWAITING_CUSTOMER_APPROVAL');
    w = approveChanges(w, id, ctx());
    const o = w.orders[0]!;
    expect(o.status).toBe('PENDING_REVIEW'); expect(o.proposedChanges).toBeUndefined();
    expect([o.subtotal, o.taxAmount, o.total]).toEqual([70000, 7700, 77700]);
    expect(w.tables[0]!.status).toBe('RESERVED'); expect(checkInvariants(w)).toEqual([]);
  });
  it('usulan tidak boleh kosong/semua item/item asing', () => {
    const w = dineIn(); const id = w.orders[0]!.id;
    expect(reason(() => proposeRemoval(w, id, [], undefined, ctx(), cashier))).toBe('VALIDATION:NO_ITEMS_PROPOSED');
    expect(reason(() => proposeRemoval(w, id, ['caramel', 'croissant', 'espresso'], undefined, ctx(), cashier))).toBe('VALIDATION:CANNOT_REMOVE_ALL_ITEMS');
    expect(reason(() => proposeRemoval(w, id, ['coldbrew'], undefined, ctx(), cashier))).toBe('VALIDATION:PROPOSED_ITEM_NOT_IN_ORDER');
  });
  it('customer batal dari AWAITING melepas meja', () => {
    let w = dineIn(); const id = w.orders[0]!.id;
    w = proposeRemoval(w, id, ['espresso'], undefined, ctx(), cashier);
    w = cancelOrder(w, id, ctx());
    expect(w.orders[0]!.status).toBe('CANCELLED'); expect(w.tables[0]!.status).toBe('AVAILABLE');
  });
  it('transisi ilegal ditolak', () => {
    const w = dineIn(); const id = w.orders[0]!.id;
    const c = confirmOrder(w, id, ctx(), cashier);
    expect(reason(() => confirmOrder(c, id, ctx(), cashier))).toBe('INVALID_TRANSITION:NOT_PENDING_REVIEW');
    expect(reason(() => cancelOrder(c, id, ctx()))).toBe('INVALID_TRANSITION:CANNOT_CANCEL_IN_STATUS'); // A-02
    expect(reason(() => approveChanges(w, id, ctx()))).toBe('INVALID_TRANSITION:NOT_AWAITING_APPROVAL');
    const r = rejectOrder(w, id, 'x', ctx(), cashier);
    expect(reason(() => confirmOrder(r, id, ctx(), cashier))).toBe('INVALID_TRANSITION:NOT_PENDING_REVIEW');
    expect(reason(() => proposeRemoval(r, id, ['espresso'], undefined, ctx(), cashier))).toBe('INVALID_TRANSITION:NOT_PENDING_REVIEW');
  });
});

describe('walk-in kasir', () => {
  it('langsung CONFIRMED, source CASHIER, hanya kasir (A-01)', () => {
    expect(reason(() => createWalkInOrder(makeWorld(), { lines: goldenLines, orderType: 'TAKE_AWAY' }, ctx(), undefined))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
    const w = createWalkInOrder(makeWorld(), { lines: goldenLines, orderType: 'DINE_IN', tableId: 't2' }, ctx(), cashier);
    expect(w.orders[0]!.status).toBe('CONFIRMED'); expect(w.orders[0]!.source).toBe('CASHIER'); expect(w.tables[1]!.status).toBe('RESERVED');
  });
});

describe('pembayaran & siklus meja', () => {
  const confirmed = () => { const w = dineIn(); return { w: confirmOrder(w, w.orders[0]!.id, ctx(), cashier), id: w.orders[0]!.id }; };

  it('G-2 tunai 100.000 -> kembalian 5.650; meja OCCUPIED; order COMPLETED', () => {
    const { w, id } = confirmed();
    const p = payOrder(w, { orderId: id, method: 'CASH', amountReceived: 100000 }, ctx(), cashier);
    expect(p.transactions[0]!.change).toBe(5650); expect(p.orders[0]!.status).toBe('COMPLETED');
    expect(p.tables[0]!.status).toBe('OCCUPIED'); expect(checkInvariants(p)).toEqual([]);
  });
  it('G-3 uang pas -> kembalian 0', () => {
    const { w, id } = confirmed();
    expect(payOrder(w, { orderId: id, method: 'CASH', amountReceived: 94350 }, ctx(), cashier).transactions[0]!.change).toBe(0);
  });
  it('G-4 tunai kurang ditolak', () => {
    const { w, id } = confirmed();
    expect(reason(() => payOrder(w, { orderId: id, method: 'CASH', amountReceived: 90000 }, ctx(), cashier))).toBe('VALIDATION:CASH_SHORT');
    expect(reason(() => payOrder(w, { orderId: id, method: 'CASH' }, ctx(), cashier))).toBe('VALIDATION:AMOUNT_INVALID');
    expect(reason(() => payOrder(w, { orderId: id, method: 'CASH', amountReceived: 94350.5 }, ctx(), cashier))).toBe('VALIDATION:AMOUNT_INVALID');
  });
  it('QRIS/Debit simulasi: diterima = tagihan, kembalian 0', () => {
    const { w, id } = confirmed();
    const t = payOrder(w, { orderId: id, method: 'QRIS_SIM' }, ctx(), cashier).transactions[0]!;
    expect([t.amountReceived, t.change]).toEqual([94350, 0]);
  });
  it('G-9 bayar dua kali ditolak', () => {
    const { w, id } = confirmed();
    const p = payOrder(w, { orderId: id, method: 'DEBIT_SIM' }, ctx(), cashier);
    expect(reason(() => payOrder(p, { orderId: id, method: 'DEBIT_SIM' }, ctx(), cashier))).toBe('CONFLICT:ALREADY_PAID');
    expect(p.transactions).toHaveLength(1);
  });
  it('G-10 bayar order non-CONFIRMED ditolak; hanya kasir', () => {
    const w = dineIn(); const id = w.orders[0]!.id;
    expect(reason(() => payOrder(w, { orderId: id, method: 'QRIS_SIM' }, ctx(), cashier))).toBe('INVALID_TRANSITION:ORDER_NOT_CONFIRMED');
    const { w: c, id: cid } = confirmed();
    expect(reason(() => payOrder(c, { orderId: cid, method: 'QRIS_SIM' }, ctx(), backoffice))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
  });
  it('siklus meja AVAILABLE→RESERVED→OCCUPIED→AVAILABLE; lepas hanya dari OCCUPIED', () => {
    const { w, id } = confirmed();
    expect(reason(() => releaseTable(w, 't1', cashier))).toBe('INVALID_TRANSITION:TABLE_NOT_OCCUPIED');
    const p = payOrder(w, { orderId: id, method: 'QRIS_SIM' }, ctx(), cashier);
    const r = releaseTable(p, 't1', cashier);
    expect(r.tables[0]!.status).toBe('AVAILABLE'); expect(r.tables[0]!.currentOrderId).toBeNull();
    expect(reason(() => releaseTable(p, 't1', undefined))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
    expect(checkInvariants(r)).toEqual([]);
  });
  it('Take Away selesai tanpa mengubah meja', () => {
    const w0 = createWalkInOrder(makeWorld(), { lines: goldenLines, orderType: 'TAKE_AWAY' }, ctx(), cashier);
    const p = payOrder(w0, { orderId: w0.orders[0]!.id, method: 'CASH', amountReceived: 100000 }, ctx(), cashier);
    expect(p.tables.every((t) => t.status === 'AVAILABLE')).toBe(true);
  });
  it('perubahan harga master tidak mengubah snapshot order', () => {
    const w = dineIn();
    const changed = { ...w, products: w.products.map((x) => (x.id === 'caramel' ? { ...x, price: 99999 } : x)) };
    expect(changed.orders[0]!.items[0]!.unitPrice).toBe(38000);
  });
  it('fungsi tidak memutasi World masukan', () => {
    const w = makeWorld(); const snap = JSON.stringify(w);
    submitCustomerOrder(w, { lines: goldenLines, orderType: 'DINE_IN', tableId: 't1' }, ctx());
    expect(JSON.stringify(w)).toBe(snap);
  });
});
