'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CashierPayment } from '../../../screens/CashierPayment';

function CashierPaymentContent() {
  const sp = useSearchParams();
  const orderId = sp.get('orderId') ?? '';
  return <CashierPayment orderId={orderId} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="main-pad"><div className="skeleton" style={{ height: 300 }} /></div>}>
      <CashierPaymentContent />
    </Suspense>
  );
}
