import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import StaffShellFrame from '@/app/components/shell/StaffShellFrame';
import { getUserModulePermissions } from '@/app/lib/module-permissions';
import { getSession } from '@/app/lib/session';
import { buildStaffNav } from '@/app/lib/staff-nav';
import { getNavBadges } from '@/app/lib/staff-summary';

// One shell for every signed-in user (admin and staff). The menu only lists
// what this account may open. `tour` is an optional slot rendered inside the frame.
export default async function StaffShell({ children, tour = null }) {
  const session = await getSession();
  if (!session) redirect('/login');

  const [permissions, badges, cookieStore] = await Promise.all([
    getUserModulePermissions(session.userId, session.role),
    getNavBadges({ role: session.role }),
    cookies(),
  ]);
  const initialCollapsed = cookieStore.get('stnaed_sidebar_collapsed')?.value === '1';
  const nav = buildStaffNav({ role: session.role, permissions });
  const user = {
    id: session.userId,
    name: session.fullName || session.username || 'ผู้ใช้งาน',
    role: session.role,
  };

  return (
    <StaffShellFrame nav={nav} badges={badges} user={user} permissions={permissions} tour={tour} initialCollapsed={initialCollapsed}>
      {children}
    </StaffShellFrame>
  );
}
