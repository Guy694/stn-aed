import { buildStaffNav } from '../staff-nav.js';

export const TOUR_VERSION = 'v1';

const home = '/staff';
const aed = '/admin/aed?tab=aed';
const navTarget = (key) => [`nav-${key}`, 'mobile-menu'];
const step = (id, href, title, body, target) => ({ id, href, title, body, target });

export function buildStaffTour({ role, permissions }) {
  const items = buildStaffNav({ role, permissions }).flatMap(({ items }) => items);
  const has = (key) => items.some((item) => item.key === key);
  const steps = [
    step('welcome', home, 'ยินดีต้อนรับ', 'มาดูเมนูและงานที่บัญชีของคุณใช้ได้ การแนะนำนี้จะไม่แก้ไขหรือส่งข้อมูล'),
    step('home-tasks', home, 'งานที่รอคุณ', 'ดูงานที่ต้องติดตามและใช้ลิงก์เพื่อเปิดหน้าที่เกี่ยวข้อง', 'staff-tasks'),
    step('nav', home, 'เมนูตามสิทธิ์ของคุณ', 'เมนูแสดงเฉพาะงานที่บัญชีของคุณเปิดได้ บนมือถือกดปุ่มมุมซ้ายบนเพื่อเปิดเมนู', navTarget('home')),
  ];
  if (has('map')) steps.push(step('map', home, 'แผนที่สาธารณะ', 'เปิดแผนที่จากเมนูเพื่อค้นหาจุดบริการและตำแหน่งเครื่อง AED', navTarget('map')));
  if (has('dashboard')) steps.push(
    step('dash-filters', '/dashboard', 'ตัวกรองแดชบอร์ด', 'เลือกอำเภอเพื่อเจาะจงพื้นที่ และเลือกแหล่งข้อมูลได้เมื่อดูข้อมูล AED', ['dash-filters', 'dash-modules']),
    step('dash-kpis', '/dashboard', 'ตัวเลขสรุป', 'อ่านจำนวนจุดบริการและสถานะจากการ์ดสรุป ตัวเลขเปลี่ยนตามตัวกรองที่เลือก', 'dash-kpis'),
  );
  if (has('my_reports')) steps.push(
    step('reports-search', '/my-reports', 'ค้นหาเครื่อง AED', 'ค้นหาจากชื่อสถานที่ อำเภอ หรือตำบลในแท็บรายการ AED แล้วกดดูรายละเอียดเพื่อยืนยันจุดติดตั้ง', 'reports-search'),
    step('reports-report', '/my-reports', 'แจ้งปัญหาเครื่อง AED', 'ปุ่มแจ้งปัญหาอยู่ข้างเครื่องแต่ละรายการ ใช้ดูประวัติและสถานะก่อนระบุปัญหาที่พบ ระบบบันทึกชื่อและหน่วยจากบัญชี', 'reports-report-btn'),
    step('reports-status', '/my-reports', 'ติดตามสถานะรายงาน', 'เปิดแท็บประวัติการแจ้งเพื่อดูรายการที่เคยส่งและสถานะล่าสุด', 'reports-tabs'),
  );
  if (has('manage_aed')) steps.push(
    step('aed-list', aed, 'ค้นหาและเพิ่มเครื่อง AED', 'ค้นหาจุดติดตั้งจากชื่อหรือพื้นที่ ใช้ปุ่มเพิ่ม AED เมื่อต้องลงทะเบียนเครื่องใหม่', ['aed-filters', 'aed-add']),
    step('aed-edit', aed, 'แก้ไขข้อมูลเครื่อง AED', 'ปุ่มรูปดินสอในแถวใช้แก้ข้อมูลเครื่องหรือพิกัด ตรวจสอบข้อมูลก่อนบันทึก', 'aed-edit'),
    step('aed-reports', '/admin/aed?tab=reports', 'จัดการรายงานปัญหา', 'ตรวจรายละเอียดในแท็บรายงานปัญหาอัปเดตสถานะตามงานจริง และใช้ตัวกรองก่อนส่งออก Excel หรือ PDF', ['aed-report-status', 'aed-tabs']),
  );
  if (has('manage_dental')) steps.push(
    step('dental-list', '/admin/dental', 'รายการหน่วยทันตกรรม', 'ค้นหาหน่วยบริการจากชื่อหรือพื้นที่ หรือใช้ปุ่มเพิ่มเมื่อต้องสร้างรายการใหม่', ['dental-list', 'dental-add']),
    step('dental-edit', '/admin/dental', 'แก้ไขหน่วยทันตกรรม', 'กดปุ่มรูปดินสอในแถวของหน่วยบริการที่ต้องการแก้ไข', 'dental-edit'),
  );
  if (has('manage_health_stations')) steps.push(
    step('hs-list', '/admin/health-stations', 'รายการสถานีสุขภาพ', 'ค้นหาด้วยรหัส ชื่อ หรือพื้นที่ ใช้ปุ่มเพิ่มเมื่อต้องสร้างรายการใหม่', ['hs-list', 'hs-add']),
    step('hs-edit', '/admin/health-stations', 'แก้ไขสถานีสุขภาพ', 'กดปุ่มรูปดินสอในแถวของสถานีที่ต้องการแก้ไข', 'hs-edit'),
  );
  if (has('users')) steps.push(step('admin-menu', home, 'เมนูผู้ดูแลระบบ', 'ใช้เมนูผู้ใช้และสิทธิ์ ประวัติการใช้งาน และตั้งค่าระบบสำหรับงานดูแลระบบ', navTarget('users')));
  if (!items.some(({ permission, adminOnly }) => permission || adminOnly)) steps.push(
    step('no-access', home, 'ยังไม่มีสิทธิ์เข้าถึงโมดูล', 'ติดต่อผู้ดูแลระบบของ สสจ.สตูล เพื่อขอสิทธิ์ที่จำเป็นสำหรับงานของคุณ'),
  );
  steps.push(
    step('account', home, 'ความปลอดภัยของบัญชี', 'ออกจากระบบเมื่อเลิกใช้งาน โดยเฉพาะเครื่องที่ใช้ร่วมกัน ระบบจะออกจากระบบเองเมื่อไม่ใช้งาน 15 นาที', ['nav-logout', 'mobile-menu']),
    step('finish', home, 'เปิดคำแนะนำซ้ำได้', 'ใช้ปุ่มแนะนำการใช้งานเพื่อเริ่มใหม่ หรือเปิดคู่มือการใช้งานเพื่อค้นหาขั้นตอนที่ต้องการ', ['nav-tour', ...navTarget('help')]),
  );
  return steps;
}

export function matchesStepHref(href, pathname, searchParams) {
  const [path, query] = href.split('?');
  const normalize = (value) => value?.replace(/\/+$/, '') || '/';
  return normalize(path) === normalize(pathname) &&
    [...new URLSearchParams(query)].every(([key, value]) => searchParams?.get(key) === value);
}

export function tourStorageKeys(userId) {
  const done = `stnaed.tour.${TOUR_VERSION}:${userId}`;
  return { done, run: `${done}:run` };
}
