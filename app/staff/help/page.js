import { redirect } from 'next/navigation';
import { PageHeader } from '@/app/components/ui/page-header';
import { manualFor } from '@/app/lib/help/manual';
import { getUserModulePermissions } from '@/app/lib/module-permissions';
import { getSession } from '@/app/lib/session';
import HelpManual from './HelpManual';
import PrintButton, { HelpTourButton } from './PrintButton';
import './help.css';

export default async function HelpPage() {
  const session = await getSession();
  if (!session) redirect('/login');
  const permissions = await getUserModulePermissions(session.userId, session.role);
  const topics = manualFor({ role: session.role, permissions });

  return (
    <article data-help-manual className="mx-auto max-w-4xl">
      <PageHeader title="คู่มือการใช้งาน" description="ค้นหาวิธีทำงานตามสิทธิ์ของคุณ หรือเปิดคำแนะนำทีละขั้นเพื่อดูตำแหน่งของเมนู"
        actions={<div data-help-screen-only className="flex flex-wrap gap-2"><HelpTourButton /><PrintButton /></div>} />
      <HelpManual topics={topics} />
    </article>
  );
}
