"use client";
import Link from 'next/link';
import { useState } from 'react';
import { apiUrl } from '@/app/lib/client-api';
import { FILTER_LABELS, REPORT_STATUSES, REPORT_TYPES, parseReportFilters, facilityLabel } from '@/app/lib/aed-report-filters';

const input = 'min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2 text-sm';
const button = 'inline-flex min-h-10 items-center rounded-xl border border-slate-300 px-3 text-sm font-semibold';

export default function AEDReportFilters({ query, options, onApply }) {
  const [values, setValues] = useState(() => parseReportFilters(new URLSearchParams(query)));
  const applied = parseReportFilters(new URLSearchParams(query));
  const toParams = (filters) => new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ''));
  const exportQuery = toParams(applied).toString();
  const lists = {
    status: Object.entries(REPORT_STATUSES), type: Object.entries(REPORT_TYPES),
    district: options.districts.map((district) => [district, district]),
    facility: [['none', 'ไม่ระบุ'], ...options.facilities.map((f) => [f.id, facilityLabel(f.id, f.name)])],
  };
  return <section aria-label="ตัวกรองและส่งออกรายงาน" className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      const params = toParams(values);
      params.set('tab', 'reports');
      onApply(params);
    }}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(FILTER_LABELS).map(([key, label]) => {
          const props = { value: values[key], onChange: (e) => setValues((prev) => ({ ...prev, [key]: e.target.value })), className: input };
          return <label key={key} className="grid gap-1 text-sm">{label}
            {lists[key] ? <select {...props}><option value="">ทั้งหมด</option>
              {values[key] && !lists[key].some(([id]) => String(id) === String(values[key])) && <option value={values[key]}>{key === 'facility' ? facilityLabel(values[key]) : values[key]}</option>}
              {lists[key].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
              : <input {...props} type={key === 'q' ? 'search' : 'date'} maxLength={key === 'q' ? 255 : undefined} min={key === 'to' ? values.from || undefined : undefined} />}
          </label>;
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={`${button} bg-sky-700 text-white`} type="submit">กรองรายงาน</button>
        <button className={button} type="button" onClick={() => { setValues(parseReportFilters(null)); onApply(new URLSearchParams({ tab: 'reports' })); }}>ล้างตัวกรอง</button>
      </div>
    </form>
    <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
      <a className={button} href={apiUrl(`/api/reports/export.xlsx/?${exportQuery}`)}>ส่งออก Excel</a>
      <Link className={button} target="_blank" rel="noopener" href={`/admin/aed/reports/print/?${exportQuery}`} prefetch={false}>ส่งออก PDF</Link>
    </div>
  </section>;
}
