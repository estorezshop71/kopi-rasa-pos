// SATU-SATUNYA tempat yang menyentuh localStorage (Agents.md §6.2). Mengikuti Schema.md §4.
export const NS = 'kopirasa:v1:';
export const KEYS = {
  meta: NS + 'meta', users: NS + 'users', categories: NS + 'categories', products: NS + 'products',
  tables: NS + 'tables', orders: NS + 'orders', transactions: NS + 'transactions', settings: NS + 'settings',
} as const;
export type CollectionKey = keyof typeof KEYS;

/** Subset antarmuka Storage; di aplikasi diisi window.localStorage, di tes diisi fake. */
export interface KV {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type StorageErrorKind = 'QUOTA' | 'UNAVAILABLE' | 'CORRUPT' | 'INVARIANT' | 'UNKNOWN';
export class StorageError extends Error {
  readonly kind: StorageErrorKind;
  constructor(kind: StorageErrorKind, detail?: string) {
    super(detail ? `${kind}: ${detail}` : kind);
    this.name = 'StorageError';
    this.kind = kind;
  }
}

export interface Envelope<T> { v: 1; rev: number; updatedAt: string; data: T }
export type Read<T> = { status: 'ok'; data: T; rev: number } | { status: 'missing' } | { status: 'corrupt' };

export function readKey<T>(kv: KV, key: string, guard: (x: unknown) => x is T): Read<T> {
  let raw: string | null;
  try { raw = kv.getItem(key); } catch { return { status: 'corrupt' }; }
  if (raw === null) return { status: 'missing' };
  try {
    const env: unknown = JSON.parse(raw);
    if (typeof env !== 'object' || env === null) return { status: 'corrupt' };
    const e = env as Partial<Envelope<unknown>>;
    if (e.v !== 1 || typeof e.rev !== 'number' || !guard(e.data)) return { status: 'corrupt' };
    return { status: 'ok', data: e.data, rev: e.rev };
  } catch { return { status: 'corrupt' }; }
}

function classify(e: unknown): StorageError {
  const err = e as { name?: string; code?: number };
  if (err?.name === 'QuotaExceededError' || err?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err?.code === 22 || err?.code === 1014)
    return new StorageError('QUOTA');
  if (err?.name === 'SecurityError') return new StorageError('UNAVAILABLE');
  return new StorageError('UNKNOWN');
}

/** Menulis envelope baru dengan rev+1. Melempar StorageError (tanpa detail mentah ke UI). */
export function writeKey<T>(kv: KV, key: string, data: T, now: string, prevRev = 0): number {
  const rev = prevRev + 1;
  const env: Envelope<T> = { v: 1, rev, updatedAt: now, data };
  try { kv.setItem(key, JSON.stringify(env)); } catch (e) { throw classify(e); }
  return rev;
}

export function rawOf(kv: KV, key: string): string | null {
  try { return kv.getItem(key); } catch { return null; }
}
export function restoreRaw(kv: KV, key: string, raw: string | null): void {
  try { if (raw === null) kv.removeItem(key); else kv.setItem(key, raw); } catch { /* best effort */ }
}
export function clearNamespace(kv: KV): void {
  for (const k of Object.values(KEYS)) { try { kv.removeItem(k); } catch { /* abaikan */ } }
}
