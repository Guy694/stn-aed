import { redirect } from 'next/navigation';
import {
  AlertTriangle, ArrowRight, BookOpen, Building2, CheckCircle2, Clock, HeartPulse, LoaderCircle,
  MapPinOff, RadioTower, ShieldOff, Stethoscope, UserPlus,
} from 'lucide-react';

import { Button } from '@/app/components/ui/button';
import { EmptyState } from '@/app/components/ui/empty-state';
import { KpiCard } from '@/app/components/ui/kpi-card';
import { SectionTitle } from '@/app/components/ui/section-title';
import { StatusBadge } from '@/app/components/ui/status-badge';
import { WelcomeBanner } from '@/app/components/ui/welcome-banner';
import { dash, formatNumber, formatThaiDate } from '@/app/lib/format';
import { getUserModulePermissions } from '@/app/lib/module-permissions';
import { getSession } from '@/app/lib/session';
import { getStaffHomeSummary } from '@/app/lib/staff-summary';

// Home page for every signed-in user (admin + staff): key numbers and the
// work that is waiting.

const REPORT_TYPE = {
  damaged: 'เครื่องชำรุด',
  maintenance: 'ต้องบำรุงรักษา',
  battery: 'แบตเตอรี่หมด/ใกล้หมด',
  missing: 'เครื่องสูญหาย',
  other: 'อื่น ๆ',
};

const REPORT_STATUS = {
  pending: { tone: 'warning', icon: Clock, label: 'รอรับเรื่อง' },
  in_progress: { tone: 'info', icon: LoaderCircle, label: 'กำลังดำเนินการ' },
};

function greeting() {
  const h = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Bangkok' }));
  if (h < 12) return 'สวัสดีตอนเช้า';
  if (h < 17) return 'สวัสดีตอนบ่าย';
  return 'สวัสดีตอนเย็น';
}

function TaskSection({ icon: Icon, tone, title, count, href, hrefLabel, emptyTitle, emptyDescription, children }) {
  return (
    <section className="surface min-w-0 overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
        <span className={`grid size-10 flex-none place-items-center rounded-xl ${tone}`} aria-hidden="true">
          <Icon className="size-5" />
        </span>
        <h3 className="flex min-w-0 flex-1 items-center gap-2 text-base font-semibold text-brand">
          <span className="min-w-0">{title}</span>
          <span className="num flex-none rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
            {formatNumber(count)}
          </span>
        </h3>
        {href && count > 0 ? (
          <Button href={href} variant="link" className="-mr-2 px-2">
            {hrefLabel} <ArrowRight aria-hidden="true" />
          </Button>
        ) : null}
      </header>
      {count === 0 ? (
        <div className="p-5 sm:p-6">
          <EmptyState icon={CheckCircle2} title={emptyTitle} description={emptyDescription} className="py-8" />
        </div>
      ) : (
        <ul className="divide-y divide-border">{children}</ul>
      )}
    </section>
  );
}

export default async function StaffHomePage() {
  const session = await getSession();
  if (!session) redirect('/login');
  const isAdmin = session.role === 'admin';
  const [permissions, summary] = await Promise.all([
    getUserModulePermissions(session.userId, session.role),
    getStaffHomeSummary({ role: session.role }),
  ]);
  const can = (key) => isAdmin || Boolean(permissions[key]);
  const t = summary.totals;
  const canAed = can('manage_aed');
  const canReports = canAed || can('my_reports');
  const hasTasks = canReports || isAdmin;

  return (
    <div className="space-y-6">
      <div data-tour="staff-home">
        <WelcomeBanner eyebrow="ระบบข้อมูลสุขภาพ สตูล" title={`${greeting()} ${session.fullName || session.username}`}>
          ภาพรวมจุดบริการสาธารณสุข จังหวัดสตูล และงานที่รอดำเนินการ
        </WelcomeBanner>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          href={canAed ? '/admin/aed' : undefined}
          icon={HeartPulse}
          tone="brand"
          label="จุด AED"
          value={formatNumber(t.aed)}
          unit="จุด"
          hint={<>พร้อมใช้งาน <span className="num">{formatNumber(t.aedActive)}</span> จุด</>}
        />
        <KpiCard
          href={isAdmin ? '/admin/facilities' : undefined}
          icon={Building2}
          tone="info"
          label="หน่วยบริการ"
          value={formatNumber(t.facilities)}
          unit="แห่ง"
        />
        <KpiCard
          href={can('manage_dental') ? '/admin/dental' : undefined}
          icon={Stethoscope}
          tone="teal"
          label="ทันตกรรม"
          value={formatNumber(t.dental)}
          unit="แห่ง"
          hint={<>เปิดบริการ <span className="num">{formatNumber(t.dentalActive)}</span> แห่ง</>}
        />
        <KpiCard
          href={can('manage_health_stations') ? '/admin/health-stations' : undefined}
          icon={RadioTower}
          tone="success"
          label="สถานีสุขภาพ"
          value={formatNumber(t.hs)}
          unit="จุด"
          hint={<>เปิดบริการ <span className="num">{formatNumber(t.hsOpen)}</span> จุด</>}
        />
      </div>

      <section data-tour="staff-tasks" aria-labelledby="staff-tasks-title">
        <SectionTitle id="staff-tasks-title">งานที่รอคุณ</SectionTitle>
        {hasTasks ? (
          <div className="grid items-start gap-6 xl:grid-cols-2">
            {canReports ? (
              <TaskSection
                icon={AlertTriangle}
                tone="bg-warning-soft text-warning"
                title="รายงานปัญหา AED ที่ยังไม่ปิด"
                count={summary.openReports.count}
                href={canAed ? '/admin/aed?tab=reports' : '/my-reports'}
                hrefLabel="ดูทั้งหมด"
                emptyTitle="ไม่มีรายงานค้าง"
                emptyDescription="เมื่อมีผู้แจ้งปัญหาเครื่อง AED รายการจะแสดงที่นี่"
              >
                {summary.openReports.rows.map((r) => {
                  const status = REPORT_STATUS[r.status];
                  return (
                    <li key={r.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:gap-4 sm:px-6">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">{r.location_name || `AED #${r.id}`}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {REPORT_TYPE[r.report_type] || dash(r.report_type)}
                          {r.district_name ? ` · อ.${r.district_name}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-none flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                        {status ? (
                          <StatusBadge tone={status.tone} icon={status.icon} size="sm">{status.label}</StatusBadge>
                        ) : null}
                        <span className="num text-xs text-muted-foreground">{formatThaiDate(r.created_at)}</span>
                      </div>
                    </li>
                  );
                })}
              </TaskSection>
            ) : null}

            {canAed ? (
              <TaskSection
                icon={MapPinOff}
                tone="bg-info-soft text-info"
                title="AED ที่ยังไม่มีพิกัด"
                count={summary.aedNoCoords.count}
                href="/admin/aed?tab=aed"
                hrefLabel="ไปแก้พิกัด"
                emptyTitle="AED ทุกจุดมีพิกัดแล้ว"
                emptyDescription="จุด AED ที่เพิ่มใหม่โดยยังไม่ระบุพิกัดจะแสดงที่นี่"
              >
                {summary.aedNoCoords.rows.map((a) => (
                  <li key={a.id} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                    <p className="min-w-0 flex-1 truncate text-foreground">{dash(a.location_name)}</p>
                    <span className="flex-none text-sm text-muted-foreground">{a.district_name ? `อ.${a.district_name}` : '—'}</span>
                  </li>
                ))}
              </TaskSection>
            ) : null}

            {isAdmin ? (
              <TaskSection
                icon={UserPlus}
                tone="bg-success-soft text-success"
                title="คำขอใช้งานรออนุมัติ"
                count={summary.registrations.count}
                href="/admin/users"
                hrefLabel="ไปอนุมัติ"
                emptyTitle="ไม่มีคำขอรออนุมัติ"
                emptyDescription="เมื่อมีเจ้าหน้าที่ลงทะเบียนขอใช้งาน คำขอจะแสดงที่นี่ให้อนุมัติ"
              >
                {summary.registrations.rows.map((r) => (
                  <li key={r.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-start sm:gap-4 sm:px-6">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{dash(r.full_name)}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {[r.position_name, r.facility_name].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                    <span className="num flex-none text-xs text-muted-foreground">{formatThaiDate(r.created_at)}</span>
                  </li>
                ))}
              </TaskSection>
            ) : null}
          </div>
        ) : (
          <EmptyState
            icon={ShieldOff}
            title="บัญชีนี้ยังไม่มีงานที่ต้องติดตาม"
            description="เลือกเมนูเพื่อเปิดโมดูลที่ได้รับสิทธิ์ หากต้องการสิทธิ์เพิ่ม ติดต่อผู้ดูแลระบบ"
            action={(
              <Button href="/staff/help" variant="outline">
                <BookOpen aria-hidden="true" /> ดูคู่มือการใช้งาน
              </Button>
            )}
          />
        )}
      </section>
    </div>
  );
}
