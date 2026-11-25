'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { X, AlertCircle, MapPin } from 'lucide-react';

import { apiFetch } from '@/app/lib/client-api';
const MapView = dynamic(() => import('./MapView'), { ssr: false });
const THAILAND_BOUNDS = {
  minLat: 5.5,
  maxLat: 20.6,
  minLon: 97.3,
  maxLon: 105.7,
};

function isWithinThailandBounds(lat, lon) {
  return (
    lat >= THAILAND_BOUNDS.minLat &&
    lat <= THAILAND_BOUNDS.maxLat &&
    lon >= THAILAND_BOUNDS.minLon &&
    lon <= THAILAND_BOUNDS.maxLon
  );
}

function createFormState(dental) {
  if (!dental) return { ...EMPTY_FORM };

  return {
    facility_name: dental.facility_name || '',
    district_name: dental.district_name || '',
    tambon_name: dental.tambon_name || '',
    dental_unit_count: dental.dental_unit_count ?? '',
    ready_unit_count: dental.ready_unit_count ?? '',
    repair_unit_count: dental.repair_unit_count ?? '',
    broken_unit_count: dental.broken_unit_count ?? '',
    service_days: dental.service_days || '',
    fixed_dental_staff: !!dental.fixed_dental_staff,
    fixed_dental_staff_count: dental.fixed_dental_staff_count ?? '',
    fixed_dental_staff_names: dental.fixed_dental_staff_names || '',
    rotating_dental_staff_schedule: dental.rotating_dental_staff_schedule || '',
    rotating_dental_staff_names: dental.rotating_dental_staff_names || '',
    dental_services: dental.dental_services || '',
    avg_patients_per_day: dental.avg_patients_per_day ?? '',
    avg_patients_per_month: dental.avg_patients_per_month ?? '',
    lat: dental.lat ?? '',
    lon: dental.lon ?? '',
    status: dental.status === true || dental.status === 1 || dental.status === '1' || dental.status === 'active',
  };
}

const EMPTY_FORM = {
  facility_name: '',
  district_name: '',
  tambon_name: '',
  dental_unit_count: '',
  ready_unit_count: '',
  repair_unit_count: '',
  broken_unit_count: '',
  service_days: '',
  fixed_dental_staff: false,
  fixed_dental_staff_count: '',
  fixed_dental_staff_names: '',
  rotating_dental_staff_schedule: '',
  rotating_dental_staff_names: '',
  dental_services: '',
  avg_patients_per_day: '',
  avg_patients_per_month: '',
  lat: '',
  lon: '',
  status: true,
};

const INPUT_CLASS =
  'min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20';
const LABEL_CLASS = 'mb-1.5 block text-sm font-medium text-slate-700';
const CHECKBOX_CLASS = 'h-4 w-4 rounded border-slate-300 accent-sky-600';

function Section({ title, description, children }) {
  return (
    <section className="space-y-3 border-t border-slate-100 pt-5 first:border-t-0 first:pt-0">
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ id, label, required, help, children }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
        {required && <span className="ml-0.5 text-red-600" aria-hidden="true">*</span>}
      </label>
      {children}
      {help && <p className="mt-1 text-sm text-slate-500">{help}</p>}
    </div>
  );
}

function Check({ id, checked, onChange, label }) {
  return (
    <label htmlFor={id} className="inline-flex min-h-10 cursor-pointer items-center gap-2.5">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className={CHECKBOX_CLASS} />
      <span className="text-sm font-medium text-slate-700">{label}</span>
    </label>
  );
}

export default function DentalModal({ dental, onClose, onSave }) {
  const isEdit = !!dental?.id;
  const [form, setForm] = useState(() => createFormState(dental));
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleMapPick = (lat, lng) => {
    setForm((prev) => ({
      ...prev,
      lat: lat.toFixed(6),
      lon: lng.toFixed(6),
    }));
    setPicking(false);
  };

  const previewDentalPoints =
    form.lat !== '' && form.lon !== ''
      ? [{
          id: 0,
          facility_name: form.facility_name || 'ตำแหน่งที่เลือก',
          district_name: form.district_name || '',
          status: form.status,
          lat: parseFloat(form.lat),
          lon: parseFloat(form.lon),
        }]
      : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const hasLat = form.lat !== '';
    const hasLon = form.lon !== '';
    if (hasLat !== hasLon) {
      setError('กรุณาระบุพิกัดให้ครบทั้ง Latitude และ Longitude');
      return;
    }

    const parsedLat = hasLat ? parseFloat(form.lat) : null;
    const parsedLon = hasLon ? parseFloat(form.lon) : null;
    if (
      parsedLat != null &&
      parsedLon != null &&
      !isWithinThailandBounds(parsedLat, parsedLon)
    ) {
      setError('พิกัดต้องอยู่ในขอบเขตประเทศไทยเท่านั้น');
      return;
    }

    if (!form.facility_name.trim()) {
      setError('กรุณาระบุชื่อหน่วยบริการ');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        dental_unit_count: form.dental_unit_count !== '' ? Number(form.dental_unit_count) : 0,
        ready_unit_count: form.ready_unit_count !== '' ? Number(form.ready_unit_count) : null,
        repair_unit_count: form.repair_unit_count !== '' ? Number(form.repair_unit_count) : null,
        broken_unit_count: form.broken_unit_count !== '' ? Number(form.broken_unit_count) : null,
        fixed_dental_staff: form.fixed_dental_staff ? 1 : 0,
        fixed_dental_staff_count: form.fixed_dental_staff_count !== '' ? Number(form.fixed_dental_staff_count) : 0,
        avg_patients_per_day: form.avg_patients_per_day !== '' ? Number(form.avg_patients_per_day) : null,
        avg_patients_per_month: form.avg_patients_per_month !== '' ? Number(form.avg_patients_per_month) : null,
        lat: parsedLat,
        lon: parsedLon,
        status: form.status ? 1 : 0,
      };

      const url = isEdit ? `/api/dental/${dental.id}` : '/api/dental';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || 'เกิดข้อผิดพลาด');
        setSaving(false);
        return;
      }

      const saved = await res.json();
      onSave(saved);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="dental-modal-title">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id="dental-modal-title" className="text-lg font-semibold text-slate-900">{isEdit ? 'แก้ไขข้อมูลทันตกรรม' : 'เพิ่มหน่วยทันตกรรม'}</h2>
            <p className="mt-0.5 text-sm text-slate-500">{isEdit ? `แก้ไข #${dental.id}` : 'เพิ่มข้อมูลใหม่'}</p>
          </div>
          <button type="button" onClick={onClose} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="ปิด" title="ปิด">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <form id="dental-form" onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-5 py-5" noValidate>
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />{error}
            </div>
          )}

          <Section title="ข้อมูลหน่วยบริการ">
            <Field id="dental-facility_name" label="ชื่อหน่วยบริการ" required>
              <input id="dental-facility_name" type="text" value={form.facility_name} onChange={(e) => set('facility_name', e.target.value)} className={INPUT_CLASS} placeholder="เช่น รพ.สต.บ้านควน" />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field id="dental-district_name" label="อำเภอ">
                <input id="dental-district_name" type="text" value={form.district_name} onChange={(e) => set('district_name', e.target.value)} className={INPUT_CLASS} placeholder="เช่น เมืองสตูล" />
              </Field>
              <Field id="dental-tambon_name" label="ตำบล">
                <input id="dental-tambon_name" type="text" value={form.tambon_name} onChange={(e) => set('tambon_name', e.target.value)} className={INPUT_CLASS} placeholder="เช่น พิมาน" />
              </Field>
            </div>
          </Section>

          <Section title="เก้าอี้ทันตกรรม" description="จำนวนเก้าอี้ทั้งหมด และแยกตามสภาพ">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { field: 'dental_unit_count', label: 'ทั้งหมด' },
                { field: 'ready_unit_count', label: 'พร้อมใช้' },
                { field: 'repair_unit_count', label: 'ซ่อม' },
                { field: 'broken_unit_count', label: 'เสีย' },
              ].map(({ field, label }) => (
                <Field key={field} id={`dental-${field}`} label={label}>
                  <input id={`dental-${field}`} type="number" inputMode="numeric" min="0" value={form[field]} onChange={(e) => set(field, e.target.value)} className={`${INPUT_CLASS} tabular-nums`} placeholder="0" />
                </Field>
              ))}
            </div>
          </Section>

          <Section title="บุคลากร">
            <Check id="dental-fixed_dental_staff" checked={form.fixed_dental_staff} onChange={(v) => set('fixed_dental_staff', v)} label="มีทันตบุคลากรประจำ" />
            {form.fixed_dental_staff && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field id="dental-fixed_dental_staff_count" label="จำนวนบุคลากรประจำ">
                  <input id="dental-fixed_dental_staff_count" type="number" inputMode="numeric" min="0" value={form.fixed_dental_staff_count} onChange={(e) => set('fixed_dental_staff_count', e.target.value)} className={`${INPUT_CLASS} tabular-nums`} placeholder="0" />
                </Field>
                <Field id="dental-fixed_dental_staff_names" label="ชื่อบุคลากรประจำ">
                  <input id="dental-fixed_dental_staff_names" type="text" value={form.fixed_dental_staff_names} onChange={(e) => set('fixed_dental_staff_names', e.target.value)} className={INPUT_CLASS} placeholder="ชื่อ-นามสกุล" />
                </Field>
              </div>
            )}
            <Field id="dental-rotating_dental_staff_schedule" label="ตารางบุคลากรหมุนเวียน">
              <input id="dental-rotating_dental_staff_schedule" type="text" value={form.rotating_dental_staff_schedule} onChange={(e) => set('rotating_dental_staff_schedule', e.target.value)} className={INPUT_CLASS} placeholder="เช่น สัปดาห์ที่ 1,3 ของเดือน" />
            </Field>
          </Section>

          <Section title="การให้บริการ">
            <Field id="dental-service_days" label="วันให้บริการ">
              <input id="dental-service_days" type="text" value={form.service_days} onChange={(e) => set('service_days', e.target.value)} className={INPUT_CLASS} placeholder="เช่น จ-ศ, อังคาร-พฤหัสบดี" />
            </Field>
            <Field id="dental-dental_services" label="ประเภทบริการ">
              <input id="dental-dental_services" type="text" value={form.dental_services} onChange={(e) => set('dental_services', e.target.value)} className={INPUT_CLASS} placeholder="เช่น อุด, ถอน, ขูดหินปูน" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field id="dental-avg_patients_per_day" label="เฉลี่ยผู้ป่วย/วัน">
                <input id="dental-avg_patients_per_day" type="number" inputMode="numeric" min="0" value={form.avg_patients_per_day} onChange={(e) => set('avg_patients_per_day', e.target.value)} className={`${INPUT_CLASS} tabular-nums`} placeholder="0" />
              </Field>
              <Field id="dental-avg_patients_per_month" label="เฉลี่ยผู้ป่วย/เดือน">
                <input id="dental-avg_patients_per_month" type="number" inputMode="numeric" min="0" value={form.avg_patients_per_month} onChange={(e) => set('avg_patients_per_month', e.target.value)} className={`${INPUT_CLASS} tabular-nums`} placeholder="0" />
              </Field>
            </div>
          </Section>

          <Section title="พิกัดและสถานะ" description="พิมพ์พิกัด หรือกดปุ่มแล้วคลิกตำแหน่งบนแผนที่">
            <div className="grid grid-cols-2 gap-3">
              <Field id="dental-lat" label="Latitude">
                <input id="dental-lat" type="number" step="any" inputMode="decimal" value={form.lat} onChange={(e) => set('lat', e.target.value)} className={`${INPUT_CLASS} tabular-nums`} placeholder="6.xxxxxx" />
              </Field>
              <Field id="dental-lon" label="Longitude">
                <input id="dental-lon" type="number" step="any" inputMode="decimal" value={form.lon} onChange={(e) => set('lon', e.target.value)} className={`${INPUT_CLASS} tabular-nums`} placeholder="100.xxxxxx" />
              </Field>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-700">ปักหมุดจากแผนที่</span>
              <button
                type="button"
                onClick={() => setPicking((prev) => !prev)}
                aria-pressed={picking}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-sm font-medium ${
                  picking
                    ? 'border-sky-200 bg-sky-50 text-sky-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {picking ? 'กำลังเลือก...' : 'คลิกจากแผนที่'}
              </button>
            </div>
            <div className="h-56 overflow-hidden rounded-xl border border-slate-200">
              <MapView
                dentalPoints={previewDentalPoints}
                pickCoords={picking}
                onPickCoords={handleMapPick}
              />
            </div>
            <Check id="dental-status" checked={form.status} onChange={(v) => set('status', v)} label="เปิดใช้งาน" />
          </Section>
        </form>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
          <button type="button" onClick={onClose} className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
            ยกเลิก
          </button>
          <button type="submit" form="dental-form" disabled={saving} className="inline-flex min-h-10 items-center rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60">
            {saving ? 'กำลังบันทึก...' : isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มข้อมูล'}
          </button>
        </div>
      </div>
    </div>
  );
}
