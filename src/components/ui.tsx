'use client';
import { useEffect, useRef, type ReactNode } from 'react';

export const cx = (...a: (string | false | null | undefined)[]): string => a.filter(Boolean).join(' ');

export function Button(p: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'outline' | 'danger' | 'ghost'; block?: boolean; disabled?: boolean; type?: 'button' | 'submit'; label?: string }) {
  return (
    <button type={p.type ?? 'button'} className={cx('btn', `btn-${p.variant ?? 'primary'}`, p.block && 'btn-block')} onClick={p.onClick} disabled={p.disabled} aria-label={p.label}>
      {p.children}
    </button>
  );
}
export function IconButton(p: { children: ReactNode; label: string; onClick?: () => void }) {
  return <button type="button" className="icon-btn" aria-label={p.label} title={p.label} onClick={p.onClick}>{p.children}</button>;
}
export function Chip(p: { children: ReactNode; selected: boolean; onClick: () => void }) {
  return <button type="button" className="chip" aria-pressed={p.selected} onClick={p.onClick}>{p.children}</button>;
}
export function Badge(p: { children: ReactNode; tone?: 'default' | 'success' | 'danger' | 'muted' }) {
  return <span className={cx('badge', p.tone && p.tone !== 'default' && `badge-${p.tone}`)}>{p.children}</span>;
}
export function Card(p: { children: ReactNode; className?: string }) { return <div className={cx('card', p.className)}>{p.children}</div>; }

export function Segmented<T extends string>(p: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={p.label}>
      {p.options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={p.value === o.value} onClick={() => p.onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

/** Modal: fokus dikunci ke dalam, Esc menutup (kecuali busy), fokus dikembalikan. */
export function Modal({ title, onClose, children, busy }: { title: string; onClose: () => void; children: ReactNode; busy?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])');
        if (f.length === 0) return;
        const first = f[0] as HTMLElement, last = f[f.length - 1] as HTMLElement;
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus(); };
  }, [busy, onClose]);
  return (
    <div className="overlay" role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="flex items-center justify-between gap-2 mb-3 no-print">
          <h2 className="font-display text-xl m-0">{title}</h2>
          <button type="button" className="icon-btn" aria-label="Tutup" onClick={onClose} disabled={busy}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Skeleton(p: { h?: number }) { return <div className="skeleton" style={{ height: p.h ?? 80 }} aria-hidden="true" />; }
export function EmptyState(p: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="card text-center" role="status">
      <p className="font-display text-lg m-0">{p.title}</p>
      {p.hint && <p className="muted mt-1">{p.hint}</p>}
      {p.action && <div className="mt-3">{p.action}</div>}
    </div>
  );
}
export function ErrorState(p: { message: string; action?: ReactNode }) {
  return (
    <div className="card text-center" role="alert">
      <p className="m-0" style={{ color: 'var(--danger)' }}>{p.message}</p>
      {p.action && <div className="mt-3">{p.action}</div>}
    </div>
  );
}
export function Field(p: { label: string; error?: string; id: string; children: (a: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }) {
  const eid = `${p.id}-err`;
  return (
    <div className="mb-3">
      <label htmlFor={p.id} className="block font-bold mb-1">{p.label}</label>
      {p.children({ id: p.id, 'aria-invalid': !!p.error, ...(p.error ? { 'aria-describedby': eid } : {}) })}
      {p.error && <div id={eid} className="field-error">{p.error}</div>}
    </div>
  );
}
