import type { ReactNode } from 'react';
import { Gate } from '../AppProvider';
import { BackofficeNav, Header } from '../../components/Shell';

export default function BackofficeLayout({ children }: { children: ReactNode }) {
  return (
    <Gate roles={['BACK_OFFICE']}>
      <Header badge="Back Office" />
      <BackofficeNav />
      <main>{children}</main>
    </Gate>
  );
}
