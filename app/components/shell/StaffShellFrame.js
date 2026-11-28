'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import GuidedTour from '@/app/components/help/GuidedTour';
import {
  AlertTriangle, BarChart3, Building2, ChevronsLeft, ChevronsRight, Compass, HeartPulse, Home,
  LifeBuoy, LogOut, Map, Menu, RadioTower, ScrollText, Settings2, Stethoscope, Users, X,
} from 'lucide-react';

import { Button } from '@/app/components/ui/button';
import { cx } from '@/app/components/ui/cx';
import { apiFetch, publicPath } from '@/app/lib/client-api';
import { startGuidedTour } from '@/app/lib/help/tour-events';
import { findActiveNavItem } from '@/app/lib/staff-nav';

const ICONS = {
  home: Home, chart: BarChart3, map: Map, building: Building2, aed: HeartPulse,
  dental: Stethoscope, station: RadioTower, report: AlertTriangle, users: Users,
  log: ScrollText, settings: Settings2, help: LifeBuoy,
};

// Read server-side by StaffShell so every section's layout renders the same width on first paint.
const COLLAPSE_COOKIE = 'stnaed_sidebar_collapsed';
const SIDEBAR_ID = 'staff-sidebar';

const roleLabel = (role) => (role === 'admin' ? 'ผู้ดูแลระบบ' : 'เจ้าหน้าที่');

function initials(name = '') {
  const clean = String(name).replace(/^(นาย|นางสาว|นาง|ดร\.)\s*/, '').trim();
  return clean.slice(0, 2) || 'ผู้';
}

function Brand({ compact = false, onNavigate }) {
  return (
    <Link
      href="/staff"
      onClick={onNavigate}
      aria-label="หน้าแรก ระบบเจ้าหน้าที่ สุขภาพสตูล"
      title={compact ? 'หน้าแรก' : undefined}
      className="flex min-w-0 items-center gap-3 rounded-xl"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white ring-1 ring-border">
        <Image src={publicPath('/img/logo.png')} alt="" width={32} height={32} className="size-8 object-contain" />
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[0.95rem] font-semibold text-brand">สุขภาพสตูล</span>
          <span className="block truncate text-xs text-muted-foreground">ระบบเจ้าหน้าที่</span>
        </span>
      )}
    </Link>
  );
}

function NavLink({ item, active, badge, collapsed, onNavigate }) {
  const Icon = ICONS[item.icon] || Home;
  const count = badge > 99 ? '99+' : badge;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      data-tour={`nav-${item.key}`}
      aria-current={active ? 'page' : undefined}
      title={collapsed ? item.label : undefined}
      className={cx(
        'group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium transition-colors',
        active ? 'bg-brand text-white' : 'text-foreground hover:bg-accent hover:text-brand',
        collapsed && 'justify-center px-0',
      )}
    >
      <Icon aria-hidden="true" className={cx('size-5 shrink-0', active ? 'text-white' : 'text-brand-2')} />
      {collapsed ? <span className="sr-only">{item.label}</span> : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {badge > 0 && (collapsed ? (
        <span
          aria-hidden="true"
          className={cx('absolute right-2 top-2 size-2 rounded-full', active ? 'bg-white' : 'bg-warning')}
        />
      ) : (
        <span aria-hidden="true" className={cx('num ml-auto rounded-full px-2 py-0.5 text-xs', active ? 'bg-white/20 text-white' : 'bg-warning-soft text-warning')}>
          {count}
        </span>
      ))}
      {badge > 0 && <span className="sr-only"> {count} รายการรอดำเนินการ</span>}
    </Link>
  );
}

function NavList({ nav, badges, activeKey, collapsed, onNavigate }) {
  return (
    <nav aria-label="เมนูหลัก" className="flex flex-col gap-5">
      {nav.map((group) => (
        <div key={group.key}>
          {collapsed ? (
            <span className="sr-only">{group.label}</span>
          ) : (
            <p className="mb-1.5 px-3 text-xs font-semibold text-muted-foreground">{group.label}</p>
          )}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <li key={item.key}>
                <NavLink
                  item={item}
                  active={item.key === activeKey}
                  badge={item.badge ? badges?.[item.badge] || 0 : 0}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserBox({ user, collapsed }) {
  return (
    <div
      className={cx('flex items-center gap-3 rounded-xl bg-muted p-3', collapsed && 'justify-center p-2')}
      title={collapsed ? `${user.name} · ${roleLabel(user.role)}` : undefined}
    >
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-sm font-semibold text-white">
        {initials(user.name)}
      </span>
      {collapsed ? (
        <span className="sr-only">{user.name} {roleLabel(user.role)}</span>
      ) : (
        <div className="min-w-0 text-sm leading-tight">
          <p className="truncate font-semibold text-brand">{user.name}</p>
          <p className="mt-0.5 truncate text-muted-foreground">{roleLabel(user.role)}</p>
        </div>
      )}
    </div>
  );
}

function TourButton({ collapsed, onClick }) {
  return (
    <Button
      variant="outline"
      size={collapsed ? 'icon' : 'default'}
      onClick={onClick}
      data-tour="nav-tour"
      aria-label={collapsed ? 'แนะนำการใช้งาน' : undefined}
      className={cx(collapsed ? 'mx-auto flex' : 'w-full justify-start')}
    >
      <Compass aria-hidden="true" />
      {!collapsed && 'แนะนำการใช้งาน'}
    </Button>
  );
}

function LogoutButton({ collapsed, onClick }) {
  return (
    <Button
      variant="destructive"
      size={collapsed ? 'icon' : 'default'}
      onClick={onClick}
      data-tour="nav-logout"
      aria-label={collapsed ? 'ออกจากระบบ' : undefined}
      className={cx(collapsed ? 'mx-auto flex' : 'w-full justify-start')}
    >
      <LogOut aria-hidden="true" />
      {!collapsed && 'ออกจากระบบ'}
    </Button>
  );
}

export default function StaffShellFrame({ nav, badges, user, permissions, initialCollapsed = false, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [openOn, setOpenOn] = useState(null);
  const drawerOpen = openOn !== null && openOn === pathname; // closes itself on navigation
  const drawerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const wasOpen = useRef(false);
  const active = findActiveNavItem(nav, pathname);

  const toggleCollapsed = () => {
    const next = !collapsed;
    document.cookie = `${COLLAPSE_COOKIE}=${next ? '1' : '0'}; path=/; max-age=31536000; SameSite=Lax`;
    setCollapsed(next);
  };

  // Drawer: Esc closes, focus moves into it on open and back to the menu button on close.
  useEffect(() => {
    if (!drawerOpen) {
      if (wasOpen.current) menuButtonRef.current?.focus();
      wasOpen.current = false;
      return undefined;
    }
    wasOpen.current = true;
    const onKey = (e) => { if (e.key === 'Escape') setOpenOn(null); };
    document.addEventListener('keydown', onKey);
    drawerRef.current?.querySelector('nav a')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const closeDrawer = () => setOpenOn(null);

  const logout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/login');
    router.refresh();
  };

  const navProps = { nav, badges, activeKey: active?.key };

  return (
    <div className="flex min-h-dvh w-full bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-card focus:px-4 focus:py-2 focus:font-medium focus:text-brand focus:shadow-card"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {/* Sidebar — desktop (lg+) */}
      <aside
        id={SIDEBAR_ID}
        className={cx(
          'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[84px]' : 'w-[280px]',
        )}
      >
        <div className={cx('flex h-16 flex-none items-center border-b border-border px-4', collapsed && 'justify-center px-2')}>
          <Brand compact={collapsed} />
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <NavList {...navProps} collapsed={collapsed} />
        </div>
        <div className="flex-none space-y-2 border-t border-border p-3">
          <TourButton collapsed={collapsed} onClick={startGuidedTour} />
          <UserBox user={user} collapsed={collapsed} />
          <LogoutButton collapsed={collapsed} onClick={logout} />
          <Button
            variant="ghost"
            size={collapsed ? 'icon' : 'default'}
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'ขยายเมนู' : undefined}
            aria-expanded={!collapsed}
            aria-controls={SIDEBAR_ID}
            className={cx(collapsed ? 'mx-auto flex' : 'w-full justify-start text-muted-foreground')}
          >
            {collapsed ? <ChevronsRight aria-hidden="true" /> : <><ChevronsLeft aria-hidden="true" /> ย่อเมนู</>}
          </Button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="เมนูหลัก">
          <button type="button" aria-label="ปิดเมนู" tabIndex={-1} onClick={closeDrawer} className="absolute inset-0 bg-foreground/40" />
          <div
            ref={drawerRef}
            className="absolute inset-y-0 left-0 flex w-[300px] max-w-[85vw] animate-[drawer-in_.22s_cubic-bezier(.22,1,.36,1)] flex-col bg-card ring-1 ring-foreground/10"
          >
            <div className="flex h-16 flex-none items-center justify-between gap-2 border-b border-border px-4">
              <Brand onNavigate={closeDrawer} />
              <Button variant="ghost" size="icon" aria-label="ปิดเมนู" onClick={closeDrawer}>
                <X aria-hidden="true" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <NavList {...navProps} collapsed={false} onNavigate={closeDrawer} />
            </div>
            <div className="flex-none space-y-2 border-t border-border p-3">
              <TourButton collapsed={false} onClick={() => {
                // The tour moves focus into its dialog; don't restore it to the drawer toggle.
                wasOpen.current = false;
                closeDrawer();
                startGuidedTour();
              }} />
              <UserBox user={user} collapsed={false} />
              <LogoutButton collapsed={false} onClick={logout} />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar — mobile / tablet */}
        <header className="sticky top-0 z-30 flex h-16 flex-none items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm lg:hidden">
          <Button
            ref={menuButtonRef}
            variant="outline"
            size="icon"
            aria-label="เปิดเมนู"
            aria-expanded={drawerOpen}
            onClick={() => setOpenOn(pathname)}
            data-tour="mobile-menu"
          >
            <Menu aria-hidden="true" />
          </Button>
          <Brand />
        </header>
        <main id="main" className="relative mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
      <Suspense fallback={null}>
        <GuidedTour key={user.id} user={user} permissions={permissions} />
      </Suspense>
    </div>
  );
}
