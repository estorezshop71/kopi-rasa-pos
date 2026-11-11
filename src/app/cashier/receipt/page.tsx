'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CashierReceipt } from '../../../screens/CashierReceipt';

function CashierReceiptContent() {
  const sp = useSearchParams();
  const id = sp.get('id') ?? sp.get('transactionId') ?? '';
  return <CashierReceipt transactionId={id} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="main-pad"><div className="skeleton" style={{ height: 300 }} /></div>}>
      <CashierReceiptContent />
    </Suspense>
  );
}
