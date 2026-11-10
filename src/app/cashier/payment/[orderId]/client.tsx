'use client';
import { useParams } from 'next/navigation';
import { CashierPayment } from '../../../../screens/CashierPayment';

export function CashierPaymentClient() {
  const p = useParams<{ orderId: string }>();
  return <CashierPayment orderId={String(p.orderId)} />;
}
