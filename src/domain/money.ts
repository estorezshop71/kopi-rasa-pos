import { DomainError } from './errors';

export const TAX_PERCENT = 11;
export const TAX_RATE = 0.11;

export function isMoney(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
}

export function lineSubtotal(unitPrice: number, quantity: number): number {
  return unitPrice * quantity;
}

/** PPN 11%, integer-only, pembulatan half-up (Schema.md §8.1). taxRate snapshot: 0 atau 0.11. */
export function calcTax(subtotal: number, taxRate: number): number {
  if (taxRate === 0) return 0;
  if (taxRate !== TAX_RATE) throw new DomainError('VALIDATION', 'TAX_RATE_INVALID', { taxRate });
  return Math.floor((subtotal * TAX_PERCENT + 50) / 100);
}

export function calcTotals(
  items: ReadonlyArray<{ unitPrice: number; quantity: number }>,
  taxRate: number,
): { subtotal: number; taxAmount: number; total: number } {
  const subtotal = items.reduce((s, i) => s + lineSubtotal(i.unitPrice, i.quantity), 0);
  const taxAmount = calcTax(subtotal, taxRate);
  return { subtotal, taxAmount, total: subtotal + taxAmount };
}

export function calcChange(amountReceived: number, amountDue: number): number {
  return amountReceived - amountDue;
}
