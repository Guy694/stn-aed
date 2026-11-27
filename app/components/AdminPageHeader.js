import { PageHeader } from '@/app/components/ui/page-header';
import { cx } from '@/app/components/ui/cx';

// Legacy wrapper kept for existing pages: renders the shared PageHeader.
// `icon` and `kicker` are accepted for backwards compatibility but ignored —
// the shell's breadcrumb already says which section the page belongs to.
export default function AdminPageHeader({
  kicker,
  icon,
  title,
  description,
  actions,
  breadcrumb,
  className = '',
  contentClassName = '',
}) {
  return (
    <PageHeader
      breadcrumb={breadcrumb}
      title={title}
      description={description}
      actions={actions}
      flush
      className={cx(className, contentClassName)}
    />
  );
}
