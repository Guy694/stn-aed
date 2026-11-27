import { cx } from './cx';

// Scroll container for wide tables so the page itself never overflows.
export function TableRegion({ label, children, className }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={cx('max-w-full overflow-x-auto', className)}>
      {children}
    </div>
  );
}

export default TableRegion;
