import type { Actor, Ctx, World } from '../types';

export const NOW = '2026-11-09T07:45:00.000Z'; // 14:45 WIB
let n = 0;
export const ctx = (now = NOW): Ctx => ({ now, newId: () => `id-${++n}` });
export const cashier: Actor = { userId: 'u-kasir', role: 'CASHIER' };
export const backoffice: Actor = { userId: 'u-bo', role: 'BACK_OFFICE' };

const p = (id: string, name: string, price: number, extra: Partial<World['products'][number]> = {}) => ({
  id, name, price, categoryId: 'cat-coffee', image: '/images/products/x.svg',
  availability: 'AVAILABLE' as const, isActive: true, createdAt: NOW, updatedAt: NOW, ...extra,
});

export function makeWorld(over: Partial<World> = {}): World {
  return {
    products: [
      p('caramel', 'Caramel Macchiato', 38000), p('croissant', 'Almond Croissant', 32000),
      p('espresso', 'Espresso Shot', 15000), p('coldbrew', 'Cold Brew Reserve', 35000, { availability: 'SOLD_OUT' }),
      p('old', 'Menu Lama', 10000, { isActive: false }),
    ],
    tables: [1, 2, 3].map((i) => ({ id: `t${i}`, number: i, status: 'AVAILABLE' as const, currentOrderId: null })),
    orders: [], transactions: [], orderCounter: 0,
    settings: { businessName: 'Kopi & Rasa', taxEnabled: true, taxRate: 0.11, updatedAt: NOW },
    ...over,
  };
}
export const goldenLines = [
  { productId: 'caramel', quantity: 1 }, { productId: 'croissant', quantity: 1 }, { productId: 'espresso', quantity: 1 },
];
