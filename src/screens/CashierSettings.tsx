'use client';
import { useApp } from '../app/AppProvider';
import { Button, Card } from '../components/ui';
import { LogoutButton } from '../components/Shell';

/** Setelan kasir (A-14): hanya tema dan keluar. */
export function CashierSettings() {
  const { theme, toggleTheme } = useApp();
  return (
    <div className="main-pad" style={{ maxWidth: 480 }}>
      <h1 className="font-display text-2xl">Setelan</h1>
      <Card>
        <p className="font-bold mt-0">Tema</p>
        <Button variant="outline" onClick={toggleTheme}>{theme === 'dark' ? 'Gunakan tema terang' : 'Gunakan tema gelap'}</Button>
        <p className="muted text-sm">Data hanya tersimpan di browser ini.</p>
        <LogoutButton />
      </Card>
    </div>
  );
}
