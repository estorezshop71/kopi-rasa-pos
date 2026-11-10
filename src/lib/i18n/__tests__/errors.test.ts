import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { id } from '../id';

// Setiap `reason` yang bisa dilempar domain HARUS punya teks Indonesia.
describe('pemetaan error', () => {
  it('semua reason di orders.ts & money.ts terpetakan', () => {
    const dir = join(__dirname, '../../../domain');
    const src = ['orders.ts', 'money.ts', 'admin.ts'].map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    const reasons = [...src.matchAll(/DomainError\('[A-Z_]+',\s*'([A-Z_]+)'/g)].map((m) => m[1] as string);
    expect(reasons.length > 15).toBe(true);
    const missing = [...new Set(reasons)].filter((r) => !id.errors.reason[r]);
    expect(missing).toEqual([]);
  });
  it('semua kode validator terpetakan', () => {
    const src = readFileSync(join(__dirname, '../../../domain/validators.ts'), 'utf8');
    const codes = [...src.matchAll(/'((?:REQUIRED|TOO_LONG|INVALID|NEGATIVE|NOT_INTEGER|DUPLICATE|INACTIVE|HOST_NOT_ALLOWED))'/g)].map((m) => m[1] as string);
    expect([...new Set(codes)].filter((c) => !id.errors.field[c])).toEqual([]);
  });
});
