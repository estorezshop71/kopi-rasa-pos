'use client';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Product } from '../domain/types';
import { formatRupiah } from '../lib/format';
import { id } from '../lib/i18n/id';
import { EmptyState } from './ui';

export interface CartLineView { product: Product; quantity: number; subtotal: number }
export function CartPanel(p: {
  lines: CartLineView[]; totals: { subtotal: number; taxAmount: number; total: number }; taxEnabled: boolean;
  onQty: (productId: string, q: number) => void; onRemove: (productId: string) => void; children?: ReactNode;
}) {
  if (p.lines.length === 0) return <EmptyState title={id.validation.cartEmpty} hint="Pilih menu untuk mulai memesan." />;
  return (
    <section className="card" aria-label="Rincian pesanan">
      <ul className="m-0 p-0" style={{ listStyle: 'none' }}>
        {p.lines.map((l) => (
          <li key={l.product.id} className="flex items-center justify-between gap-2 py-2" style={{ borderBottom: '1px solid var(--border)' }}>
            <div style={{ minWidth: 0 }}>
              <div className="font-display font-bold">{l.product.name}</div>
              <div className="muted text-sm num">{formatRupiah(l.product.price)}</div>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" className="icon-btn" aria-label={`Kurangi ${l.product.name}`} onClick={() => p.onQty(l.product.id, l.quantity - 1)}><Minus size={16} /></button>
              <span className="num" style={{ minWidth: 28, textAlign: 'center' }} aria-live="polite">{l.quantity}</span>
              <button type="button" className="icon-btn" aria-label={`Tambah ${l.product.name}`} onClick={() => p.onQty(l.product.id, l.quantity + 1)}><Plus size={16} /></button>
              <button type="button" className="icon-btn" aria-label={`Hapus ${l.product.name}`} onClick={() => p.onRemove(l.product.id)}><Trash2 size={16} /></button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-3 num" aria-live="polite">
        <div className="flex justify-between"><span className="muted">Subtotal</span><span>{formatRupiah(p.totals.subtotal)}</span></div>
        {p.taxEnabled && <div className="flex justify-between"><span className="muted">PPN (11%)</span><span>{formatRupiah(p.totals.taxAmount)}</span></div>}
        <div className="flex justify-between font-display font-bold text-lg mt-1" style={{ color: 'var(--primary-accent)' }}><span>Total</span><span>{formatRupiah(p.totals.total)}</span></div>
      </div>
      {p.children && <div className="mt-3 grid gap-2">{p.children}</div>}
    </section>
  );
}
