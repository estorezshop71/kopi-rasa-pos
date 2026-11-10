import type { ReactNode } from 'react';
import { Gate } from '../AppProvider';
import { Header } from '../../components/Shell';

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  return (
    <Gate roles={['SUPER_ADMIN']}>
      <Header badge="Super Admin" />
      <main>{children}</main>
    </Gate>
  );
}
