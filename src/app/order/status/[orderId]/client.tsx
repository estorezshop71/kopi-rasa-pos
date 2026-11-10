'use client';
import { useParams } from 'next/navigation';
import { CustomerStatus } from '../../../../screens/CustomerStatus';

export function CustomerStatusClient() {
  const p = useParams<{ orderId?: string }>();
  let id = p?.orderId;
  if ((!id || id === 'preview') && typeof window !== 'undefined') {
    const parts = window.location.pathname.split('/order/status/');
    if (parts[1]) id = parts[1].split('/')[0].split('?')[0];
  }
  return <CustomerStatus orderId={String(id || '')} />;
}
