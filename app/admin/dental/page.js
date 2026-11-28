'use client';
import { TableRegion } from '@/app/components/ui/table-region';
import { useCallback, useEffect, useState } from 'react';
import DentalModal from '@/app/components/DentalModal';
import {
  Plus, Pencil, Trash2, Search, X, RefreshCw,
  AlertCircle, CheckCircle, Stethoscope,
} from 'lucide-react';

import { apiFetch } from '@/app/lib/client-api';
import AdminPageHeader from '@/app/components/AdminPageHeader';

const COLUMNS = ['#', 'ชื่อหน่วยบริการ', 'อำเภอ', 'ตำบล', 'เก้าอี้', 'พร้อมใช้', 'วันให้บริการ', 'พิกัด', 'สถานะ'];
const NUMERIC_COLUMNS = new Set(['เก้าอี้', 'พร้อมใช้']);

const INPUT_CLASS =
  'min-h-10 w-full rounded-xl border border-border bg-card px-3 text-sm text-brand placeholder:text-slate-400 focus:border-brand-2 focus:outline-none focus:ring-2 focus:ring-brand-2/20';

function isDentalActive(status) {
  return status === true || status === 1 || status === '1' || status === 'active';
}

export default function AdminDentalPage() {
  const [user, setUser] = useState(null);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState({ open: false, dental: null });
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/dental`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'โหลดข้อมูลทันตกรรมไม่สำเร็จ');
      if (Array.isArray(data)) setList(data);
    } catch (error) {
      showToast(error?.message || 'โหลดข้อมูลทันตกรรมไม่สำเร็จ', 'error');
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    apiFetch(`/api/auth/me`)
      .then((r) => r.ok ? r.json() : null)
      .then(setUser)
      .catch(() => {});
    queueMicrotask(loadList);
  }, [loadList]);

  useEffect(() => {
    if (!deleteConfirm) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setDeleteConfirm(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteConfirm]);

  const handleSave = (saved) => {
    setList((prev) => {
      const idx = prev.findIndex((d) => d.id === saved.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
      return [saved, ...prev];
    });
    setModal({ open: false, dental: null });
    showToast(modal.dental?.id ? 'แก้ไขข้อมูลทันตกรรมสำเร็จ' : 'เพิ่มหน่วยทันตกรรมสำเร็จ');
  };

  const handleDelete = async (id) => {
    const res = await apiFetch(`/api/dental/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setList((prev) => prev.filter((d) => d.id !== id));
      showToast('ลบข้อมูลทันตกรรมสำเร็จ', 'success');
    } else {
      showToast('เกิดข้อผิดพลาดในการลบ', 'error');
    }
    setDeleteConfirm(null);
  };

  const filtered = list.filter((d) =>
    !search ||
    d.facility_name?.toLowerCase().includes(search.toLowerCase()) ||
    d.district_name?.toLowerCase().includes(search.toLowerCase()) ||
    d.tambon_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={Stethoscope}
        title="จัดการทันตกรรม"
        description="เพิ่ม แก้ไข และลบข้อมูลหน่วยทันตกรรม"
        actions={(
          <>
            <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm text-muted-foreground">
              <span className="font-semibold tabular-nums text-brand">{list.length}</span>
              หน่วยทันตกรรม
            </span>
            <button
              type="button"
              onClick={loadList}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:bg-background hover:text-brand"
              title="รีเฟรช"
              aria-label="รีเฟรช"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              data-tour="dental-add" onClick={() => setModal({ open: true, dental: null })}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              เพิ่มหน่วยทันตกรรม
            </button>
          </>
        )}
      />

      {/* Toolbar */}
      <div className="surface flex flex-wrap items-center gap-3 p-3" data-tour="dental-list">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อ, อำเภอ, ตำบล..."
            aria-label="ค้นหาหน่วยทันตกรรม"
            className={`${INPUT_CLASS} pl-9 pr-10`}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-foreground"
              title="ล้างคำค้น"
              aria-label="ล้างคำค้น"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {search && <span className="text-sm text-muted-foreground tabular-nums">แสดง {filtered.length} / {list.length} รายการ</span>}
      </div>

      {/* Table */}
      <TableRegion label="หน่วยทันตกรรม" className="surface">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {COLUMNS.map((label) => (
                <th key={label} scope="col" className={`whitespace-nowrap bg-background px-3 py-2.5 text-xs font-medium text-muted-foreground ${NUMERIC_COLUMNS.has(label) ? 'text-right' : 'text-left'}`}>
                  {label}
                </th>
              ))}
              <th scope="col" className="w-24 whitespace-nowrap bg-background px-3 py-2.5 text-right text-xs font-medium text-muted-foreground">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={`sk-${i}`} className="border-t border-border">
                  {Array.from({ length: COLUMNS.length + 1 }).map((__, j) => (
                    <td key={j} className="px-3 py-3"><div className="h-4 animate-pulse rounded bg-muted" /></td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr className="border-t border-border">
                <td colSpan={COLUMNS.length + 1} className="px-3 py-16 text-center">
                  <p className="text-sm text-muted-foreground">{search ? 'ไม่พบข้อมูลที่ค้นหา' : 'ยังไม่มีข้อมูลทันตกรรม'}</p>
                  {search ? (
                    <button type="button" onClick={() => setSearch('')} className="mt-3 inline-flex min-h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-background">
                      ล้างคำค้น
                    </button>
                  ) : (
                    <button type="button" onClick={() => setModal({ open: true, dental: null })} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand">
                      <Plus className="h-4 w-4" aria-hidden="true" />เพิ่มหน่วยทันตกรรม
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              filtered.map((d) => {
                const active = isDentalActive(d.status);
                return (
                  <tr key={d.id} className="border-t border-border hover:bg-background/70">
                    <td className="px-3 py-2.5 text-sm tabular-nums text-muted-foreground">{d.id}</td>
                    <td className="px-3 py-2.5 text-sm font-medium text-brand">{d.facility_name}</td>
                    <td className="px-3 py-2.5 text-sm text-foreground">{d.district_name || '-'}</td>
                    <td className="px-3 py-2.5 text-sm text-foreground">{d.tambon_name || '-'}</td>
                    <td className="px-3 py-2.5 text-right text-sm tabular-nums text-foreground">{d.dental_unit_count ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right text-sm tabular-nums text-foreground">{d.ready_unit_count ?? '-'}</td>
                    <td className="max-w-[160px] truncate px-3 py-2.5 text-sm text-foreground" title={d.service_days}>{d.service_days || '-'}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm tabular-nums text-muted-foreground">
                      {d.lat != null && d.lon != null
                        ? `${parseFloat(d.lat).toFixed(4)}, ${parseFloat(d.lon).toFixed(4)}`
                        : (
                          <span className="inline-flex items-center gap-1.5 text-amber-700">
                            <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />ไม่มีพิกัด
                          </span>
                        )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-sm text-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-400'}`} aria-hidden="true" />
                        {active ? 'ใช้งาน' : 'ปิด'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          data-tour="dental-edit" onClick={() => setModal({ open: true, dental: d })}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-background"
                          title="แก้ไข"
                          aria-label={`แก้ไข ${d.facility_name || ''}`.trim()}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(d)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                          title="ลบ"
                          aria-label={`ลบ ${d.facility_name || ''}`.trim()}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </TableRegion>

      {/* Add/Edit Modal */}
      {modal.open && (
        <DentalModal dental={modal.dental} onClose={() => setModal({ open: false, dental: null })} onSave={handleSave} />
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="dental-delete-title">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={() => setDeleteConfirm(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card shadow-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h3 id="dental-delete-title" className="text-lg font-semibold text-brand">ยืนยันการลบ</h3>
              <button type="button" onClick={() => setDeleteConfirm(null)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-brand" aria-label="ปิด">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2 px-5 py-4">
              <p className="text-sm text-foreground">
                คุณต้องการลบ &quot;<strong className="font-semibold text-brand">{deleteConfirm.facility_name}</strong>&quot; ใช่ไหม?
              </p>
              <p className="text-sm text-muted-foreground">การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-4">
              <button type="button" onClick={() => setDeleteConfirm(null)} className="inline-flex min-h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-background">ยกเลิก</button>
              <button type="button" onClick={() => handleDelete(deleteConfirm.id)} className="inline-flex min-h-10 items-center rounded-xl bg-danger-soft px-4 text-sm font-semibold text-danger hover:bg-danger/15">ลบข้อมูล</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div role="status" className={`fixed bottom-6 right-6 z-[60] flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm font-medium shadow-lg ${toast.type === 'success' ? 'border-emerald-200 text-emerald-800' : 'border-red-200 text-red-800'}`}>
          {toast.type === 'success' ? <CheckCircle className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
          {toast.message}
        </div>
      )}
    </div>
  );
}
