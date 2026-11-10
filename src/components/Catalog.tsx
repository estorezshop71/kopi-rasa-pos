'use client';
import { useState } from 'react';
import { Coffee, Plus, Search } from 'lucide-react';
import type { Category, Product } from '../domain/types';
import { canOrder, categoryChips, filterProducts, productLabel } from '../features/catalog';
import { formatRupiah } from '../lib/format';
import { id } from '../lib/i18n/id';
import { Badge, Chip, EmptyState, cx } from './ui';

export function ProductCard({ p, categoryName, onAdd }: { p: Product; categoryName: string; onAdd: () => void }) {
  const [broken, setBroken] = useState(false);
  const label = productLabel(p); const ok = canOrder(p);
  return (
    <article className="card" style={{ padding: 12 }} aria-label={p.name}>
      <div style={{ position: 'relative' }}>
        {broken
          ? <div className={cx('product-img', !ok && 'product-off')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Coffee size={36} aria-hidden="true" /></div>
          : <img className={cx('product-img', !ok && 'product-off')} src={p.image} alt="" loading="lazy" onError={() => setBroken(true)} />}
        {!ok && <div style={{ position: 'absolute', top: 8, left: 8 }}><Badge tone="danger">{label === 'SOLD_OUT' ? id.availability.SOLD_OUT : id.availability.INACTIVE}</Badge></div>}
      </div>
      <h3 className="font-display text-base m-0 mt-2">{p.name}</h3>
      <p className="muted text-sm m-0">{categoryName}</p>
      <div className="flex items-center justify-between mt-2">
        <span className="font-display font-bold num" style={{ color: 'var(--primary-accent)' }}>{formatRupiah(p.price)}</span>
        <button type="button" className="btn btn-primary" style={{ padding: 0, width: 44 }} disabled={!ok} onClick={onAdd} aria-label={`Tambah ${p.name}`}><Plus size={20} /></button>
      </div>
    </article>
  );
}

export function CatalogView({ products, categories, onAdd }: { products: Product[]; categories: Category[]; onAdd: (p: Product) => void }) {
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const chips = categoryChips(products, categories);
  const shown = filterProducts(products, categories, { categoryId, query });
  const catName = (cid: string) => categories.find((c) => c.id === cid)?.name ?? '';
  return (
    <section aria-label="Katalog menu">
      <div className="relative mb-3" style={{ position: 'relative' }}>
        <Search size={18} aria-hidden="true" style={{ position: 'absolute', left: 14, top: 15, color: 'var(--text-muted)' }} />
        <input className="input" style={{ paddingLeft: 42 }} type="search" placeholder="Cari kopi, pastry, snack..." aria-label="Cari menu" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="flex gap-2 mb-3" style={{ overflowX: 'auto' }} role="group" aria-label="Kategori">
        {chips.map((c) => <Chip key={c.id ?? 'all'} selected={categoryId === c.id} onClick={() => setCategoryId(c.id)}>{c.name} <span className="badge badge-muted">{c.count}</span></Chip>)}
      </div>
      {shown.length === 0
        ? <EmptyState title={id.state.emptyProducts} hint="Coba kata kunci atau kategori lain." />
        : <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
            {shown.map((p) => <ProductCard key={p.id} p={p} categoryName={catName(p.categoryId)} onAdd={() => onAdd(p)} />)}
          </div>}
    </section>
  );
}
