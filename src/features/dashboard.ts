import { dailySeries, rangeFor, summarize, type RangeKind } from '../domain/reports';
import type { World } from '../domain/types';

export function dashboardModel(w: World, kind: RangeKind, nowIso: string) {
  const range = rangeFor(kind, nowIso);
  const s = summarize(w, range);
  const series = dailySeries(w, nowIso, 7);
  const max = Math.max(1, ...series.map((d) => d.revenue));
  const peak = series.reduce((m, d, i) => (d.revenue > (series[m]?.revenue ?? -1) ? i : m), 0);
  const recent = [...w.transactions].sort((a, b) => b.paidAt.localeCompare(a.paidAt)).slice(0, 5);
  const total = Object.values(s.byMethod).reduce((a, b) => a + b, 0);
  const methods = (Object.keys(s.byMethod) as (keyof typeof s.byMethod)[]).map((m) => ({ method: m, amount: s.byMethod[m], pct: total ? Math.round((s.byMethod[m] / total) * 100) : 0 }));
  return { range, summary: s, bars: series.map((d, i) => ({ ...d, heightPct: Math.round((d.revenue / max) * 100), isPeak: i === peak && d.revenue > 0 })), methods, recent };
}
