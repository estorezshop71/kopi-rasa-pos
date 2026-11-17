'use client';
import Link from 'next/link';
import { useState } from 'react';
import { QrCode } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { TableMap } from '../components/TableMap';
import { TableQrModal } from '../components/TableQrModal';
import { Badge, Button, Card, EmptyState, Field, Modal, Skeleton } from '../components/ui';
import { confirmOrder, proposeRemoval, rejectOrder, releaseTable, withdrawProposal, cancelOrder } from '../domain/orders';
import type { Order } from '../domain/types';
import { queueGroups, sourceLabel } from '../features/queue';
import { formatRupiah } from '../lib/format';
import { id as T } from '../lib/i18n/id';
import { StatusBadge } from './StatusBadge';

type Dlg = { kind: 'reject' | 'propose'; order: Order } | null;

export function CashierOrders() {
  const { state, act, toast } = useApp();
  const [dlg, setDlg] = useState<Dlg>(null); const [reason, setReason] = useState(''); const [picked, setPicked] = useState<string[]>([]); const [err, setErr] = useState('');
  const [qrOpen, setQrOpen] = useState(false);
  if (!state) return <div className="main-pad"><Skeleton h={240} /></div>;
  const groups = queueGroups(state.orders);
  const total = groups.reduce((s, g) => s + g.orders.length, 0);
  const close = () => { setDlg(null); setReason(''); setPicked([]); setErr(''); };

  const submitDlg = async () => {
    if (!dlg) return;
    if (dlg.kind === 'reject') {
      if (!reason.trim()) return setErr(T.validation.rejectReasonRequired);
      if (await act((s, ctx, a) => rejectOrder(s, dlg.order.id, reason, ctx, a))) { toast('Pesanan ditolak'); close(); }
    } else {
      if (picked.length === 0) return setErr(T.errors.reason.NO_ITEMS_PROPOSED as string);
      if (await act((s, ctx, a) => proposeRemoval(s, dlg.order.id, picked, reason, ctx, a))) { toast('Usulan dikirim ke pelanggan'); close(); }
    }
  };

  return (
    <div className="main-pad">
      <div className="flex items-center justify-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
        <h1 className="font-display text-2xl m-0">Order Aktif</h1>
        <Button variant="outline" onClick={() => setQrOpen(true)}>
          <QrCode size={18} /> QR Menu &amp; Meja
        </Button>
      </div>
      {total === 0 && <EmptyState title={T.state.emptyOrders} hint="Pesanan baru dari pelanggan akan muncul di sini." />}
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        {groups.map((g) => g.orders.length === 0 ? null : (
          <section key={g.status} aria-label={T.orderStatus[g.status]} className="grid gap-3" style={{ alignContent: 'start' }}>
            <h2 className="font-display text-lg m-0">{T.orderStatus[g.status]} ({g.orders.length})</h2>
            {g.orders.map((o) => (
              <Card key={o.id}>
                <div className="flex items-center justify-between gap-2">
                  <b className="font-display">{o.orderNumber}</b><div className="flex gap-1"><Badge tone="muted">{sourceLabel(o)}</Badge><StatusBadge status={o.status} /></div>
                </div>
                <p className="muted text-sm m-0">{o.orderType === 'DINE_IN' ? `Dine In • Meja ${String(o.tableNumber).padStart(2, '0')}` : 'Takeaway'}{o.customerName ? ` • ${o.customerName}` : ''}</p>
                <p className="text-sm m-0 mt-1">{o.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}</p>
                <p className="font-display font-bold num m-0 mt-1" style={{ color: 'var(--primary-accent)' }}>{formatRupiah(o.total)}</p>
                <div className="flex gap-2 mt-3" style={{ flexWrap: 'wrap' }}>
                  {o.status === 'PENDING_REVIEW' && <>
                    <Button onClick={() => { void act((s, ctx, a) => confirmOrder(s, o.id, ctx, a)).then((n) => n && toast('Pesanan dikonfirmasi')); }}>{T.action.confirm}</Button>
                    <Button variant="outline" onClick={() => setDlg({ kind: 'propose', order: o })}>{T.action.proposeChange}</Button>
                    <Button variant="danger" onClick={() => setDlg({ kind: 'reject', order: o })}>{T.action.reject}</Button></>}
                  {o.status === 'AWAITING_CUSTOMER_APPROVAL' && (
                    <div className="flex gap-2 items-center" style={{ flexWrap: 'wrap' }}>
                      <Link href={`/order/status?orderId=${o.id}`} target="_blank" className="btn btn-outline" style={{ minHeight: 40, padding: '0 12px', fontSize: 13 }}>
                        Buka Status Pelanggan ↗
                      </Link>
                      <Button variant="outline" onClick={() => { void act((s, ctx, a) => withdrawProposal(s, o.id, ctx, a)).then((n) => n && toast('Usulan ditarik, pesanan kembali ke review')); }}>
                        Tarik Usulan
                      </Button>
                      <Button variant="danger" onClick={() => { void act((s, ctx) => cancelOrder(s, o.id, ctx)).then((n) => n && toast('Pesanan dibatalkan & meja dilepas')); }}>
                        Batalkan Pesanan
                      </Button>
                    </div>
                  )}
                  {o.status === 'CONFIRMED' && <Link href={`/cashier/payment?orderId=${o.id}`} className="btn btn-primary">Bayar</Link>}
                </div>
              </Card>
            ))}
          </section>
        ))}
      </div>

      <h2 className="font-display text-xl mt-6">Peta Meja</h2>
      <TableMap
        tables={state.tables}
        onRelease={(t) => {
          void act((s, ctx, a) => {
            if (t.status === 'RESERVED' && t.currentOrderId) {
              return cancelOrder(s, t.currentOrderId, ctx);
            }
            return releaseTable(s, t.id, a);
          }).then((n) => n && toast(`Meja ${String(t.number).padStart(2, '0')} dilepas`));
        }}
      />

      {dlg && (
        <Modal title={dlg.kind === 'reject' ? `${T.action.reject} ${dlg.order.orderNumber}` : `${T.action.proposeChange} ${dlg.order.orderNumber}`} onClose={close}>
          {dlg.kind === 'propose' && (
            <fieldset className="m-0 mb-3" style={{ border: 0, padding: 0 }}>
              <legend className="font-bold mb-1">Item yang dihapus</legend>
              {dlg.order.items.map((i) => (
                <label key={i.productId} className="flex items-center gap-2 py-1" style={{ minHeight: 44 }}>
                  <input type="checkbox" checked={picked.includes(i.productId)} onChange={(e) => setPicked(e.target.checked ? [...picked, i.productId] : picked.filter((x) => x !== i.productId))} />
                  {i.quantity}x {i.productName}
                </label>
              ))}
            </fieldset>
          )}
          <Field id="reason" label={dlg.kind === 'reject' ? 'Alasan penolakan' : 'Catatan (opsional)'} {...(err ? { error: err } : {})}>
            {(a) => <textarea {...a} className="input" style={{ minHeight: 84, padding: 10 }} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />}
          </Field>
          <div className="flex gap-2 justify-end"><Button variant="outline" onClick={close}>Batal</Button><Button variant={dlg.kind === 'reject' ? 'danger' : 'primary'} onClick={() => void submitDlg()}>{dlg.kind === 'reject' ? T.action.reject : 'Kirim Usulan'}</Button></div>
        </Modal>
      )}

      {qrOpen && <TableQrModal tables={state.tables} onClose={() => setQrOpen(false)} />}
    </div>
  );
}
