'use client';
import { useEffect, useState, useMemo } from 'react';
import AdminPageHeader from '@/app/components/AdminPageHeader';
import AEDReportModal from '@/app/components/AEDReportModal';
import {
  Search, X, Zap, AlertTriangle, Wrench, BatteryLow,
  PackageSearch, HelpCircle, Clock, RefreshCw, MapPin,
} from 'lucide-react';

import { StatusBadge } from '@/app/components/ui/status-badge';
import { formatThaiDate, dash } from '@/app/lib/format';
import { apiFetch } from '@/app/lib/client-api';

const REPORT_TYPE_CONFIG = {
  damaged:     { label: 'เครื่องชำรุด/เสียหาย',    icon: AlertTriangle, iconCls: 'text-red-600' },
  maintenance: { label: 'ต้องการบำรุงรักษา',        icon: Wrench,        iconCls: 'text-amber-600' },
  battery:     { label: 'แบตเตอรี่หมด/ใกล้หมด',    icon: BatteryLow,    iconCls: 'text-orange-600' },
  missing:     { label: 'เครื่องหาย/สูญหาย',        icon: PackageSearch, iconCls: 'text-rose-600' },
  other:       { label: 'อื่นๆ',                     icon: HelpCircle,    iconCls: 'text-muted-foreground' },
};

const STATUS_CONFIG = {
  pending:     { label: 'รอดำเนินการ',    dot: 'bg-red-500',     text: 'text-red-700' },
  in_progress: { label: 'กำลังดำเนินการ', dot: 'bg-amber-500',   text: 'text-amber-700' },
  resolved:    { label: 'แก้ไขแล้ว',      dot: 'bg-emerald-500', text: 'text-emerald-700' },
};

const INPUT_CLS = 'min-h-10 w-full rounded-xl border border-border bg-card px-3 text-sm text-brand placeholder-slate-400 focus:border-brand-2 focus:outline-none focus:ring-2 focus:ring-brand-2/20';
const BTN_SECONDARY = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-background';
const ICON_BTN = 'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:bg-background hover:text-brand';
const PAGE_SIZE = 25;

function AedDetails({ aed }) {
  const active = aed.is_active == null ? 'ไม่ระบุ' : Number(aed.is_active) === 1 ? 'เปิดใช้งาน' : 'ไม่เปิดใช้งาน';
  const coordinates = aed.lat != null && aed.lon != null ? `${aed.lat}, ${aed.lon}` : null;
  const fields = [
    ['สถานที่ติดตั้ง', aed.location_name], ['ตำบล', aed.tambon_name], ['อำเภอ', aed.district_name],
    ['ประเภทหน่วยงาน', aed.manager_typecode], ['จำนวนเครื่อง', aed.quantity_total],
    ['สถานะในทะเบียน', active], ['พิกัด', coordinates], ['อัปเดตล่าสุด', formatThaiDate(aed.updated_at)],
  ];
  return (
    <details className="min-w-0">
      <summary className={`${BTN_SECONDARY} inline-flex cursor-pointer`} aria-label={`ดูรายละเอียด ${aed.location_name}`}>ดูรายละเอียด</summary>
      <dl className="mt-3 grid gap-3 rounded-xl bg-background p-3 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="break-words text-sm text-brand">{dash(value)}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function SkeletonList({ rows = 6 }) {
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-center gap-3 px-4 py-3">
          <div className="flex-1 space-y-2">
            <span className="block h-4 w-56 max-w-full animate-pulse rounded bg-muted" />
            <span className="block h-3 w-32 animate-pulse rounded bg-muted" />
          </div>
          <span className="h-10 w-24 animate-pulse rounded-xl bg-muted" />
        </li>
      ))}
    </ul>
  );
}

export default function MyReportsPage() {
  const [openCounts, setOpenCounts] = useState({});
  const [aedList, setAedList] = useState([]);
  const [aedSearch, setAedSearch] = useState('');
  const [aedLoading, setAedLoading] = useState(true);
  const [aedError, setAedError] = useState(false);
  const [aedPage, setAedPage] = useState(1);

  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);

  const [reportModal, setReportModal] = useState(null); // aed object

  const [activeTab, setActiveTab] = useState('report'); // 'report' | 'history'

  async function loadAed() {
    setAedLoading(true);
    setAedError(false);
    try {
      const res = await apiFetch(`/api/aed`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data)) throw new Error('Could not load AED list');
      setAedList(data);
    } catch {
      setAedError(true);
    } finally {
      setAedLoading(false);
    }
  }

  async function loadOpenCounts() {
    try {
      const res = await apiFetch('/api/aed/open-report-counts');
      if (res.ok) setOpenCounts(await res.json());
    } catch {}
  }

  async function loadReports() {
    setReportsLoading(true);
    try {
      const res = await apiFetch(`/api/reports`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setReports(data);
      }
    } catch {}
    setReportsLoading(false);
  }

  useEffect(() => {

    queueMicrotask(() => {
      loadAed();
      loadOpenCounts();
      loadReports();
    });
  }, []);

  const filteredAed = useMemo(() => {
    const search = aedSearch.trim().toLowerCase();
    return search ? aedList.filter((aed) => [aed.location_name, aed.district_name, aed.tambon_name]
      .some((value) => value?.toLowerCase().includes(search))) : aedList;
  }, [aedList, aedSearch]);
  const totalPages = Math.max(1, Math.ceil(filteredAed.length / PAGE_SIZE));
  const page = Math.min(aedPage, totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const visibleAed = filteredAed.slice(start, start + PAGE_SIZE);

  function changeSearch(value) {
    setAedSearch(value);
    setAedPage(1);
  }

  const pendingCount = reports.filter((r) => r.status === 'pending').length;

  const tabs = [
    { key: 'report', label: 'รายการ AED', icon: Zap },
    { key: 'history', label: 'ประวัติการแจ้ง', icon: Clock, count: reports.length, alert: pendingCount },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={Zap}
        title="AED"
        description="ค้นหาจุดติดตั้ง ดูรายละเอียดเครื่อง และแจ้งปัญหา AED"
        actions={activeTab === 'history' ? (
          <button
            type="button"
            onClick={loadReports}
            className={ICON_BTN}
            title="รีเฟรช"
            aria-label="รีเฟรช"
          >
            <RefreshCw className={`h-4 w-4 ${reportsLoading ? 'animate-spin' : ''}`} />
          </button>
        ) : null}
      />

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border" role="tablist" data-tour="reports-tabs" aria-label="ข้อมูล AED">
        {tabs.map(({ key, label, icon: Icon, count, alert }) => {
          const selected = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`my-reports-tab-${key}`}
              aria-selected={selected}
              aria-controls={`my-reports-panel-${key}`}
              onClick={() => setActiveTab(key)}
              className={`-mb-px inline-flex min-h-10 flex-none items-center gap-2 border-b-2 px-3 text-sm font-medium ${
                selected ? 'border-brand text-brand' : 'border-transparent text-muted-foreground hover:text-brand'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
              {count != null && (
                <span className="hidden rounded-full bg-muted px-2 text-xs tabular-nums text-foreground sm:inline">{count}</span>
              )}
              {alert > 0 && (
                <span className="rounded-full bg-red-600 px-2 text-xs font-semibold tabular-nums text-white" title={`${alert} รอดำเนินการ`}>
                  <span className="sr-only">รอดำเนินการ </span>{alert > 99 ? '99+' : alert}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ─── Report Tab ─── */}
      {activeTab === 'report' && (
        <div id="my-reports-panel-report" role="tabpanel" aria-labelledby="my-reports-tab-report" className="space-y-4">
          {/* Toolbar */}
          <div className="surface flex flex-wrap items-center gap-3 p-3" data-tour="reports-search">
            <div className="relative w-full sm:max-w-sm sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={aedSearch}
                onChange={(e) => changeSearch(e.target.value)}
                placeholder="ค้นหาชื่อสถานที่, อำเภอ, ตำบล..."
                aria-label="ค้นหาเครื่อง AED"
                className={`${INPUT_CLS} pl-9 pr-10`}
              />
              {aedSearch && (
                <button
                  type="button"
                  onClick={() => changeSearch('')}
                  aria-label="ล้างคำค้นหา"
                  title="ล้างคำค้นหา"
                  className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <span className="text-sm tabular-nums text-muted-foreground">
              {filteredAed.length} จุด {aedSearch ? `(ค้นหา: "${aedSearch}")` : ''}
            </span>
          </div>

          {aedLoading ? (
            <SkeletonList />
          ) : aedError ? (
            <div role="alert" className="surface p-4 text-sm">
              <p>โหลดรายการ AED ไม่สำเร็จ</p>
              <button type="button" onClick={loadAed} className={`${BTN_SECONDARY} mt-2`}>ลองอีกครั้ง</button>
            </div>
          ) : filteredAed.length === 0 ? (
            <div className="rounded-xl border border-border bg-card px-4 py-16 text-center">
              <Zap className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm text-muted-foreground">ไม่พบข้อมูล AED</p>
              {aedSearch && (
                <button type="button" onClick={() => changeSearch('')} className={`${BTN_SECONDARY} mt-3`}>ล้างคำค้นหา</button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {visibleAed.map((aed) => {
                const place = [aed.tambon_name, aed.district_name].filter(Boolean).join(' · ');
                return (
                  <li key={aed.id} className="space-y-2 px-4 py-3 hover:bg-background/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                      <p className="line-clamp-2 text-sm font-medium text-brand">{aed.location_name}</p>
                      {openCounts[aed.id] > 0 && <StatusBadge size="sm" tone="warning" icon={AlertTriangle}>มีรายงานค้าง ({openCounts[aed.id]})</StatusBadge>}
                      {place && (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3 flex-none" aria-hidden="true" />
                          <span className="truncate">{place}</span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setReportModal(aed)} data-tour="reports-report-btn"
                      aria-label={`แจ้งปัญหา AED: ${aed.location_name}`}
                      className={`${BTN_SECONDARY} flex-none px-3`}
                    >
                      <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                      แจ้งปัญหา AED
                    </button>
                    </div>
                    <AedDetails aed={aed} />
                  </li>
                );
              })}
            </ul>
          )}

          {!aedLoading && !aedError && totalPages > 1 && (
            <nav aria-label="หน้ารายการ AED" className="flex flex-wrap items-center justify-center gap-2 text-sm">
              <button type="button" disabled={page === 1} onClick={() => setAedPage(page - 1)} className={`${BTN_SECONDARY} disabled:opacity-50`}>ก่อนหน้า</button>
              <span role="status" className="tabular-nums">หน้า {page} / {totalPages}</span>
              <button type="button" disabled={page === totalPages} onClick={() => setAedPage(page + 1)} className={`${BTN_SECONDARY} disabled:opacity-50`}>ถัดไป</button>
            </nav>
          )}
        </div>
      )}

      {/* ─── History Tab ─── */}
      {activeTab === 'history' && (
        <div id="my-reports-panel-history" data-tour="reports-list" role="tabpanel" aria-labelledby="my-reports-tab-history" className="space-y-4">
          <p className="text-sm text-muted-foreground">รายการแจ้งปัญหาทั้งหมด (<span className="tabular-nums">{reports.length}</span>)</p>

          {reportsLoading && reports.length === 0 ? (
            <SkeletonList rows={4} />
          ) : reports.length === 0 ? (
            <div className="rounded-xl border border-border bg-card px-4 py-16 text-center">
              <Clock className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm text-muted-foreground">ยังไม่มีประวัติการแจ้ง</p>
              <button type="button" onClick={() => setActiveTab('report')} className={`${BTN_SECONDARY} mt-3`}>
                <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />แจ้งปัญหาเครื่อง AED
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {reports.map((r) => {
                const sc = STATUS_CONFIG[r.status] || { label: r.status, dot: 'bg-slate-400', text: 'text-muted-foreground' };
                const tc = REPORT_TYPE_CONFIG[r.report_type];
                const TypeIcon = tc?.icon;
                return (
                  <li key={r.id} className="space-y-1.5 px-4 py-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className={`inline-flex items-center gap-1.5 font-medium ${sc.text}`}>
                        <span className={`h-2 w-2 rounded-full ${sc.dot}`} aria-hidden="true" />
                        {sc.label}
                      </span>
                      {tc && TypeIcon && (
                        <span className="inline-flex items-center gap-1.5 text-foreground">
                          <TypeIcon className={`h-4 w-4 ${tc.iconCls}`} aria-hidden="true" />
                          {tc.label}
                        </span>
                      )}
                      <span className="text-xs tabular-nums text-muted-foreground sm:ml-auto">
                        #{r.id} · {formatThaiDate(r.created_at)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-brand">
                      {r.location_name}
                      {r.district_name && <span className="font-normal text-muted-foreground"> · อำเภอ {r.district_name}</span>}
                    </p>
                    <p className="text-sm text-muted-foreground">ผู้แจ้ง: {dash(r.reporter_name)} · หน่วย: {dash(r.reporter_facility_name)}</p>
                    {r.description && (
                      <p className="text-sm text-muted-foreground">{r.description}</p>
                    )}
                    {r.admin_note && (
                      <p className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                        หมายเหตุเจ้าหน้าที่: {r.admin_note}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* AEDReportModal */}
      {reportModal && (
        <AEDReportModal
          aed={reportModal}
          onClose={() => {
            setReportModal(null);
            loadReports();
            loadOpenCounts();
          }}
        />
      )}
    </div>
  );
}
