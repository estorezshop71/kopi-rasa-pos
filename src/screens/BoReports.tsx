'use client';
import { useState } from 'react';
import { useApp } from '../app/AppProvider';
import { Card, EmptyState, Segmented, Skeleton } from '../components/ui';
import { dailySeries, rangeFor, summarize, type RangeKind } from '../domain/reports';
import { METHOD_LABEL } from '../features/receipt';
import { formatRupiah } from '../lib/format';

export function BoReports() {
  const { state } = useApp(); const [kind, setKind] = useState<RangeKind>('DAY');
  if (!state) return <div className="main-pad"><Skeleton h={300} /></div>;
  const now = new Date().toISOString(); const s = summarize(state, rangeFor(kind, now)); const series = dailySeries(state, now, 14);
  return (
    <div className="main-pad">
      <h1 className="font-display text-2xl">Laporan Penjualan</h1>
      <Segmented label="Rentang laporan" value={kind} onChange={setKind} options={[{ value: 'DAY', label: 'Harian' }, { value: 'WEEK', label: 'Mingguan' }, { value: 'MONTH', label: 'Bulanan' }]} />
      <div className="grid gap-3 mt-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <Card><p className="muted m-0 text-sm">Omzet</p><p className="font-display font-bold text-2xl num m-0">{formatRupiah(s.revenue)}</p></Card>
        <Card><p className="muted m-0 text-sm">Transaksi Selesai</p><p className="font-display font-bold text-2xl num m-0">{s.transactionCount}</p></Card>
        <Card><p className="muted m-0 text-sm">Produk Terjual</p><p className="font-display font-bold text-2xl num m-0">{s.itemsSold}</p></Card>
      </div>
      <div className="grid gap-3 mt-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <Card><h2 className="font-display text-lg mt-0">Produk Terlaris</h2>
          {s.topProducts.length === 0 ? <EmptyState title="Belum ada penjualan pada rentang ini" /> : (
            <ol className="m-0 pl-4">{s.topProducts.map((p) => <li key={p.productId} className="py-1">{p.name} — <b className="num">{p.quantity}</b> terjual</li>)}</ol>)}
        </Card>
        <Card><h2 className="font-display text-lg mt-0">Omzet per Metode</h2>
          <ul className="m-0 p-0 num" style={{ listStyle: 'none' }}>{(Object.keys(s.byMethod) as (keyof typeof s.byMethod)[]).map((m) => <li key={m} className="flex justify-between py-1"><span>{METHOD_LABEL[m]}</span><b>{formatRupiah(s.byMethod[m])}</b></li>)}</ul>
        </Card>
      </div>
      <Card className="mt-4"><h2 className="font-display text-lg mt-0">14 Hari Terakhir</h2>
        <div style={{ overflowX: 'auto' }}><table className="num" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th scope="col" style={{ textAlign: 'left' }}>Tanggal</th><th scope="col" style={{ textAlign: 'right' }}>Transaksi</th><th scope="col" style={{ textAlign: 'right' }}>Omzet</th></tr></thead>
          <tbody>{[...series].reverse().map((d) => <tr key={d.date}><td>{d.date}</td><td style={{ textAlign: 'right' }}>{d.count}</td><td style={{ textAlign: 'right' }}>{formatRupiah(d.revenue)}</td></tr>)}</tbody>
        </table></div>
      </Card>
    </div>
  );
}
