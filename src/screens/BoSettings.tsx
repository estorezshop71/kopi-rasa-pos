'use client';
import { useState } from 'react';
import { useApp } from '../app/AppProvider';
import { Button, Card, Field, Skeleton } from '../components/ui';
import { LogoutButton } from '../components/Shell';
import { updateSettings } from '../domain/admin';
import { validateBusinessName } from '../domain/validators';
import { fieldErrorMessage } from '../lib/i18n/errors';
import { id as T } from '../lib/i18n/id';

export function BoSettings() {
  const { state, act, toast, resetData } = useApp();
  const [name, setName] = useState<string | null>(null); const [tax, setTax] = useState<boolean | null>(null); const [err, setErr] = useState(''); const [confirm, setConfirm] = useState(false);
  if (!state) return <div className="main-pad"><Skeleton h={240} /></div>;
  const n = name ?? state.settings.businessName; const t = tax ?? state.settings.taxEnabled;
  const save = async () => {
    const v = validateBusinessName(n); if (!v.ok) return setErr(fieldErrorMessage(v.errors.businessName ?? ''));
    setErr(''); if (await act((s, ctx, a) => updateSettings(s, { businessName: n, taxEnabled: t }, ctx, a))) { toast('Pengaturan disimpan'); setName(null); setTax(null); }
  };
  return (
    <div className="main-pad" style={{ maxWidth: 520 }}>
      <h1 className="font-display text-2xl">Pengaturan</h1>
      <Card>
        <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <Field id="bname" label="Nama usaha" {...(err ? { error: err } : {})}>{(a) => <input {...a} className="input" maxLength={60} value={n} onChange={(e) => setName(e.target.value)} />}</Field>
          <label className="flex items-center gap-2 mb-1" style={{ minHeight: 44 }}><input type="checkbox" checked={t} onChange={(e) => setTax(e.target.checked)} /> Terapkan PPN 11% pada pesanan baru</label>
          <p className="muted text-sm mt-0">Tarif PPN tetap 11%. Pesanan yang sudah dibuat tidak berubah.</p>
          <Button type="submit">Simpan</Button>
        </form>
      </Card>
      <Card className="mt-4">
        <p className="muted text-sm mt-0">{T.demo.storageNote}</p>
        {confirm
          ? <div className="flex gap-2"><Button variant="danger" onClick={() => { resetData(); setConfirm(false); }}>Ya, setel ulang semua data</Button><Button variant="outline" onClick={() => setConfirm(false)}>Batal</Button></div>
          : <Button variant="outline" onClick={() => setConfirm(true)}>Setel Ulang Data Demo</Button>}
        <div className="mt-3"><LogoutButton /></div>
      </Card>
    </div>
  );
}
