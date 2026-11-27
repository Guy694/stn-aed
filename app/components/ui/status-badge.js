import { cx } from './cx';

export const statusToneClasses = {
  success: 'border-success/25 bg-success-soft text-success',
  warning: 'border-warning/25 bg-warning-soft text-warning',
  danger: 'border-danger/25 bg-danger-soft text-danger',
  info: 'border-info/25 bg-info-soft text-info',
  neutral: 'border-neutral/20 bg-neutral-soft text-neutral',
  brand: 'border-brand/15 bg-accent text-brand',
};

// Status pill: always icon + text, never colour alone.
export function StatusBadge({ tone = 'neutral', icon: Icon, children, size = 'md', className }) {
  return (
    <span
      className={cx(
        'inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-[0.8125rem]',
        statusToneClasses[tone] || statusToneClasses.neutral,
        className,
      )}
    >
      {Icon ? <Icon aria-hidden="true" className={size === 'sm' ? 'size-3.5 shrink-0' : 'size-4 shrink-0'} /> : null}
      {children}
    </span>
  );
}

export default StatusBadge;
