'use client';
import { useParams } from 'next/navigation';
import { CashierReceipt } from '../../../../screens/CashierReceipt';

export function CashierReceiptClient() {
  const p = useParams<{ transactionId?: string }>();
  let id = p?.transactionId;
  if ((!id || id === 'preview') && typeof window !== 'undefined') {
    const parts = window.location.pathname.split('/cashier/receipt/');
    if (parts[1]) id = parts[1].split('/')[0].split('?')[0];
  }
  return <CashierReceipt transactionId={String(id || '')} />;
}
