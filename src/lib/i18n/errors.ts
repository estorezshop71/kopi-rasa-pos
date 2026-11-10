// Pemetaan error → teks Indonesia. Pesan mentah (stack, kode storage) TIDAK pernah ditampilkan ke pengguna.
import { id } from './id';
import { DomainError } from '../../domain/errors';
import { StorageError } from '../../storage/storage-adapter';

export function errorMessage(e: unknown): string {
  if (e instanceof DomainError) return id.errors.reason[e.reason] ?? id.errors.generic;
  if (e instanceof StorageError) return id.errors.storage[e.kind] ?? id.errors.generic;
  return id.errors.generic;
}
export function fieldErrorMessage(code: string): string {
  return id.errors.field[code] ?? id.errors.generic;
}
