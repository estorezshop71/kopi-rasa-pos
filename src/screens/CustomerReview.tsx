'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useApp, Gate } from '../app/AppProvider';
import { CartPanel } from '../components/CartPanel';
import { Header, Page } from '../components/Shell';
import { TableMap } from '../components/TableMap';
import { Button, EmptyState, Field, Segmented, Skeleton } from '../components/ui';
import { cartLines, cartTotals } from '../features/cart';
import { useCart } from '../features/useCart';
import { submitCustomerOrder } from '../domain/orders';
import { id as T } from '../lib/i18n/id';

function Inner() {
  const { state, act, toast } = useApp(); const cart = useCart('customer'); const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (!state || !cart.ready) return <Page><Skeleton h={300} /></Page>;
  const { orderType, tableId, customerName } = cart.meta;
  const totals = cartTotals(cart.lines, state.products, state.settings.taxEnabled);
  const submit = async () => {
    if (cart.lines.length === 0) return toast(T.validation.cartEmpty, 'error');
    if (orderType === 'DINE_IN' && !tableId) return toast(T.validation.tableRequired, 'error');
    setBusy(true);
    const next = await act((s, ctx) => submitCustomerOrder(s, { lines: cart.lines, orderType, tableId, customerName }, ctx));
    setBusy(false);
    if (!next) return;
    const created = next.orders[next.orders.length - 1];
    cart.clear();
    if (created) router.push(`/order/status?orderId=${created.id}`);
  };
  return (
    <>
      <Header />
      <Page>
        <h1 className="font-display text-2xl">Tinjau Pesanan</h1>
        {cart.lines.length === 0
          ? <EmptyState title={T.validation.cartEmpty} action={<Link href="/order" className="btn btn-primary">Kembali ke Menu</Link>} />
          : (
            <div className="grid gap-4" style={{ maxWidth: 640 }}>
              <CartPanel lines={cartLines(cart.lines, state.products)} totals={totals} taxEnabled={state.settings.taxEnabled} onQty={cart.setQty} onRemove={cart.remove} />
              <div className="card">
                <Segmented label="Jenis pesanan" value={orderType} onChange={(v) => cart.setMeta({ orderType: v, tableId: v === 'TAKE_AWAY' ? null : tableId })}
                  options={[{ value: 'DINE_IN', label: T.orderType.DINE_IN }, { value: 'TAKE_AWAY', label: T.orderType.TAKE_AWAY }]} />
                {orderType === 'DINE_IN' && (<div className="mt-3"><p className="font-bold">Pilih Meja</p>
                  <TableMap tables={state.tables} selectedId={tableId} onSelect={(t) => cart.setMeta({ tableId: t.id })} /></div>)}
                <div className="mt-3">
                  <Field id="cname" label="Nama (opsional)">{(a) => <input {...a} className="input" maxLength={40} value={customerName} onChange={(e) => cart.setMeta({ customerName: e.target.value })} />}</Field>
                </div>
              </div>
              <Button block onClick={submit} disabled={busy}>{busy ? 'Mengirim…' : T.action.submitOrder}</Button>
              <p className="muted text-sm">Pembayaran dilakukan langsung kepada kasir setelah pesanan dikonfirmasi.</p>
            </div>
          )}
      </Page>
    </>
  );
}
export function CustomerReview() { return <Gate><Inner /></Gate>; }
