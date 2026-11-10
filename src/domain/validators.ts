// Validasi input (Security.md §6). Mengembalikan kode error mesin; UI memetakan ke teks Indonesia.
import { isMoney } from './money';
import type { Category, Product, Role, User } from './types';

export type Result<T> = { ok: true; value: T } | { ok: false; errors: Record<string, string> };
const fail = (errors: Record<string, string>): Result<never> => ({ ok: false, errors });

function str(v: unknown): string { return typeof v === 'string' ? v.trim() : ''; }

/** Hanya '/images/...' lokal atau https:// pada host allowlist. Tolak javascript:, data:, http:, blob:, '..'. */
export function validateImageRef(v: unknown, allowedHosts: readonly string[] = []): Result<string> {
  const s = str(v);
  if (!s) return fail({ image: 'REQUIRED' });
  if (s.length > 300) return fail({ image: 'TOO_LONG' });
  if (s.startsWith('/images/')) {
    if (s.includes('..') || s.includes('\\') || s.includes('//')) return fail({ image: 'INVALID' });
    return { ok: true, value: s };
  }
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || u.username || u.password) return fail({ image: 'INVALID' });
    if (!allowedHosts.includes(u.hostname)) return fail({ image: 'HOST_NOT_ALLOWED' });
    return { ok: true, value: u.toString() };
  } catch { return fail({ image: 'INVALID' }); }
}

export interface ProductInput { name: string; price: number; categoryId: string; image: string }
export function validateProductInput(
  input: { name?: unknown; price?: unknown; categoryId?: unknown; image?: unknown },
  ctx: { categories: Category[]; allowedImageHosts?: readonly string[] },
): Result<ProductInput> {
  const errors: Record<string, string> = {};
  const name = str(input.name);
  if (!name) errors.name = 'REQUIRED'; else if (name.length > 80) errors.name = 'TOO_LONG';
  const price = input.price;
  if (typeof price !== 'number' || !Number.isFinite(price)) errors.price = 'INVALID';
  else if (price < 0) errors.price = 'NEGATIVE';
  else if (!isMoney(price)) errors.price = 'NOT_INTEGER';
  const categoryId = str(input.categoryId);
  const cat = ctx.categories.find((c) => c.id === categoryId);
  if (!cat) errors.categoryId = 'REQUIRED'; else if (!cat.isActive) errors.categoryId = 'INACTIVE';
  const img = validateImageRef(input.image, ctx.allowedImageHosts);
  if (!img.ok) Object.assign(errors, img.errors);
  if (Object.keys(errors).length) return fail(errors);
  return { ok: true, value: { name, price: price as number, categoryId, image: (img as { value: string }).value } };
}

export function validateCategoryInput(name: unknown, existing: Category[], selfId?: string): Result<{ name: string }> {
  const n = str(name);
  if (!n) return fail({ name: 'REQUIRED' });
  if (n.length > 40) return fail({ name: 'TOO_LONG' });
  if (existing.some((c) => c.isActive && c.id !== selfId && c.name.toLowerCase() === n.toLowerCase()))
    return fail({ name: 'DUPLICATE' });
  return { ok: true, value: { name: n } };
}

/** I-12: kategori yang masih dipakai produk aktif tidak boleh dinonaktifkan. */
export function canDeactivateCategory(categoryId: string, products: Product[]): boolean {
  return !products.some((p) => p.isActive && p.categoryId === categoryId);
}

export function validateBusinessName(name: unknown): Result<string> {
  const n = str(name);
  if (!n) return fail({ businessName: 'REQUIRED' });
  if (n.length > 60) return fail({ businessName: 'TOO_LONG' });
  return { ok: true, value: n };
}

export interface UserInput { username: string; displayName: string; demoPassword: string; role: Role }
export function validateUserInput(
  input: { username?: unknown; displayName?: unknown; demoPassword?: unknown; role?: unknown },
  existing: User[], selfId?: string,
): Result<UserInput> {
  const errors: Record<string, string> = {};
  const username = str(input.username).toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) errors.username = 'INVALID';
  else if (existing.some((u) => u.id !== selfId && u.username.toLowerCase() === username)) errors.username = 'DUPLICATE';
  const displayName = str(input.displayName);
  if (!displayName) errors.displayName = 'REQUIRED'; else if (displayName.length > 40) errors.displayName = 'TOO_LONG';
  const pw = typeof input.demoPassword === 'string' ? input.demoPassword : '';
  if (pw.length < 6 || pw.length > 40) errors.demoPassword = 'INVALID';
  const role = input.role;
  if (role !== 'CASHIER' && role !== 'BACK_OFFICE') errors.role = 'INVALID'; // SUPER_ADMIN hanya dari seed
  if (Object.keys(errors).length) return fail(errors);
  return { ok: true, value: { username, displayName, demoPassword: pw, role: role as Role } };
}
