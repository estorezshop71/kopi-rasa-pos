import { describe, it, expect } from 'vitest';
import { canAccessRoute, canDeactivateUser, canLogin, canManageUser, defaultRouteFor } from '../permissions';
import { NOW } from './fixtures';

const u = (id: string, role: 'CASHIER' | 'BACK_OFFICE' | 'SUPER_ADMIN', isActive = true) =>
  ({ id, username: id, displayName: id, demoPassword: 'x', role, isActive, createdAt: NOW, updatedAt: NOW });

describe('rute', () => {
  it('customer hanya /order dan /login', () => {
    expect(canAccessRoute(null, '/order/status/abc')).toBe(true);
    expect(canAccessRoute(null, '/cashier/pos')).toBe(false);
    expect(canAccessRoute(null, '/backoffice/dashboard')).toBe(false);
  });
  it('pemisahan role', () => {
    expect(canAccessRoute('CASHIER', '/cashier/payment/x')).toBe(true);
    expect(canAccessRoute('CASHIER', '/backoffice/products')).toBe(false);
    expect(canAccessRoute('BACK_OFFICE', '/backoffice/users')).toBe(true);
    expect(canAccessRoute('BACK_OFFICE', '/super-admin/users')).toBe(false);
    expect(canAccessRoute('SUPER_ADMIN', '/super-admin/users')).toBe(true);
    expect(canAccessRoute('SUPER_ADMIN', '/backoffice/products')).toBe(false);
  });
  it('default deny & tidak bisa dibypass prefix mirip', () => {
    expect(canAccessRoute('CASHIER', '/unknown')).toBe(false);
    expect(canAccessRoute('CASHIER', '/cashierx/pos')).toBe(false);
    expect(canAccessRoute(null, '/orderx')).toBe(false);
    expect(canAccessRoute('CASHIER', '/cashier/pos?x=1#a')).toBe(true);
  });
  it('rute awal per role', () => {
    expect(defaultRouteFor(null)).toBe('/order'); expect(defaultRouteFor('CASHIER')).toBe('/cashier/pos');
  });
});

describe('akun', () => {
  it('siapa mengelola siapa', () => {
    expect(canManageUser('BACK_OFFICE', 'CASHIER')).toBe(true);
    expect(canManageUser('BACK_OFFICE', 'BACK_OFFICE')).toBe(false);
    expect(canManageUser('SUPER_ADMIN', 'BACK_OFFICE')).toBe(true);
    expect(canManageUser('SUPER_ADMIN', 'SUPER_ADMIN')).toBe(false);
    expect(canManageUser('CASHIER', 'CASHIER')).toBe(false);
    expect(canManageUser(null, 'CASHIER')).toBe(false);
  });
  it('I-13', () => {
    const users = [u('sa1', 'SUPER_ADMIN'), u('bo1', 'BACK_OFFICE')];
    expect(canDeactivateUser(users, 'bo1', 'bo1')).toBe(false);
    expect(canDeactivateUser(users, 'sa1', 'sa1')).toBe(false);
    expect(canDeactivateUser([...users, u('sa2', 'SUPER_ADMIN')], 'sa2', 'sa1')).toBe(true);
    expect(canDeactivateUser(users, 'bo1', 'sa1')).toBe(false); // Super Admin aktif terakhir
    expect(canDeactivateUser(users, 'sa1', 'bo1')).toBe(true);
  });
  it('akun nonaktif tidak bisa login', () => {
    expect(canLogin(u('a', 'CASHIER', false))).toBe(false); expect(canLogin(undefined)).toBe(false); expect(canLogin(u('a', 'CASHIER'))).toBe(true);
  });
});
