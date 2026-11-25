'use client';
import { useEffect, useState, useMemo } from 'react';
import AdminPageHeader from '@/app/components/AdminPageHeader';
import AEDReportModal from '@/app/components/AEDReportModal';
import {
  Search, X, Zap, AlertTriangle, Wrench, BatteryLow,
  PackageSearch, HelpCircle, Clock, RefreshCw, MapPin,
} from 'lucide-react';

import { apiFetch } from '@/app/lib/client-api';

const REPORT_TYPE_CONFIG = {
  damaged:     { label: 'เครื่องชำรุด/เสียหาย',    icon: AlertTriangle, iconCls: 'text-red-600' },
  maintenance: { label: 'ต้องการบำรุงรักษา',        icon: Wrench,        iconCls: 'text-amber-600' },
  battery:     { label: 'แบตเตอรี่หมด/ใกล้หมด',    icon: BatteryLow,    iconCls: 'text-orange-600' },
  missing:     { label: 'เครื่องหาย/สูญหาย',        icon: PackageSearch, iconCls: 'text-rose-600' },
  other:       { label: 'อื่นๆ',                     icon: HelpCircle,    iconCls: 'text-slate-500' },
};

const STATUS_CONFIG = {
  pending:     { label: 'รอดำเนินการ',    dot: 'bg-red-500',     text: 'text-red-700' },
  in_progress: { label: 'กำลังดำเนินการ', dot: 'bg-amber-500',   text: 'text-amber-700' },
  resolved:    { label: 'แก้ไขแล้ว',      dot: 'bg-emerald-500', text: 'text-emerald-700' },
};

const INPUT_CLS = 'min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20';
const BTN_SECONDARY = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50';
const ICON_BTN = 'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900';

function SkeletonList({ rows = 6 }) {
  return (
    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-center gap-3 px-4 py-3">
          <div className="flex-1 space-y-2">
            <span className="block h-4 w-56 max-w-full animate-pulse rounded bg-slate-100" />
            <span className="block h-3 w-32 animate-pulse rounded bg-slate-100" />
          </div>
          <span className="h-10 w-24 animate-pulse rounded-xl bg-slate-100" />
        </li>
      ))}
    </ul>
  );
}

export default function MyReportsPage() {
  const [, setUser] = useState(null);
  const [aedList, setAedList] = useState([]);
  const [aedSearch, setAedSearch] = useState('');
  const [aedLoading, setAedLoading] = useState(true);

  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);

  const [reportModal, setReportModal] = useState(null); // aed object

  const [activeTab, setActiveTab] = useState('report'); // 'report' | 'history'

  async function loadAed() {
    setAedLoading(true);
    try {
      const res = await apiFetch(`/api/aed`);
      const data = await res.json();
      if (Array.isArray(data)) setAedList(data);
    } catch {}
    setAedLoading(false);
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
    apiFetch(`/api/auth/me`).then((r) => r.ok ? r.json() : null).then(setUser).catch(() => {});
    queueMicrotask(() => {
      loadAed();
      loadReports();
    });
  }, []);

  const filteredAed = useMemo(() =>
    aedList.filter((a) =>
      !aedSearch ||
      a.location_name?.toLowerCase().includes(aedSearch.toLowerCase()) ||
      a.district_name?.toLowerCase().includes(aedSearch.toLowerCase()) ||
      a.tambon_name?.toLowerCase().includes(aedSearch.toLowerCase())
    ).slice(0, 50),
    [aedList, aedSearch]
  );

  const pendingCount = reports.filter((r) => r.status === 'pending').length;

  const tabs = [
    { key: 'report', label: 'แจ้งปัญหาเครื่อง AED', icon: AlertTriangle },
    { key: 'history', label: 'ประวัติการแจ้ง', icon: Clock, count: reports.length, alert: pendingCount },
  ];

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 px-4 py-6 lg:px-8">
      <AdminPageHeader
        icon={Zap}
        title="แจ้งรายงานเครื่อง AED"
        description="ค้นหาเครื่อง AED และแจ้งปัญหา เจ้าหน้าที่จะดำเนินการต่อ"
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
      <div className="flex gap-1 border-b border-slate-200" role="tablist" aria-label="แจ้งรายงาน AED">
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
                selected ? 'border-sky-600 text-sky-700' : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
              {count != null && (
                <span className="hidden rounded-full bg-slate-100 px-2 text-xs tabular-nums text-slate-700 sm:inline">{count}</span>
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
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:max-w-sm sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={aedSearch}
                onChange={(e) => setAedSearch(e.target.value)}
                placeholder="ค้นหาชื่อสถานที่, อำเภอ, ตำบล..."
                aria-label="ค้นหาเครื่อง AED"
                className={`${INPUT_CLS} pl-9 pr-10`}
              />
              {aedSearch && (
                <button
                  type="button"
                  onClick={() => setAedSearch('')}
                  aria-label="ล้างคำค้นหา"
                  title="ล้างคำค้นหา"
                  className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <span className="text-sm tabular-nums text-slate-500">
              {filteredAed.length} จุด {aedSearch ? `(ค้นหา: "${aedSearch}")` : ''}
            </span>
          </div>

          {aedLoading ? (
            <SkeletonList />
          ) : filteredAed.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-16 text-center">
              <Zap className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm text-slate-600">ไม่พบข้อมูล AED</p>
              {aedSearch && (
                <button type="button" onClick={() => setAedSearch('')} className={`${BTN_SECONDARY} mt-3`}>ล้างคำค้นหา</button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {filteredAed.map((aed) => {
                const place = [aed.tambon_name, aed.district_name].filter(Boolean).join(' · ');
                return (
                  <li key={aed.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/70">
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium text-slate-900">{aed.location_name}</p>
                      {place && (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3 w-3 flex-none" aria-hidden="true" />
                          <span className="truncate">{place}</span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setReportModal(aed)}
                      aria-label={`แจ้งปัญหา ${aed.location_name}`}
                      className={`${BTN_SECONDARY} flex-none px-3`}
                    >
                      <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                      แจ้งปัญหา
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {!aedLoading && filteredAed.length === 50 && (
            <p className="text-center text-sm text-slate-500">แสดงผล 50 รายการแรก กรุณาค้นหาเพื่อกรอง</p>
          )}
        </div>
      )}

      {/* ─── History Tab ─── */}
      {activeTab === 'history' && (
        <div id="my-reports-panel-history" role="tabpanel" aria-labelledby="my-reports-tab-history" className="space-y-4">
          <p className="text-sm text-slate-500">รายการแจ้งปัญหาทั้งหมด (<span className="tabular-nums">{reports.length}</span>)</p>

          {reportsLoading && reports.length === 0 ? (
            <SkeletonList rows={4} />
          ) : reports.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-16 text-center">
              <Clock className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm text-slate-600">ยังไม่มีประวัติการแจ้ง</p>
              <button type="button" onClick={() => setActiveTab('report')} className={`${BTN_SECONDARY} mt-3`}>
                <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />แจ้งปัญหาเครื่อง AED
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {reports.map((r) => {
                const sc = STATUS_CONFIG[r.status] || { label: r.status, dot: 'bg-slate-400', text: 'text-slate-600' };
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
                        <span className="inline-flex items-center gap-1.5 text-slate-700">
                          <TypeIcon className={`h-4 w-4 ${tc.iconCls}`} aria-hidden="true" />
                          {tc.label}
                        </span>
                      )}
                      <span className="text-xs tabular-nums text-slate-500 sm:ml-auto">
                        #{r.id} · {new Date(r.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {r.location_name}
                      {r.district_name && <span className="font-normal text-slate-500"> · อำเภอ {r.district_name}</span>}
                    </p>
                    {r.description && (
                      <p className="text-sm text-slate-600">{r.description}</p>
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
          }}
        />
      )}
    </div>
  );
}
