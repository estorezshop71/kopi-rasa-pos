// Logika keranjang murni (Schema.md §4.3). Keranjang BUKAN pesanan: tidak ada snapshot harga.
import { calcTotals } from '../domain/money';
import { MAX_QTY, type CartLine } from '../domain/orders';
import type { Product } from '../domain/types';

export type Cart = CartLine[];

export function addItem(cart: Cart, productId: string): Cart {
  const cur = cart.find((l) => l.productId === productId);
  if (!cur) return [...cart, { productId, quantity: 1 }];
  return cart.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + 1) } : l));
}
/** qty ≤ 0 menghapus baris. */
export function setQuantity(cart: Cart, productId: string, quantity: number): Cart {
  if (!Number.isInteger(quantity) || quantity <= 0) return cart.filter((l) => l.productId !== productId);
  return cart.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l));
}
export const removeItem = (cart: Cart, productId: string): Cart => cart.filter((l) => l.productId !== productId);

/** Validasi ulang terhadap produk terkini: buang item hilang/nonaktif/habis dan laporkan. */
export function reconcile(cart: Cart, products: Product[]): { cart: Cart; removed: string[] } {
  const keep: Cart = []; const removed: string[] = [];
  for (const l of cart) {
    const p = products.find((x) => x.id === l.productId);
    if (p && p.isActive && p.availability === 'AVAILABLE') keep.push(l); else removed.push(p?.name ?? l.productId);
  }
  return { cart: keep, removed };
}
export function cartLines(cart: Cart, products: Product[]) {
  return cart.flatMap((l) => {
    const p = products.find((x) => x.id === l.productId);
    return p ? [{ product: p, quantity: l.quantity, subtotal: p.price * l.quantity }] : [];
  });
}
export function cartTotals(cart: Cart, products: Product[], taxEnabled: boolean) {
  const items = cartLines(cart, products).map((l) => ({ unitPrice: l.product.price, quantity: l.quantity }));
  return calcTotals(items, taxEnabled ? 0.11 : 0);
}
export const cartCount = (cart: Cart): number => cart.reduce((s, l) => s + l.quantity, 0);

/** Parse keranjang dari storage; bentuk salah → keranjang kosong. */
export function parseCart(x: unknown): Cart {
  if (!Array.isArray(x)) return [];
  return x.flatMap((l) => (l && typeof l.productId === 'string' && Number.isInteger(l.quantity) && l.quantity >= 1 && l.quantity <= MAX_QTY ? [{ productId: l.productId, quantity: l.quantity }] : []));
}
