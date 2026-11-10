'use client';
import Link from 'next/link';
import { useApp, Gate } from '../app/AppProvider';
import { Header, Page } from '../components/Shell';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { approveChanges, cancelOrder } from '../domain/orders';
import { calcTotals } from '../domain/money';
import { isCustomerCancellable } from '../features/queue';
import { formatRupiah } from '../lib/format';
import { id as T } from '../lib/i18n/id';
import { StatusBadge } from './StatusBadge';

function Inner({ orderId }: { orderId: string }) {
  const { state, act, toast } = useApp();
  if (!state) return <Page><Skeleton h={240} /></Page>;
  const o = state.orders.find((x) => x.id === orderId);
  if (!o) return <><Header /><Page><EmptyState title="Pesanan tidak ditemukan" action={<Link href="/order" className="btn btn-primary">Kembali ke Menu</Link>} /></Page></>;
  const pc = o.proposedChanges;
  const removed = new Set(pc?.removedProductIds ?? []);
  const after = pc ? calcTotals(o.items.filter((i) => !removed.has(i.productId)), o.taxRate) : null;
  return (
    <>
      <Header />
      <Page>
        <div className="grid gap-4" style={{ maxWidth: 640 }}>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-display text-2xl m-0">{o.orderNumber}</h1><StatusBadge status={o.status} />
            </div>
            <p className="muted m-0 mt-1">{o.orderType === 'DINE_IN' ? `${T.orderType.DINE_IN} • Meja ${String(o.tableNumber).padStart(2, '0')}` : T.orderType.TAKE_AWAY}{o.customerName ? ` • ${o.customerName}` : ''}</p>
            <ul className="m-0 mt-3 p-0 num" style={{ listStyle: 'none' }}>
              {o.items.map((i) => (
                <li key={i.productId} className="flex justify-between py-1">
                  <span style={removed.has(i.productId) ? { textDecoration: 'line-through', color: 'var(--danger)' } : undefined}>{i.quantity}x {i.productName}</span>
                  <span>{formatRupiah(i.subtotal)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 num">
              <div className="flex justify-between"><span className="muted">Subtotal</span><span>{formatRupiah(o.subtotal)}</span></div>
              {o.taxAmount > 0 && <div className="flex justify-between"><span className="muted">PPN (11%)</span><span>{formatRupiah(o.taxAmount)}</span></div>}
              <div className="flex justify-between font-display font-bold text-lg"><span>Total</span><span>{formatRupiah(o.total)}</span></div>
            </div>
          </Card>

          {o.status === 'PENDING_REVIEW' && <Card><p className="m-0">Pesanan Anda sedang ditinjau kasir. Halaman ini akan diperbarui otomatis.</p></Card>}
          {o.status === 'AWAITING_CUSTOMER_APPROVAL' && pc && after && (
            <Card>
              <p className="font-bold m-0">Kasir mengusulkan perubahan</p>
              <p className="m-0 mt-1">Item dihapus dari pesanan (dicoret di atas).{pc.note ? ` Catatan: ${pc.note}` : ''}</p>
              <p className="m-0 mt-1 num">Total baru: <b>{formatRupiah(after.total)}</b></p>
              <div className="flex gap-2 mt-3">
                <Button onClick={() => { void act((s, ctx) => approveChanges(s, o.id, ctx)).then((n) => n && toast('Perubahan disetujui')); }}>{T.action.approveChange}</Button>
                <Button variant="danger" onClick={() => { void act((s, ctx) => cancelOrder(s, o.id, ctx)); }}>{T.action.cancelOrder}</Button>
              </div>
            </Card>
          )}
          {o.status === 'PENDING_REVIEW' && isCustomerCancellable(o) && <Button variant="outline" onClick={() => { void act((s, ctx) => cancelOrder(s, o.id, ctx)); }}>{T.action.cancelOrder}</Button>}
          {o.status === 'CONFIRMED' && <Card><Badge tone="success">Terkonfirmasi</Badge><p className="m-0 mt-2">Silakan lakukan pembayaran langsung kepada kasir.</p></Card>}
          {o.status === 'REJECTED' && <Card><p className="m-0"><b>Pesanan ditolak.</b> Alasan: {o.rejectionReason}</p></Card>}
          {o.status === 'CANCELLED' && <Card><p className="m-0">Pesanan dibatalkan.</p></Card>}
          {o.status === 'COMPLETED' && <Card><p className="m-0">Pembayaran diterima. Terima kasih!</p></Card>}
          <Link href="/order" className="btn btn-outline">Pesan Lagi</Link>
        </div>
      </Page>
    </>
  );
}
export function CustomerStatus({ orderId }: { orderId: string }) { return <Gate><Inner orderId={orderId} /></Gate>; }
