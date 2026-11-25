import Link from 'next/link';
import { AlertTriangle, ChevronLeft, ChevronRight, Filter, RotateCcw, ScrollText, Search } from 'lucide-react';

import { ensureAuditLogTable } from '@/app/lib/audit-log';
import { query } from '@/app/lib/db';
import AdminPageHeader from '@/app/components/AdminPageHeader';

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('th-TH', {
    timeZone: 'Asia/Bangkok',
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function parseMetadata(value) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

const ACTION_LABEL = {
  create: 'เพิ่มข้อมูล',
  update: 'แก้ไขข้อมูล',
  delete: 'ลบข้อมูล',
  update_status: 'อัปเดตสถานะ',
  update_permissions: 'แก้สิทธิ์',
  update_auth_settings: 'แก้ตั้งค่าเข้าสู่ระบบ',
};

const ACTION_DOT = {
  create: 'bg-emerald-500',
  update: 'bg-sky-500',
  delete: 'bg-red-500',
  update_status: 'bg-amber-500',
  update_permissions: 'bg-violet-500',
  update_auth_settings: 'bg-violet-500',
};

const INPUT_CLASS = 'min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20';
const LABEL_CLASS = 'mb-1 block text-sm font-medium text-slate-700';

const ENTITY_LABEL = {
  aed: 'AED',
  health_facility: 'หน่วยบริการ',
  dental_unit: 'ทันตกรรม',
  health_station: 'Health Station',
  aed_report: 'รายงาน AED',
  user: 'ผู้ใช้',
  app_setting: 'ตั้งค่าระบบ',
};

function buildAuditHref(params, overrides = {}) {
  const nextParams = new URLSearchParams();
  Object.entries({ ...params, ...overrides }).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      nextParams.set(key, String(value));
    }
  });
  const queryString = nextParams.toString();
  return queryString ? `/admin/audit?${queryString}` : '/admin/audit';
}

export default async function AdminAuditPage({ searchParams }) {
  const params = await searchParams;
  const limit = Math.min(Math.max(Number(params?.limit || 50) || 50, 1), 200);
  const page = Math.max(Number(params?.page || 1) || 1, 1);
  const offset = (page - 1) * limit;
  const action = params?.action || '';
  const entityType = params?.entityType || '';
  const actor = params?.actor || '';
  const dateFrom = params?.dateFrom || '';
  const dateTo = params?.dateTo || '';

  let logs = [];
  let total = 0;
  let error = '';

  try {
    await ensureAuditLogTable();

    const where = [];
    const queryParams = [];

    if (action) {
      where.push('action = ?');
      queryParams.push(action);
    }

    if (entityType) {
      where.push('entity_type = ?');
      queryParams.push(entityType);
    }

    if (actor) {
      where.push('(actor_username LIKE ? OR actor_user_id = ?)');
      queryParams.push(`%${actor}%`, Number(actor) || 0);
    }

    if (dateFrom) {
      where.push('created_at >= ?');
      queryParams.push(`${dateFrom} 00:00:00`);
    }

    if (dateTo) {
      where.push('created_at <= ?');
      queryParams.push(`${dateTo} 23:59:59`);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [{ total: totalRows = 0 } = {}] = await query(
      `SELECT COUNT(*) AS total FROM admin_audit_logs ${whereSql}`,
      queryParams,
    );
    total = Number(totalRows);

    logs = await query(
      `SELECT
        id,
        created_at,
        actor_user_id,
        actor_username,
        actor_role,
        action,
        entity_type,
        entity_id,
        summary,
        metadata
       FROM admin_audit_logs
       ${whereSql}
       ORDER BY created_at DESC, id DESC
       LIMIT ${limit} OFFSET ${offset}`,
      queryParams,
    );
  } catch (err) {
    console.error('Admin audit page error:', err);
    error = 'ไม่สามารถโหลด Audit Logs ได้ กรุณาตรวจสอบการเชื่อมต่อฐานข้อมูลและลองใหม่';
  }

  const totalPages = Math.max(Math.ceil(total / limit), 1);
  const filterParams = { action, entityType, actor, dateFrom, dateTo, limit };

  const hasFilters = Boolean(action || entityType || actor || dateFrom || dateTo);

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 px-4 py-6 lg:px-8">
      <AdminPageHeader
        icon={ScrollText}
        title="Audit Logs"
        description="ตรวจสอบประวัติการเพิ่ม แก้ไข ลบข้อมูล และการเปลี่ยนสิทธิ์ในระบบ"
        actions={(
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
            รายการที่พบ <span className="font-semibold tabular-nums text-slate-900">{total.toLocaleString('th-TH')}</span>
          </div>
        )}
      />

      <section className="rounded-xl border border-slate-200 bg-white p-4" aria-label="ตัวกรอง">
        <form className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto_auto]" action="/admin/audit">
          <div>
            <label htmlFor="audit-action" className={LABEL_CLASS}>Action</label>
            <select id="audit-action" name="action" defaultValue={action} className={INPUT_CLASS}>
              <option value="">ทั้งหมด</option>
              {Object.entries(ACTION_LABEL).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-entity" className={LABEL_CLASS}>Entity</label>
            <select id="audit-entity" name="entityType" defaultValue={entityType} className={INPUT_CLASS}>
              <option value="">ทั้งหมด</option>
              {Object.entries(ENTITY_LABEL).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-actor" className={LABEL_CLASS}>ผู้ดำเนินการ</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input id="audit-actor" name="actor" defaultValue={actor} placeholder="username หรือ id" className={`${INPUT_CLASS} pl-9`} />
            </div>
          </div>
          <div>
            <label htmlFor="audit-date-from" className={LABEL_CLASS}>ตั้งแต่วันที่</label>
            <input id="audit-date-from" type="date" name="dateFrom" defaultValue={dateFrom} className={INPUT_CLASS} />
          </div>
          <div>
            <label htmlFor="audit-date-to" className={LABEL_CLASS}>ถึงวันที่</label>
            <input id="audit-date-to" type="date" name="dateTo" defaultValue={dateTo} className={INPUT_CLASS} />
          </div>
          <div>
            <label htmlFor="audit-limit" className={LABEL_CLASS}>ต่อหน้า</label>
            <select id="audit-limit" name="limit" defaultValue={String(limit)} className={`${INPUT_CLASS} lg:w-24`}>
              {[25, 50, 100, 200].map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 lg:flex-none">
              <Filter className="h-4 w-4" aria-hidden="true" />
              กรอง
            </button>
            <Link
              href="/admin/audit"
              className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              title="ล้างตัวกรอง"
              aria-label="ล้างตัวกรอง"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white" aria-labelledby="audit-table-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <h2 id="audit-table-title" className="text-base font-semibold text-slate-900">ประวัติการดำเนินการ</h2>
          <p className="text-sm text-slate-500">
            หน้า <span className="tabular-nums">{page.toLocaleString('th-TH')}</span> จาก <span className="tabular-nums">{totalPages.toLocaleString('th-TH')}</span> · เรียงจากล่าสุดไปเก่าสุด
          </p>
        </div>

        {error ? (
          <div className="px-6 py-12 text-center" role="alert">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-600" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-amber-800">{error}</p>
            <Link href={buildAuditHref(filterParams, { page })} className="mt-4 inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              ลองใหม่
            </Link>
          </div>
        ) : logs.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600">{hasFilters ? 'ไม่พบรายการที่ตรงกับตัวกรอง' : 'ยังไม่มี audit logs'}</p>
            {hasFilters && (
              <Link href="/admin/audit" className="mt-4 inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                ล้างตัวกรอง
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr>
                  <th className="whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-600">เวลา</th>
                  <th className="whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-600">ผู้ดำเนินการ</th>
                  <th className="whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-600">Action</th>
                  <th className="whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-600">Entity</th>
                  <th className="whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-600">รายละเอียด</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const metadata = parseMetadata(log.metadata);
                  return (
                    <tr key={log.id} className="border-t border-slate-100 align-top hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-3 py-2.5 text-sm tabular-nums text-slate-700">{formatDate(log.created_at)}</td>
                      <td className="px-3 py-2.5 text-sm text-slate-700">
                        <p className="font-medium text-slate-900">{log.actor_username || '-'}</p>
                        <p className="text-xs text-slate-500">{log.actor_role || '-'}</p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-sm text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${ACTION_DOT[log.action] || 'bg-slate-400'}`} aria-hidden="true" />
                          {ACTION_LABEL[log.action] || log.action}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-sm text-slate-700">
                        <p>{ENTITY_LABEL[log.entity_type] || log.entity_type}</p>
                        <p className="text-xs tabular-nums text-slate-500">ID: {log.entity_id || '-'}</p>
                      </td>
                      <td className="px-3 py-2.5 text-sm text-slate-700">
                        <p>{log.summary || '-'}</p>
                        {metadata && (
                          <p className="mt-1 max-w-xl truncate font-mono text-xs text-slate-400" title={JSON.stringify(metadata)}>
                            {JSON.stringify(metadata)}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!error && totalPages > 1 && (
          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              แสดง <span className="tabular-nums">{(offset + 1).toLocaleString('th-TH')} - {Math.min(offset + logs.length, total).toLocaleString('th-TH')}</span> จาก <span className="tabular-nums">{total.toLocaleString('th-TH')}</span> รายการ
            </p>
            <div className="flex items-center gap-2">
              <Link
                href={buildAuditHref(filterParams, { page: Math.max(page - 1, 1) })}
                aria-disabled={page <= 1}
                tabIndex={page <= 1 ? -1 : undefined}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold ${
                  page <= 1
                    ? 'pointer-events-none border-slate-100 text-slate-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                ก่อนหน้า
              </Link>
              <Link
                href={buildAuditHref(filterParams, { page: Math.min(page + 1, totalPages) })}
                aria-disabled={page >= totalPages}
                tabIndex={page >= totalPages ? -1 : undefined}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold ${
                  page >= totalPages
                    ? 'pointer-events-none border-slate-100 text-slate-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                ถัดไป
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
