import { describe, it, expect } from 'vitest';
import {
  canDeactivateCategory, validateCategoryInput, validateImageRef, validateProductInput, validateUserInput,
} from '../validators';
import { makeWorld, NOW } from './fixtures';

const cats = [
  { id: 'cat-coffee', name: 'Coffee', isActive: true, createdAt: NOW, updatedAt: NOW },
  { id: 'cat-off', name: 'Lama', isActive: false, createdAt: NOW, updatedAt: NOW },
];

describe('gambar', () => {
  it('menerima path lokal dan https pada allowlist', () => {
    expect(validateImageRef('/images/products/a.svg').ok).toBe(true);
    expect(validateImageRef('https://cdn.contoh.id/a.jpg', ['cdn.contoh.id']).ok).toBe(true);
  });
  it('menolak skema/host/path berbahaya', () => {
    for (const bad of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'http://cdn.contoh.id/a.jpg', 'blob:x', '/images/../etc', '//evil.com/x', '/images//x', 'https://evil.com/a.jpg', 'https://u:p@cdn.contoh.id/a.jpg', ''])
      expect(validateImageRef(bad, ['cdn.contoh.id']).ok).toBe(false);
  });
});

describe('produk', () => {
  const good = { name: ' Latte ', price: 30000, categoryId: 'cat-coffee', image: '/images/products/l.svg' };
  it('valid + trim', () => {
    const r = validateProductInput(good, { categories: cats });
    expect(r.ok && r.value.name).toBe('Latte');
  });
  it('harga negatif / desimal / bukan angka / kategori nonaktif / nama kosong', () => {
    const e = (o: object) => { const r = validateProductInput({ ...good, ...o }, { categories: cats }); return r.ok ? {} : r.errors; };
    expect(e({ price: -1 })).toEqual({ price: 'NEGATIVE' });
    expect(e({ price: 10.5 })).toEqual({ price: 'NOT_INTEGER' });
    expect(e({ price: '100' })).toEqual({ price: 'INVALID' });
    expect(e({ categoryId: 'cat-off' })).toEqual({ categoryId: 'INACTIVE' });
    expect(e({ name: '  ' })).toEqual({ name: 'REQUIRED' });
  });
});

describe('kategori & pengguna', () => {
  it('duplikat nama (case-insensitive) ditolak; ganti nama sendiri boleh', () => {
    expect(validateCategoryInput('coffee', cats).ok).toBe(false);
    expect(validateCategoryInput('coffee', cats, 'cat-coffee').ok).toBe(true);
  });
  it('I-12 kategori dipakai produk aktif tidak boleh dinonaktifkan', () => {
    expect(canDeactivateCategory('cat-coffee', makeWorld().products)).toBe(false);
    expect(canDeactivateCategory('cat-none', makeWorld().products)).toBe(true);
  });
  it('username/role/password', () => {
    const ok = { username: 'Kasir.Dua', displayName: 'Dua', demoPassword: 'abc123', role: 'CASHIER' };
    const r = validateUserInput(ok, []);
    expect(r.ok && r.value.username).toBe('kasir.dua');
    expect(validateUserInput({ ...ok, role: 'SUPER_ADMIN' }, []).ok).toBe(false);
    expect(validateUserInput({ ...ok, username: 'a b' }, []).ok).toBe(false);
    expect(validateUserInput({ ...ok, demoPassword: '123' }, []).ok).toBe(false);
    const dup = [{ id: 'u1', username: 'kasir.dua', displayName: 'x', demoPassword: 'x', role: 'CASHIER' as const, isActive: true, createdAt: NOW, updatedAt: NOW }];
    expect(validateUserInput(ok, dup).ok).toBe(false);
    expect(validateUserInput(ok, dup, 'u1').ok).toBe(true);
  });
});
