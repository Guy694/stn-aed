// Single navigation model for the staff/admin shell. Pure (no imports) so it
// can be tested with `node --test` and shared by server + client components.

const GROUPS = [
  {
    key: 'overview',
    label: 'ภาพรวม',
    items: [
      { key: 'home', label: 'หน้าแรก', href: '/staff', icon: 'home' },
      { key: 'dashboard', label: 'แดชบอร์ด', href: '/dashboard', icon: 'chart', permission: 'dashboard' },
      { key: 'map', label: 'แผนที่สาธารณะ', href: '/map', icon: 'map', permission: 'map' },
    ],
  },
  {
    key: 'data',
    label: 'ข้อมูล',
    items: [
      { key: 'facilities', label: 'หน่วยบริการ', href: '/admin/facilities', icon: 'building', adminOnly: true },
      { key: 'manage_aed', label: 'AED', href: '/admin/aed', icon: 'aed', permission: 'manage_aed', badge: 'openReports', dashboardModule: 'aed' },
      { key: 'manage_dental', label: 'ทันตกรรม', href: '/admin/dental', icon: 'dental', permission: 'manage_dental', dashboardModule: 'dental' },
      { key: 'manage_health_stations', label: 'สถานีสุขภาพ', href: '/admin/health-stations', icon: 'station', permission: 'manage_health_stations', dashboardModule: 'health-stations' },
      { key: 'my_reports', label: 'แจ้งปัญหา AED', href: '/my-reports', icon: 'report', permission: 'my_reports' },
    ],
  },
  {
    key: 'admin',
    label: 'ผู้ดูแลระบบ',
    adminOnly: true,
    items: [
      { key: 'users', label: 'ผู้ใช้และสิทธิ์', href: '/admin/users', icon: 'users', adminOnly: true, badge: 'pendingRegistrations' },
      { key: 'audit', label: 'ประวัติการใช้งาน', href: '/admin/audit', icon: 'log', adminOnly: true },
      { key: 'settings', label: 'ตั้งค่าระบบ', href: '/admin/settings', icon: 'settings', adminOnly: true },
    ],
  },
  {
    key: 'help',
    label: 'ช่วยเหลือ',
    items: [
      { key: 'help', label: 'คู่มือการใช้งาน', href: '/staff/help', icon: 'help' },
    ],
  },
];

export function buildStaffNav({ role, permissions = {} }) {
  const isAdmin = role === 'admin';
  const allowed = (item) => {
    if (item.adminOnly) return isAdmin;
    if (!item.permission) return true;
    return isAdmin || Boolean(permissions[item.permission]);
  };
  return GROUPS
    .filter((g) => !g.adminOnly || isAdmin)
    .map((g) => ({ key: g.key, label: g.label, items: g.items.filter(allowed).map((i) => ({ ...i })) }))
    .filter((g) => g.items.length > 0);
}

export function findActiveNavItem(groups, pathname = '', search = '') {
  const items = groups.flatMap((g) => g.items.map((i) => ({ ...i, groupLabel: g.label })));
  const path = (pathname || '').replace(/\/+$/, '') || '/';

  if (path === '/dashboard') {
    const moduleKey = new URLSearchParams(search || '').get('module');
    const byModule = moduleKey && items.find((i) => i.dashboardModule === moduleKey);
    if (byModule) return byModule;
  }

  let best = null;
  for (const item of items) {
    if (path === item.href || path.startsWith(`${item.href}/`)) {
      if (!best || item.href.length > best.href.length) best = item;
    }
  }
  return best;
}
