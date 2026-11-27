import Link from 'next/link';
import { cx } from './cx';

// Underline view tabs. Tabs with `href` render links, otherwise buttons with onClick.
// The active tab gets a 2px brand underline and aria-current="page".
export function ViewTabs({ tabs = [], active, label = 'มุมมอง', className }) {
  return (
    <nav aria-label={label} className={cx('border-b border-border', className)}>
      <ul className="-mb-px flex gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = tab.key === active;
          const cls = cx(
            'inline-flex h-10 items-center whitespace-nowrap border-b-2 px-3 text-sm font-semibold transition-colors',
            isActive
              ? 'border-brand text-brand'
              : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
          );
          return (
            <li key={tab.key} className="shrink-0">
              {tab.href ? (
                <Link href={tab.href} className={cls} aria-current={isActive ? 'page' : undefined}>
                  {tab.label}
                </Link>
              ) : (
                <button type="button" onClick={tab.onClick} className={cls} aria-current={isActive ? 'page' : undefined}>
                  {tab.label}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default ViewTabs;
