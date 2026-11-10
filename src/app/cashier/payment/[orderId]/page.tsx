'use client';
import { useParams } from 'next/navigation';
import { CashierPayment } from '../../../../screens/CashierPayment';
export default function Page() { const p = useParams<{ orderId: string }>(); return <CashierPayment orderId={String(p.orderId)} />; }
