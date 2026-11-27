import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { cx } from './cx';

const base =
  'inline-flex shrink-0 items-center justify-center rounded-xl border border-transparent bg-clip-padding text-[0.95rem] font-medium whitespace-nowrap transition-colors select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4';

export const buttonVariantClasses = {
  default: 'bg-brand text-white hover:bg-[color-mix(in_oklch,var(--color-brand),black_15%)]',
  secondary: 'bg-brand-2 text-white hover:bg-[color-mix(in_oklch,var(--color-brand-2),black_12%)]',
  outline: 'border-border bg-background text-foreground hover:bg-muted',
  ghost: 'text-foreground hover:bg-muted',
  destructive: 'bg-danger/10 text-danger hover:bg-danger/20',
  link: 'text-brand underline-offset-4 hover:underline',
};

export const buttonSizeClasses = {
  default: 'h-10 gap-2 px-4',
  sm: 'h-9 gap-1.5 px-3 text-sm',
  lg: 'h-12 gap-2 px-5 text-base',
  icon: 'size-10',
};

export function buttonVariants({ variant = 'default', size = 'default', className } = {}) {
  return cx(
    base,
    buttonVariantClasses[variant] || buttonVariantClasses.default,
    buttonSizeClasses[size] || buttonSizeClasses.default,
    className,
  );
}

// Button. Pass `href` to render a next/link (no basePath in href).
// `loading` swaps in a spinner + loadingText and disables the control.
// Icon-only buttons (size="icon") must get an aria-label; it doubles as the tooltip.
export function Button({
  variant = 'default',
  size = 'default',
  loading = false,
  loadingText = 'กำลังดำเนินการ…',
  href,
  className,
  children,
  disabled,
  type = 'button',
  title,
  ...props
}) {
  const classes = buttonVariants({ variant, size, className });
  const label = props['aria-label'];
  const tooltip = title ?? (size === 'icon' ? label : undefined);
  const content = loading ? (
    <>
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      {size === 'icon' ? <span className="sr-only">{loadingText}</span> : loadingText}
    </>
  ) : (
    children
  );

  if (href !== undefined) {
    const inactive = disabled || loading;
    return (
      <Link
        href={href}
        className={classes}
        title={tooltip}
        aria-disabled={inactive || undefined}
        tabIndex={inactive ? -1 : undefined}
        {...props}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      title={tooltip}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {content}
    </button>
  );
}

export default Button;
