'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle, BarChart3, Building2, ChevronRight, HeartPulse, Home, LogOut, Map,
  Menu, RadioTower, ScrollText, Settings2, Stethoscope, UserRound, Users, X,
} from 'lucide-react';

import { apiFetch, publicPath } from '@/app/lib/client-api';
import { findActiveNavItem } from '@/app/lib/staff-nav';

const ICONS = {
  home: Home, chart: BarChart3, map: Map, building: Building2, aed: HeartPulse,
  dental: Stethoscope, station: RadioTower, report: AlertTriangle, users: Users,
  log: ScrollText, settings: Settings2,
};

// Per-module accent, used only on the small icon tile so status colours stay free.
const ACCENT = {
  home: 'text-sky-300', chart: 'text-emerald-300', map: 'text-sky-300', building: 'text-sky-300',
  aed: 'text-red-300', dental: 'text-violet-300', station: 'text-teal-300', report: 'text-amber-300',
  users: 'text-slate-300', log: 'text-slate-300', settings: 'text-slate-300',
};

function NavLink({ item, active, badge, onNavigate }) {
  const Icon = ICONS[item.icon] || Home;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`group flex min-h-10 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
        active ? 'bg-slate-800 font-semibold text-white' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
      }`}
    >
      <Icon className={`h-[18px] w-[18px] flex-none ${active ? 'text-white' : ACCENT[item.icon]}`} aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {badge > 0 && (
        <span
          className="min-w-5 rounded-full bg-red-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white tabular-nums"
          aria-label={`${badge} รายการรอดำเนินการ`}
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </Link>
  );
}

function Sidebar({ nav, badges, activeKey, user, onNavigate, onLogout }) {
  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200">
      <div className="flex h-14 flex-none items-center gap-2.5 border-b border-slate-800/80 px-4">
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-white">
          <Image src={publicPath('/img/logo.png')} alt="" width={28} height={28} className="h-7 w-7 object-contain" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold leading-tight text-white">สุขภาพสตูล</span>
          <span className="block truncate text-[11px] leading-tight text-slate-400">ระบบเจ้าหน้าที่</span>
        </span>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="เมนูหลัก">
        {nav.map((group) => (
          <div key={group.key}>
            <p className="mb-1 px-2.5 text-xs font-medium text-slate-500">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.key}
                  item={item}
                  active={item.key === activeKey}
                  badge={item.badge ? badges?.[item.badge] : 0}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="flex-none border-t border-slate-800/80 p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-slate-800 text-slate-200">
            <UserRound className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-white">{user.name}</span>
            <span className="block text-[11px] text-slate-400">{user.role === 'admin' ? 'ผู้ดูแลระบบ' : 'เจ้าหน้าที่'}</span>
          </span>
          <button
            type="button"
            onClick={onLogout}
            title="ออกจากระบบ"
            aria-label="ออกจากระบบ"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StaffShellFrame({ nav, badges, user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [openOn, setOpenOn] = useState(null);
  const drawerOpen = openOn !== null && openOn === pathname; // closes itself on navigation
  const drawerRef = useRef(null);
  const active = findActiveNavItem(nav, pathname);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setOpenOn(null); };
    document.addEventListener('keydown', onKey);
    drawerRef.current?.querySelector('a')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const logout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/login');
    router.refresh();
  };

  const sidebarProps = { nav, badges, user, activeKey: active?.key, onLogout: logout };

  return (
    <div className="min-h-dvh w-full bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-900 lg:block">
        <Sidebar {...sidebarProps} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="เมนู">
          <button type="button" aria-label="ปิดเมนู" onClick={() => setOpenOn(null)} className="absolute inset-0 bg-slate-950/50" />
          <div ref={drawerRef} className="absolute inset-y-0 left-0 w-72 max-w-[85vw] animate-[drawer-in_.22s_cubic-bezier(.22,1,.36,1)] shadow-2xl">
            <Sidebar {...sidebarProps} onNavigate={() => setOpenOn(null)} />
            <button
              type="button"
              onClick={() => setOpenOn(null)}
              aria-label="ปิดเมนู"
              className="absolute right-2 top-2.5 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex min-h-dvh flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 flex-none items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/80 lg:px-6">
          <button
            type="button"
            onClick={() => setOpenOn(pathname)}
            aria-label="เปิดเมนู"
            aria-expanded={drawerOpen}
            className="-ml-1 flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <nav aria-label="ตำแหน่งปัจจุบัน" className="flex min-w-0 items-center gap-1.5 text-sm">
            {active && active.key !== 'home' && (
              <>
                <span className="hidden text-slate-500 sm:inline">{active.groupLabel}</span>
                <ChevronRight className="hidden h-3.5 w-3.5 flex-none text-slate-400 sm:inline" aria-hidden="true" />
              </>
            )}
            <span className="truncate font-semibold text-slate-900">{active?.label || 'ระบบเจ้าหน้าที่'}</span>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/map"
              className="hidden min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:inline-flex"
            >
              <Map className="h-4 w-4" /> แผนที่สาธารณะ
            </Link>
            <span className="hidden max-w-48 truncate text-sm text-slate-600 md:inline">{user.name}</span>
          </div>
        </header>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
