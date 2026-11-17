'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ShoppingCart, Armchair, QrCode } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { CatalogView } from '../components/Catalog';
import { CartPanel } from '../components/CartPanel';
import { TableMap } from '../components/TableMap';
import { TableQrModal } from '../components/TableQrModal';
import { Button, Field, Modal, Segmented, Skeleton } from '../components/ui';
import { cartCount, cartLines, cartTotals } from '../features/cart';
import { useCart } from '../features/useCart';
import { createWalkInOrder } from '../domain/orders';
import { formatRupiah } from '../lib/format';
import { id as T } from '../lib/i18n/id';

export function CashierPos() {
  const { state, act, toast } = useApp(); const cart = useCart('cashier'); const router = useRouter();
  const [tableOpen, setTableOpen] = useState(false); const [cartOpen, setCartOpen] = useState(false); const [busy, setBusy] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  if (!state || !cart.ready) return <div className="main-pad"><Skeleton h={300} /></div>;
  const { orderType, tableId, customerName } = cart.meta;
  const table = state.tables.find((t) => t.id === tableId);
  const totals = cartTotals(cart.lines, state.products, state.settings.taxEnabled);
  const count = cartCount(cart.lines);

  const create = async (goPay: boolean) => {
    if (cart.lines.length === 0) return toast(T.validation.cartEmpty, 'error');
    if (orderType === 'DINE_IN' && !tableId) { setTableOpen(true); return toast(T.validation.tableRequired, 'error'); }
    setBusy(true);
    const next = await act((s, ctx, actor) => createWalkInOrder(s, { lines: cart.lines, orderType, tableId, customerName }, ctx, actor));
    setBusy(false);
    if (!next) return;
    const created = next.orders[next.orders.length - 1];
    cart.clear(); setCartOpen(false);
    if (created) router.push(goPay ? `/cashier/payment?orderId=${created.id}` : '/cashier/orders');
  };

  const panel = (
    <CartPanel lines={cartLines(cart.lines, state.products)} totals={totals} taxEnabled={state.settings.taxEnabled} onQty={cart.setQty} onRemove={cart.remove}>
      <Field id="cname" label="Nama pelanggan (opsional)">{(a) => <input {...a} className="input" maxLength={40} value={customerName} onChange={(e) => cart.setMeta({ customerName: e.target.value })} />}</Field>
      <Button block disabled={busy} onClick={() => void create(true)}>Buat Pesanan &amp; Bayar</Button>
      <Button block variant="outline" disabled={busy} onClick={() => void create(false)}>Simpan ke Antrean</Button>
    </CartPanel>
  );
  return (
    <div className="main-pad">
      <div className="flex gap-2 mb-3 items-center" style={{ flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <Segmented label="Jenis pesanan" value={orderType} onChange={(v) => cart.setMeta({ orderType: v, tableId: v === 'TAKE_AWAY' ? null : tableId })}
            options={[{ value: 'DINE_IN', label: T.orderType.DINE_IN }, { value: 'TAKE_AWAY', label: T.orderType.TAKE_AWAY }]} />
        </div>
        {orderType === 'DINE_IN' && <button type="button" className="chip" onClick={() => setTableOpen(true)}><Armchair size={18} aria-hidden="true" /> {table ? `Meja ${String(table.number).padStart(2, '0')}` : 'Pilih Meja'}</button>}
        <button type="button" className="chip" onClick={() => setQrOpen(true)}><QrCode size={18} aria-hidden="true" /> QR Meja</button>
      </div>
      <div className="pos-grid">
        <CatalogView products={state.products} categories={state.categories} onAdd={(p) => cart.add(p.id)} />
        <aside className="hidden lg:block" aria-label="Keranjang">{panel}</aside>
      </div>
      {count > 0 && (
        <button type="button" className="lg:hidden no-print card flex items-center justify-between" onClick={() => setCartOpen(true)}
          style={{ position: 'fixed', left: 12, right: 12, bottom: 68, zIndex: 30, textAlign: 'left', cursor: 'pointer', color: 'var(--text)' }} aria-label="Buka rincian pesanan">
          <span className="flex items-center gap-2"><ShoppingCart size={22} aria-hidden="true" /> <b>{count} Item Pesanan • {orderType === 'DINE_IN' ? T.orderType.DINE_IN : T.orderType.TAKE_AWAY}</b></span>
          <span className="font-display font-bold num" style={{ color: 'var(--primary-accent)' }}>{formatRupiah(totals.total)}</span>
        </button>
      )}
      {cartOpen && <Modal title="Rincian Pesanan" onClose={() => setCartOpen(false)} busy={busy}>{panel}</Modal>}
      {tableOpen && (
        <Modal title="Pilih Meja" onClose={() => setTableOpen(false)}>
          <TableMap tables={state.tables} selectedId={tableId} onSelect={(t) => { cart.setMeta({ tableId: t.id }); setTableOpen(false); }} />
        </Modal>
      )}
      {qrOpen && <TableQrModal tables={state.tables} initialTableId={tableId || null} onClose={() => setQrOpen(false)} />}
    </div>
  );
}
