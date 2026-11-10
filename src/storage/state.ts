import type { Category, User, World } from '../domain/types';
/** World (aturan bisnis) + koleksi master yang tidak dibutuhkan state machine. */
export type AppState = World & { categories: Category[]; users: User[]; seededAt: string };
