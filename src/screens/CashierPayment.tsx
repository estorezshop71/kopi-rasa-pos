'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CircleCheck, Banknote, QrCode, CreditCard, ArrowLeft } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { Receipt } from '../components/Receipt';
import { Badge, Button, Card, EmptyState, ErrorState, Modal, Segmented, Skeleton } from '../components/ui';
import { payOrder } from '../domain/orders';
import type { PaymentMethod } from '../domain/types';
import { cashStatus, parseMoneyInput, quickCashAmounts } from '../features/payment';
import { buildReceipt } from '../features/receipt';
import { formatRupiah } from '../lib/format';
import { id as T } from '../lib/i18n/id';

export function CashierPayment({ orderId }: { orderId: string }) {
  const { state, act, toast } = useApp(); const router = useRouter();
  const [method, setMethod] = useState<PaymentMethod>('CASH'); const [raw, setRaw] = useState(''); const [busy, setBusy] = useState(false); const [doneTx, setDoneTx] = useState<string | null>(null);
  if (!state) return <div className="main-pad"><Skeleton h={300} /></div>;
  const o = state.orders.find((x) => x.id === orderId);
  const back = <Link href="/cashier/orders" className="btn btn-outline"><ArrowLeft size={18} /> Kembali ke Order Aktif</Link>;
  if (!o) return <div className="main-pad"><EmptyState title="Pesanan tidak ditemukan" action={back} /></div>;
  const tx = state.transactions.find((t) => t.orderId === o.id);
  const doneTxObj = doneTx ? state.transactions.find((t) => t.id === doneTx) : undefined;
  if (o.status !== 'CONFIRMED' && !doneTxObj) {
    return <div className="main-pad"><ErrorState message={tx ? 'Pesanan ini sudah dibayar.' : T.errors.reason.ORDER_NOT_CONFIRMED as string}
      action={tx ? <Link href={`/cashier/receipt?id=${tx.id}`} className="btn btn-primary">Lihat Struk</Link> : back} /></div>;
  }

  const received = method === 'CASH' ? parseMoneyInput(raw) : o.total;
  const st = cashStatus(o.total, received);
  const canPay = method !== 'CASH' || st.ok;
  const pay = async () => {
    setBusy(true);
    const next = await act((s, ctx, a) => payOrder(s, { orderId: o.id, method, ...(method === 'CASH' && received !== null ? { amountReceived: received } : {}) }, ctx, a));
    setBusy(false);
    const t = next?.transactions.find((x) => x.orderId === o.id);
    if (t) setDoneTx(t.id);
  };
  const cashierName = (id: string) => state.users.find((u) => u.id === id)?.displayName ?? '-';
  const triggerPrint = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
      window.print();
    }
  };

  return (
    <div className="main-pad" style={{ maxWidth: 640 }}>
      <div className="no-print">
        <div className="flex items-center gap-2 mb-3">{back}</div>
        <h1 className="font-display text-2xl m-0 mb-3">Pembayaran</h1>
        <Card>
          <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
            <Badge tone="muted">{o.orderNumber}</Badge><Badge>{o.orderType === 'DINE_IN' ? `Dine In • Meja ${String(o.tableNumber).padStart(2, '0')}` : 'Takeaway'}</Badge>
          </div>
          <p className="muted m-0 mt-2">Total Tagihan Final{o.taxRate > 0 ? ' (PPN 11%)' : ''}</p>
          <p className="font-display font-bold num m-0" style={{ fontSize: 40, color: 'var(--primary-accent)' }}>{formatRupiah(o.total)}</p>
        </Card>
        <p className="font-display font-bold mt-4 mb-2">Metode Pembayaran</p>
        <Segmented label="Metode pembayaran" value={method} onChange={(v) => { setMethod(v); setRaw(''); }}
          options={[{ value: 'CASH', label: T.paymentMethod.CASH }, { value: 'QRIS_SIM', label: T.paymentMethod.QRIS_SIM }, { value: 'DEBIT_SIM', label: T.paymentMethod.DEBIT_SIM }]} />

        {method === 'CASH' ? (
          <>
            <p className="font-display font-bold mt-4 mb-2">Nominal Uang Diterima</p>
            <div className="grid gap-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
              {quickCashAmounts(o.total).map((a, i) => (
                <button key={a} type="button" className="chip" style={{ justifyContent: 'space-between', borderRadius: 16 }} aria-pressed={received === a} onClick={() => setRaw(String(a))}>
                  <span className="text-sm">{i === 0 ? 'Uang Pas' : 'Pecahan'}</span><span className="num">{formatRupiah(a)}</span>
                </button>
              ))}
            </div>
            <label htmlFor="manual" className="block font-bold mt-3 mb-1">Nominal lain</label>
            <input id="manual" className="input num" inputMode="numeric" placeholder="Rp 0" value={raw} onChange={(e) => setRaw(e.target.value)} aria-invalid={raw !== '' && received === null} />
            <Card className="mt-3">
              <div className="flex justify-between num"><span className="muted">Uang Diterima:</span><span>{received !== null ? formatRupiah(received) : '-'}</span></div>
              <div className="flex justify-between num"><span className="muted">Total Tagihan:</span><span>{formatRupiah(o.total)}</span></div>
              <hr style={{ border: 0, borderTop: '1px solid var(--border)' }} />
              {st.ok
                ? <div className="flex justify-between font-display font-bold text-lg num"><span>Kembalian:</span><span style={{ color: 'var(--primary-accent)' }}>{formatRupiah(st.change)}</span></div>
                : <p className="field-error m-0" role="alert">{received === null ? 'Masukkan nominal uang diterima' : `${T.validation.cashShort} (kurang ${formatRupiah(st.shortBy)})`}</p>}
            </Card>
          </>
        ) : (
          <Card className="mt-4 text-center">
            {method === 'QRIS_SIM' ? <QrCode size={40} aria-hidden="true" /> : <CreditCard size={40} aria-hidden="true" />}
            <p className="font-display font-bold text-lg m-0">SIMULASI — bukan pembayaran nyata</p>
            <p className="muted m-0">Konfirmasi setelah kasir menganggap pembayaran {method === 'QRIS_SIM' ? 'QRIS' : 'debit'} diterima.</p>
          </Card>
        )}
        <div className="mt-4"><Button block disabled={!canPay || busy} onClick={() => void pay()}><Banknote size={20} aria-hidden="true" /> {busy ? 'Memproses…' : method === 'CASH' ? T.action.pay : 'Konfirmasi Pembayaran (Simulasi)'}</Button></div>
      </div>

      {doneTxObj && (() => {
        const ord = state.orders.find((x) => x.id === doneTxObj.orderId)!;
        const r = buildReceipt(ord, doneTxObj, state.settings, cashierName(doneTxObj.cashierId));
        return (
          <Modal title="Pembayaran Berhasil!" onClose={() => router.push('/cashier/orders')}>
            <div className="text-center mb-3 no-print"><CircleCheck size={48} aria-hidden="true" style={{ color: 'var(--success)' }} /><p className="muted m-0">Transaksi telah dicatat ke sistem kasir</p></div>
            <Receipt r={r} />
            <div className="grid gap-2 mt-3 no-print">
              <Button block onClick={() => router.push('/cashier/pos')}>{T.action.newTransaction}</Button>
              <div className="grid gap-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <Button variant="outline" onClick={triggerPrint}>{T.action.print}</Button>
                <Link href={`/cashier/receipt?id=${doneTxObj.id}`} className="btn btn-outline" onClick={() => toast('Membuka struk')}>Lihat Struk</Link>
              </div>
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}
