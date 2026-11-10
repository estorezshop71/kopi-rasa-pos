'use client';
import { useState } from 'react';
import { useApp } from '../app/AppProvider';
import { Badge, Button, Card, EmptyState, Field, Modal, Skeleton } from '../components/ui';
import { createProduct, setProductActive, updateProduct } from '../domain/admin';
import { setProductAvailability } from '../domain/orders';
import type { Product } from '../domain/types';
import { validateProductInput } from '../domain/validators';
import { formatRupiah } from '../lib/format';
import { fieldErrorMessage } from '../lib/i18n/errors';
import { productLabel } from '../features/catalog';
import { id as T } from '../lib/i18n/id';

const EMPTY = { name: '', price: '', categoryId: '', image: '/images/products/' };

export function BoProducts() {
  const { state, act, toast } = useApp();
  const [edit, setEdit] = useState<Product | 'new' | null>(null); const [f, setF] = useState(EMPTY); const [errs, setErrs] = useState<Record<string, string>>({});
  if (!state) return <div className="main-pad"><Skeleton h={300} /></div>;
  const open = (p: Product | 'new') => { setEdit(p); setErrs({}); setF(p === 'new' ? { ...EMPTY, categoryId: state.categories.find((c) => c.isActive)?.id ?? '' } : { name: p.name, price: String(p.price), categoryId: p.categoryId, image: p.image }); };
  const save = async () => {
    const input = { name: f.name, price: f.price.trim() === '' ? NaN : Number(f.price), categoryId: f.categoryId, image: f.image };
    const v = validateProductInput(input, { categories: state.categories });
    if (!v.ok) return setErrs(v.errors);
    const ok = await act((s, ctx, a) => (edit === 'new' ? createProduct(s, input, ctx, a) : updateProduct(s, (edit as Product).id, input, ctx, a)));
    if (ok) { toast('Produk disimpan'); setEdit(null); }
  };
  const err = (k: string) => (errs[k] ? { error: fieldErrorMessage(errs[k] as string) } : {});
  return (
    <div className="main-pad">
      <div className="flex items-center justify-between mb-3"><h1 className="font-display text-2xl m-0">Produk</h1><Button onClick={() => open('new')}>Tambah Produk</Button></div>
      {state.products.length === 0 ? <EmptyState title="Belum ada produk" /> : (
        <div className="grid gap-2">
          {state.products.map((p) => (
            <Card key={p.id}>
              <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                <div><b className="font-display">{p.name}</b> <Badge tone={productLabel(p) === 'AVAILABLE' ? 'success' : 'danger'}>{T.availability[productLabel(p)]}</Badge>
                  <div className="muted text-sm">{state.categories.find((c) => c.id === p.categoryId)?.name} • <span className="num">{formatRupiah(p.price)}</span></div></div>
                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  <Button variant="outline" onClick={() => { void act((s, ctx, a) => setProductAvailability(s, p.id, p.availability === 'AVAILABLE' ? 'SOLD_OUT' : 'AVAILABLE', ctx, a)); }}>{p.availability === 'AVAILABLE' ? 'Tandai Habis' : 'Tandai Tersedia'}</Button>
                  <Button variant="outline" onClick={() => { void act((s, ctx, a) => setProductActive(s, p.id, !p.isActive, ctx, a)); }}>{p.isActive ? 'Nonaktifkan' : 'Aktifkan'}</Button>
                  <Button variant="outline" onClick={() => open(p)}>Ubah</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {edit && (
        <Modal title={edit === 'new' ? 'Tambah Produk' : 'Ubah Produk'} onClose={() => setEdit(null)}>
          <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <Field id="pname" label="Nama" {...err('name')}>{(a) => <input {...a} className="input" maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
            <Field id="pprice" label="Harga (Rp)" {...err('price')}>{(a) => <input {...a} className="input" inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />}</Field>
            <Field id="pcat" label="Kategori" {...err('categoryId')}>{(a) => (
              <select {...a} className="input" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>
                {state.categories.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>)}</Field>
            <Field id="pimg" label="Gambar (path lokal /images/…)" {...err('image')}>{(a) => <input {...a} className="input" value={f.image} onChange={(e) => setF({ ...f, image: e.target.value })} />}</Field>
            <div className="flex gap-2 justify-end"><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button type="submit">Simpan</Button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
