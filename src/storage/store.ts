// Muat/commit state aplikasi di atas storage-adapter. Unit of work + rollback (Schema.md §4.2).
import { checkInvariants } from '../domain/orders';
import { guards, isMeta, type Meta } from './guards';
import { CURRENT_SCHEMA_VERSION, runMigrations } from './migrations';
import { buildSeed } from './seed';
import {
  KEYS, StorageError, clearNamespace, rawOf, readKey, restoreRaw, writeKey, type CollectionKey, type KV, type Read,
} from './storage-adapter';
import type { AppState } from './state';

export interface Env {
  kv: KV;
  now: () => string;
  /** Kunci tulis lintas-tab; produksi: navigator.locks. Default: langsung jalan. */
  withLock?: <T>(fn: () => T) => Promise<T>;
}
export type Loaded = { status: 'ready'; state: AppState } | { status: 'corrupt'; keys: string[] };

const DATA_KEYS = ['users', 'categories', 'products', 'tables', 'orders', 'transactions', 'settings'] as const;

function metaOf(s: AppState): Meta {
  return { schemaVersion: CURRENT_SCHEMA_VERSION, seededAt: s.seededAt, orderCounter: s.orderCounter };
}
function writeAll(env: Env, s: AppState): void {
  const now = env.now();
  writeKey(env.kv, KEYS.meta, metaOf(s), now);
  for (const k of DATA_KEYS) writeKey(env.kv, KEYS[k], s[k], now);
}

/** Seed hanya jika belum ada data sama sekali; data rusak TIDAK ditimpa diam-diam. */
export function loadState(env: Env): Loaded {
  const { kv } = env;
  const allKeys: CollectionKey[] = ['meta', ...DATA_KEYS];
  if (allKeys.every((k) => rawOf(kv, KEYS[k]) === null)) {
    const seeded = buildSeed(env.now());
    writeAll(env, seeded);
    return { status: 'ready', state: seeded };
  }
  const mig = runMigrations(kv);
  if (!mig.ok) return { status: 'corrupt', keys: ['meta'] };

  const meta = readKey(kv, KEYS.meta, isMeta);
  const reads = {
    users: readKey(kv, KEYS.users, guards.users), categories: readKey(kv, KEYS.categories, guards.categories),
    products: readKey(kv, KEYS.products, guards.products), tables: readKey(kv, KEYS.tables, guards.tables),
    orders: readKey(kv, KEYS.orders, guards.orders), transactions: readKey(kv, KEYS.transactions, guards.transactions),
    settings: readKey(kv, KEYS.settings, guards.settings),
  };
  const bad: string[] = [];
  if (meta.status !== 'ok') bad.push('meta');
  for (const k of DATA_KEYS) if (reads[k].status !== 'ok') bad.push(k);
  if (bad.length > 0 || meta.status !== 'ok') return { status: 'corrupt', keys: bad };

  const d = <T,>(r: Read<T>): T => {
    if (r.status !== 'ok') throw new StorageError('CORRUPT'); // tak terjangkau: sudah dicek di atas
    return r.data;
  };
  return {
    status: 'ready',
    state: {
      users: d(reads.users), categories: d(reads.categories), products: d(reads.products), tables: d(reads.tables),
      orders: d(reads.orders), transactions: d(reads.transactions), settings: d(reads.settings),
      orderCounter: meta.data.orderCounter, seededAt: meta.data.seededAt,
    },
  };
}

/**
 * Baca state terbaru DI DALAM kunci → terapkan `update` (murni) → cek invarian → tulis koleksi yang berubah.
 * Gagal menulis → pulihkan snapshot sebelumnya. DomainError dari `update` merambat tanpa menulis apa pun.
 */
export async function commit(env: Env, update: (s: AppState) => AppState): Promise<AppState> {
  const run = (): AppState => {
    const loaded = loadState(env);
    if (loaded.status !== 'ready') throw new StorageError('CORRUPT', loaded.keys.join(','));
    const before = loaded.state;
    const after = update(before);
    const inv = checkInvariants(after);
    if (inv.length > 0) throw new StorageError('INVARIANT', inv.join('; '));

    const changed: CollectionKey[] = DATA_KEYS.filter((k) => after[k] !== before[k]);
    if (after.orderCounter !== before.orderCounter || after.seededAt !== before.seededAt) changed.push('meta');
    const snapshot = changed.map((k) => [KEYS[k], rawOf(env.kv, KEYS[k])] as const);
    const now = env.now();
    try {
      for (const k of changed) {
        const prev = readKey(env.kv, KEYS[k], (val: unknown): val is unknown => val !== undefined || true);
        const rev = prev.status === 'ok' ? prev.rev : 0;
        writeKey(env.kv, KEYS[k], k === 'meta' ? metaOf(after) : after[k], now, rev);
      }
    } catch (e) {
      for (const [key, raw] of snapshot) restoreRaw(env.kv, key, raw);
      throw e instanceof StorageError ? e : new StorageError('UNKNOWN');
    }
    return after;
  };
  return env.withLock ? env.withLock(run) : Promise.resolve().then(run);
}

/** "Setel Ulang Data Demo" — hanya dipanggil setelah konfirmasi pengguna. */
export function resetDemoData(env: Env): AppState {
  clearNamespace(env.kv);
  const seeded = buildSeed(env.now());
  writeAll(env, seeded);
  return seeded;
}

/** Kunci tulis lintas-tab bila Web Locks tersedia (Schema.md §4.2.5). */
export function browserLock(): Env['withLock'] {
  const locks = (globalThis as { navigator?: { locks?: { request: <T>(n: string, f: () => T) => Promise<T> } } }).navigator?.locks;
  return locks ? (fn) => locks.request('kopirasa:write', fn) : undefined;
}
