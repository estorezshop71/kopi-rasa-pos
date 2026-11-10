'use client';
import { useParams } from 'next/navigation';
import { CustomerStatus } from '../../../../screens/CustomerStatus';
export default function Page() { const p = useParams<{ orderId: string }>(); return <CustomerStatus orderId={String(p.orderId)} />; }
