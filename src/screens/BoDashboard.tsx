'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useApp } from '../app/AppProvider';
import { Card, Segmented, Skeleton, EmptyState } from '../components/ui';
import type { RangeKind } from '../domain/reports';
import { dashboardModel } from '../features/dashboard';
import { METHOD_LABEL } from '../features/receipt';
import { formatRupiah, formatTanggalWIB } from '../lib/format';

const COLORS = { CASH: 'var(--primary-accent)', QRIS_SIM: 'var(--success)', DEBIT_SIM: 'var(--text-muted)' } as const;

export function BoDashboard() {
  const { state } = useApp(); const [kind, setKind] = useState<RangeKind>('DAY');
  if (!state) return <div className="main-pad"><Skeleton h={300} /></div>;
  const d = dashboardModel(state, kind, new Date().toISOString()); const s = d.summary;
  const stops = d.methods
    .filter((m) => m.pct > 0)
    .reduce<{ items: string[]; acc: number }>(
      (res, m) => {
        const from = res.acc;
        const to = from + m.pct;
        return { items: [...res.items, `${COLORS[m.method]} ${from}% ${to}%`], acc: to };
      },
      { items: [], acc: 0 },
    ).items;
  const donut = stops.length ? `conic-gradient(${stops.join(', ')})` : 'var(--surface-muted)';
  return (
    <div className="main-pad">
      <Segmented label="Rentang waktu" value={kind} onChange={setKind} options={[{ value: 'DAY', label: 'Hari Ini' }, { value: 'WEEK', label: 'Minggu Ini' }, { value: 'MONTH', label: 'Bulan Ini' }]} />
      <div className="grid gap-3 mt-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <Card><p className="muted m-0 text-sm">Omzet</p><p className="font-display font-bold num m-0" style={{ fontSize: 30 }}>{formatRupiah(s.revenue)}</p></Card>
        <Card><p className="muted m-0 text-sm">Transaksi Selesai</p><p className="font-display font-bold text-2xl num m-0">{s.transactionCount}</p></Card>
        <Card><p className="muted m-0 text-sm">Produk Terjual</p><p className="font-display font-bold text-2xl num m-0">{s.itemsSold} item</p></Card>
        <Card><p className="muted m-0 text-sm">Pesanan Customer</p><p className="font-display font-bold text-2xl num m-0">{s.customerOrders}</p></Card>
      </div>
      <div className="grid gap-3 mt-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <Card>
          <h2 className="font-display text-lg mt-0">Penjualan 7 Hari Terakhir</h2>
          <div className="flex items-end gap-2" style={{ height: 160 }} role="img" aria-label={`Grafik omzet harian: ${d.bars.map((b) => `${b.date} ${formatRupiah(b.revenue)}`).join('; ')}`}>
            {d.bars.map((b) => (
              <div key={b.date} style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ height: `${Math.max(b.heightPct, 2)}%`, minHeight: 4, background: b.isPeak ? 'var(--primary-accent)' : 'var(--surface-muted)', border: '1px solid var(--border)', borderRadius: 8 }} title={formatRupiah(b.revenue)} />
                <div className="text-xs muted">{b.date.slice(8)}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg mt-0">Metode Pembayaran</h2>
          <div className="flex items-center gap-4">
            <div className="donut" style={{ background: donut }} role="img" aria-label="Proporsi omzet per metode pembayaran" />
            <ul className="m-0 p-0 text-sm" style={{ listStyle: 'none' }}>
              {d.methods.map((m) => <li key={m.method}><span style={{ color: COLORS[m.method] }} aria-hidden="true">●</span> {METHOD_LABEL[m.method]}: <b>{m.pct}%</b> <span className="muted num">({formatRupiah(m.amount)})</span></li>)}
            </ul>
          </div>
        </Card>
      </div>
      <h2 className="font-display text-xl mt-6">Transaksi Terbaru</h2>
      {d.recent.length === 0 ? <EmptyState title="Belum ada transaksi" /> : (
        <div className="grid gap-2">
          {d.recent.map((t) => (
            <div key={t.id} className="card flex items-center justify-between">
              <span><b>{t.orderNumber}</b> <span className="muted text-sm">{formatTanggalWIB(t.paidAt)} • {METHOD_LABEL[t.paymentMethod]}</span></span>
              <span className="num"><b>{formatRupiah(t.amountDue)}</b> <span className="badge badge-success">Lunas</span></span>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2 mt-4" style={{ flexWrap: 'wrap' }}>
        <Link href="/backoffice/transactions" className="btn btn-outline">Lihat Semua</Link>
        <Link href="/backoffice/products" className="btn btn-outline">Produk</Link>
        <Link href="/backoffice/reports" className="btn btn-outline">Laporan</Link>
      </div>
    </div>
  );
}
