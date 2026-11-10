'use client';
import { useParams } from 'next/navigation';
import { CustomerStatus } from '../../../../screens/CustomerStatus';

export function CustomerStatusClient() {
  const p = useParams<{ orderId: string }>();
  return <CustomerStatus orderId={String(p.orderId)} />;
}
