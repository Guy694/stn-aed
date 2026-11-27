import Link from 'next/link';
import { cx } from './cx';
import { dash } from '@/app/lib/format';

const toneClasses = {
  brand: 'bg-brand/8 text-brand',
  teal: 'bg-accent text-brand-2',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-info-soft text-info',
};

// KPI card: 48px tone icon box, label, large brand number + unit, hint.
// With `href` the whole card becomes a link.
export function KpiCard({ icon: Icon, tone = 'brand', label, value, unit, hint, href, className }) {
  const classes = cx(
    'surface flex min-w-0 flex-col items-start gap-2 p-4 sm:flex-row sm:gap-4 sm:p-5',
    href && 'transition-colors hover:border-brand-2/40 hover:bg-accent/30',
    className,
  );
  const body = (
    <>
      {Icon ? (
        <span
          className={cx('grid size-9 shrink-0 place-items-center rounded-lg sm:size-12 sm:rounded-xl', toneClasses[tone] || toneClasses.brand)}
          aria-hidden="true"
        >
          <Icon className="size-5 sm:size-6" />
        </span>
      ) : null}
      <div className="min-w-0 max-w-full">
        <p className="text-sm leading-snug text-muted-foreground">{label}</p>
        <p className="num mt-0.5 text-[1.375rem] font-semibold leading-tight text-brand sm:text-[1.75rem]">
          {dash(value)}
          {unit ? <span className="ml-1 text-sm font-medium text-muted-foreground sm:text-base">{unit}</span> : null}
        </p>
        {hint ? <div className="mt-1 text-xs text-muted-foreground sm:text-sm">{hint}</div> : null}
      </div>
    </>
  );
  if (href) {
    return (
      <Link href={href} className={classes}>
        {body}
      </Link>
    );
  }
  return <div className={classes}>{body}</div>;
}

export default KpiCard;
