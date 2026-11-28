import 'server-only';
import { getSession } from './session';
import { getUserModulePermissions } from './module-permissions';
import { forbiddenResponse, unauthorizedResponse } from './auth-guards';
import { reportAccess } from './aed-report-access';

export async function requireReportAccess(manage = false) {
  const session = await getSession();
  if (!session) return { response: unauthorizedResponse() };
  const permissions = session.role === 'admin' ? {} : await getUserModulePermissions(session.userId, session.role);
  const access = reportAccess(session.role, permissions);
  if (!(manage ? access.canManage : access.canReport)) return { response: forbiddenResponse(), session };
  return { session, ...access };
}
