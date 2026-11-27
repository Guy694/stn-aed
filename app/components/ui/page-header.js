import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cx } from './cx';

// Page title row: optional breadcrumb, h1, description, actions on the right.
// `flush` drops the bottom margin (for parents that already space children).
export function PageHeader({ breadcrumb, title, description, actions, flush = false, className }) {
  return (
    <div className={cx(!flush && 'mb-6', 'flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {breadcrumb && breadcrumb.length > 0 ? (
          <nav aria-label="เส้นทาง" className="mb-1 text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-1">
              {breadcrumb.map((item, i) => {
                const last = i === breadcrumb.length - 1;
                return (
                  <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-1">
                    {item.href && !last ? (
                      <Link href={item.href} className="rounded hover:text-brand hover:underline underline-offset-4">
                        {item.label}
                      </Link>
                    ) : (
                      <span aria-current={last ? 'page' : undefined} className={last ? 'text-foreground' : undefined}>
                        {item.label}
                      </span>
                    )}
                    {!last ? <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" /> : null}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}
        <h1 className="break-words text-2xl sm:text-[1.75rem]">{title}</h1>
        {description ? <p className="mt-1 max-w-3xl text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export default PageHeader;
