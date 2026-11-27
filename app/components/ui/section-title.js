import { cx } from './cx';

export function SectionTitle({ children, actions, id, className }) {
  return (
    <div className={cx('mb-3 flex flex-wrap items-center justify-between gap-3', className)}>
      <h2 id={id} className="min-w-0 text-lg">{children}</h2>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export default SectionTitle;
