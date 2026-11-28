'use client';

import { useState } from 'react';

export default function FacilityPicker({ id, facilities, value, onChange, className, currentName }) {
  const [search, setSearch] = useState('');
  const needle = search.trim().toLowerCase();
  const options = facilities.filter((f) => String(f.id) === String(value)
    || `${f.name} ${f.district_name || ''}`.toLowerCase().includes(needle));
  return <div className="grid gap-1.5">
    <label htmlFor={id} className="text-sm font-medium">หน่วยบริการ</label>
    <input type="search" aria-label="ค้นหาหน่วยบริการ" placeholder="ค้นหาชื่อหน่วยหรืออำเภอ" className={className}
      value={search} onChange={(e) => setSearch(e.target.value)} />
    <select id={id} className={className} value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">— ไม่ระบุ —</option>
      {value && !options.some((f) => String(f.id) === String(value)) && <option value={value}>{currentName || '—'} (ไม่เปิดใช้งาน)</option>}
      {options.map((f) => <option key={f.id} value={f.id}>{f.name}{f.district_name ? ` — ${f.district_name}` : ''}</option>)}
    </select>
  </div>;
}
