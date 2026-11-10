// Migrasi skema (Schema.md §4.4). Fungsi vN→vN+1 didaftarkan di MIGRATIONS; dijalankan berurutan sebelum membaca koleksi.
import { KEYS, rawOf, type KV } from './storage-adapter';

export const CURRENT_SCHEMA_VERSION = 1;
export interface Migration { from: number; to: number; run: (kv: KV) => void }
export const MIGRATIONS: Migration[] = []; // v1 = skema awal; belum ada migrasi.

export type MigrationResult = { ok: true } | { ok: false; reason: 'FUTURE_VERSION' | 'NO_PATH' | 'FAILED' | 'CORRUPT_META' };

export function runMigrations(
  kv: KV, migrations: readonly Migration[] = MIGRATIONS, current = CURRENT_SCHEMA_VERSION,
): MigrationResult {
  const raw = rawOf(kv, KEYS.meta);
  if (raw === null) return { ok: true }; // data baru, tidak ada yang dimigrasi
  let env: { v?: unknown; rev?: unknown; updatedAt?: unknown; data?: { schemaVersion?: unknown } & Record<string, unknown> };
  try { env = JSON.parse(raw); } catch { return { ok: false, reason: 'CORRUPT_META' }; }
  const v0 = env?.data?.schemaVersion;
  if (typeof v0 !== 'number' || !Number.isInteger(v0)) return { ok: false, reason: 'CORRUPT_META' };
  let version: number = v0;
  if (version > current) return { ok: false, reason: 'FUTURE_VERSION' }; // jangan menurunkan data diam-diam
  while (version < current) {
    const step = migrations.find((m) => m.from === version);
    if (!step) return { ok: false, reason: 'NO_PATH' };
    try {
      step.run(kv);
      env = { ...env, rev: (typeof env.rev === 'number' ? env.rev : 0) + 1, data: { ...env.data, schemaVersion: step.to } };
      kv.setItem(KEYS.meta, JSON.stringify(env));
    } catch { return { ok: false, reason: 'FAILED' }; }
    version = step.to;
  }
  return { ok: true };
}
