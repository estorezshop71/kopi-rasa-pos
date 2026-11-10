/** Format tampilan. Uang disimpan integer; format hanya di sini (Agents.md §6.2). */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}Rp ${String(Math.abs(Math.trunc(amount))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/** "09 Nov 2026, 14:45 WIB" */
export function formatTanggalWIB(iso: string): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric',
  }).format(d);
  const time = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(d).replace('.', ':');
  return `${date}, ${time} WIB`;
}
