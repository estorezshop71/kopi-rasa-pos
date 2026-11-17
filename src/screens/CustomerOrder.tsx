'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import { ShoppingCart, Armchair, QrCode } from 'lucide-react';
import { useApp, Gate } from '../app/AppProvider';
import { CatalogView } from '../components/Catalog';
import { CartPanel } from '../components/CartPanel';
import { Header, Page } from '../components/Shell';
import { Skeleton } from '../components/ui';
import { TableQrModal } from '../components/TableQrModal';
import { generateQrSvg } from '../lib/qrcode';
import { cartCount, cartLines, cartTotals } from '../features/cart';
import { useCart } from '../features/useCart';
import { formatRupiah } from '../lib/format';

function Inner() {
  const { state, toast } = useApp(); const cart = useCart('customer');
  const searchParams = useSearchParams();
  const tableParam = searchParams.get('table') || searchParams.get('tableId');
  const [qrOpen, setQrOpen] = useState(false);
  const [tableSvg, setTableSvg] = useState<string>('');

  useEffect(() => {
    if (!state || !tableParam) return;
    const found = state.tables.find(
      (t) =>
        t.id === tableParam ||
        t.number === Number(tableParam) ||
        String(t.number).padStart(2, '0') === tableParam.padStart(2, '0')
    );
    if (found && (cart.meta.tableId !== found.id || cart.meta.orderType !== 'DINE_IN')) {
      cart.setMeta({ orderType: 'DINE_IN', tableId: found.id });
      toast(`Meja ${String(found.number).padStart(2, '0')} terpasang otomatis dari scan QR`);
    }
  }, [state, tableParam, cart, toast]);

  const assignedTable = state && cart.meta.orderType === 'DINE_IN' ? state.tables.find((t) => t.id === cart.meta.tableId) : null;

  useEffect(() => {
    if (!assignedTable) {
      setTableSvg('');
      return;
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pos.tecnofocus.web.id';
    const url = `${origin}/order?table=${assignedTable.number}`;
    let active = true;
    void generateQrSvg(url, { width: 90, margin: 1 }).then((svg) => {
      if (active) setTableSvg(svg);
    });
    return () => {
      active = false;
    };
  }, [assignedTable]);

  if (!state || !cart.ready) return <Page><Skeleton h={300} /></Page>;
  const totals = cartTotals(cart.lines, state.products, state.settings.taxEnabled);
  const count = cartCount(cart.lines);

  return (
    <>
      <Header />
      <Page>
        {assignedTable ? (
          <div
            className="card mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-4"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--primary-accent)',
              borderWidth: 1,
            }}
          >
            <div className="flex items-center gap-3">
              {tableSvg ? (
                <button
                  type="button"
                  onClick={() => setQrOpen(true)}
                  title="Klik untuk perbesar QR Code Meja"
                  className="p-1 rounded-lg border border-border cursor-pointer transition-transform hover:scale-105"
                  style={{
                    backgroundColor: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{ width: 68, height: 68, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    dangerouslySetInnerHTML={{ __html: tableSvg }}
                  />
                </button>
              ) : (
                <span
                  className="chip"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    padding: 0,
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Armchair size={22} style={{ color: 'var(--primary-accent)' }} />
                </span>
              )}
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold m-0 text-base" style={{ color: 'var(--text)' }}>
                    Dine In — Meja {String(assignedTable.number).padStart(2, '0')}
                  </p>
                  <span
                    className="badge"
                    style={{ backgroundColor: 'var(--primary-accent)', color: '#fff' }}
                  >
                    Meja {String(assignedTable.number).padStart(2, '0')}
                  </span>
                </div>
                <p className="muted text-xs m-0 mt-0.5">
                  Scan QR ini untuk memesan bersama di meja yang sama
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                className="chip text-xs sm:text-sm font-semibold flex items-center gap-1.5"
                onClick={() => setQrOpen(true)}
              >
                <QrCode size={16} aria-hidden="true" />
                <span>Lihat QR Meja</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-4 flex items-center justify-between gap-2">
            <button
              type="button"
              className="chip flex items-center gap-2 text-sm"
              onClick={() => setQrOpen(true)}
            >
              <QrCode size={18} aria-hidden="true" />
              <span>Tampilkan QR Meja &amp; Menu</span>
            </button>
          </div>
        )}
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
      {qrOpen && (
        <TableQrModal
          tables={state.tables}
          initialTableId={assignedTable?.id ?? null}
          onClose={() => setQrOpen(false)}
          onSelectTable={(t) => {
            cart.setMeta({ orderType: 'DINE_IN', tableId: t.id });
            toast(`Meja ${String(t.number).padStart(2, '0')} berhasil dipasang`);
          }}
        />
      )}
      {count > 0 && (
        <Link href="/order/review" className="lg:hidden no-print card flex items-center justify-between" style={{ position: 'fixed', left: 12, right: 12, bottom: 12, textDecoration: 'none', color: 'var(--text)', zIndex: 30 }}>
          <span className="flex items-center gap-2"><ShoppingCart size={22} aria-hidden="true" /> <b>{count} Item Pesanan</b></span>
          <span className="font-display font-bold num" style={{ color: 'var(--primary-accent)' }}>{formatRupiah(totals.total)}</span>
        </Link>
      )}
    </>
  );
}

export function CustomerOrder() {
  return (
    <Gate>
      <Suspense fallback={<Page><Skeleton h={300} /></Page>}>
        <Inner />
      </Suspense>
    </Gate>
  );
}
