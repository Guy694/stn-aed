'use client';
import { TableRegion } from '@/app/components/ui/table-region';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import AEDReportFilters from '@/app/components/AEDReportFilters';
import { StatusBadge } from '@/app/components/ui/status-badge';
import { summarizeReports } from '@/app/lib/aed-report-filters';
import { formatThaiDate, dash } from '@/app/lib/format';
import { apiFetch } from '@/app/lib/client-api';
import AdminPageHeader from '@/app/components/AdminPageHeader';
import AEDModal from '@/app/components/AEDModal';
import AEDPointModal from '@/app/components/AEDPointModal';
import {
  Plus, Pencil, Trash2, Search, X,
  RefreshCw, AlertCircle, CheckCircle, ChevronDown, ChevronUp, ChevronsUpDown,
  Zap, AlertTriangle, Bell, Wrench, CheckCircle2, RotateCcw,
  BatteryLow, PackageSearch, HelpCircle, Table2, Map as MapIcon,
} from 'lucide-react';

const COORD_SOURCE_BADGE = {
  sheet_exact:    { label: 'พิกัดชัดเจน',        dot: 'bg-emerald-500' },
  facility_match: { label: 'จับคู่หน่วยบริการ',  dot: 'bg-sky-500' },
  tambon_centroid:{ label: 'ศูนย์กลางตำบล',      dot: 'bg-amber-500' },
  manual:         { label: 'แก้ไขแล้ว',           dot: 'bg-violet-500' },
  unknown:        { label: 'ไม่ทราบ',              dot: 'bg-red-500' },
};

const REPORT_TYPE_CONFIG = {
  damaged:     { label: 'เครื่องชำรุด/เสียหาย',    icon: AlertTriangle, iconCls: 'text-red-600' },
  maintenance: { label: 'ต้องการบำรุงรักษา',        icon: Wrench,        iconCls: 'text-amber-600' },
  battery:     { label: 'แบตเตอรี่หมด/ใกล้หมด',    icon: BatteryLow,    iconCls: 'text-orange-600' },
  missing:     { label: 'เครื่องหาย/สูญหาย',        icon: PackageSearch, iconCls: 'text-rose-600' },
  other:       { label: 'อื่นๆ',                     icon: HelpCircle,    iconCls: 'text-muted-foreground' },
};

const REPORT_STATUS_CONFIG = {
  pending:     { label: 'รอรับเรื่อง',     dot: 'bg-red-500',     text: 'text-red-700' },
  in_progress: { label: 'กำลังดำเนินการ', dot: 'bg-amber-500',   text: 'text-amber-700' },
  resolved:    { label: 'แก้ไขแล้ว',      dot: 'bg-emerald-500', text: 'text-emerald-700' },
};

const AED_COLUMNS = [
  { key: 'id', label: '#' },
  { key: 'location_name', label: 'ชื่อจุดบริการ' },
  { key: 'manager_typecode', label: 'ประเภท' },
  { key: 'district_name', label: 'อำเภอ' },
  { key: 'tambon_name', label: 'ตำบล' },
  { key: 'lat', label: 'พิกัด' },
  { key: 'coordinate_source', label: 'แหล่งพิกัด' },
  { key: 'is_active', label: 'สถานะ' },
];

const FACILITY_COLUMNS = [
  { key: 'id', label: '#' },
  { key: 'name', label: 'ชื่อหน่วยบริการ' },
  { key: 'typecode', label: 'ประเภท' },
  { key: 'district_name', label: 'อำเภอ' },
  { key: 'tambon', label: 'ตำบล' },
  { key: 'lat', label: 'พิกัด' },
  { key: 'is_active', label: 'สถานะ' },
];

// Shared class strings (see brief: list-page conventions)
const INPUT_CLS = 'min-h-10 w-full rounded-xl border border-border bg-card px-3 text-sm text-brand placeholder-slate-400 focus:border-brand-2 focus:outline-none focus:ring-2 focus:ring-brand-2/20';
const BTN_PRIMARY = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50';
const BTN_SECONDARY = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-background';
const BTN_DANGER = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-danger-soft px-4 text-sm font-semibold text-danger hover:bg-danger/15';
const ICON_BTN = 'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:bg-background hover:text-brand';
const ROW_ICON_BTN = 'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-background';
const ROW_ICON_BTN_DANGER = `${ROW_ICON_BTN} hover:border-red-200 hover:bg-red-50 hover:text-red-700`;
const TH_CLS = 'bg-background px-3 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap';
const TD_CLS = 'px-3 py-2.5 text-sm text-foreground';

const MapView = dynamic(() => import('@/app/components/MapView'), { ssr: false });

// Numeric-aware comparator: ids/counts/coords sort as numbers, text uses Thai collation.
function isNumeric(v) {
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'boolean') return true;
  return typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v));
}

function compareValues(av, bv) {
  const aEmpty = av === null || av === undefined || av === '';
  const bEmpty = bv === null || bv === undefined || bv === '';
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  if (isNumeric(av) && isNumeric(bv)) return Number(av) - Number(bv);
  return String(av).localeCompare(String(bv), 'th', { numeric: true });
}

function sortRows(rows, key, dir) {
  return [...rows].sort((a, b) => {
    const aEmpty = a[key] === null || a[key] === undefined || a[key] === '';
    const bEmpty = b[key] === null || b[key] === undefined || b[key] === '';
    // Empty values always stay at the bottom, regardless of direction.
    if (aEmpty || bEmpty) return compareValues(a[key], b[key]);
    const cmp = compareValues(a[key], b[key]);
    return dir === 'asc' ? cmp : -cmp;
  });
}

function SortableTh({ col, label, sortBy, sortDir, onSort }) {
  const active = sortBy === col;
  const Icon = !active ? ChevronsUpDown : sortDir === 'asc' ? ChevronUp : ChevronDown;
  return (
    <th
      scope="col"
      aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className="bg-background p-0 text-left text-xs font-medium text-muted-foreground whitespace-nowrap"
    >
      <button
        type="button"
        onClick={() => onSort(col)}
        className={`inline-flex w-full items-center gap-1 px-3 py-2.5 text-left hover:text-brand ${active ? 'text-brand' : ''}`}
      >
        {label}
        <Icon className={`h-3.5 w-3.5 ${active ? 'text-sky-600' : 'text-slate-400'}`} aria-hidden="true" />
      </button>
    </th>
  );
}

function StatusDot({ active }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm ${active ? 'text-emerald-700' : 'text-muted-foreground'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-400'}`} aria-hidden="true" />
      {active ? 'ใช้งาน' : 'ปิด'}
    </span>
  );
}

function SkeletonRows({ cols, rows = 8 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-t border-border">
      {Array.from({ length: cols }).map((__, j) => (
        <td key={j} className={TD_CLS}>
          <span className={`block h-4 animate-pulse rounded bg-muted ${j === 1 ? 'w-48' : 'w-16'}`} />
        </td>
      ))}
    </tr>
  ));
}

function ViewToggle({ value, onChange }) {
  const items = [
    { key: 'table', label: 'ตาราง', icon: Table2 },
    { key: 'map', label: 'แผนที่', icon: MapIcon },
  ];
  return (
    <div className="inline-flex rounded-xl bg-muted p-1" role="group" aria-label="มุมมอง">
      {items.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium ${
            value === key ? 'bg-card text-brand shadow-sm' : 'text-muted-foreground hover:text-brand'
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:max-w-sm sm:flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="ค้นหา"
        className={`${INPUT_CLS} pl-9 pr-10`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="ล้างคำค้นหา"
          title="ล้างคำค้นหา"
          className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function ConfirmDeleteModal({ title, name, onCancel, onConfirm }) {
  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    // z-[3000]: above Leaflet panes/controls when the map view is open.
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-delete-title" className="relative w-full max-w-sm rounded-2xl border border-border bg-card shadow-card">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-red-50 text-red-600"><AlertCircle className="h-5 w-5" /></span>
            <div className="min-w-0">
              <h3 id="confirm-delete-title" className="text-lg font-semibold text-brand">{title}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
            </div>
          </div>
          <button type="button" onClick={onCancel} aria-label="ปิด" title="ปิด" className="flex h-10 w-10 flex-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-brand">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="px-5 py-4 text-sm text-foreground">คุณต้องการลบ &quot;<strong className="font-semibold text-brand">{name}</strong>&quot; ใช่ไหม?</p>
        <div className="flex justify-end gap-2 border-t border-border px-5 py-4">
          <button type="button" onClick={onCancel} className={BTN_SECONDARY}>ยกเลิก</button>
          <button type="button" onClick={onConfirm} className={BTN_DANGER}>ลบข้อมูล</button>
        </div>
      </div>
    </div>
  );
}

export default function AdminAedPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [, setUser] = useState(null);
  const subTab = searchParams.get('tab') === 'reports' ? 'reports' : 'aed';

  // Health Facilities
  const [facilities, setFacilities] = useState([]);
  const [loading] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [modal, setModal] = useState({ open: false, facility: null });
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [activeTab, setActiveTab] = useState('table');

  // AED Points
  const [aedList, setAedList] = useState([]);
  const [aedLoading, setAedLoading] = useState(true);
  const [aedSearch, setAedSearch] = useState('');
  const [aedSortBy, setAedSortBy] = useState('id');
  const [aedSortDir, setAedSortDir] = useState('asc');
  const [aedModal, setAedModal] = useState({ open: false, aed: null });
  const [aedDeleteConfirm, setAedDeleteConfirm] = useState(null);
  const [aedActiveTab, setAedActiveTab] = useState('table');

  // Reports
  const [reportsList, setReportsList] = useState([]);
  const [reportOptions, setReportOptions] = useState({ districts: [], facilities: [] });
  const [reportResultQuery, setReportResultQuery] = useState(null);
  const reportQuery = searchParams.toString();
  const [reportsLoading, setReportsLoading] = useState(true);

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const changeSubTab = (key) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', key);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  // ── Facilities (legacy section, not reachable from the current tabs) ──
  const handleSave = (saved) => {
    setFacilities((prev) => {
      const idx = prev.findIndex((f) => f.id === saved.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
      return [...prev, saved];
    });
    setModal({ open: false, facility: null });
    showToast(modal.facility?.id ? 'แก้ไขข้อมูลสำเร็จ' : 'เพิ่มจุด AED สำเร็จ');
  };

  const handleDelete = async (id) => {
    const res = await apiFetch(`/api/facilities/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setFacilities((prev) => prev.filter((f) => f.id !== id));
      showToast('ลบข้อมูลสำเร็จ', 'success');
    } else {
      showToast('เกิดข้อผิดพลาดในการลบ', 'error');
    }
    setDeleteConfirm(null);
  };

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setSortDir('asc'); }
  };

  const filtered = sortRows(
    facilities.filter((f) =>
      !search ||
      f.name?.toLowerCase().includes(search.toLowerCase()) ||
      f.district_name?.toLowerCase().includes(search.toLowerCase()) ||
      f.tambon?.toLowerCase().includes(search.toLowerCase()) ||
      f.typecode?.toLowerCase().includes(search.toLowerCase())
    ),
    sortBy,
    sortDir,
  );

  // ── AED Points ──────────────────────────────────────
  const loadAedList = useCallback(async () => {
    setAedLoading(true);
    try {
      const res = await apiFetch(`/api/aed`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'โหลดข้อมูล AED ไม่สำเร็จ');
      if (Array.isArray(data)) setAedList(data);
    } catch (error) {
      showToast(error?.message || 'โหลดข้อมูล AED ไม่สำเร็จ', 'error');
    }
    setAedLoading(false);
  }, [showToast]);

  const handleAedSave = (saved) => {
    setAedList((prev) => {
      const idx = prev.findIndex((a) => a.id === saved.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
      return [saved, ...prev];
    });
    setAedModal({ open: false, aed: null });
    showToast(aedModal.aed?.id ? 'แก้ไขข้อมูล AED สำเร็จ' : 'เพิ่มจุดบริการ AED สำเร็จ');
  };

  const handleAedDelete = async (id) => {
    const res = await apiFetch(`/api/aed/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setAedList((prev) => prev.filter((a) => a.id !== id));
      showToast('ลบจุดบริการ AED สำเร็จ', 'success');
    } else {
      showToast('เกิดข้อผิดพลาดในการลบ', 'error');
    }
    setAedDeleteConfirm(null);
  };

  const toggleAedSort = (col) => {
    if (aedSortBy === col) setAedSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setAedSortBy(col); setAedSortDir('asc'); }
  };

  const noCoordCount = aedList.filter((a) => a.lat == null).length;
  const approxCoordCount = aedList.filter((a) => a.coordinate_source === 'tambon_centroid').length;

  const filteredAed = sortRows(
    aedList.filter((a) =>
      !aedSearch ||
      a.location_name?.toLowerCase().includes(aedSearch.toLowerCase()) ||
      a.district_name?.toLowerCase().includes(aedSearch.toLowerCase()) ||
      a.tambon_name?.toLowerCase().includes(aedSearch.toLowerCase()) ||
      a.manager_typecode?.toLowerCase().includes(aedSearch.toLowerCase())
    ),
    aedSortBy,
    aedSortDir,
  );

  // ── Reports ─────────────────────────────────────────
  const loadReports = useCallback(async (signal) => {
    setReportsLoading(true);
    try {
      const params = new URLSearchParams(reportQuery);
      params.set('includeOptions', '1');
      const res = await apiFetch(`/api/reports?${params}`, { signal });
      if (signal?.aborted) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'โหลดข้อมูลรายงานไม่สำเร็จ');
      if (signal?.aborted) return;
      setReportsList(data.rows);
      setReportOptions(data.options);
      setReportResultQuery(reportQuery);
    } catch (error) {
      if (!signal?.aborted) showToast(error?.message || 'โหลดข้อมูลรายงานไม่สำเร็จ', 'error');
    }
    if (!signal?.aborted) setReportsLoading(false);
  }, [reportQuery, showToast]);

  useEffect(() => {
    apiFetch(`/api/auth/me`)
      .then((r) => r.ok ? r.json() : null)
      .then(setUser)
      .catch(() => {});
    queueMicrotask(() => {
      loadAedList();
    });
  }, [loadAedList]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) loadReports(controller.signal); });
    return () => controller.abort();
  }, [loadReports]);

  const handleReportStatus = async (reportId, newStatus) => {
    const res = await apiFetch(`/api/reports/${reportId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      await loadReports();
      showToast('อัปเดตสถานะรายงานสำเร็จ');
    } else {
      showToast('เกิดข้อผิดพลาด', 'error');
    }
  };

  const pendingReports = reportsList.filter((r) => r.status === 'pending').length;

  const tabs = [
    { key: 'aed', icon: Zap, label: 'จุดบริการ AED', count: aedList.length, alert: noCoordCount, alertLabel: 'ไม่มีพิกัด' },
    { key: 'reports', icon: Bell, label: 'รายงานปัญหา', count: reportsList.length, alert: pendingReports, alertLabel: 'รอดำเนินการ' },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={Zap}
        title="จัดการ AED"
        description="จัดการจุดติดตั้ง AED และรายงานปัญหา"
        actions={(
          <>
            {subTab === 'aed' && (
              <>
                {(noCoordCount + approxCoordCount) > 0 && (
                  <span className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 text-sm text-amber-800">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span className="font-semibold tabular-nums">{noCoordCount + approxCoordCount}</span>
                    รอแก้พิกัด
                  </span>
                )}
                <button type="button" onClick={loadAedList} className={ICON_BTN} title="รีเฟรช" aria-label="รีเฟรช">
                  <RefreshCw className={`h-4 w-4 ${aedLoading ? 'animate-spin' : ''}`} />
                </button>
                <button type="button" data-tour="aed-add" onClick={() => setAedModal({ open: true, aed: null })} className={BTN_PRIMARY}>
                  <Plus className="h-4 w-4" />เพิ่ม AED
                </button>
              </>
            )}
            {subTab === 'reports' && (
              <>
                <span className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm text-foreground">
                  <span className={`h-2 w-2 rounded-full ${pendingReports > 0 ? 'bg-red-500' : 'bg-slate-300'}`} aria-hidden="true" />
                  <span className="font-semibold tabular-nums text-brand">{pendingReports}</span>
                  รอดำเนินการ
                </span>
                <button type="button" onClick={() => loadReports()} className={ICON_BTN} title="รีเฟรช" aria-label="รีเฟรช">
                  <RefreshCw className={`h-4 w-4 ${reportsLoading ? 'animate-spin' : ''}`} />
                </button>
              </>
            )}
          </>
        )}
      />

      {/* Sub-tabs */}
      <div className="flex gap-1 border-b border-border" role="tablist" data-tour="aed-tabs" aria-label="ส่วนจัดการ AED">
        {tabs.map(({ key, icon: Icon, label, count, alert, alertLabel }) => {
          const selected = subTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`aed-tab-${key}`}
              aria-selected={selected}
              aria-controls={`aed-panel-${key}`}
              onClick={() => changeSubTab(key)}
              className={`-mb-px inline-flex min-h-10 flex-none items-center gap-2 border-b-2 px-3 text-sm font-medium ${
                selected ? 'border-brand text-brand' : 'border-transparent text-muted-foreground hover:text-brand'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
              <span className="hidden rounded-full bg-muted px-2 text-xs tabular-nums text-foreground sm:inline">{count}</span>
              {alert > 0 && (
                <span className="rounded-full bg-red-600 px-2 text-xs font-semibold tabular-nums text-white" title={`${alert} ${alertLabel}`}>
                  <span className="sr-only">{alertLabel} </span>{alert > 99 ? '99+' : alert}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Health Facilities (legacy) ── */}
      {subTab === 'facilities' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <SearchBox value={search} onChange={setSearch} placeholder="ค้นหาชื่อ, อำเภอ, ตำบล..." />
            {search && <span className="text-sm text-muted-foreground tabular-nums">แสดง {filtered.length} / {facilities.length} รายการ</span>}
            <div className="ml-auto"><ViewToggle value={activeTab} onChange={setActiveTab} /></div>
          </div>

          {activeTab === 'table' && (
            <TableRegion label="เครื่อง AED" className="surface">
              <table className="w-full">
                <thead>
                  <tr>
                    {FACILITY_COLUMNS.map(({ key, label }) => (
                      <SortableTh key={key} col={key} label={label} sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                    ))}
                    <th scope="col" className={`${TH_CLS} text-right`}>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <SkeletonRows cols={FACILITY_COLUMNS.length + 1} />
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={FACILITY_COLUMNS.length + 1} className="px-3 py-16 text-center text-sm text-muted-foreground">ยังไม่มีข้อมูล</td></tr>
                  ) : filtered.map((f) => (
                    <tr key={f.id} className="border-t border-border hover:bg-background/70">
                      <td className={`${TD_CLS} tabular-nums text-muted-foreground`}>{f.id}</td>
                      <td className={`${TD_CLS} font-medium text-brand`}>{f.name}</td>
                      <td className={`${TD_CLS} whitespace-nowrap`}>{f.typecode}</td>
                      <td className={`${TD_CLS} whitespace-nowrap`}>{f.district_name || '-'}</td>
                      <td className={`${TD_CLS} whitespace-nowrap`}>{f.tambon || '-'}</td>
                      <td className={`${TD_CLS} whitespace-nowrap tabular-nums text-muted-foreground`}>{parseFloat(f.lat).toFixed(4)}, {parseFloat(f.lon).toFixed(4)}</td>
                      <td className={TD_CLS}><StatusDot active={f.is_active} /></td>
                      <td className={TD_CLS}>
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => setModal({ open: true, facility: f })} className={ROW_ICON_BTN} title="แก้ไข" aria-label={`แก้ไข ${f.name}`}><Pencil className="h-4 w-4" /></button>
                          <button type="button" onClick={() => setDeleteConfirm(f)} className={ROW_ICON_BTN_DANGER} title="ลบ" aria-label={`ลบ ${f.name}`}><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableRegion>
          )}

          {activeTab === 'map' && (
            <div className="h-[calc(100vh-300px)] min-h-[500px] overflow-hidden rounded-xl border border-border">
              <MapView facilities={filtered} showLayers={true} />
            </div>
          )}
        </div>
      )}

      {/* ── AED Points ── */}
      {subTab === 'aed' && (
        <div id="aed-panel-aed" role="tabpanel" aria-labelledby="aed-tab-aed" className="space-y-4">
          <div className="surface flex flex-wrap items-center gap-3 p-3" data-tour="aed-filters">
            <SearchBox value={aedSearch} onChange={setAedSearch} placeholder="ค้นหาชื่อ, อำเภอ, ตำบล..." />
            <span className="text-sm text-muted-foreground tabular-nums">
              {aedSearch ? `แสดง ${filteredAed.length} / ${aedList.length} รายการ` : `${aedList.length} รายการ`}
            </span>
            <div className="ml-auto"><ViewToggle value={aedActiveTab} onChange={setAedActiveTab} /></div>
          </div>

          {aedActiveTab === 'table' && (
            <TableRegion label="เครื่อง AED" className="surface">
              <table className="w-full">
                <thead>
                  <tr>
                    {AED_COLUMNS.map(({ key, label }) => (
                      <SortableTh key={key} col={key} label={label} sortBy={aedSortBy} sortDir={aedSortDir} onSort={toggleAedSort} />
                    ))}
                    <th scope="col" className={`${TH_CLS} text-right`}>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {aedLoading && aedList.length === 0 ? (
                    <SkeletonRows cols={AED_COLUMNS.length + 1} />
                  ) : filteredAed.length === 0 ? (
                    <tr>
                      <td colSpan={AED_COLUMNS.length + 1} className="px-3 py-16 text-center">
                        <p className="text-sm text-muted-foreground">{aedSearch ? `ไม่พบจุดบริการที่ตรงกับ "${aedSearch}"` : 'ยังไม่มีข้อมูลจุดบริการ AED'}</p>
                        <div className="mt-3">
                          {aedSearch ? (
                            <button type="button" onClick={() => setAedSearch('')} className={BTN_SECONDARY}>ล้างคำค้นหา</button>
                          ) : (
                            <button type="button" onClick={() => setAedModal({ open: true, aed: null })} className={BTN_PRIMARY}><Plus className="h-4 w-4" />เพิ่ม AED</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : filteredAed.map((a) => {
                    const missingCoord = a.lat == null;
                    const coordBadge = COORD_SOURCE_BADGE[a.coordinate_source];
                    return (
                      <tr key={a.id} className="border-t border-border hover:bg-background/70">
                        <td className={`${TD_CLS} tabular-nums text-muted-foreground`}>{a.id}</td>
                        <td className={`${TD_CLS} min-w-[14rem] font-medium text-brand`}>{a.location_name}</td>
                        <td className={`${TD_CLS} whitespace-nowrap`}>{a.manager_typecode || <span className="text-slate-400">-</span>}</td>
                        <td className={`${TD_CLS} whitespace-nowrap`}>{a.district_name || '-'}</td>
                        <td className={`${TD_CLS} whitespace-nowrap`}>{a.tambon_name || '-'}</td>
                        <td className={`${TD_CLS} whitespace-nowrap`}>
                          {missingCoord ? (
                            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700"><AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />ไม่มีพิกัด</span>
                          ) : (
                            <span className="tabular-nums text-muted-foreground">{parseFloat(a.lat).toFixed(4)}, {parseFloat(a.lon).toFixed(4)}</span>
                          )}
                        </td>
                        <td className={`${TD_CLS} whitespace-nowrap`}>
                          {coordBadge ? (
                            <span className={`inline-flex items-center gap-1.5 ${a.coordinate_source === 'tambon_centroid' ? 'font-medium text-amber-800' : ''}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${coordBadge.dot}`} aria-hidden="true" />
                              {coordBadge.label}
                            </span>
                          ) : <span className="text-slate-400">-</span>}
                        </td>
                        <td className={TD_CLS}><StatusDot active={a.is_active} /></td>
                        <td className={TD_CLS}>
                          <div className="flex items-center justify-end gap-1">
                            <button type="button" data-tour="aed-edit" onClick={() => setAedModal({ open: true, aed: a })} className={ROW_ICON_BTN} title="แก้ไข" aria-label={`แก้ไข ${a.location_name}`}><Pencil className="h-4 w-4" /></button>
                            <button type="button" onClick={() => setAedDeleteConfirm(a)} className={ROW_ICON_BTN_DANGER} title="ลบ" aria-label={`ลบ ${a.location_name}`}><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableRegion>
          )}

          {aedActiveTab === 'map' && (
            <div className="h-[calc(100vh-300px)] min-h-[500px] overflow-hidden rounded-xl border border-border bg-card">
              <MapView aedPoints={filteredAed} />
            </div>
          )}
        </div>
      )}

      {/* ── Reports ── */}
      {subTab === 'reports' && (
        <div id="aed-panel-reports" data-tour="aed-report-status" role="tabpanel" aria-labelledby="aed-tab-reports" className="space-y-4">
          <AEDReportFilters key={reportQuery} query={reportQuery} options={reportOptions}
            onApply={(params) => router.replace(`${pathname}?${params}`, { scroll: false })} />
          {reportResultQuery === reportQuery && <div className="flex flex-wrap gap-2" aria-label="สรุปรายงานที่กรอง">
            {summarizeReports(reportsList).status.map(([label, count], i) => <StatusBadge key={label}
              tone={['warning', 'info', 'success'][i]} icon={[AlertTriangle, Wrench, CheckCircle2][i]}>{label}: {count}</StatusBadge>)}
          </div>}
          {reportsLoading || reportResultQuery !== reportQuery ? (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card" aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <li key={i} className="space-y-2 px-4 py-4">
                  <span className="block h-4 w-40 animate-pulse rounded bg-muted" />
                  <span className="block h-4 w-72 max-w-full animate-pulse rounded bg-muted" />
                </li>
              ))}
            </ul>
          ) : reportsList.length === 0 ? (
            <div className="rounded-xl border border-border bg-card px-4 py-16 text-center">
              <Bell className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm text-muted-foreground">ยังไม่มีรายงานปัญหา</p>
              <button type="button" onClick={() => loadReports()} className={`${BTN_SECONDARY} mt-3`}><RefreshCw className="h-4 w-4" />โหลดอีกครั้ง</button>
            </div>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {reportsList.map((r) => {
                const statusCfg = REPORT_STATUS_CONFIG[r.status] || { label: r.status, dot: 'bg-slate-400', text: 'text-muted-foreground' };
                const tc = REPORT_TYPE_CONFIG[r.report_type];
                const TypeIcon = tc?.icon;

                return (
                  <li key={r.id} className="flex flex-col gap-3 px-4 py-4 hover:bg-background/70 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className={`inline-flex items-center gap-1.5 font-medium ${statusCfg.text}`}>
                          <span className={`h-2 w-2 rounded-full ${statusCfg.dot}`} aria-hidden="true" />
                          {statusCfg.label}
                        </span>
                        {tc ? (
                          <span className="inline-flex items-center gap-1.5 text-foreground">
                            <TypeIcon className={`h-4 w-4 ${tc.iconCls}`} aria-hidden="true" />{tc.label}
                          </span>
                        ) : <span className="text-foreground">{r.report_type}</span>}
                        <span className="text-xs tabular-nums text-muted-foreground">#{r.id} · {formatThaiDate(r.created_at)}</span>
                      </div>
                      <p className="text-sm font-medium text-brand">
                        {r.location_name}
                        {r.district_name && <span className="font-normal text-muted-foreground"> · อำเภอ {r.district_name}</span>}
                      </p>
                      {r.description && <p className="text-sm text-muted-foreground">{r.description}</p>}
                      <p className="text-sm text-muted-foreground">ผู้แจ้ง: {dash(r.reporter_name)} · หน่วย: {dash(r.reporter_facility_name)}
                        {r.reporter_phone ? <span className="tabular-nums"> ({r.reporter_phone})</span> : null}</p>
                    </div>
                    <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
                      {r.status !== 'in_progress' && r.status !== 'resolved' && (
                        <button type="button" onClick={() => handleReportStatus(r.id, 'in_progress')} className={BTN_SECONDARY}>
                          <Wrench className="h-4 w-4 text-amber-600" aria-hidden="true" />รับเรื่อง
                        </button>
                      )}
                      {r.status !== 'resolved' && (
                        <button type="button" onClick={() => handleReportStatus(r.id, 'resolved')} className={BTN_SECONDARY}>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />แก้ไขแล้ว
                        </button>
                      )}
                      {r.status === 'resolved' && (
                        <button type="button" onClick={() => handleReportStatus(r.id, 'pending')} className={BTN_SECONDARY}>
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />เปิดใหม่
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* ── Modals ── */}
      {aedModal.open && (
        <AEDPointModal aed={aedModal.aed} onClose={() => setAedModal({ open: false, aed: null })} onSave={handleAedSave} />
      )}
      {modal.open && (
        <AEDModal facility={modal.facility} onClose={() => setModal({ open: false, facility: null })} onSave={handleSave} />
      )}

      {aedDeleteConfirm && (
        <ConfirmDeleteModal
          title="ยืนยันการลบ AED"
          name={aedDeleteConfirm.location_name}
          onCancel={() => setAedDeleteConfirm(null)}
          onConfirm={() => handleAedDelete(aedDeleteConfirm.id)}
        />
      )}
      {deleteConfirm && (
        <ConfirmDeleteModal
          title="ยืนยันการลบ"
          name={deleteConfirm.name}
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={() => handleDelete(deleteConfirm.id)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div role="status" className={`fixed bottom-6 right-6 z-[4000] flex max-w-[calc(100vw-3rem)] items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm font-medium shadow-card ${toast.type === 'success' ? 'border-emerald-200 text-emerald-800' : 'border-red-200 text-red-800'}`}>
          {toast.type === 'success' ? <CheckCircle className="h-4 w-4 flex-none" /> : <AlertCircle className="h-4 w-4 flex-none" />}
          {toast.message}
        </div>
      )}
    </div>
  );
}
