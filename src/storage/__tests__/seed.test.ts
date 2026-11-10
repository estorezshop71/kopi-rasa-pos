import { describe, it, expect } from 'vitest';
import { buildSeed } from '../seed';
import { checkInvariants } from '../../domain/orders';
import { rangeFor, summarize } from '../../domain/reports';

const NOW = '2026-11-09T07:45:00.000Z';

describe('seed', () => {
  const s = buildSeed(NOW);
  it('jumlah & komposisi sesuai Schema.md §9', () => {
    expect(s.products).toHaveLength(18); expect(s.categories).toHaveLength(4); expect(s.tables).toHaveLength(10);
    expect(s.users.map((u) => u.role)).toEqual(['CASHIER', 'BACK_OFFICE', 'SUPER_ADMIN']);
    expect(s.products.filter((p) => p.availability === 'SOLD_OUT')).toHaveLength(2);
    expect(s.products.filter((p) => !p.isActive)).toHaveLength(1);
    expect(s.settings.businessName).toBe('Kopi & Rasa');
  });
  it('seluruh invarian terpenuhi', () => { expect(checkInvariants(s)).toEqual([]); });
  it('deterministik: dua kali build menghasilkan data identik', () => {
    expect(JSON.stringify(buildSeed(NOW))).toBe(JSON.stringify(s));
  });
  it('nomor TRX unik dan berurutan; orderCounter = jumlah order', () => {
    const nums = s.orders.map((o) => o.orderNumber);
    expect(new Set(nums).size).toBe(nums.length);
    expect(s.orderCounter).toBe(s.orders.length);
    expect(nums[0]).toBe('TRX-0001');
  });
  it('ada data hari ini dan ≈30 hari, tidak ada transaksi di masa depan', () => {
    expect(summarize(s, rangeFor('DAY', NOW)).transactionCount > 0).toBe(true);
    expect(summarize(s, rangeFor('MONTH', NOW)).revenue > 0).toBe(true);
    expect(s.transactions.every((t) => Date.parse(t.paidAt) <= Date.parse(NOW))).toBe(true);
  });
  it('pesanan demo: satu per status workflow + meja konsisten', () => {
    const st = (n: string) => s.orders.find((o) => o.id === n)?.status;
    expect(st('ord-demo-1')).toBe('PENDING_REVIEW'); expect(st('ord-demo-2')).toBe('AWAITING_CUSTOMER_APPROVAL');
    expect(st('ord-demo-3')).toBe('CONFIRMED'); expect(st('ord-demo-4')).toBe('COMPLETED');
    const t = (id: string) => s.tables.find((x) => x.id === id)?.status;
    expect(t('tbl-03')).toBe('RESERVED'); expect(t('tbl-07')).toBe('OCCUPIED'); expect(t('tbl-01')).toBe('AVAILABLE');
  });
  it('tanpa kredensial nyata: hanya akun demo fiktif', () => {
    expect(s.users.map((u) => u.demoPassword)).toEqual(['kasir123', 'backoffice123', 'superadmin123']);
  });
});
