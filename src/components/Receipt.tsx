'use client';
import type { buildReceipt } from '../features/receipt';

/** Struk gaya thermal 80 mm. Dirender sebagai komponen React (bukan HTML string) → ter-escape (Security.md §6). */
export function Receipt({ r }: { r: ReturnType<typeof buildReceipt> }) {
  return (
    <div className="receipt print-area font-receipt" aria-label={`Struk ${r.number}`}>
      <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 18 }}>{r.businessName.toUpperCase()}</div>
      <div className="row" style={{ marginTop: 8 }}><span>{r.number}</span><span>{r.paidAt}</span></div>
      <div className="row"><span>Kasir: {r.cashier}</span><span>{r.service}</span></div>
      <hr />
      {r.lines.map((l, i) => (
        <div key={i} style={{ marginBottom: 4 }}>
          <div className="row"><span>{l.label}</span><span>{l.amount}</span></div>
          {l.unit && <div className="muted" style={{ paddingLeft: 12, fontSize: '0.9em' }}>{l.unit}</div>}
        </div>
      ))}
      <hr />
      <div className="row"><span>Subtotal</span><span>{r.subtotal}</span></div>
      {r.tax && <div className="row"><span>{r.tax.label}</span><span>{r.tax.amount}</span></div>}
      <div className="row" style={{ fontWeight: 700 }}><span>TOTAL AKHIR</span><span>{r.total}</span></div>
      <hr />
      <div className="row"><span>Metode Pembayaran</span><span>{r.method}</span></div>
      {r.received && <div className="row"><span>Uang Diterima</span><span>{r.received}</span></div>}
      {r.change && <div className="row" style={{ fontWeight: 700 }}><span>Kembalian</span><span>{r.change}</span></div>}
      <div style={{ textAlign: 'center', marginTop: 12, marginBottom: 4 }}>Terima kasih</div>
    </div>
  );
}
