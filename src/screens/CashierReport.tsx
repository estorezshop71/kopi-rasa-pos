'use client';
import Link from 'next/link';
import { useApp } from '../app/AppProvider';
import { Card, EmptyState, Skeleton } from '../components/ui';
import { rangeFor, summarize } from '../domain/reports';
import { formatRupiah, formatTanggalWIB } from '../lib/format';
import { id as T } from '../lib/i18n/id';

/** "Laporan" kasir (A-05): ringkasan operasional hari ini — bukan laporan Back Office. */
export function CashierReport() {
  const { state } = useApp();
  if (!state) return <div className="main-pad"><Skeleton h={240} /></div>;
  const now = new Date().toISOString(); const r = rangeFor('DAY', now); const s = summarize(state, r);
  const today = state.transactions.filter((t) => t.paidAt >= r.startIso && t.paidAt < r.endIso).sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  return (
    <div className="main-pad">
      <h1 className="font-display text-2xl">Ringkasan Hari Ini</h1>
      <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
        <Card><p className="muted m-0 text-sm">Omzet</p><p className="font-display font-bold text-2xl num m-0">{formatRupiah(s.revenue)}</p></Card>
        <Card><p className="muted m-0 text-sm">Transaksi Selesai</p><p className="font-display font-bold text-2xl num m-0">{s.transactionCount}</p></Card>
        <Card><p className="muted m-0 text-sm">Produk Terjual</p><p className="font-display font-bold text-2xl num m-0">{s.itemsSold}</p></Card>
      </div>
      <h2 className="font-display text-xl">Transaksi Hari Ini</h2>
      {today.length === 0 ? <EmptyState title="Belum ada transaksi hari ini" /> : (
        <div className="grid gap-2">
          {today.map((t) => (
            <Link key={t.id} href={`/cashier/receipt?id=${t.id}`} className="card flex items-center justify-between" style={{ textDecoration: 'none', color: 'var(--text)' }}>
              <span><b>{t.orderNumber}</b> <span className="muted text-sm">{formatTanggalWIB(t.paidAt)} • {T.paymentMethod[t.paymentMethod]}</span></span>
              <b className="num">{formatRupiah(t.amountDue)}</b>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
