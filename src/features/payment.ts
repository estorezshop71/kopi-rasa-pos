/** Tombol uang cepat: Uang Pas + 3 pecahan pembulatan ke atas (A-08). 94.350 → [94.350, 100.000, 150.000, 200.000]. */
export function quickCashAmounts(total: number): number[] {
  const base = Math.max(50000, Math.ceil(total / 50000) * 50000);
  const out = [total];
  for (const c of [base, base + 50000, base + 100000]) if (!out.includes(c)) out.push(c);
  return out.slice(0, total === 0 ? 1 : 4);
}
/** Kembalian atau kekurangan untuk tampilan layar bayar. */
export function cashStatus(total: number, received: number | null) {
  if (received === null || !Number.isInteger(received) || received < 0) return { ok: false as const, change: 0, shortBy: total };
  return received >= total ? { ok: true as const, change: received - total, shortBy: 0 } : { ok: false as const, change: 0, shortBy: total - received };
}
export function parseMoneyInput(raw: string): number | null {
  const d = raw.replace(/[.\s]/g, '').replace(/^Rp/i, '');
  return /^\d{1,12}$/.test(d) ? Number(d) : null;
}
