export type DomainErrorCode = 'INVALID_TRANSITION' | 'VALIDATION' | 'FORBIDDEN' | 'CONFLICT' | 'NOT_FOUND';

/**
 * Error domain. `reason` adalah kunci mesin (mis. CASH_SHORT) yang dipetakan UI ke teks
 * Indonesia lewat src/lib/i18n/id.ts — pesan error tidak ditampilkan mentah ke pengguna.
 */
export class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly reason: string;
  readonly details?: Record<string, unknown>;
  constructor(code: DomainErrorCode, reason: string, details?: Record<string, unknown>) {
    super(`${code}:${reason}`);
    this.name = 'DomainError';
    this.code = code;
    this.reason = reason;
    if (details) this.details = details;
  }
}
