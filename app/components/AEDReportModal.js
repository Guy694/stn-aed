'use client';
import { useEffect, useState } from 'react';
import { X, AlertTriangle, Wrench, PackageSearch, BatteryLow, HelpCircle, CheckCircle2, Send } from 'lucide-react';

import { formatThaiDate, dash } from '@/app/lib/format';
import { Notice } from '@/app/components/ui/notice';
import { StatusBadge } from '@/app/components/ui/status-badge';
import { apiFetch } from '@/app/lib/client-api';

const REPORT_TYPES = [
  { value: 'damaged',     label: 'เครื่องชำรุด/เสียหาย',     icon: AlertTriangle, iconCls: 'text-red-600'    },
  { value: 'maintenance', label: 'ต้องการบำรุงรักษา',          icon: Wrench,        iconCls: 'text-amber-600'  },
  { value: 'battery',     label: 'แบตเตอรี่หมด/ใกล้หมด',      icon: BatteryLow,    iconCls: 'text-orange-600' },
  { value: 'missing',     label: 'เครื่องหาย/สูญหาย',          icon: PackageSearch, iconCls: 'text-rose-600'   },
  { value: 'other',       label: 'อื่นๆ',                       icon: HelpCircle,    iconCls: 'text-slate-500'  },
];

const INPUT_CLS =
  'min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20';
const LABEL_CLS = 'mb-1.5 block text-sm font-medium text-slate-700';

export default function AEDReportModal({ aed, onClose }) {
  const [reportType, setReportType]   = useState('');
  const [description, setDescription] = useState('');
  const [history, setHistory] = useState(null);
  const [historyError, setHistoryError] = useState(false);
  const openCount = history?.reports.filter((r) => r.status === 'pending' || r.status === 'in_progress').length;
  const [phone, setPhone]             = useState('');
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');
  const [done, setDone]               = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`/api/aed/${aed.id}/reports`, { signal: controller.signal })
      .then((res) => { if (!res.ok) throw new Error(); return res.json(); })
      .then(setHistory).catch(() => { if (!controller.signal.aborted) setHistoryError(true); });
    return () => controller.abort();
  }, [aed.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reportType) { setError('กรุณาเลือกประเภทปัญหา'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch(`/api/aed/${aed.id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          report_type:    reportType,
          description:    description.trim() || undefined,
          reporter_phone: phone.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Reporting is staff-only: an expired session comes back as 401.
        if (res.status === 401) { setError(data.error || 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่'); return; }
        setError(data.error || 'เกิดข้อผิดพลาด');
        return;
      }
      setDone(true);
    } catch {
      setError('ไม่สามารถเชื่อมต่อได้ กรุณาลองใหม่');
    } finally {
      setLoading(false);
    }
  };

  return (
    // z-[3000]: above Leaflet panes/controls (z-index 400–1000).
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="aed-report-modal-title"
        className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >

        {/* Header */}
        <div className="flex flex-none items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id="aed-report-modal-title" className="text-lg font-semibold text-slate-900">แจ้งปัญหาเครื่อง AED</h2>
            <p className="mt-0.5 truncate text-sm text-slate-500">{aed?.location_name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            title="ปิด"
            className="flex h-10 w-10 flex-none items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Success state */}
        {done ? (
          <div className="flex flex-col items-center gap-4 px-5 py-10 text-center" role="status">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <div>
              <p className="text-base font-semibold text-slate-900">แจ้งปัญหาสำเร็จ</p>
              <p className="mt-1 text-sm text-slate-600">บันทึกรายงานแล้ว ขอบคุณที่ช่วยรายงานปัญหา</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 inline-flex min-h-10 items-center rounded-xl bg-sky-600 px-6 text-sm font-semibold text-white hover:bg-sky-700"
            >
              ปิด
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
              <section className="space-y-2" aria-label="ประวัติการแจ้งของเครื่องนี้">
                <h3 className="font-semibold">ประวัติการแจ้งของเครื่องนี้</h3>
                {historyError ? <Notice tone="danger">โหลดประวัติไม่สำเร็จ</Notice> : !history ? <p role="status">กำลังโหลดประวัติ…</p> : history.reports.length === 0 ? <p className="text-sm text-slate-600">ยังไม่เคยมีการแจ้งปัญหาเครื่องนี้</p> : <>
                  {openCount > 0 && <Notice tone="warning">เครื่องนี้มีการแจ้งปัญหาแล้ว {openCount} เรื่อง ยังไม่ปิด — ตรวจรายการด้านล่างก่อนแจ้งซ้ำ</Notice>}
                  <ul className="max-h-56 space-y-2 overflow-y-auto" tabIndex={0} aria-label="รายการประวัติ">
                    {history.reports.map((r) => <li key={r.id} className="space-y-1 rounded-xl border border-slate-200 p-2 text-sm">
                      <p>{formatThaiDate(r.created_at)} · {REPORT_TYPES.find((type) => type.value === r.report_type)?.label || '—'}</p>
                      <StatusBadge size="sm" tone={r.status === 'resolved' ? 'success' : 'warning'} icon={r.status === 'resolved' ? CheckCircle2 : AlertTriangle}>
                        {{ pending: 'รอรับเรื่อง', in_progress: 'กำลังดำเนินการ', resolved: 'แก้ไขแล้ว' }[r.status] || '—'}
                      </StatusBadge>
                      <p>ผู้แจ้ง: {dash(r.reporter_name)} · หน่วย: {dash(r.reporter_facility_name)}</p>
                      {r.description?.length > 100 ? <details><summary className="cursor-pointer break-words">{r.description.slice(0, 100)}… (ดูเพิ่มเติม)</summary><p className="whitespace-pre-wrap break-words">{r.description}</p></details>
                        : <p className="break-words">{dash(r.description)}</p>}
                    </li>)}
                  </ul>
                </>}
              </section>
              {/* Report type selector */}
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-slate-700">
                  ประเภทปัญหา <span className="text-red-600">*</span>
                </legend>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="ประเภทปัญหา">
                  {REPORT_TYPES.map(({ value, label, icon: Icon, iconCls }) => {
                    const selected = reportType === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => { setReportType(value); if (error === 'กรุณาเลือกประเภทปัญหา') setError(''); }}
                        className={`flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm font-medium ${
                          selected
                            ? 'border-sky-500 bg-sky-50 text-sky-900 ring-2 ring-sky-500/20'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className={`h-4 w-4 flex-shrink-0 ${iconCls}`} aria-hidden="true" />
                        <span className="leading-tight">{label}</span>
                      </button>
                    );
                  })}
                </div>
                {error === 'กรุณาเลือกประเภทปัญหา' && (
                  <p className="mt-1.5 text-sm text-red-700">{error}</p>
                )}
              </fieldset>

              {/* Description */}
              <div>
                <label htmlFor="aed-report-description" className={LABEL_CLS}>
                  รายละเอียดเพิ่มเติม
                </label>
                <textarea
                  id="aed-report-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="อธิบายปัญหาที่พบ เช่น เครื่องไม่ติด, ไฟกระพริบผิดปกติ..."
                  className={`${INPUT_CLS} resize-none py-2`}
                />
                <p className="mt-1 text-right text-xs tabular-nums text-slate-500">{description.length}/500</p>
              </div>

              {/* Reporter info (optional) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className={LABEL_CLS}>ชื่อผู้แจ้ง</p>
                  <p>{dash(history?.reporter.reporter_name)}</p>
                  <p className={LABEL_CLS}>หน่วยบริการ</p>
                  <p>{dash(history?.reporter.reporter_facility_name)}</p>
                </div>
                <div>
                  <label htmlFor="aed-report-phone" className={LABEL_CLS}>เบอร์ติดต่อ (ถ้ามี)</label>
                  <input
                    id="aed-report-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={20}
                    placeholder="0xx-xxxxxxx"
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
              </div>

              {error && error !== 'กรุณาเลือกประเภทปัญหา' && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-none items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={loading || !reportType}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {loading ? 'กำลังส่ง...' : 'ส่งรายงาน'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
