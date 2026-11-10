'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Coffee, ChartColumn, ScrollText, Settings, Sun, Moon, UtensilsCrossed, LogOut } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { IconButton } from './ui';
import { id } from '../lib/i18n/id';

/** Logo dengan fallback ikon bila gambar gagal dimuat (Design.md §4). */
export function Logo({ name, src }: { name: string; src?: string | undefined }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="flex items-center gap-2">
      {src && !broken
        ? <img src={src} alt="" width={40} height={40} onError={() => setBroken(true)} style={{ borderRadius: 12 }} />
        : <span className="icon-btn" style={{ background: 'var(--primary-soft)' }} aria-hidden="true"><Coffee size={22} /></span>}
      <span className="font-display font-bold text-lg">{name}</span>
    </span>
  );
}

export function Header({ badge }: { badge?: string }) {
  const { state, session, theme, toggleTheme } = useApp();
  const name = state?.settings.businessName ?? 'Kopi & Rasa';
  const user = state?.users.find((u) => u.id === session?.userId);
  return (
    <header className="no-print flex items-center justify-between gap-3 px-4 py-3" style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
      <div>
        <div className="flex items-center gap-2"><Logo name={name} src={state?.settings.businessLogo} />{badge && <span className="badge">{badge}</span>}</div>
        {user && <div className="muted text-sm"><span style={{ color: 'var(--success)' }}>●</span> {user.displayName}</div>}
      </div>
      <IconButton label={theme === 'dark' ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'} onClick={toggleTheme}>{theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}</IconButton>
    </header>
  );
}

const CASHIER_NAV = [
  { href: '/cashier/pos', label: id.nav.kasir, Icon: UtensilsCrossed }, { href: '/cashier/orders', label: id.nav.orderAktif, Icon: ScrollText },
  { href: '/cashier/transactions', label: id.nav.laporan, Icon: ChartColumn }, { href: '/cashier/settings', label: id.nav.setelan, Icon: Settings },
];
export function CashierNav() {
  const path = usePathname();
  return (
    <nav className="nav-bottom cashier no-print" aria-label="Navigasi kasir">
      {CASHIER_NAV.map(({ href, label, Icon }) => <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}><Icon size={22} />{label}</Link>)}
    </nav>
  );
}
/** Desktop (≥1024px): navigasi kasir sebagai baris tautan di bawah header. */
export function CashierTopLinks() {
  const path = usePathname();
  return (
    <nav className="no-print hidden lg:flex gap-2 px-4 py-2" aria-label="Menu kasir">
      {CASHIER_NAV.map(({ href, label }) => <Link key={href} className="chip" href={href} aria-current={path.startsWith(href) ? "page" : undefined}>{label}</Link>)}
    </nav>
  );
}

const BO_NAV = [
  ['/backoffice/dashboard', 'Dashboard'], ['/backoffice/products', 'Produk'], ['/backoffice/categories', 'Kategori'],
  ['/backoffice/transactions', 'Transaksi'], ['/backoffice/reports', 'Laporan'], ['/backoffice/users', 'Pengguna'], ['/backoffice/settings', 'Pengaturan'],
] as const;
export function BackofficeNav() {
  const path = usePathname();
  return (
    <nav className="no-print flex gap-2 px-4 py-2" style={{ overflowX: 'auto' }} aria-label="Menu Back Office">
      {BO_NAV.map(([href, label]) => <Link key={href} className="chip" href={href} aria-current={path.startsWith(href) ? "page" : undefined}>{label}</Link>)}
    </nav>
  );
}

export function LogoutButton() {
  const { logout } = useApp();
  return <button type="button" className="btn btn-outline" onClick={logout}><LogOut size={18} /> Keluar</button>;
}
export function Page({ children }: { children: ReactNode }) { return <main className="main-pad">{children}</main>; }
