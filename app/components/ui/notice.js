import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cx } from './cx';

const tones = {
  success: { cls: 'border-success/25 bg-success-soft text-success', icon: CheckCircle2 },
  warning: { cls: 'border-warning/25 bg-warning-soft text-warning', icon: AlertTriangle },
  danger: { cls: 'border-danger/25 bg-danger-soft text-danger', icon: AlertCircle },
  info: { cls: 'border-info/25 bg-info-soft text-info', icon: Info },
  neutral: { cls: 'border-neutral/20 bg-neutral-soft text-neutral', icon: Info },
};

// Inline message box. Danger defaults to role="alert", everything else role="status".
export function Notice({ tone = 'info', title, children, role, icon, className }) {
  const t = tones[tone] || tones.info;
  const Icon = icon || t.icon;
  return (
    <div
      role={role || (tone === 'danger' ? 'alert' : 'status')}
      className={cx('flex items-start gap-2 rounded-xl border p-3 text-sm', t.cls, className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 break-words">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={title ? 'mt-0.5' : undefined}>{children}</div> : null}
      </div>
    </div>
  );
}

export default Notice;
