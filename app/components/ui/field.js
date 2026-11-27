import { Children, cloneElement, isValidElement } from 'react';
import { ChevronDown } from 'lucide-react';
import { cx } from './cx';

const control =
  'w-full min-w-0 rounded-xl border border-input bg-card text-[0.95rem] text-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-brand-2 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-danger';

export function Input({ className, type = 'text', ...props }) {
  return <input type={type} className={cx(control, 'h-10 px-3', className)} {...props} />;
}

export function Textarea({ className, rows = 3, ...props }) {
  return <textarea rows={rows} className={cx(control, 'min-h-20 px-3 py-2 leading-6', className)} {...props} />;
}

// Native <select> — dependable on mobile and screen readers.
export function NativeSelect({ className, children, ...props }) {
  return (
    <div className={cx('relative min-w-0', className)}>
      <select className={cx(control, 'h-10 appearance-none pr-9 pl-3')} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}

// Label + control + hint/error. When the only child is an element, it gets
// id/aria-describedby/aria-invalid/required wired automatically.
export function Field({ label, required, hint, error, htmlFor, children, className }) {
  const hintId = htmlFor && hint && !error ? `${htmlFor}-hint` : undefined;
  const errorId = htmlFor && error ? `${htmlFor}-error` : undefined;
  const describedBy = errorId || hintId;

  let content = children;
  if (Children.count(children) === 1 && isValidElement(children)) {
    const p = children.props || {};
    content = cloneElement(children, {
      id: p.id ?? htmlFor,
      'aria-describedby': cx(p['aria-describedby'], describedBy) || undefined,
      'aria-invalid': p['aria-invalid'] ?? (error ? true : undefined),
      required: p.required ?? (required || undefined),
    });
  }

  return (
    <div className={cx('min-w-0 space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-brand">
        {label}
        {required ? (
          <>
            <span className="ml-0.5 text-danger" aria-hidden="true">*</span>
            <span className="sr-only">(จำเป็น)</span>
          </>
        ) : null}
      </label>
      {content}
      {hint && !error ? (
        <p id={hintId} className="text-sm text-muted-foreground">{hint}</p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-danger">{error}</p>
      ) : null}
    </div>
  );
}

export default Field;
