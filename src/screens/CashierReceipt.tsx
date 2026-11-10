'use client';
import Link from 'next/link';
import { Printer } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { Receipt } from '../components/Receipt';
import { Button, EmptyState, Skeleton } from '../components/ui';
import { buildReceipt } from '../features/receipt';
import { id as T } from '../lib/i18n/id';

export function CashierReceipt({ transactionId }: { transactionId: string }) {
  const { state } = useApp();
  if (!state) return <div className="main-pad"><Skeleton h={300} /></div>;
  const tx = state.transactions.find((t) => t.id === transactionId);
  const o = tx && state.orders.find((x) => x.id === tx.orderId);
  if (!tx || !o) return <div className="main-pad"><EmptyState title="Struk tidak ditemukan" action={<Link href="/cashier/transactions" className="btn btn-primary">Kembali</Link>} /></div>;
  const r = buildReceipt(o, tx, state.settings, state.users.find((u) => u.id === tx.cashierId)?.displayName ?? '-');
  const triggerPrint = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
      window.print();
    }
  };
  return (
    <div className="main-pad" style={{ maxWidth: 420 }}>
      <div className="no-print flex gap-2 mb-3"><Link href="/cashier/transactions" className="btn btn-outline">Kembali</Link><Button onClick={triggerPrint}><Printer size={18} aria-hidden="true" /> {T.action.reprint}</Button></div>
      <Receipt r={r} />
    </div>
  );
}
