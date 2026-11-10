'use client';
import { useState } from 'react';
import { useApp } from '../app/AppProvider';
import { Button, Card, EmptyState, Skeleton } from '../components/ui';
import type { PaymentMethod } from '../domain/types';
import { METHOD_LABEL } from '../features/receipt';
import { formatRupiah, formatTanggalWIB } from '../lib/format';

export function BoTransactions() {
  const { state } = useApp();
  const [method, setMethod] = useState<'ALL' | PaymentMethod>('ALL'); const [q, setQ] = useState(''); const [limit, setLimit] = useState(30); const [open, setOpen] = useState<string | null>(null);
  if (!state) return <div className="main-pad"><Skeleton h={300} /></div>;
  const rows = [...state.transactions].sort((a, b) => b.paidAt.localeCompare(a.paidAt))
    .filter((t) => (method === 'ALL' || t.paymentMethod === method) && (!q.trim() || t.orderNumber.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <div className="main-pad">
      <h1 className="font-display text-2xl">Transaksi</h1>
      <div className="flex gap-2 mb-3" style={{ flexWrap: 'wrap' }}>
        <input className="input" style={{ maxWidth: 240 }} placeholder="Cari nomor (TRX-…)" aria-label="Cari nomor transaksi" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" style={{ maxWidth: 220 }} aria-label="Filter metode" value={method} onChange={(e) => setMethod(e.target.value as 'ALL' | PaymentMethod)}>
          <option value="ALL">Semua metode</option>{(Object.keys(METHOD_LABEL) as PaymentMethod[]).map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}
        </select>
      </div>
      {rows.length === 0 ? <EmptyState title="Tidak ada transaksi" /> : (
        <div className="grid gap-2">
          {rows.slice(0, limit).map((t) => {
            const o = state.orders.find((x) => x.id === t.orderId);
            return (
              <Card key={t.id}>
                <button type="button" className="flex items-center justify-between" style={{ width: '100%', background: 'none', border: 0, color: 'var(--text)', cursor: 'pointer', textAlign: 'left', minHeight: 44 }}
                  aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}>
                  <span><b>{t.orderNumber}</b> <span className="muted text-sm">{formatTanggalWIB(t.paidAt)} • {METHOD_LABEL[t.paymentMethod]}</span></span><b className="num">{formatRupiah(t.amountDue)}</b>
                </button>
                {open === t.id && o && (
                  <ul className="m-0 mt-2 p-0 text-sm num" style={{ listStyle: 'none' }}>
                    {o.items.map((i) => <li key={i.productId} className="flex justify-between"><span>{i.quantity}x {i.productName}</span><span>{formatRupiah(i.subtotal)}</span></li>)}
                    <li className="flex justify-between muted"><span>PPN</span><span>{formatRupiah(o.taxAmount)}</span></li>
                  </ul>
                )}
              </Card>
            );
          })}
          {rows.length > limit && <Button variant="outline" onClick={() => setLimit(limit + 30)}>Muat lebih banyak</Button>}
        </div>
      )}
    </div>
  );
}
