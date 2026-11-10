'use client';
import { useParams } from 'next/navigation';
import { CashierReceipt } from '../../../../screens/CashierReceipt';

export function CashierReceiptClient() {
  const p = useParams<{ transactionId: string }>();
  return <CashierReceipt transactionId={String(p.transactionId)} />;
}
