import { cx } from './cx';

// Dashed box that says what to do next, not just "no data".
export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div
      className={cx(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center',
        className,
      )}
    >
      {Icon ? <Icon className="mb-3 size-10 text-muted-foreground" aria-hidden="true" /> : null}
      <p className="font-medium text-brand">{title}</p>
      {description ? <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export default EmptyState;
