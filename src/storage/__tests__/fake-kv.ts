import type { KV } from '../storage-adapter';
export class FakeKV implements KV {
  map = new Map<string, string>();
  failSetOnNth: number | null = null; // 1-based; melempar QuotaExceededError
  sets = 0;
  getItem(k: string) { return this.map.has(k) ? (this.map.get(k) as string) : null; }
  setItem(k: string, v: string) {
    this.sets++;
    if (this.failSetOnNth !== null && this.sets === this.failSetOnNth) {
      const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e;
    }
    this.map.set(k, v);
  }
  removeItem(k: string) { this.map.delete(k); }
}
