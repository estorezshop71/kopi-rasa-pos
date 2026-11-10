'use client';
import { useState } from 'react';
import { useApp } from '../app/AppProvider';
import { Badge, Button, Card, EmptyState, Field, Modal, Skeleton } from '../components/ui';
import { createUser, setUserActive, updateUser } from '../domain/admin';
import type { Role, User } from '../domain/types';
import { validateUserInput } from '../domain/validators';
import { fieldErrorMessage } from '../lib/i18n/errors';

/** Back Office mengelola Kasir; Super Admin mengelola Back Office (Schema.md §11). */
export function UsersAdmin({ manage }: { manage: 'CASHIER' | 'BACK_OFFICE' }) {
  const { state, act, toast } = useApp();
  const [edit, setEdit] = useState<User | 'new' | null>(null); const [f, setF] = useState({ username: '', displayName: '', demoPassword: '' }); const [errs, setErrs] = useState<Record<string, string>>({});
  if (!state) return <div className="main-pad"><Skeleton h={240} /></div>;
  const label = manage === 'CASHIER' ? 'Kasir' : 'Back Office'; const role: Role = manage;
  const list = state.users.filter((u) => u.role === manage);
  const open = (u: User | 'new') => { setEdit(u); setErrs({}); setF(u === 'new' ? { username: '', displayName: '', demoPassword: '' } : { username: u.username, displayName: u.displayName, demoPassword: '' }); };
  const save = async () => {
    const self = edit !== 'new' && edit ? edit : undefined;
    const check = validateUserInput({ ...f, demoPassword: f.demoPassword || self?.demoPassword || '', role }, state.users, self?.id);
    if (!check.ok) return setErrs(check.errors);
    const ok = await act((s, ctx, a) => (self ? updateUser(s, self.id, f, ctx, a) : createUser(s, { ...f, role }, ctx, a)));
    if (ok) { toast('Akun disimpan'); setEdit(null); }
  };
  const err = (k: string) => (errs[k] ? { error: fieldErrorMessage(errs[k] as string) } : {});
  return (
    <div className="main-pad">
      <div className="flex items-center justify-between mb-3"><h1 className="font-display text-2xl m-0">Akun {label}</h1><Button onClick={() => open('new')}>Tambah Akun</Button></div>
      <p className="muted text-sm">Mode demo — gunakan kata sandi fiktif, jangan kata sandi asli.</p>
      {list.length === 0 ? <EmptyState title={`Belum ada akun ${label}`} /> : (
        <div className="grid gap-2">
          {list.map((u) => (
            <Card key={u.id}><div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
              <span><b className="font-display">{u.displayName}</b> <span className="muted">@{u.username}</span> <Badge tone={u.isActive ? 'success' : 'muted'}>{u.isActive ? 'Aktif' : 'Nonaktif'}</Badge></span>
              <span className="flex gap-2"><Button variant="outline" onClick={() => open(u)}>Ubah</Button>
                <Button variant="outline" onClick={() => { void act((s, ctx, a) => setUserActive(s, u.id, !u.isActive, ctx, a)); }}>{u.isActive ? 'Nonaktifkan' : 'Aktifkan'}</Button></span>
            </div></Card>
          ))}
        </div>
      )}
      {edit && (
        <Modal title={edit === 'new' ? `Tambah Akun ${label}` : 'Ubah Akun'} onClose={() => setEdit(null)}>
          <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <Field id="uname" label="Username" {...err('username')}>{(a) => <input {...a} className="input" autoComplete="off" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />}</Field>
            <Field id="udisp" label="Nama tampilan" {...err('displayName')}>{(a) => <input {...a} className="input" maxLength={40} value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} />}</Field>
            <Field id="upw" label={edit === 'new' ? 'Kata sandi demo' : 'Kata sandi demo (kosongkan bila tidak diganti)'} {...err('demoPassword')}>{(a) => <input {...a} className="input" type="password" autoComplete="new-password" value={f.demoPassword} onChange={(e) => setF({ ...f, demoPassword: e.target.value })} />}</Field>
            <div className="flex gap-2 justify-end"><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button type="submit">Simpan</Button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
