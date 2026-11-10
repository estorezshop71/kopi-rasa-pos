import { describe, it, expect } from 'vitest';
import { calcTax, calcTotals, isMoney } from '../money';
import { formatRupiah } from '../../lib/format';

describe('money', () => {
  it('G-1 subtotal 85.000 -> pajak 9.350 -> total 94.350', () => {
    const t = calcTotals([{ unitPrice: 38000, quantity: 1 }, { unitPrice: 32000, quantity: 1 }, { unitPrice: 15000, quantity: 1 }], 0.11);
    expect(t).toEqual({ subtotal: 85000, taxAmount: 9350, total: 94350 });
  });
  it('G-5 PPN nonaktif', () => {
    expect(calcTotals([{ unitPrice: 85000, quantity: 1 }], 0)).toEqual({ subtotal: 85000, taxAmount: 0, total: 85000 });
  });
  it('G-6 half-up 4.550 -> 501', () => { expect(calcTax(4550, 0.11)).toBe(501); });
  it('G-7 33.333 -> 3.667', () => { expect(calcTax(33333, 0.11)).toBe(3667); });
  it('G-8 setelah hapus Espresso: 70.000 / 7.700 / 77.700', () => {
    expect(calcTotals([{ unitPrice: 38000, quantity: 1 }, { unitPrice: 32000, quantity: 1 }], 0.11))
      .toEqual({ subtotal: 70000, taxAmount: 7700, total: 77700 });
  });
  it('tarif selain 0/0.11 ditolak', () => { expect(() => calcTax(1000, 0.1)).toThrow(); });
  it('isMoney', () => {
    expect(isMoney(0)).toBe(true); expect(isMoney(1.5)).toBe(false); expect(isMoney(-1)).toBe(false); expect(isMoney('1')).toBe(false);
  });
  it('formatRupiah', () => {
    expect(formatRupiah(94350)).toBe('Rp 94.350'); expect(formatRupiah(0)).toBe('Rp 0'); expect(formatRupiah(1000000)).toBe('Rp 1.000.000');
  });
});
