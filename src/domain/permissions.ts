// Matriks akses (Schema.md §11). Penegakan di klien hanya DEMO (Security.md §1).
import type { Role, User } from './types';

export type AccessRole = Role | null; // null = Customer (tanpa login)

const PREFIX_ROLES: ReadonlyArray<[string, ReadonlyArray<AccessRole>]> = [
  ['/order', [null, 'CASHIER', 'BACK_OFFICE', 'SUPER_ADMIN']], // halaman customer publik
  ['/login', [null, 'CASHIER', 'BACK_OFFICE', 'SUPER_ADMIN']],
  ['/cashier', ['CASHIER']],
  ['/backoffice', ['BACK_OFFICE']],
  ['/super-admin', ['SUPER_ADMIN']],
];

function matches(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(prefix + '/');
}

/** Rute tak dikenal → ditolak (default deny). */
export function canAccessRoute(role: AccessRole, pathname: string): boolean {
  const path = pathname.split(/[?#]/)[0] ?? '';
  const hit = PREFIX_ROLES.find(([p]) => matches(path, p));
  return hit ? hit[1].includes(role) : false;
}

export function defaultRouteFor(role: AccessRole): string {
  switch (role) {
    case 'CASHIER': return '/cashier/pos';
    case 'BACK_OFFICE': return '/backoffice/dashboard';
    case 'SUPER_ADMIN': return '/super-admin/users';
    default: return '/order';
  }
}

/** Back Office mengelola akun Kasir; Super Admin mengelola akun Back Office; Super Admin tak dibuat via UI. */
export function canManageUser(actorRole: AccessRole, targetRole: Role): boolean {
  if (actorRole === 'BACK_OFFICE') return targetRole === 'CASHIER';
  if (actorRole === 'SUPER_ADMIN') return targetRole === 'BACK_OFFICE';
  return false;
}

/** I-13: tidak boleh menonaktifkan diri sendiri; minimal satu Super Admin aktif. */
export function canDeactivateUser(users: User[], actorId: string, targetId: string): boolean {
  if (actorId === targetId) return false;
  const target = users.find((u) => u.id === targetId);
  if (!target) return false;
  if (target.role === 'SUPER_ADMIN' && target.isActive) {
    return users.filter((u) => u.role === 'SUPER_ADMIN' && u.isActive && u.id !== targetId).length >= 1;
  }
  return true;
}

/** Login ditolak untuk akun nonaktif atau tak ada. */
export function canLogin(user: User | undefined): boolean {
  return !!user && user.isActive;
}
