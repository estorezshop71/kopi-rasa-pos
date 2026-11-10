import type { Category, Product } from '../domain/types';

/** Produk habis/nonaktif TETAP tampil (berlabel), dan hanya kategori aktif yang jadi chip (PRD §6.1). */
export function filterProducts(products: Product[], categories: Category[], f: { categoryId?: string | null; query?: string }): Product[] {
  const q = (f.query ?? '').trim().toLowerCase();
  const activeCats = new Set(categories.filter((c) => c.isActive).map((c) => c.id));
  return products.filter((p) => activeCats.has(p.categoryId) &&
    (!f.categoryId || p.categoryId === f.categoryId) && (!q || p.name.toLowerCase().includes(q)));
}
export function categoryChips(products: Product[], categories: Category[]) {
  const act = categories.filter((c) => c.isActive);
  const count = (id: string) => products.filter((p) => p.categoryId === id).length;
  return [{ id: null as string | null, name: 'Semua', count: act.reduce((s, c) => s + count(c.id), 0) },
    ...act.map((c) => ({ id: c.id as string | null, name: c.name, count: count(c.id) }))];
}
export type ProductLabel = 'AVAILABLE' | 'SOLD_OUT' | 'INACTIVE';
export const productLabel = (p: Product): ProductLabel => (!p.isActive ? 'INACTIVE' : p.availability === 'SOLD_OUT' ? 'SOLD_OUT' : 'AVAILABLE');
export const canOrder = (p: Product): boolean => productLabel(p) === 'AVAILABLE';
