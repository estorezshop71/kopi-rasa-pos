'use client';
import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { useApp, Gate } from '../app/AppProvider';
import { CatalogView } from '../components/Catalog';
import { CartPanel } from '../components/CartPanel';
import { Header, Page } from '../components/Shell';
import { Skeleton } from '../components/ui';
import { cartCount, cartLines, cartTotals } from '../features/cart';
import { useCart } from '../features/useCart';
import { formatRupiah } from '../lib/format';

function Inner() {
  const { state, toast } = useApp(); const cart = useCart('customer');
  if (!state || !cart.ready) return <Page><Skeleton h={300} /></Page>;
  const totals = cartTotals(cart.lines, state.products, state.settings.taxEnabled);
  const count = cartCount(cart.lines);
  return (
    <>
      <Header />
      <Page>
        <div className="pos-grid">
          <CatalogView products={state.products} categories={state.categories} onAdd={(p) => { cart.add(p.id); toast(`${p.name} ditambahkan`); }} />
          <aside className="hidden lg:block" aria-label="Keranjang">
            <CartPanel lines={cartLines(cart.lines, state.products)} totals={totals} taxEnabled={state.settings.taxEnabled} onQty={cart.setQty} onRemove={cart.remove}>
              <Link href="/order/review" className="btn btn-primary btn-block">Tinjau Pesanan</Link>
            </CartPanel>
          </aside>
        </div>
        <p className="muted text-sm mt-4">Pembayaran dilakukan langsung kepada kasir. <Link href="/login">Masuk staf</Link></p>
      </Page>
      {count > 0 && (
        <Link href="/order/review" className="lg:hidden no-print card flex items-center justify-between" style={{ position: 'fixed', left: 12, right: 12, bottom: 12, textDecoration: 'none', color: 'var(--text)', zIndex: 30 }}>
          <span className="flex items-center gap-2"><ShoppingCart size={22} aria-hidden="true" /> <b>{count} Item Pesanan</b></span>
          <span className="font-display font-bold num" style={{ color: 'var(--primary-accent)' }}>{formatRupiah(totals.total)}</span>
        </Link>
      )}
    </>
  );
}
export function CustomerOrder() { return <Gate><Inner /></Gate>; }
