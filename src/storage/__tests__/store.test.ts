import { describe, it, expect } from 'vitest';
import { FakeKV } from './fake-kv';
import { commit, loadState, resetDemoData, type Env } from '../store';
import { KEYS, StorageError } from '../storage-adapter';
import { CURRENT_SCHEMA_VERSION, runMigrations } from '../migrations';
import { cancelOrder, confirmOrder, payOrder, submitCustomerOrder } from '../../domain/orders';
import { DomainError } from '../../domain/errors';
import { errorMessage } from '../../lib/i18n/errors';

const NOW = '2026-11-09T07:45:00.000Z';
const cashier = { userId: 'user-kasir', role: 'CASHIER' as const };
const mkEnv = (kv = new FakeKV()): Env => ({ kv, now: () => NOW });
let n = 0;
const ctx = () => ({ now: NOW, newId: () => `t-${++n}` });
const line = [{ productId: 'prod-americano', quantity: 1 }];

describe('loadState / seed', () => {
  it('seed saat kosong, idempoten pada muat berikutnya', () => {
    const env = mkEnv();
    const a = loadState(env); const setsAfterSeed = (env.kv as FakeKV).sets;
    const b = loadState(env);
    expect(a.status).toBe('ready'); expect(b.status).toBe('ready');
    expect((env.kv as FakeKV).sets).toBe(setsAfterSeed); // tidak menulis ulang
    expect((a as { state: unknown }).state).toEqual((b as { state: unknown }).state);
  });
  it('data rusak TIDAK ditimpa diam-diam; melaporkan key rusak', () => {
    const env = mkEnv(); loadState(env);
    const kv = env.kv as FakeKV;
    kv.map.set(KEYS.orders, '{bukan json');
    const before = kv.map.get(KEYS.orders);
    const r = loadState(env);
    expect(r.status).toBe('corrupt'); expect(r.status === 'corrupt' && r.keys).toEqual(['orders']);
    expect(kv.map.get(KEYS.orders)).toBe(before);
  });
  it('bentuk data salah (mis. harga string) dianggap rusak', () => {
    const env = mkEnv(); loadState(env); const kv = env.kv as FakeKV;
    const env1 = JSON.parse(kv.map.get(KEYS.products) as string);
    env1.data[0].price = '38000';
    kv.map.set(KEYS.products, JSON.stringify(env1));
    const r = loadState(env);
    expect(r.status === 'corrupt' && r.keys).toEqual(['products']);
  });
  it('koleksi hilang saat meta ada = rusak; reset memulihkan', () => {
    const env = mkEnv(); loadState(env); const kv = env.kv as FakeKV;
    kv.map.delete(KEYS.tables);
    expect(loadState(env).status).toBe('corrupt');
    resetDemoData(env);
    expect(loadState(env).status).toBe('ready');
  });
  it('versi skema dari masa depan ditolak (tidak diturunkan diam-diam)', () => {
    const env = mkEnv(); loadState(env); const kv = env.kv as FakeKV;
    const m = JSON.parse(kv.map.get(KEYS.meta) as string); m.data.schemaVersion = 99;
    kv.map.set(KEYS.meta, JSON.stringify(m));
    expect(loadState(env).status).toBe('corrupt');
  });
});

describe('commit (unit of work)', () => {
  it('alur lengkap: kirim → konfirmasi → bayar tersimpan & konsisten', async () => {
    const env = mkEnv(); loadState(env);
    const s1 = await commit(env, (s) => ({ ...s, ...submitCustomerOrder(s, { lines: line, orderType: 'TAKE_AWAY' }, ctx()) }));
    const id = s1.orders[s1.orders.length - 1]!.id;
    await commit(env, (s) => ({ ...s, ...confirmOrder(s, id, ctx(), cashier) }));
    const s3 = await commit(env, (s) => ({ ...s, ...payOrder(s, { orderId: id, method: 'CASH', amountReceived: 100000 }, ctx(), cashier) }));
    expect(s3.orders.find((o) => o.id === id)?.status).toBe('COMPLETED');
    const reloaded = loadState(env);
    expect(reloaded.status === 'ready' && reloaded.state.transactions.some((t) => t.orderId === id)).toBe(true);
  });
  it('DomainError dari update: tidak ada yang ditulis', async () => {
    const env = mkEnv(); loadState(env); const kv = env.kv as FakeKV; const sets = kv.sets;
    let err: unknown;
    try { await commit(env, (s) => ({ ...s, ...cancelOrder(s, 'tidak-ada', ctx()) })); } catch (e) { err = e; }
    expect(err instanceof DomainError).toBe(true); expect(kv.sets).toBe(sets);
  });
  it('bayar ganda lintas commit ditolak (guard dibaca ulang)', async () => {
    const env = mkEnv(); loadState(env);
    const s1 = await commit(env, (s) => ({ ...s, ...submitCustomerOrder(s, { lines: line, orderType: 'TAKE_AWAY' }, ctx()) }));
    const id = s1.orders[s1.orders.length - 1]!.id;
    await commit(env, (s) => ({ ...s, ...confirmOrder(s, id, ctx(), cashier) }));
    const pay = (s: Parameters<Parameters<typeof commit>[1]>[0]) => ({ ...s, ...payOrder(s, { orderId: id, method: 'QRIS_SIM' }, ctx(), cashier) });
    await commit(env, pay);
    let reason = ''; try { await commit(env, pay); } catch (e) { reason = e instanceof DomainError ? e.reason : 'x'; }
    expect(reason).toBe('ALREADY_PAID');
  });
  it('gagal menulis di tengah (kuota) → rollback penuh, tidak ada state setengah jadi', async () => {
    const env = mkEnv(); loadState(env); const kv = env.kv as FakeKV;
    const snapshot = JSON.stringify([...kv.map.entries()]);
    kv.failSetOnNth = kv.sets + 2; // set ke-2 dalam commit gagal
    let kind = '';
    try { await commit(env, (s) => ({ ...s, ...submitCustomerOrder(s, { lines: line, orderType: 'DINE_IN', tableId: 'tbl-01' }, ctx()) })); }
    catch (e) { kind = e instanceof StorageError ? e.kind : 'x'; }
    expect(kind).toBe('QUOTA');
    expect(JSON.stringify([...kv.map.entries()])).toBe(snapshot);
    expect(errorMessage(new StorageError('QUOTA')).includes('penuh')).toBe(true);
  });
  it('update yang melanggar invarian ditolak sebelum menulis', async () => {
    const env = mkEnv(); loadState(env); const kv = env.kv as FakeKV; const sets = kv.sets;
    let kind = '';
    try { await commit(env, (s) => ({ ...s, tables: s.tables.map((t, i) => (i === 0 ? { ...t, status: 'OCCUPIED' as const } : t)) })); }
    catch (e) { kind = e instanceof StorageError ? e.kind : 'x'; }
    expect(kind).toBe('INVARIANT'); expect(kv.sets).toBe(sets);
  });
  it('rev naik pada koleksi yang berubah saja', async () => {
    const env = mkEnv(); loadState(env); const kv = env.kv as FakeKV;
    const rev = (k: string) => JSON.parse(kv.map.get(k) as string).rev as number;
    const [p0, o0] = [rev(KEYS.products), rev(KEYS.orders)];
    await commit(env, (s) => ({ ...s, ...submitCustomerOrder(s, { lines: line, orderType: 'TAKE_AWAY' }, ctx()) }));
    expect(rev(KEYS.products)).toBe(p0); expect(rev(KEYS.orders)).toBe(o0 + 1);
  });
});

describe('migrasi', () => {
  it('menjalankan langkah berurutan dan menaikkan schemaVersion', () => {
    const env = mkEnv(); loadState(env); const kv = env.kv as FakeKV;
    const calls: number[] = [];
    const r = runMigrations(kv, [
      { from: 1, to: 2, run: () => { calls.push(1); } }, { from: 2, to: 3, run: () => { calls.push(2); } },
    ], 3);
    expect(r).toEqual({ ok: true }); expect(calls).toEqual([1, 2]);
    expect(JSON.parse(kv.map.get(KEYS.meta) as string).data.schemaVersion).toBe(3);
  });
  it('tanpa jalur / langkah gagal → ok:false', () => {
    const env = mkEnv(); loadState(env); const kv = env.kv as FakeKV;
    expect(runMigrations(kv, [], 2)).toEqual({ ok: false, reason: 'NO_PATH' });
    expect(runMigrations(kv, [{ from: 1, to: 2, run: () => { throw new Error('x'); } }], 2)).toEqual({ ok: false, reason: 'FAILED' });
    expect(CURRENT_SCHEMA_VERSION).toBe(1);
  });
});
