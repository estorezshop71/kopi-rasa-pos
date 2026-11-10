import { CashierPaymentClient } from './client';

export function generateStaticParams() {
  return [{ orderId: 'preview' }];
}

export default function Page() {
  return <CashierPaymentClient />;
}
