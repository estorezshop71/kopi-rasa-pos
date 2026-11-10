import { describe, it, expect } from 'vitest';
import { addItem, cartCount, cartTotals, parseCart, reconcile, removeItem, setQuantity } from '../cart';
import { canOrder, categoryChips, filterProducts, productLabel } from '../catalog';
import { cashStatus, parseMoneyInput, quickCashAmounts } from '../payment';
import { buildReceipt } from '../receipt';
import { queueGroups } from '../queue';
import { dashboardModel } from '../dashboard';
import { authenticate, isSessionValid, loginDelayMs, makeSession } from '../../domain/auth';
import {
  createCategory, createProduct, createUser, setCategoryActive, setUserActive, updateProduct, updateSettings, updateUser, type AdminState,
} from '../../domain/admin';
import { DomainError } from '../../domain/errors';
import { buildSeed } from '../../storage/seed';
import { EMPTY_META, readCart, readSession, readTheme, writeCart, writeSession, writeTheme } from '../../storage/prefs';
import { FakeKV } from '../../storage/__tests__/fake-kv';
import { checkInvariants, payOrder } from '../../domain/orders';
import { submitCustomerOrder } from '../../domain/orders';

const NOW = '2026-11-09T07:45:00.000Z';
const seed = buildSeed(NOW) as AdminState & ReturnType<typeof buildSeed>;
let n = 0; const ctx = () => ({ now: NOW, newId: () => `x-${++n}` });
const bo = { userId: 'user-backoffice', role: 'BACK_OFFICE' as const };
const sa = { userId: 'user-superadmin', role: 'SUPER_ADMIN' as const };
const ks = { userId: 'user-kasir', role: 'CASHIER' as const };
const reason = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof DomainError) return `${e.code}:${e.reason}`; throw e; } return 'NO_ERROR'; };

describe('keranjang', () => {
  it('tambah/ubah/hapus & batas 99', () => {
    let c = addItem([], 'a'); c = addItem(c, 'a'); expect(c).toEqual([{ productId: 'a', quantity: 2 }]);
    expect(setQuantity(c, 'a', 500)[0]?.quantity).toBe(99);
    expect(setQuantity(c, 'a', 0)).toEqual([]); expect(removeItem(c, 'a')).toEqual([]); expect(cartCount(c)).toBe(2);
  });
  it('total keranjang = kasus emas 94.350', () => {
    const c = [{ productId: 'prod-caramel-macchiato', quantity: 1 }, { productId: 'prod-almond-croissant', quantity: 1 }, { productId: 'prod-espresso-shot', quantity: 1 }];
    expect(cartTotals(c, seed.products, true).total).toBe(94350); expect(cartTotals(c, seed.products, false).total).toBe(85000);
  });
  it('reconcile membuang item habis/nonaktif/hilang', () => {
    const r = reconcile([{ productId: 'prod-cold-brew-reserve', quantity: 1 }, { productId: 'prod-cheese-danish', quantity: 1 }, { productId: 'zzz', quantity: 1 }, { productId: 'prod-americano', quantity: 2 }], seed.products);
    expect(r.cart).toEqual([{ productId: 'prod-americano', quantity: 2 }]); expect(r.removed).toHaveLength(3);
  });
  it('parseCart menolak data rusak', () => {
    expect(parseCart('x')).toEqual([]); expect(parseCart([{ productId: 'a', quantity: 0 }, { productId: 'b', quantity: 2 }, null, { productId: 1, quantity: 1 }])).toEqual([{ productId: 'b', quantity: 2 }]);
  });
});

describe('katalog', () => {
  it('chip & filter; habis/nonaktif tetap tampil berlabel', () => {
    const chips = categoryChips(seed.products, seed.categories);
    expect(chips[0]).toEqual({ id: null, name: 'Semua', count: 18 }); expect(chips).toHaveLength(5);
    expect(filterProducts(seed.products, seed.categories, { categoryId: 'cat-pastry' })).toHaveLength(4);
    expect(filterProducts(seed.products, seed.categories, { query: ' LATTE ' }).map((p) => p.name).sort()).toEqual(['Matcha Latte', 'Oat Latte']);
    const cold = seed.products.find((p) => p.id === 'prod-cold-brew-reserve')!;
    expect(productLabel(cold)).toBe('SOLD_OUT'); expect(canOrder(cold)).toBe(false);
    expect(productLabel(seed.products.find((p) => p.id === 'prod-cheese-danish')!)).toBe('INACTIVE');
  });
  it('kategori nonaktif tidak tampil', () => {
    const cats = seed.categories.map((c) => (c.id === 'cat-meals' ? { ...c, isActive: false } : c));
    expect(filterProducts(seed.products, cats, {}).some((p) => p.categoryId === 'cat-meals')).toBe(false);
  });
});

describe('pembayaran & struk', () => {
  it('uang cepat', () => {
    expect(quickCashAmounts(94350)).toEqual([94350, 100000, 150000, 200000]);
    expect(quickCashAmounts(100000)).toEqual([100000, 150000, 200000]); expect(quickCashAmounts(0)).toEqual([0]);
  });
  it('status tunai & parse input', () => {
    expect(cashStatus(94350, 100000)).toEqual({ ok: true, change: 5650, shortBy: 0 });
    expect(cashStatus(94350, 90000)).toEqual({ ok: false, change: 0, shortBy: 4350 }); expect(cashStatus(94350, null).ok).toBe(false);
    expect(parseMoneyInput('100.000')).toBe(100000); expect(parseMoneyInput('Rp 150.000')).toBe(150000); expect(parseMoneyInput('abc')).toBeNull(); expect(parseMoneyInput('-5')).toBeNull();
  });
  it('struk memuat semua field wajib; harga satuan bila qty>1; tanpa alamat/loyalty', () => {
    const o = seed.orders.find((x) => x.id === 'ord-demo-4')!; const t = seed.transactions.find((x) => x.orderId === o.id)!;
    const r = buildReceipt(o, t, seed.settings, 'Sarah W.');
    expect(r.total).toBe('Rp 94.350'); expect(r.change).toBe('Rp 5.650'); expect(r.received).toBe('Rp 100.000'); expect(r.service).toBe('Meja 07 (Dine In)');
    expect(r.tax).toEqual({ label: 'PPN (11%)', amount: 'Rp 9.350' }); expect(r.lines[0]?.label).toBe('1x Caramel Macchiato');
    const o2 = { ...o, items: [{ ...o.items[0]!, quantity: 2, subtotal: 76000 }] };
    expect(buildReceipt(o2, t, seed.settings, 'x').lines[0]?.unit).toBe('@ Rp 38.000');
    expect(JSON.stringify(r).toLowerCase().includes('poin')).toBe(false);
  });
  it('struk QRIS tanpa tunai/kembalian dan berlabel simulasi', () => {
    const o = seed.orders[0]!; const t = { ...seed.transactions[0]!, paymentMethod: 'QRIS_SIM' as const };
    const r = buildReceipt(o, t, seed.settings, 'x'); expect(r.received).toBeNull(); expect(r.method).toBe('QRIS (Simulasi)');
  });
});

describe('antrean & dashboard', () => {
  it('antrean mengelompokkan tiga status aktif', () => {
    const g = queueGroups(seed.orders); expect(g.map((x) => x.orders.length)).toEqual([1, 1, 1]);
  });
  it('dashboard: omzet hari, 7 batang, metode berjumlah 100±2%', () => {
    const d = dashboardModel(seed, 'DAY', NOW);
    expect(d.summary.revenue > 0).toBe(true); expect(d.bars).toHaveLength(7); expect(d.recent).toHaveLength(5);
    expect(d.bars.filter((b) => b.isPeak)).toHaveLength(1);
    const pct = d.methods.reduce((s, m) => s + m.pct, 0); expect(pct >= 98 && pct <= 102).toBe(true);
  });
});

describe('auth & sesi', () => {
  it('login benar/salah/nonaktif', () => {
    expect(authenticate(seed.users, ' Kasir ', 'kasir123')?.id).toBe('user-kasir');
    expect(authenticate(seed.users, 'kasir', 'salah')).toBeNull(); expect(authenticate(seed.users, 'nobody', 'x')).toBeNull();
    expect(authenticate(seed.users.map((u) => ({ ...u, isActive: false })), 'kasir', 'kasir123')).toBeNull();
    expect(loginDelayMs(2)).toBe(0); expect(loginDelayMs(3)).toBe(2000);
  });
  it('sesi: kedaluwarsa 8 jam, user nonaktif, role berubah', () => {
    const u = seed.users[0]!; const s = makeSession(u, NOW);
    expect(isSessionValid(s, seed.users, NOW)).toBe(true);
    expect(isSessionValid(s, seed.users, '2026-11-09T15:45:00.000Z')).toBe(false);
    expect(isSessionValid(s, seed.users.map((x) => ({ ...x, isActive: false })), NOW)).toBe(false);
    expect(isSessionValid(s, seed.users.map((x) => ({ ...x, role: 'BACK_OFFICE' as const })), NOW)).toBe(false);
    expect(isSessionValid(null, seed.users, NOW)).toBe(false);
  });
});

describe('administrasi', () => {
  const img = '/images/products/x.svg';
  it('produk: buat/ubah hanya Back Office; validasi dilaporkan per field', () => {
    const s = createProduct(seed, { name: 'Flat White', price: 33000, categoryId: 'cat-coffee', image: img }, ctx(), bo);
    expect(s.products).toHaveLength(19); expect(s.products[18]?.availability).toBe('AVAILABLE');
    expect(reason(() => createProduct(seed, { name: 'X', price: 1, categoryId: 'cat-coffee', image: img }, ctx(), ks))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
    try { createProduct(seed, { name: '', price: -1, categoryId: 'x', image: 'javascript:1' }, ctx(), bo); } catch (e) {
      expect(e instanceof DomainError && (e.details?.errors as Record<string, string>)).toEqual({ name: 'REQUIRED', price: 'NEGATIVE', categoryId: 'REQUIRED', image: 'INVALID' });
    }
    expect(updateProduct(seed, 'prod-americano', { name: 'Americano Besar', price: 27000, categoryId: 'cat-coffee', image: img }, ctx(), bo).products.find((p) => p.id === 'prod-americano')?.price).toBe(27000);
  });
  it('perubahan harga tidak mengubah pesanan lama (snapshot)', () => {
    const s = updateProduct(seed, 'prod-caramel-macchiato', { name: 'Caramel Macchiato', price: 99000, categoryId: 'cat-coffee', image: img }, ctx(), bo);
    expect(s.orders.find((o) => o.id === 'ord-demo-4')?.total).toBe(94350);
  });
  it('kategori: duplikat ditolak; I-12', () => {
    expect(createCategory(seed, 'Dessert', ctx(), bo).categories).toHaveLength(5);
    expect(reason(() => createCategory(seed, 'coffee', ctx(), bo))).toBe('VALIDATION:FIELDS_INVALID');
    expect(reason(() => setCategoryActive(seed, 'cat-coffee', false, ctx(), bo))).toBe('VALIDATION:CATEGORY_IN_USE');
    const empty = createCategory(seed, 'Dessert', ctx(), bo); const id = empty.categories[4]!.id;
    expect(setCategoryActive(empty, id, false, ctx(), bo).categories[4]?.isActive).toBe(false);
  });
  it('pengguna: Back Office→Kasir, Super Admin→Back Office, tidak bisa lintas', () => {
    const u = { username: 'kasir2', displayName: 'Dua', demoPassword: 'abc123' };
    expect(createUser(seed, { ...u, role: 'CASHIER' }, ctx(), bo).users).toHaveLength(4);
    expect(reason(() => createUser(seed, { ...u, role: 'BACK_OFFICE' }, ctx(), bo))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
    expect(createUser(seed, { ...u, role: 'BACK_OFFICE' }, ctx(), sa).users).toHaveLength(4);
    expect(reason(() => createUser(seed, { ...u, role: 'SUPER_ADMIN' }, ctx(), sa))).toBe('VALIDATION:FIELDS_INVALID');
    expect(reason(() => createUser(seed, { ...u, role: 'CASHIER' }, ctx(), ks))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
  });
  it('ubah pengguna: role tetap, password kosong = tidak diganti; nonaktif → tidak bisa login', () => {
    const s = updateUser(seed, 'user-kasir', { username: 'kasir', displayName: 'Sarah Baru', demoPassword: '' }, ctx(), bo);
    expect(s.users[0]?.displayName).toBe('Sarah Baru'); expect(s.users[0]?.demoPassword).toBe('kasir123'); expect(s.users[0]?.role).toBe('CASHIER');
    const off = setUserActive(seed, 'user-kasir', false, ctx(), bo);
    expect(authenticate(off.users, 'kasir', 'kasir123')).toBeNull();
    expect(reason(() => setUserActive(seed, 'user-backoffice', false, ctx(), bo))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
    expect(reason(() => setUserActive(seed, 'user-superadmin', false, ctx(), sa))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
  });
  it('pengaturan: nama usaha & PPN; pesanan lama tidak berubah (A-13)', () => {
    const s = updateSettings(seed, { businessName: ' Kopi Baru ', taxEnabled: false }, ctx(), bo);
    expect(s.settings.businessName).toBe('Kopi Baru'); expect(s.settings.taxEnabled).toBe(false); expect(s.settings.taxRate).toBe(0.11);
    expect(reason(() => updateSettings(seed, { businessName: '' }, ctx(), bo))).toBe('VALIDATION:FIELDS_INVALID');
    expect(reason(() => updateSettings(seed, { businessName: 'x' }, ctx(), ks))).toBe('FORBIDDEN:ROLE_NOT_ALLOWED');
    expect(s.orders.find((o) => o.id === 'ord-demo-4')?.taxAmount).toBe(9350);
    const w = submitCustomerOrder(s, { lines: [{ productId: 'prod-americano', quantity: 1 }], orderType: 'TAKE_AWAY' }, ctx());
    expect(w.orders[w.orders.length - 1]?.total).toBe(25000);
    expect(checkInvariants({ ...s, ...w })).toEqual([]);
    void payOrder;
  });
});

describe('prefs', () => {
  it('sesi/tema/keranjang round-trip & data rusak jatuh aman', () => {
    const kv = new FakeKV(); const s = makeSession(seed.users[0]!, NOW);
    expect(readSession(kv)).toBeNull(); writeSession(kv, s); expect(readSession(kv)).toEqual(s);
    writeTheme(kv, 'guest', 'dark'); writeTheme(kv, 'user-kasir', 'light');
    expect(readTheme(kv, 'guest')).toBe('dark'); expect(readTheme(kv, 'user-kasir')).toBe('light'); expect(readTheme(kv, 'x')).toBeNull();
    writeCart(kv, 'customer', { lines: [{ productId: 'a', quantity: 2 }], meta: { ...EMPTY_META, tableId: 'tbl-01' } });
    expect(readCart(kv, 'customer').lines).toEqual([{ productId: 'a', quantity: 2 }]); expect(readCart(kv, 'cashier').lines).toEqual([]);
    kv.map.set('kopirasa:v1:session', '{{'); expect(readSession(kv)).toBeNull();
    kv.map.set('kopirasa:v1:cart:customer', '"x"'); expect(readCart(kv, 'customer')).toEqual({ lines: [], meta: EMPTY_META });
    kv.map.set('kopirasa:v1:session', JSON.stringify({ ...s, role: 'ROOT' })); expect(readSession(kv)).toBeNull();
  });
});
