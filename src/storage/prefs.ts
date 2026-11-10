// Sesi, tema, dan keranjang (non-domain). Tetap lewat adapter ini; validasi saat baca (Security.md §3, §7).
import { NS, type KV } from './storage-adapter';
import { parseCart, type Cart } from '../features/cart';
import type { Session } from '../domain/auth';

const K = { session: NS + 'session', theme: NS + 'theme', cart: (scope: string) => NS + 'cart:' + scope } as const;
export type Theme = 'light' | 'dark';
export interface CartMeta { orderType: 'DINE_IN' | 'TAKE_AWAY'; tableId: string | null; customerName: string }
export interface StoredCart { lines: Cart; meta: CartMeta }
export const EMPTY_META: CartMeta = { orderType: 'DINE_IN', tableId: null, customerName: '' };

function read(kv: KV, key: string): unknown { try { const r = kv.getItem(key); return r === null ? null : JSON.parse(r); } catch { return null; } }
function write(kv: KV, key: string, v: unknown): boolean { try { kv.setItem(key, JSON.stringify(v)); return true; } catch { return false; } }

export function readSession(kv: KV): Session | null {
  const x = read(kv, K.session) as Partial<Session> | null;
  return x && typeof x.userId === 'string' && (x.role === 'CASHIER' || x.role === 'BACK_OFFICE' || x.role === 'SUPER_ADMIN') &&
    typeof x.loginAt === 'string' && typeof x.expiresAt === 'string' ? (x as Session) : null;
}
export const writeSession = (kv: KV, s: Session): boolean => write(kv, K.session, s);
export function clearSession(kv: KV): void { try { kv.removeItem(K.session); } catch { /* abaikan */ } }

export function readTheme(kv: KV, userKey: string): Theme | null {
  const x = read(kv, K.theme) as Record<string, unknown> | null;
  const v = x?.[userKey];
  return v === 'light' || v === 'dark' ? v : null;
}
export function writeTheme(kv: KV, userKey: string, t: Theme): boolean {
  const x = read(kv, K.theme);
  const base: Record<string, unknown> = x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {};
  return write(kv, K.theme, { ...base, [userKey]: t });
}

export function readCart(kv: KV, scope: string): StoredCart {
  const x = read(kv, K.cart(scope)) as { lines?: unknown; meta?: Partial<CartMeta> } | null;
  const m = x?.meta ?? {};
  return {
    lines: parseCart(x?.lines),
    meta: {
      orderType: m.orderType === 'TAKE_AWAY' ? 'TAKE_AWAY' : 'DINE_IN',
      tableId: typeof m.tableId === 'string' ? m.tableId : null,
      customerName: typeof m.customerName === 'string' ? m.customerName.slice(0, 40) : '',
    },
  };
}
export const writeCart = (kv: KV, scope: string, c: StoredCart): boolean => write(kv, K.cart(scope), c);
export function clearCart(kv: KV, scope: string): void { try { kv.removeItem(K.cart(scope)); } catch { /* abaikan */ } }
