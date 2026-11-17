'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function NotFound() {
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname;

    // Redirect legacy dynamic payment URL
    if (path.startsWith('/cashier/payment/')) {
      const rest = path.slice('/cashier/payment/'.length);
      const id = rest.split('/')[0].split('?')[0];
      if (id && id !== 'preview') {
        setRedirecting(true);
        window.location.replace(`/cashier/payment?orderId=${encodeURIComponent(id)}`);
        return;
      }
      setRedirecting(true);
      window.location.replace('/cashier/orders');
      return;
    }

    // Redirect legacy dynamic receipt URL
    if (path.startsWith('/cashier/receipt/')) {
      const rest = path.slice('/cashier/receipt/'.length);
      const id = rest.split('/')[0].split('?')[0];
      if (id && id !== 'preview') {
        setRedirecting(true);
        window.location.replace(`/cashier/receipt?id=${encodeURIComponent(id)}`);
        return;
      }
      setRedirecting(true);
      window.location.replace('/cashier/orders');
      return;
    }

    // Redirect legacy dynamic order status URL
    if (path.startsWith('/order/status/')) {
      const rest = path.slice('/order/status/'.length);
      const id = rest.split('/')[0].split('?')[0];
      if (id && id !== 'preview') {
        setRedirecting(true);
        window.location.replace(`/order/status?orderId=${encodeURIComponent(id)}`);
        return;
      }
      setRedirecting(true);
      window.location.replace('/order');
      return;
    }

    // Redirect stray /cashier/orders/... to /cashier/orders
    if (path.startsWith('/cashier/orders/')) {
      setRedirecting(true);
      window.location.replace('/cashier/orders');
      return;
    }
  }, []);

  return (
    <div className="main-pad text-center py-12">
      {redirecting ? (
        <p className="muted">Mengalihkan ke halaman terkait...</p>
      ) : (
        <>
          <h1 className="font-display text-2xl mb-2">Halaman Tidak Ditemukan</h1>
          <p className="muted mb-4">Halaman yang Anda tuju tidak tersedia.</p>
          <div className="flex gap-2 justify-center">
            <Link href="/cashier/orders" className="btn btn-primary">Menu Kasir</Link>
            <Link href="/order" className="btn btn-outline">Menu Pelanggan</Link>
          </div>
        </>
      )}
    </div>
  );
}
