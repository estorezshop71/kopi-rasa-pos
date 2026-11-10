// Aturan administrasi: produk, kategori, pengguna, pengaturan (PRD §6.8–§6.12). Semua murni; melempar DomainError.
import { DomainError } from './errors';
import { canDeactivateUser, canManageUser } from './permissions';
import {
  canDeactivateCategory, validateBusinessName, validateCategoryInput, validateProductInput, validateUserInput,
} from './validators';
import type { Actor, Category, Ctx, Role, User, World } from './types';

export type AdminState = World & { categories: Category[]; users: User[] };
type Input = Record<string, unknown>;

function need(actor: Actor | undefined, roles: Role[]): Actor {
  if (!actor || !roles.includes(actor.role)) throw new DomainError('FORBIDDEN', 'ROLE_NOT_ALLOWED');
  return actor;
}
const bad = (errors: Record<string, string>) => new DomainError('VALIDATION', 'FIELDS_INVALID', { errors });

// ---------- produk (Back Office) ----------
export function createProduct(s: AdminState, input: Input, ctx: Ctx, actor: Actor | undefined, hosts: readonly string[] = []): AdminState {
  need(actor, ['BACK_OFFICE']);
  const v = validateProductInput(input, { categories: s.categories, allowedImageHosts: hosts });
  if (!v.ok) throw bad(v.errors);
  return { ...s, products: [...s.products, { id: ctx.newId(), ...v.value, availability: 'AVAILABLE', isActive: true, createdAt: ctx.now, updatedAt: ctx.now }] };
}
export function updateProduct(s: AdminState, id: string, input: Input, ctx: Ctx, actor: Actor | undefined, hosts: readonly string[] = []): AdminState {
  need(actor, ['BACK_OFFICE']);
  if (!s.products.some((p) => p.id === id)) throw new DomainError('NOT_FOUND', 'PRODUCT_NOT_FOUND');
  const v = validateProductInput(input, { categories: s.categories, allowedImageHosts: hosts });
  if (!v.ok) throw bad(v.errors);
  return { ...s, products: s.products.map((p) => (p.id === id ? { ...p, ...v.value, updatedAt: ctx.now } : p)) };
}
export function setProductActive(s: AdminState, id: string, isActive: boolean, ctx: Ctx, actor: Actor | undefined): AdminState {
  need(actor, ['BACK_OFFICE']);
  if (!s.products.some((p) => p.id === id)) throw new DomainError('NOT_FOUND', 'PRODUCT_NOT_FOUND');
  return { ...s, products: s.products.map((p) => (p.id === id ? { ...p, isActive, updatedAt: ctx.now } : p)) };
}

// ---------- kategori (Back Office) ----------
export function createCategory(s: AdminState, name: unknown, ctx: Ctx, actor: Actor | undefined): AdminState {
  need(actor, ['BACK_OFFICE']);
  const v = validateCategoryInput(name, s.categories);
  if (!v.ok) throw bad(v.errors);
  return { ...s, categories: [...s.categories, { id: ctx.newId(), name: v.value.name, isActive: true, createdAt: ctx.now, updatedAt: ctx.now }] };
}
export function renameCategory(s: AdminState, id: string, name: unknown, ctx: Ctx, actor: Actor | undefined): AdminState {
  need(actor, ['BACK_OFFICE']);
  if (!s.categories.some((c) => c.id === id)) throw new DomainError('NOT_FOUND', 'CATEGORY_NOT_FOUND');
  const v = validateCategoryInput(name, s.categories, id);
  if (!v.ok) throw bad(v.errors);
  return { ...s, categories: s.categories.map((c) => (c.id === id ? { ...c, name: v.value.name, updatedAt: ctx.now } : c)) };
}
export function setCategoryActive(s: AdminState, id: string, isActive: boolean, ctx: Ctx, actor: Actor | undefined): AdminState {
  need(actor, ['BACK_OFFICE']);
  if (!s.categories.some((c) => c.id === id)) throw new DomainError('NOT_FOUND', 'CATEGORY_NOT_FOUND');
  if (!isActive && !canDeactivateCategory(id, s.products)) throw new DomainError('VALIDATION', 'CATEGORY_IN_USE'); // I-12
  return { ...s, categories: s.categories.map((c) => (c.id === id ? { ...c, isActive, updatedAt: ctx.now } : c)) };
}

// ---------- pengguna ----------
export function createUser(s: AdminState, input: Input, ctx: Ctx, actor: Actor | undefined): AdminState {
  const a = need(actor, ['BACK_OFFICE', 'SUPER_ADMIN']);
  const v = validateUserInput(input, s.users);
  if (!v.ok) throw bad(v.errors);
  if (!canManageUser(a.role, v.value.role)) throw new DomainError('FORBIDDEN', 'ROLE_NOT_ALLOWED');
  return { ...s, users: [...s.users, { id: ctx.newId(), ...v.value, isActive: true, createdAt: ctx.now, updatedAt: ctx.now }] };
}
/** Peran tidak dapat diubah lewat update. Password kosong = tidak diganti. */
export function updateUser(s: AdminState, id: string, input: Input, ctx: Ctx, actor: Actor | undefined): AdminState {
  const a = need(actor, ['BACK_OFFICE', 'SUPER_ADMIN']);
  const t = s.users.find((u) => u.id === id);
  if (!t) throw new DomainError('NOT_FOUND', 'USER_NOT_FOUND');
  if (!canManageUser(a.role, t.role)) throw new DomainError('FORBIDDEN', 'ROLE_NOT_ALLOWED');
  const pw = typeof input.demoPassword === 'string' && input.demoPassword !== '' ? input.demoPassword : t.demoPassword;
  const v = validateUserInput({ ...input, demoPassword: pw, role: t.role }, s.users, id);
  if (!v.ok) throw bad(v.errors);
  return { ...s, users: s.users.map((u) => (u.id === id ? { ...u, username: v.value.username, displayName: v.value.displayName, demoPassword: v.value.demoPassword, updatedAt: ctx.now } : u)) };
}
export function setUserActive(s: AdminState, id: string, isActive: boolean, ctx: Ctx, actor: Actor | undefined): AdminState {
  const a = need(actor, ['BACK_OFFICE', 'SUPER_ADMIN']);
  const t = s.users.find((u) => u.id === id);
  if (!t) throw new DomainError('NOT_FOUND', 'USER_NOT_FOUND');
  if (!canManageUser(a.role, t.role)) throw new DomainError('FORBIDDEN', 'ROLE_NOT_ALLOWED');
  if (!isActive && !canDeactivateUser(s.users, a.userId, id)) throw new DomainError('VALIDATION', 'CANNOT_DEACTIVATE_USER'); // I-13
  return { ...s, users: s.users.map((u) => (u.id === id ? { ...u, isActive, updatedAt: ctx.now } : u)) };
}

// ---------- pengaturan (Back Office) ----------
export function updateSettings(s: AdminState, input: { businessName?: unknown; taxEnabled?: unknown }, ctx: Ctx, actor: Actor | undefined): AdminState {
  need(actor, ['BACK_OFFICE']);
  const n = validateBusinessName(input.businessName ?? s.settings.businessName);
  if (!n.ok) throw bad(n.errors);
  if (typeof (input.taxEnabled ?? s.settings.taxEnabled) !== 'boolean') throw bad({ taxEnabled: 'INVALID' });
  return { ...s, settings: { ...s.settings, businessName: n.value, taxEnabled: (input.taxEnabled ?? s.settings.taxEnabled) as boolean, updatedAt: ctx.now } };
}
