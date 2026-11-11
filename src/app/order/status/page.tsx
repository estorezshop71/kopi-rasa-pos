'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CustomerStatus } from '../../../screens/CustomerStatus';

function CustomerStatusContent() {
  const sp = useSearchParams();
  const orderId = sp.get('orderId') ?? '';
  return <CustomerStatus orderId={orderId} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="main-pad"><div className="skeleton" style={{ height: 300 }} /></div>}>
      <CustomerStatusContent />
    </Suspense>
  );
}
