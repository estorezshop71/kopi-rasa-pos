// Laporan turunan (Schema.md §10). Hanya order COMPLETED yang dihitung sebagai omzet. Zona: WIB (UTC+7).
import type { PaymentMethod, World } from './types';

const WIB_MS = 7 * 3600 * 1000;
export type RangeKind = 'DAY' | 'WEEK' | 'MONTH';
export interface Range { startIso: string; endIso: string } // [start, end)

function wib(iso: string) {
  const d = new Date(Date.parse(iso) + WIB_MS);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), dow: d.getUTCDay() };
}
function wibMidnight(y: number, m: number, d: number): string {
  return new Date(Date.UTC(y, m, d) - WIB_MS).toISOString();
}
export function dateKeyWIB(iso: string): string {
  const { y, m, d } = wib(iso);
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Hari/minggu(Senin–Minggu)/bulan berjalan menurut WIB (A-10). */
export function rangeFor(kind: RangeKind, nowIso: string): Range {
  const { y, m, d, dow } = wib(nowIso);
  if (kind === 'DAY') return { startIso: wibMidnight(y, m, d), endIso: wibMidnight(y, m, d + 1) };
  if (kind === 'WEEK') {
    const off = (dow + 6) % 7;
    return { startIso: wibMidnight(y, m, d - off), endIso: wibMidnight(y, m, d - off + 7) };
  }
  return { startIso: wibMidnight(y, m, 1), endIso: wibMidnight(y, m + 1, 1) };
}
function inRange(iso: string, r: Range): boolean {
  const t = Date.parse(iso);
  return t >= Date.parse(r.startIso) && t < Date.parse(r.endIso);
}

export interface SalesSummary {
  revenue: number; transactionCount: number; itemsSold: number; customerOrders: number;
  byMethod: Record<PaymentMethod, number>;
  topProducts: { productId: string; name: string; quantity: number }[];
}

export function summarize(w: World, r: Range): SalesSummary {
  const byMethod: Record<PaymentMethod, number> = { CASH: 0, QRIS_SIM: 0, DEBIT_SIM: 0 };
  const qty = new Map<string, { name: string; quantity: number }>();
  let revenue = 0, count = 0, itemsSold = 0;
  for (const t of w.transactions) {
    const o = w.orders.find((x) => x.id === t.orderId);
    if (!o || o.status !== 'COMPLETED' || !inRange(t.paidAt, r)) continue;
    revenue += t.amountDue; count += 1; byMethod[t.paymentMethod] += t.amountDue;
    for (const i of o.items) {
      itemsSold += i.quantity;
      const cur = qty.get(i.productId);
      qty.set(i.productId, { name: i.productName, quantity: (cur?.quantity ?? 0) + i.quantity });
    }
  }
  const topProducts = [...qty.entries()]
    .map(([productId, v]) => ({ productId, name: v.name, quantity: v.quantity }))
    .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
    .slice(0, 5);
  const customerOrders = w.orders.filter((o) => o.source === 'CUSTOMER' && inRange(o.createdAt, r)).length;
  return { revenue, transactionCount: count, itemsSold, customerOrders, byMethod, topProducts };
}

/** Deret harian N hari terakhir (termasuk hari ini), urut naik — untuk grafik dashboard. */
export function dailySeries(w: World, nowIso: string, days: number): { date: string; revenue: number; count: number }[] {
  const today = rangeFor('DAY', nowIso);
  const out: { date: string; revenue: number; count: number }[] = [];
  for (let k = days - 1; k >= 0; k--) {
    const start = new Date(Date.parse(today.startIso) - k * 86400000).toISOString();
    const r: Range = { startIso: start, endIso: new Date(Date.parse(start) + 86400000).toISOString() };
    const s = summarize(w, r);
    out.push({ date: dateKeyWIB(start), revenue: s.revenue, count: s.transactionCount });
  }
  return out;
}
