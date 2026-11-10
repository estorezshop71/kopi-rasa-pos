'use client';
import { useState } from 'react';
import { useApp } from '../app/AppProvider';
import { Badge, Button, Card, Field, Modal, Skeleton } from '../components/ui';
import { createCategory, renameCategory, setCategoryActive } from '../domain/admin';
import type { Category } from '../domain/types';
import { validateCategoryInput } from '../domain/validators';
import { fieldErrorMessage } from '../lib/i18n/errors';

export function BoCategories() {
  const { state, act, toast } = useApp();
  const [edit, setEdit] = useState<Category | 'new' | null>(null); const [name, setName] = useState(''); const [err, setErr] = useState('');
  if (!state) return <div className="main-pad"><Skeleton h={240} /></div>;
  const open = (c: Category | 'new') => { setEdit(c); setName(c === 'new' ? '' : c.name); setErr(''); };
  const save = async () => {
    const v = validateCategoryInput(name, state.categories, edit !== 'new' && edit ? edit.id : undefined);
    if (!v.ok) return setErr(fieldErrorMessage(v.errors.name ?? ''));
    const ok = await act((s, ctx, a) => (edit === 'new' ? createCategory(s, name, ctx, a) : renameCategory(s, (edit as Category).id, name, ctx, a)));
    if (ok) { toast('Kategori disimpan'); setEdit(null); }
  };
  return (
    <div className="main-pad">
      <div className="flex items-center justify-between mb-3"><h1 className="font-display text-2xl m-0">Kategori</h1><Button onClick={() => open('new')}>Tambah Kategori</Button></div>
      <div className="grid gap-2">
        {state.categories.map((c) => (
          <Card key={c.id}><div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
            <span><b className="font-display">{c.name}</b> <Badge tone={c.isActive ? 'success' : 'muted'}>{c.isActive ? 'Aktif' : 'Nonaktif'}</Badge></span>
            <span className="flex gap-2"><Button variant="outline" onClick={() => open(c)}>Ubah</Button>
              <Button variant="outline" onClick={() => { void act((s, ctx, a) => setCategoryActive(s, c.id, !c.isActive, ctx, a)); }}>{c.isActive ? 'Nonaktifkan' : 'Aktifkan'}</Button></span>
          </div></Card>
        ))}
      </div>
      {edit && (
        <Modal title={edit === 'new' ? 'Tambah Kategori' : 'Ubah Kategori'} onClose={() => setEdit(null)}>
          <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <Field id="cname" label="Nama kategori" {...(err ? { error: err } : {})}>{(a) => <input {...a} className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <div className="flex gap-2 justify-end"><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button type="submit">Simpan</Button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
