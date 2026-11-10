import { CashierReceiptClient } from './client';

export function generateStaticParams() {
  return [{ transactionId: 'preview' }];
}

export default function Page() {
  return <CashierReceiptClient />;
}
