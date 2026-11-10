'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../app/AppProvider';
import { addItem, removeItem, reconcile, setQuantity } from './cart';
import { EMPTY_META, clearCart, readCart, writeCart, type CartMeta, type StoredCart } from '../storage/prefs';

/** Keranjang persisten per lingkup ('customer' | 'cashier'); divalidasi ulang terhadap produk terkini. */
export function useCart(scope: 'customer' | 'cashier') {
  const { kv, state, toast } = useApp();
  // Gate hanya merender anak setelah storage siap → kv sudah ada pada render pertama (tanpa kilatan skeleton).
  const [stored, setStored] = useState<StoredCart>(() => (kv ? readCart(kv, scope) : { lines: [], meta: EMPTY_META }));
  const [ready, setReady] = useState(!!kv);
  const ref = useRef(stored); ref.current = stored;

  useEffect(() => { if (kv && !ready) { setStored(readCart(kv, scope)); setReady(true); } }, [kv, scope, ready]);

  const persist = useCallback((next: StoredCart) => { setStored(next); if (kv) writeCart(kv, scope, next); }, [kv, scope]);

  useEffect(() => {
    if (!ready || !state) return;
    const r = reconcile(ref.current.lines, state.products);
    if (r.removed.length > 0) { persist({ ...ref.current, lines: r.cart }); toast(`Dihapus dari keranjang karena tidak tersedia: ${r.removed.join(', ')}`, 'error'); }
  }, [ready, state?.products]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    ready, lines: stored.lines, meta: stored.meta,
    add: (productId: string) => persist({ ...ref.current, lines: addItem(ref.current.lines, productId) }),
    setQty: (productId: string, q: number) => persist({ ...ref.current, lines: setQuantity(ref.current.lines, productId, q) }),
    remove: (productId: string) => persist({ ...ref.current, lines: removeItem(ref.current.lines, productId) }),
    setMeta: (patch: Partial<CartMeta>) => persist({ ...ref.current, meta: { ...ref.current.meta, ...patch } }),
    clear: () => { setStored({ lines: [], meta: EMPTY_META }); if (kv) clearCart(kv, scope); },
  };
}
