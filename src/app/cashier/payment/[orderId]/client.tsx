'use client';
import { useParams } from 'next/navigation';
import { CashierPayment } from '../../../../screens/CashierPayment';

export function CashierPaymentClient() {
  const p = useParams<{ orderId?: string }>();
  let id = p?.orderId;
  if ((!id || id === 'preview') && typeof window !== 'undefined') {
    const parts = window.location.pathname.split('/cashier/payment/');
    if (parts[1]) id = parts[1].split('/')[0].split('?')[0];
  }
  return <CashierPayment orderId={String(id || '')} />;
}
