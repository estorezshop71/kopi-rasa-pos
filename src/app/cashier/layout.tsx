import type { ReactNode } from 'react';
import { Gate } from '../AppProvider';
import { CashierNav, CashierTopLinks, Header } from '../../components/Shell';

export default function CashierLayout({ children }: { children: ReactNode }) {
  return (
    <Gate roles={['CASHIER']}>
      <Header badge="POS" />
      <CashierTopLinks />
      <main>{children}</main>
      <CashierNav />
    </Gate>
  );
}
