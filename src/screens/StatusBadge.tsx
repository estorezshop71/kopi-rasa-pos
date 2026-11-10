'use client';
import type { OrderStatus } from '../domain/types';
import { id } from '../lib/i18n/id';
import { Badge } from '../components/ui';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const tone = status === 'COMPLETED' ? 'success' : status === 'REJECTED' || status === 'CANCELLED' ? 'danger' : status === 'CONFIRMED' ? 'default' : 'muted';
  return <Badge tone={tone}>{id.orderStatus[status]}</Badge>;
}
