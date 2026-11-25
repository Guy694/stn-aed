'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';

import { apiFetch } from '@/app/lib/client-api';
import AdminPageHeader from '@/app/components/AdminPageHeader';
import AEDModal from '@/app/components/AEDModal';
import {
  Plus, Pencil, Trash2, Search, X,
  RefreshCw, AlertCircle, CheckCircle, ChevronDown, ChevronUp, ChevronsUpDown,
  Building2, Table2, Map as MapIcon,
} from 'lucide-react';

const MapView = dynamic(() => import('@/app/components/MapView'), { ssr: false });

const COLUMNS = [
  { key: 'id', label: '#' },
  { key: 'name', label: 'ชื่อหน่วยบริการ' },
  { key: 'typecode', label: 'ประเภท' },
  { key: 'district_name', label: 'อำเภอ' },
  { key: 'tambon', label: 'ตำบล' },
  { key: 'lat', label: 'พิกัด' },
  { key: 'is_active', label: 'สถานะ' },
];

const INPUT_CLASS =
  'min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20';

function toSortable(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number') return value;
  const trimmed = String(value).trim();
  if (trimmed !== '' && Number.isFinite(Number(trimmed))) return Number(trimmed);
  return trimmed;
}

// Numbers compare numerically (1, 2, 10 — not 1, 10, 2); text uses Thai collation.
// Empty values always go last.
function compareValues(a, b) {
  const av = toSortable(a);
  const bv = toSortable(b);
  if (av === null && bv === null) return 0;
  if (av === null) return 1;
  if (bv === null) return -1;
  if (typeof av === 'number' && typeof bv === 'number') return av - bv;
  return String(av).localeCompare(String(bv), 'th', { numeric: true });
}

function SortIcon({ active, dir }) {
  if (!active) return <ChevronsUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />;
  return dir === 'asc'
    ? <ChevronUp className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
    : <ChevronDown className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />;
}

export default function AdminFacilitiesPage() {
  const [user, setUser] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [modal, setModal] = useState({ open: false, facility: null });
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [activeTab, setActiveTab] = useState('table');
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const loadFacilities = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/facilities');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'โหลดข้อมูลหน่วยบริการไม่สำเร็จ');
      if (Array.isArray(data)) setFacilities(data);
    } catch (error) {
      showToast(error?.message || 'โหลดข้อมูลหน่วยบริการไม่สำเร็จ', 'error');
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    apiFetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then(setUser)
      .catch(() => {});
    queueMicrotask(loadFacilities);
  }, [loadFacilities]);

  useEffect(() => {
    if (!deleteConfirm) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setDeleteConfirm(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteConfirm]);

  const handleSave = (saved) => {
    setFacilities((prev) => {
      const idx = prev.findIndex((f) => f.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [...prev, saved];
    });
    setModal({ open: false, facility: null });
    showToast(modal.facility?.id ? 'แก้ไขข้อมูลสำเร็จ' : 'เพิ่มหน่วยบริการสำเร็จ');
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
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const filtered = facilities
    .filter((f) =>
      !search ||
      f.name?.toLowerCase().includes(search.toLowerCase()) ||
      f.district_name?.toLowerCase().includes(search.toLowerCase()) ||
      f.tambon?.toLowerCase().includes(search.toLowerCase()) ||
      f.typecode?.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const cmp = compareValues(a[sortBy], b[sortBy]);
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const viewButton = (key, label, Icon) => (
    <button
      type="button"
      onClick={() => setActiveTab(key)}
      aria-pressed={activeTab === key}
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors ${
        activeTab === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 px-4 py-6 lg:px-8">
      <AdminPageHeader
        icon={Building2}
        title="จัดการหน่วยบริการ"
        description="เพิ่ม แก้ไข ลบข้อมูลหน่วยบริการสาธารณสุข"
        actions={(
          <>
            <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600">
              <span className="font-semibold tabular-nums text-slate-900">{facilities.length}</span>
              หน่วยบริการ
            </span>
            <button
              type="button"
              onClick={loadFacilities}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              title="รีเฟรช"
              aria-label="รีเฟรช"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setModal({ open: true, facility: null })}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />เพิ่มหน่วยบริการ
            </button>
          </>
        )}
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อ, อำเภอ, ตำบล..."
            aria-label="ค้นหาหน่วยบริการ"
            className={`${INPUT_CLASS} pl-9 pr-10`}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
              title="ล้างคำค้น"
              aria-label="ล้างคำค้น"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label="มุมมอง">
          {viewButton('table', 'ตาราง', Table2)}
          {viewButton('map', 'แผนที่', MapIcon)}
        </div>
        {search && (
          <span className="text-sm text-slate-500 tabular-nums">แสดง {filtered.length} / {facilities.length} รายการ</span>
        )}
      </div>

      {activeTab === 'table' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {COLUMNS.map(({ key, label }) => (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={sortBy === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className="whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-600"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(key)}
                      className="inline-flex items-center gap-1 rounded hover:text-slate-900"
                    >
                      {label}
                      <SortIcon active={sortBy === key} dir={sortDir} />
                    </button>
                  </th>
                ))}
                <th scope="col" className="w-24 whitespace-nowrap bg-slate-50 px-3 py-2.5 text-right text-xs font-medium text-slate-600">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={`sk-${i}`} className="border-t border-slate-100">
                    {Array.from({ length: COLUMNS.length + 1 }).map((__, j) => (
                      <td key={j} className="px-3 py-3">
                        <div className="h-4 animate-pulse rounded bg-slate-100" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr className="border-t border-slate-100">
                  <td colSpan={COLUMNS.length + 1} className="px-3 py-16 text-center">
                    <p className="text-sm text-slate-600">{search ? 'ไม่พบข้อมูลที่ค้นหา' : 'ยังไม่มีข้อมูล'}</p>
                    {search ? (
                      <button type="button" onClick={() => setSearch('')} className="mt-3 inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
                        ล้างคำค้น
                      </button>
                    ) : (
                      <button type="button" onClick={() => setModal({ open: true, facility: null })} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700">
                        <Plus className="h-4 w-4" aria-hidden="true" />เพิ่มหน่วยบริการ
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((f) => (
                  <tr key={f.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-sm tabular-nums text-slate-500">{f.id}</td>
                    <td className="px-3 py-2.5 text-sm font-medium text-slate-900">{f.name}</td>
                    <td className="px-3 py-2.5 text-sm text-slate-700">{f.typecode || '-'}</td>
                    <td className="px-3 py-2.5 text-sm text-slate-700">{f.district_name || '-'}</td>
                    <td className="px-3 py-2.5 text-sm text-slate-700">{f.tambon || '-'}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm tabular-nums text-slate-600">
                      {f.lat != null && f.lon != null
                        ? `${parseFloat(f.lat).toFixed(4)}, ${parseFloat(f.lon).toFixed(4)}`
                        : <span className="text-amber-700">ไม่มีพิกัด</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${f.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} aria-hidden="true" />
                        {f.is_active ? 'ใช้งาน' : 'ปิด'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setModal({ open: true, facility: f })}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                          title="แก้ไข"
                          aria-label={`แก้ไข ${f.name || ''}`.trim()}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(f)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                          title="ลบ"
                          aria-label={`ลบ ${f.name || ''}`.trim()}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'map' && (
        <div className="h-[calc(100vh-260px)] min-h-[420px] overflow-hidden rounded-xl border border-slate-200 bg-white">
          <MapView facilities={filtered} showLayers={true} />
        </div>
      )}

      {modal.open && (
        <AEDModal facility={modal.facility} onClose={() => setModal({ open: false, facility: null })} onSave={handleSave} />
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="facility-delete-title">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={() => setDeleteConfirm(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 id="facility-delete-title" className="text-lg font-semibold text-slate-900">ยืนยันการลบ</h3>
              <button type="button" onClick={() => setDeleteConfirm(null)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="ปิด">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2 px-5 py-4">
              <p className="text-sm text-slate-700">คุณต้องการลบ &quot;<strong className="font-semibold text-slate-900">{deleteConfirm.name}</strong>&quot; ใช่ไหม?</p>
              <p className="text-sm text-slate-500">การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" onClick={() => setDeleteConfirm(null)} className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">ยกเลิก</button>
              <button type="button" onClick={() => handleDelete(deleteConfirm.id)} className="inline-flex min-h-10 items-center rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700">ลบข้อมูล</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className={`fixed bottom-6 right-6 z-[60] flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm font-medium shadow-lg ${toast.type === 'success' ? 'border-emerald-200 text-emerald-800' : 'border-red-200 text-red-800'}`}>
          {toast.type === 'success' ? <CheckCircle className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
          {toast.message}
        </div>
      )}
    </div>
  );
}
