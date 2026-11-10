// Autentikasi DEMO (Security.md §3). Bukan keamanan produksi.
import type { Role, User } from './types';

export const SESSION_HOURS = 8; // A-11
export interface Session { userId: string; role: Role; loginAt: string; expiresAt: string }

/** Gagal apa pun (user tak ada / nonaktif / password salah) → null; tidak membocorkan penyebab. */
export function authenticate(users: User[], username: string, password: string): User | null {
  const u = users.find((x) => x.username.toLowerCase() === username.trim().toLowerCase());
  return u && u.isActive && u.demoPassword === password ? u : null;
}
export function makeSession(u: User, nowIso: string): Session {
  return { userId: u.id, role: u.role, loginAt: nowIso, expiresAt: new Date(Date.parse(nowIso) + SESSION_HOURS * 3600000).toISOString() };
}
/** Validasi ulang: belum kedaluwarsa, pengguna masih ada, aktif, dan role sama. */
export function isSessionValid(s: Session | null, users: User[], nowIso: string): boolean {
  if (!s || Date.parse(s.expiresAt) <= Date.parse(nowIso)) return false;
  const u = users.find((x) => x.id === s.userId);
  return !!u && u.isActive && u.role === s.role;
}
export function loginDelayMs(failedAttempts: number): number { return failedAttempts >= 3 ? 2000 : 0; }
