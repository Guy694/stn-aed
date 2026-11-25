import Link from 'next/link';
import {
  AlertTriangle, ArrowRight, Building2, CheckCircle2, HeartPulse, MapPinOff, RadioTower, Stethoscope, UserPlus,
} from 'lucide-react';

import { getUserModulePermissions } from '@/app/lib/module-permissions';
import { getSession } from '@/app/lib/session';
import { getStaffHomeSummary } from '@/app/lib/staff-summary';

// Home page for every signed-in user (admin + staff): key numbers and the
// work that is waiting. Replaces the old "pick a module" card grid.

const REPORT_TYPE = {
  damaged: 'เครื่องชำรุด',
  maintenance: 'ต้องบำรุงรักษา',
  battery: 'แบตเตอรี่หมด/ใกล้หมด',
  missing: 'เครื่องสูญหาย',
  other: 'อื่น ๆ',
};

const fmt = (v) => Number(v || 0).toLocaleString('th-TH');

function timeAgo(value) {
  if (!value) return '';
  const diff = Date.now() - new Date(value).getTime();
  const min = Math.round(diff / 60000);
  if (min < 60) return `${Math.max(1, min)} นาทีที่แล้ว`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} ชม.ที่แล้ว`;
  const d = Math.round(hr / 24);
  if (d < 31) return `${d} วันที่แล้ว`;
  return new Date(value).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Bangkok' });
}

function greeting() {
  const h = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Bangkok' }));
  if (h < 12) return 'สวัสดีตอนเช้า';
  if (h < 17) return 'สวัสดีตอนบ่าย';
  return 'สวัสดีตอนเย็น';
}

function Metric({ href, icon: Icon, tone, label, value, sub }) {
  const body = (
    <>
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Icon className={`h-4 w-4 ${tone}`} aria-hidden="true" />
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums text-slate-950">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </>
  );
  const cls = 'block rounded-xl border border-slate-200 bg-white p-4';
  return href
    ? <Link href={href} className={`${cls} transition-colors hover:border-slate-300 hover:bg-slate-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500`}>{body}</Link>
    : <div className={cls}>{body}</div>;
}

function TaskSection({ icon: Icon, tone, title, count, href, hrefLabel, empty, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-lg ${tone}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h3 className="flex-1 text-sm font-semibold text-slate-900">
          {title}
          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">{fmt(count)}</span>
        </h3>
        {href && count > 0 && (
          <Link href={href} className="inline-flex flex-none items-center gap-1 text-sm font-medium text-sky-700 hover:underline">
            {hrefLabel} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </header>
      {count === 0 ? (
        <p className="flex items-center gap-2 px-4 py-5 text-sm text-slate-500">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" /> {empty}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">{children}</ul>
      )}
    </section>
  );
}

export default async function StaffHomePage() {
  const session = await getSession();
  const isAdmin = session.role === 'admin';
  const [permissions, summary] = await Promise.all([
    getUserModulePermissions(session.userId, session.role),
    getStaffHomeSummary({ role: session.role }),
  ]);
  const can = (key) => isAdmin || Boolean(permissions[key]);
  const t = summary.totals;
  const canAed = can('manage_aed');

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">{greeting()} {session.fullName || session.username}</h1>
        <p className="mt-1 text-sm text-slate-600">ภาพรวมจุดบริการสาธารณสุข จังหวัดสตูล และงานที่รอดำเนินการ</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric href={canAed ? '/admin/aed' : null} icon={HeartPulse} tone="text-red-600" label="จุด AED" value={fmt(t.aed)} sub={`พร้อมใช้งาน ${fmt(t.aedActive)} จุด`} />
        <Metric href={isAdmin ? '/admin/facilities' : null} icon={Building2} tone="text-sky-700" label="หน่วยบริการ" value={fmt(t.facilities)} />
        <Metric href={can('manage_dental') ? '/admin/dental' : null} icon={Stethoscope} tone="text-violet-600" label="ทันตกรรม" value={fmt(t.dental)} sub={`เปิดบริการ ${fmt(t.dentalActive)} แห่ง`} />
        <Metric href={can('manage_health_stations') ? '/admin/health-stations' : null} icon={RadioTower} tone="text-teal-700" label="Health Station" value={fmt(t.hs)} sub={`เปิดบริการ ${fmt(t.hsOpen)} จุด`} />
      </div>

      <div>
        <h2 className="text-base font-semibold text-slate-900">งานที่รอคุณ</h2>
        <div className="mt-3 grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
          {(canAed || can('my_reports')) && (
            <TaskSection
              icon={AlertTriangle}
              tone="bg-amber-50 text-amber-700"
              title="รายงานปัญหา AED ที่ยังไม่ปิด"
              count={summary.openReports.count}
              href={canAed ? '/admin/aed?tab=reports' : '/my-reports'}
              hrefLabel="ดูทั้งหมด"
              empty="ไม่มีรายงานค้าง"
            >
              {summary.openReports.rows.map((r) => (
                <li key={r.id} className="flex items-start gap-3 px-4 py-3">
                  <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${r.status === 'pending' ? 'bg-red-500' : 'bg-amber-500'}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{r.location_name || `AED #${r.id}`}</p>
                    <p className="text-xs text-slate-500">
                      {REPORT_TYPE[r.report_type] || r.report_type} · {r.status === 'pending' ? 'รอรับเรื่อง' : 'กำลังดำเนินการ'}
                      {r.district_name ? ` · อ.${r.district_name}` : ''}
                    </p>
                  </div>
                  <span className="flex-none text-xs text-slate-500">{timeAgo(r.created_at)}</span>
                </li>
              ))}
            </TaskSection>
          )}

          {canAed && (
            <TaskSection
              icon={MapPinOff}
              tone="bg-sky-50 text-sky-700"
              title="AED ที่ยังไม่มีพิกัด"
              count={summary.aedNoCoords.count}
              href="/admin/aed?tab=aed"
              hrefLabel="ไปแก้พิกัด"
              empty="AED ทุกจุดมีพิกัดแล้ว"
            >
              {summary.aedNoCoords.rows.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <p className="min-w-0 flex-1 truncate text-sm text-slate-900">{a.location_name}</p>
                  <span className="flex-none text-xs text-slate-500">{a.district_name ? `อ.${a.district_name}` : ''}</span>
                </li>
              ))}
            </TaskSection>
          )}

          {isAdmin && (
            <TaskSection
              icon={UserPlus}
              tone="bg-emerald-50 text-emerald-700"
              title="คำขอใช้งานรออนุมัติ"
              count={summary.registrations.count}
              href="/admin/users"
              hrefLabel="ไปอนุมัติ"
              empty="ไม่มีคำขอรออนุมัติ"
            >
              {summary.registrations.rows.map((r) => (
                <li key={r.id} className="flex items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{r.full_name}</p>
                    <p className="truncate text-xs text-slate-500">{[r.position_name, r.facility_name].filter(Boolean).join(' · ')}</p>
                  </div>
                  <span className="flex-none text-xs text-slate-500">{timeAgo(r.created_at)}</span>
                </li>
              ))}
            </TaskSection>
          )}

          {!canAed && !can('my_reports') && !isAdmin && (
            <section className="rounded-xl border border-slate-200 bg-white px-4 py-5 text-sm leading-relaxed text-slate-600">
              บัญชีนี้ยังไม่มีงานที่ต้องติดตาม เลือกเมนูด้านซ้ายเพื่อเปิดโมดูลที่ได้รับสิทธิ์ หากต้องการสิทธิ์เพิ่ม ติดต่อผู้ดูแลระบบ
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
