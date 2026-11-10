'use client';
import { Armchair, CircleCheck, Clock, Users } from 'lucide-react';
import type { DiningTable } from '../domain/types';
import { id } from '../lib/i18n/id';
import { cx } from './ui';

const ICON = { AVAILABLE: CircleCheck, RESERVED: Clock, OCCUPIED: Users } as const;
/** Status = warna + ikon + teks (tidak hanya warna). Hanya meja Tersedia yang dapat dipilih. */
export function TableMap({ tables, selectedId, onSelect, onRelease }: {
  tables: DiningTable[]; selectedId?: string | null; onSelect?: (t: DiningTable) => void; onRelease?: (t: DiningTable) => void;
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))' }} role="list" aria-label="Peta meja">
      {tables.map((t) => {
        const Icon = ICON[t.status];
        const pickable = !!onSelect && t.status === 'AVAILABLE';
        return (
          <div key={t.id} role="listitem" className="grid gap-1">
            <button type="button" className={cx('table-cell', `table-${t.status}`)} disabled={!pickable} aria-pressed={selectedId === t.id}
              onClick={() => onSelect?.(t)} aria-label={`Meja ${String(t.number).padStart(2, '0')}, ${id.tableStatus[t.status]}`}
              style={selectedId === t.id ? { background: 'var(--primary-soft)' } : undefined}>
              <Armchair size={18} aria-hidden="true" /> Meja {String(t.number).padStart(2, '0')}
              <div className="text-xs"><Icon size={12} aria-hidden="true" /> {id.tableStatus[t.status]}</div>
            </button>
            {onRelease && t.status !== 'AVAILABLE' && <button type="button" className="btn btn-outline" style={{ minHeight: 36, fontSize: 13 }} onClick={() => onRelease(t)}>{id.action.releaseTable}</button>}
          </div>
        );
      })}
    </div>
  );
}
