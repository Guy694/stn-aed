import { redirect } from 'next/navigation';

import StaffShell from '@/app/components/shell/StaffShell';
import { getUserModulePermissions } from '@/app/lib/module-permissions';
import { getSession } from '@/app/lib/session';

export default async function MyReportsLayout({ children }) {
  const session = await getSession();
  if (!session) redirect('/login');

  if (session.role !== 'admin') {
    const permissions = await getUserModulePermissions(session.userId, session.role);
    if (!permissions.my_reports) redirect('/staff');
  }

  return <StaffShell>{children}</StaffShell>;
}
