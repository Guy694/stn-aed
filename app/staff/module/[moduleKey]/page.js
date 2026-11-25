import { notFound, redirect } from 'next/navigation';

import { getUserModulePermissions } from '@/app/lib/module-permissions';
import { getStaffModuleByKey } from '@/app/lib/modules';
import { getSession } from '@/app/lib/session';

// Legacy module workspace URLs: the shared sidebar replaced these pages, so
// send people straight to the module's working page.
export default async function StaffModuleRedirect({ params }) {
  const { moduleKey } = await params;
  const session = await getSession();
  if (!session) redirect('/login');

  const moduleConfig = getStaffModuleByKey(moduleKey);
  if (!moduleConfig) notFound();

  const permissions = await getUserModulePermissions(session.userId, session.role);
  if (!permissions[moduleConfig.key]) redirect('/staff');

  redirect(moduleConfig.route);
}
