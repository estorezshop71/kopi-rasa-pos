import { describe, it, expect } from 'vitest';
import { confirmOrder, createWalkInOrder, payOrder, rejectOrder, submitCustomerOrder } from '../orders';
import { dailySeries, dateKeyWIB, rangeFor, summarize } from '../reports';
import { cashier, ctx, goldenLines, makeWorld } from './fixtures';

// 2026-11-09 adalah Senin. 14:45 WIB = 07:45Z.
const NOW = '2026-11-09T07:45:00.000Z';

describe('rentang WIB', () => {
  it('hari: 00:00 WIB = 17:00Z hari sebelumnya', () => {
    expect(rangeFor('DAY', NOW)).toEqual({ startIso: '2026-11-08T17:00:00.000Z', endIso: '2026-11-09T17:00:00.000Z' });
  });
  it('minggu dimulai Senin (A-10); Minggu 15 Nov masih minggu yang sama', () => {
    expect(rangeFor('WEEK', NOW).startIso).toBe('2026-11-08T17:00:00.000Z');
    expect(rangeFor('WEEK', '2026-11-15T10:00:00.000Z').startIso).toBe('2026-11-08T17:00:00.000Z');
    expect(rangeFor('WEEK', '2026-11-16T10:00:00.000Z').startIso).toBe('2026-11-15T17:00:00.000Z');
  });
  it('bulan; transaksi 23:30 WIB masuk hari WIB yang benar', () => {
    expect(rangeFor('MONTH', NOW)).toEqual({ startIso: '2026-10-31T17:00:00.000Z', endIso: '2026-11-30T17:00:00.000Z' });
    expect(dateKeyWIB('2026-11-09T16:30:00.000Z')).toBe('2026-11-09');
    expect(dateKeyWIB('2026-11-09T17:30:00.000Z')).toBe('2026-11-10');
  });
});

describe('summarize', () => {
  it('hanya COMPLETED yang dihitung; ditolak/pending tidak', () => {
    let w = makeWorld();
    w = createWalkInOrder(w, { lines: goldenLines, orderType: 'TAKE_AWAY' }, ctx(NOW), cashier);
    w = payOrder(w, { orderId: w.orders[0]!.id, method: 'CASH', amountReceived: 100000 }, ctx(NOW), cashier);
    w = submitCustomerOrder(w, { lines: goldenLines, orderType: 'TAKE_AWAY' }, ctx(NOW));       // pending
    w = submitCustomerOrder(w, { lines: goldenLines, orderType: 'TAKE_AWAY' }, ctx(NOW));
    w = rejectOrder(w, w.orders[2]!.id, 'tutup', ctx(NOW), cashier);                              // ditolak
    const s = summarize(w, rangeFor('DAY', NOW));
    expect(s.revenue).toBe(94350); expect(s.transactionCount).toBe(1); expect(s.itemsSold).toBe(3);
    expect(s.byMethod.CASH).toBe(94350); expect(s.customerOrders).toBe(2);
    expect(s.topProducts).toHaveLength(3);
  });
  it('transaksi hari lain tidak masuk rentang hari ini; deret harian', () => {
    let w = makeWorld();
    const yesterday = '2026-11-08T07:00:00.000Z';
    w = createWalkInOrder(w, { lines: goldenLines, orderType: 'TAKE_AWAY' }, ctx(yesterday), cashier);
    w = payOrder(w, { orderId: w.orders[0]!.id, method: 'QRIS_SIM' }, ctx(yesterday), cashier);
    expect(summarize(w, rangeFor('DAY', NOW)).revenue).toBe(0);
    expect(summarize(w, rangeFor('WEEK', NOW)).revenue).toBe(0);   // 8 Nov = Minggu minggu lalu
    expect(summarize(w, rangeFor('MONTH', NOW)).revenue).toBe(94350);
    const series = dailySeries(w, NOW, 3);
    expect(series.map((d) => d.date)).toEqual(['2026-11-07', '2026-11-08', '2026-11-09']);
    expect(series.map((d) => d.revenue)).toEqual([0, 94350, 0]);
  });
  it('confirm tidak menambah omzet', () => {
    let w = submitCustomerOrder(makeWorld(), { lines: goldenLines, orderType: 'TAKE_AWAY' }, ctx(NOW));
    w = confirmOrder(w, w.orders[0]!.id, ctx(NOW), cashier);
    expect(summarize(w, rangeFor('DAY', NOW)).revenue).toBe(0);
  });
});
