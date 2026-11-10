'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useApp, Gate } from '../app/AppProvider';
import { Header, Page } from '../components/Shell';
import { Button, Card, Field } from '../components/ui';
import { defaultRouteFor } from '../domain/permissions';
import { id as T } from '../lib/i18n/id';

function Inner() {
  const { state, session, login } = useApp(); const router = useRouter();
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (session) router.replace(defaultRouteFor(session.role)); }, [session, router]);
  const submit = async () => {
    if (!u.trim() || !p) { setErr('Username dan kata sandi wajib diisi'); return; }
    setBusy(true); const ok = await login(u, p); setBusy(false);
    setErr(ok ? '' : 'Username atau kata sandi salah');
  };
  return (
    <>
      <Header />
      <Page>
        <div className="grid gap-4" style={{ maxWidth: 420, margin: '0 auto' }}>
          <Card>
            <h1 className="font-display text-2xl mt-0">Masuk</h1>
            <p className="muted text-sm">{T.demo.banner}</p>
            <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
              <Field id="username" label="Username">{(a) => <input {...a} className="input" autoComplete="username" value={u} onChange={(e) => setU(e.target.value)} />}</Field>
              <Field id="password" label="Kata Sandi" {...(err ? { error: err } : {})}>{(a) => <input {...a} className="input" type="password" autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} />}</Field>
              <Button type="submit" block disabled={busy}>{busy ? 'Memeriksa…' : 'Masuk'}</Button>
            </form>
          </Card>
          <Card>
            <p className="font-bold mt-0">Akun Demo (fiktif)</p>
            <ul className="m-0 pl-4 text-sm">
              {state?.users.filter((x) => x.isActive).map((x) => <li key={x.id}><code>{x.username}</code> / <code>{x.demoPassword}</code> — {x.role === 'CASHIER' ? 'Kasir' : x.role === 'BACK_OFFICE' ? 'Back Office' : 'Super Admin'}</li>)}
            </ul>
          </Card>
        </div>
      </Page>
    </>
  );
}
export function Login() { return <Gate><Inner /></Gate>; }
