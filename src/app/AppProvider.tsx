'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, Suspense, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { authenticate, isSessionValid, loginDelayMs, makeSession, type Session } from '../domain/auth';
import { canAccessRoute, defaultRouteFor } from '../domain/permissions';
import type { Actor, Ctx, Role } from '../domain/types';
import { commit, browserLock, loadState, resetDemoData, type Env } from '../storage/store';
import type { AppState } from '../storage/state';
import { clearSession, readSession, readTheme, writeSession, writeTheme, type Theme } from '../storage/prefs';
import { fetchSupabaseState, syncChangesToSupabase, subscribeToSupabaseRealtime } from '../storage/supabase-sync';
import { errorMessage } from '../lib/i18n/errors';
import { id } from '../lib/i18n/id';
import { Button, ErrorState, Skeleton } from '../components/ui';
import type { KV } from '../storage/storage-adapter';

type Status = 'loading' | 'ready' | 'corrupt' | 'unavailable';
interface Toast { id: number; text: string; kind: 'ok' | 'error' }
export interface AppCtx {
  status: Status; state: AppState | null; corruptKeys: string[]; session: Session | null; actor: Actor | undefined;
  theme: Theme; toggleTheme: () => void; kv: KV | null;
  /** Jalankan aturan domain secara atomik. Mengembalikan state baru atau null bila gagal (toast otomatis). */
  act: (fn: (s: AppState, ctx: Ctx, actor: Actor | undefined) => Partial<AppState>) => Promise<AppState | null>;
  login: (u: string, p: string) => Promise<boolean>; logout: () => void; resetData: () => void;
  toast: (text: string, kind?: 'ok' | 'error') => void;
}
const C = createContext<AppCtx | null>(null);
/** Diekspor agar tes render dapat menyuplai nilai palsu. */
export const AppContext = C;
export function useApp(): AppCtx { const c = useContext(C); if (!c) throw new Error('useApp di luar AppProvider'); return c; }

export function AppProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [state, setState] = useState<AppState | null>(null);
  const [corruptKeys, setCorruptKeys] = useState<string[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [theme, setTheme] = useState<Theme>('light');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const envRef = useRef<Env | null>(null);
  const fails = useRef(0);

  const refresh = useCallback(() => {
    const env = envRef.current; if (!env) return;
    try {
      const l = loadState(env);
      if (l.status === 'ready') { setState(l.state); setStatus('ready'); } else { setCorruptKeys(l.keys); setStatus('corrupt'); }
    } catch { setStatus('unavailable'); }
  }, []);

  useEffect(() => {
    let kv: KV;
    try { kv = window.localStorage; kv.getItem('kopirasa:probe'); } catch { setStatus('unavailable'); return; }
    envRef.current = { kv, now: () => new Date().toISOString(), ...(browserLock() ? { withLock: browserLock() } : {}) } as Env;
    refresh(); setSession(readSession(kv));

    let active = true;
    void fetchSupabaseState().then((remoteState) => {
      if (remoteState && active) {
        setState(remoteState);
        setStatus('ready');
        if (envRef.current) void commit(envRef.current, () => remoteState);
      }
    });

    const unsubRealtime = subscribeToSupabaseRealtime(() => {
      if (!active) return;
      void fetchSupabaseState().then((latest) => {
        if (latest && active) {
          setState(latest);
          if (envRef.current) void commit(envRef.current, () => latest);
        }
      });
    });

    const onStorage = (e: StorageEvent) => { if (e.key === null || e.key.startsWith('kopirasa:v1:')) { refresh(); setSession(readSession(kv)); } };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      unsubRealtime();
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  // Validasi ulang sesi tiap state/sesi berubah (Security.md §3)
  useEffect(() => {
    const kv = envRef.current?.kv; if (!kv || !state || !session) return;
    if (!isSessionValid(session, state.users, new Date().toISOString())) { clearSession(kv); setSession(null); }
  }, [state, session]);

  // Tema per pengguna; default mengikuti prefers-color-scheme
  useEffect(() => {
    const kv = envRef.current?.kv; if (!kv) return;
    const stored = readTheme(kv, session?.userId ?? 'guest');
    const t: Theme = stored ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setTheme(t);
  }, [session?.userId, status]);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  const toast = useCallback((text: string, kind: 'ok' | 'error' = 'ok') => {
    const t: Toast = { id: Date.now() + Math.random(), text, kind };
    setToasts((x) => [...x, t]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== t.id)), 4000);
  }, []);

  const actor: Actor | undefined = useMemo(() => (session ? { userId: session.userId, role: session.role } : undefined), [session]);

  const act: AppCtx['act'] = useCallback(async (fn) => {
    const env = envRef.current; if (!env) return null;
    const ctx: Ctx = { now: new Date().toISOString(), newId: () => crypto.randomUUID() };
    try {
      let computedChanges: Partial<AppState> = {};
      const next = await commit(env, (s) => {
        computedChanges = fn(s, ctx, actor);
        return { ...s, ...computedChanges } as AppState;
      });
      setState(next);
      void syncChangesToSupabase(computedChanges);
      return next;
    } catch (e) { toast(errorMessage(e), 'error'); return null; }
  }, [actor, toast]);

  const login: AppCtx['login'] = useCallback(async (u, p) => {
    const env = envRef.current; if (!env || !state) return false;
    const wait = loginDelayMs(fails.current); if (wait) await new Promise((r) => setTimeout(r, wait));
    const user = authenticate(state.users, u, p);
    if (!user) { fails.current += 1; return false; }
    fails.current = 0;
    const s = makeSession(user, new Date().toISOString());
    if (!writeSession(env.kv, s)) { toast(id.errors.storage.UNAVAILABLE as string, 'error'); return false; }
    setSession(s); return true;
  }, [state, toast]);

  const logout = useCallback(() => { const kv = envRef.current?.kv; if (kv) clearSession(kv); setSession(null); }, []);
  const resetData = useCallback(() => {
    const env = envRef.current; if (!env) return;
    try { setState(resetDemoData(env)); setStatus('ready'); setCorruptKeys([]); toast('Data demo berhasil disetel ulang'); } catch (e) { toast(errorMessage(e), 'error'); }
  }, [toast]);
  const toggleTheme = useCallback(() => {
    const kv = envRef.current?.kv; const t: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(t); if (kv) writeTheme(kv, session?.userId ?? 'guest', t);
  }, [theme, session?.userId]);

  const value: AppCtx = { status, state, corruptKeys, session, actor, theme, toggleTheme, kv: envRef.current?.kv ?? null, act, login, logout, resetData, toast };
  return (
    <C.Provider value={value}>
      {children}
      <div aria-live="polite" style={{ position: 'fixed', top: 12, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 60, pointerEvents: 'none' }}>
        {toasts.map((t) => <div key={t.id} className={t.kind === 'error' ? 'toast toast-error' : 'toast'} role={t.kind === 'error' ? 'alert' : 'status'}>{t.text}</div>)}
      </div>
    </C.Provider>
  );
}

/** Menangani loading/rusak/tidak tersedia, dan (bila `roles`) guard rute demo. */
function GateInner({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { status, session, resetData } = useApp();
  const path = usePathname(); const router = useRouter();
  const role = session?.role ?? null;
  const allowed = roles ? canAccessRoute(role, path) && !!role && roles.includes(role) : true;
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (status === 'ready' && !allowed) router.replace(role ? defaultRouteFor(role) : '/login');
  }, [status, allowed, role, router]);
  if (status === 'loading') return <div className="main-pad"><Skeleton h={120} /><div style={{ height: 12 }} /><Skeleton h={240} /></div>;
  if (status === 'unavailable') return <div className="main-pad"><ErrorState message={id.errors.storage.UNAVAILABLE as string} /></div>;
  if (status === 'corrupt') {
    return (
      <div className="main-pad"><ErrorState message={id.errors.storage.CORRUPT as string} action={
        confirm ? <div className="flex gap-2 justify-center"><Button variant="danger" onClick={resetData}>Ya, setel ulang</Button><Button variant="outline" onClick={() => setConfirm(false)}>Batal</Button></div>
          : <Button variant="outline" onClick={() => setConfirm(true)}>Setel Ulang Data Demo</Button>} /></div>
    );
  }
  if (!allowed) return null;
  return <>{children}</>;
}

export function Gate({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  return (
    <Suspense fallback={<div className="main-pad"><Skeleton h={120} /><div style={{ height: 12 }} /><Skeleton h={240} /></div>}>
      <GateInner roles={roles}>{children}</GateInner>
    </Suspense>
  );
}
