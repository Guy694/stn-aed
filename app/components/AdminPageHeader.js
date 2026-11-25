// Page title row inside the staff shell: plain, compact, actions on the right.
// `kicker` is accepted for backwards compatibility but no longer rendered; the
// shell's breadcrumb already says which section the page belongs to.
export default function AdminPageHeader({
  kicker,
  title,
  description,
  icon: Icon,
  actions,
  className = '',
  contentClassName = '',
}) {
  return (
    <section className={`border-b border-slate-200 pb-4 ${className}`}>
      <div className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${contentClassName}`}>
        <div className="flex min-w-0 items-start gap-3">
          {Icon && (
            <span className="mt-0.5 flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-xl font-bold leading-tight text-slate-950 sm:text-2xl">{title}</h1>
            {description && (
              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">{description}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </section>
  );
}
