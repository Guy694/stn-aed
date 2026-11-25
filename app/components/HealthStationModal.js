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

function createFormState(station) {
  if (!station) return { ...EMPTY_FORM };

  return {
    facility_code: station.facility_code || '',
    station_name: station.station_name || '',
    service_unit_type: station.service_unit_type || '',
    district_name: station.district_name || '',
    tambon_name: station.tambon_name || '',
    target_area: station.target_area || '',
    station_type: station.station_type || 'community',
    is_pilot: !!station.is_pilot,
    portable_equipment: !!station.portable_equipment,
    bp_monitor_status: station.bp_monitor_status || statusFromBool(station.has_bp_monitor),
    dtx_status: station.dtx_status || statusFromBool(station.has_dtx),
    scale_status: station.scale_status || statusFromBool(station.has_scale),
    height_meter_status: station.height_meter_status || statusFromBool(station.has_height_meter),
    waist_tape_status: station.waist_tape_status || statusFromBool(station.has_waist_tape),
    pulse_oximeter_status: station.pulse_oximeter_status || statusFromBool(station.has_pulse_oximeter),
    telemedicine_device_status: station.telemedicine_device_status || statusFromBool(station.has_telemedicine_device),
    id_card_reader_status: station.id_card_reader_status || statusFromBool(station.has_id_card_reader),
    internet_status: station.internet_status || statusFromBool(station.has_internet),
    has_scale: !!station.has_scale,
    has_bp_monitor: !!station.has_bp_monitor,
    has_dtx: !!station.has_dtx,
    has_height_meter: !!station.has_height_meter,
    has_waist_tape: !!station.has_waist_tape,
    has_pulse_oximeter: !!station.has_pulse_oximeter,
    has_telemedicine_device: !!station.has_telemedicine_device,
    has_id_card_reader: !!station.has_id_card_reader,
    has_internet: !!station.has_internet,
    has_educational_materials: !!station.has_educational_materials,
    has_aom_assigned: !!station.has_aom_assigned,
    aom_schedule: station.aom_schedule || '',
    is_open: !!station.is_open,
    open_hours: station.open_hours || '',
    lat: station.lat ?? '',
    lon: station.lon ?? '',
    surveyor: station.surveyor || '',
    surveyed_at: station.surveyed_at || '',
    notes: station.notes || '',
  };
}

const EMPTY_FORM = {
  facility_code: '',
  station_name: '',
  service_unit_type: '',
  district_name: '',
  tambon_name: '',
  target_area: '',
  station_type: 'community',
  is_pilot: false,
  portable_equipment: false,
  bp_monitor_status: 'unknown',
  dtx_status: 'unknown',
  scale_status: 'unknown',
  height_meter_status: 'unknown',
  waist_tape_status: 'unknown',
  pulse_oximeter_status: 'unknown',
  telemedicine_device_status: 'unknown',
  id_card_reader_status: 'unknown',
  internet_status: 'unknown',
  has_scale: false,
  has_bp_monitor: false,
  has_dtx: false,
  has_height_meter: false,
  has_waist_tape: false,
  has_pulse_oximeter: false,
  has_telemedicine_device: false,
  has_id_card_reader: false,
  has_internet: false,
  has_educational_materials: false,
  has_aom_assigned: false,
  aom_schedule: '',
  is_open: true,
  open_hours: '',
  lat: '',
  lon: '',
  surveyor: '',
  surveyed_at: '',
  notes: '',
};

function statusFromBool(value) {
  return value ? 'working' : 'unknown';
}

function isWorking(value) {
  return value === 'working';
}

const INPUT_CLASS =
  'min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20';
const LABEL_CLASS = 'mb-1.5 block text-sm font-medium text-slate-700';
const CHECKBOX_CLASS = 'h-4 w-4 rounded border-slate-300 accent-sky-600';

const STATUS_DOT = {
  working: 'bg-emerald-500',
  broken: 'bg-amber-500',
  missing: 'bg-red-500',
  unknown: 'bg-slate-300',
};

function Section({ title, description, aside, children }) {
  return (
    <section className="space-y-3 border-t border-slate-100 pt-5 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
        </div>
        {aside}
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

export default function HealthStationModal({ station, onClose, onSave }) {
  const isEdit = !!station?.id;
  const [form, setForm] = useState(() => createFormState(station));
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

  const previewHealthStations =
    form.lat !== '' && form.lon !== ''
      ? [{
          id: 0,
          station_name: form.station_name || 'ตำแหน่งที่เลือก',
          station_type: form.station_type,
          district_name: form.district_name || '',
          service_unit_type: form.service_unit_type || '',
          is_pilot: form.is_pilot,
          is_open: form.is_open,
          bp_monitor_status: form.bp_monitor_status,
          dtx_status: form.dtx_status,
          scale_status: form.scale_status,
          height_meter_status: form.height_meter_status,
          waist_tape_status: form.waist_tape_status,
          pulse_oximeter_status: form.pulse_oximeter_status,
          telemedicine_device_status: form.telemedicine_device_status,
          id_card_reader_status: form.id_card_reader_status,
          internet_status: form.internet_status,
          has_scale: isWorking(form.scale_status),
          has_bp_monitor: isWorking(form.bp_monitor_status),
          has_dtx: isWorking(form.dtx_status),
          has_height_meter: isWorking(form.height_meter_status),
          has_waist_tape: isWorking(form.waist_tape_status),
          has_pulse_oximeter: isWorking(form.pulse_oximeter_status),
          has_telemedicine_device: isWorking(form.telemedicine_device_status),
          has_id_card_reader: isWorking(form.id_card_reader_status),
          has_internet: isWorking(form.internet_status),
          has_educational_materials: form.has_educational_materials,
          has_aom_assigned: form.has_aom_assigned,
          portable_equipment: form.portable_equipment,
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

    if (!form.station_name.trim()) {
      setError('กรุณาระบุชื่อ Health Station');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        is_pilot: form.is_pilot ? 1 : 0,
        portable_equipment: form.portable_equipment ? 1 : 0,
        has_scale: isWorking(form.scale_status) ? 1 : 0,
        has_bp_monitor: isWorking(form.bp_monitor_status) ? 1 : 0,
        has_dtx: isWorking(form.dtx_status) ? 1 : 0,
        has_height_meter: isWorking(form.height_meter_status) ? 1 : 0,
        has_waist_tape: isWorking(form.waist_tape_status) ? 1 : 0,
        has_pulse_oximeter: isWorking(form.pulse_oximeter_status) ? 1 : 0,
        has_telemedicine_device: isWorking(form.telemedicine_device_status) ? 1 : 0,
        has_id_card_reader: isWorking(form.id_card_reader_status) ? 1 : 0,
        has_internet: isWorking(form.internet_status) ? 1 : 0,
        has_educational_materials: form.has_educational_materials ? 1 : 0,
        has_aom_assigned: form.has_aom_assigned ? 1 : 0,
        is_open: form.is_open ? 1 : 0,
        lat: parsedLat,
        lon: parsedLon,
      };

      const url = isEdit ? `/api/health-stations/${station.id}` : '/api/health-stations';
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

  const statusOptions = [
    { value: 'unknown', label: 'ไม่ระบุ' },
    { value: 'working', label: 'มีและใช้งานได้' },
    { value: 'broken', label: 'มีแต่ชำรุด' },
    { value: 'missing', label: 'ไม่มี' },
  ];

  const equipmentItems = [
    { field: 'bp_monitor_status', label: 'เครื่องวัดความดันดิจิทัล' },
    { field: 'dtx_status', label: 'เครื่องตรวจน้ำตาลปลายนิ้ว' },
    { field: 'scale_status', label: 'เครื่องชั่งน้ำหนัก' },
    { field: 'height_meter_status', label: 'เครื่องวัดส่วนสูง' },
    { field: 'waist_tape_status', label: 'สายวัดรอบเอว' },
    { field: 'pulse_oximeter_status', label: 'เครื่องวัดออกซิเจนปลายนิ้ว' },
    { field: 'telemedicine_device_status', label: 'Tablet/Notebook สำหรับบันทึกข้อมูล' },
    { field: 'id_card_reader_status', label: 'เครื่องอ่านบัตรประชาชน' },
    { field: 'internet_status', label: 'Internet SIM หรือ Wi-Fi' },
  ];

  const workingCount = equipmentItems.filter(({ field }) => isWorking(form[field])).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="hs-modal-title">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id="hs-modal-title" className="text-lg font-semibold text-slate-900">{isEdit ? 'แก้ไข Health Station' : 'เพิ่ม Health Station'}</h2>
            <p className="mt-0.5 text-sm text-slate-500">{isEdit ? `แก้ไข #${station.id}` : 'เพิ่มสถานีใหม่'}</p>
          </div>
          <button type="button" onClick={onClose} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="ปิด" title="ปิด">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <form id="hs-form" onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-5 py-5" noValidate>
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />{error}
            </div>
          )}

          {/* 1. ข้อมูลสถานี */}
          <Section title="ข้อมูลสถานี">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field id="hs-facility_code" label="รหัสหน่วยบริการ">
                <input id="hs-facility_code" type="text" value={form.facility_code} onChange={(e) => set('facility_code', e.target.value)} className={`${INPUT_CLASS} tabular-nums`} placeholder="เช่น 09604" />
              </Field>
              <Field id="hs-service_unit_type" label="ประเภทหน่วยบริการ">
                <input id="hs-service_unit_type" type="text" value={form.service_unit_type} onChange={(e) => set('service_unit_type', e.target.value)} className={INPUT_CLASS} placeholder="เช่น รพ.สต." />
              </Field>
            </div>
            <Field id="hs-station_name" label="ชื่อสถานี" required>
              <input id="hs-station_name" type="text" value={form.station_name} onChange={(e) => set('station_name', e.target.value)} className={INPUT_CLASS} placeholder="เช่น Health Station บ้านโต๊ะสลา" />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field id="hs-district_name" label="อำเภอ">
                <input id="hs-district_name" type="text" value={form.district_name} onChange={(e) => set('district_name', e.target.value)} className={INPUT_CLASS} placeholder="เช่น เมืองสตูล" />
              </Field>
              <Field id="hs-tambon_name" label="ตำบล">
                <input id="hs-tambon_name" type="text" value={form.tambon_name} onChange={(e) => set('tambon_name', e.target.value)} className={INPUT_CLASS} placeholder="เช่น พิมาน" />
              </Field>
              <Field id="hs-target_area" label="พื้นที่เป้าหมาย">
                <input id="hs-target_area" type="text" value={form.target_area} onChange={(e) => set('target_area', e.target.value)} className={INPUT_CLASS} placeholder="เช่น หมู่ 1-3" />
              </Field>
              <Field id="hs-station_type" label="ประเภทสถานี">
                <select id="hs-station_type" value={form.station_type} onChange={(e) => set('station_type', e.target.value)} className={INPUT_CLASS}>
                  <option value="community">สถานีชุมชน</option>
                  <option value="rphst">รพ.สต.</option>
                </select>
              </Field>
            </div>
            <Check id="hs-is_pilot" checked={form.is_pilot} onChange={(v) => set('is_pilot', v)} label="หน่วยนำร่อง" />
          </Section>

          {/* 2. เครื่องมือและอุปกรณ์ */}
          <Section
            title="เครื่องมือและอุปกรณ์"
            description="เลือกสภาพของอุปกรณ์แต่ละรายการ"
            aside={(
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-sm text-slate-700">
                ใช้งานได้ <span className="font-semibold tabular-nums">{workingCount}/{equipmentItems.length}</span>
              </span>
            )}
          >
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {equipmentItems.map(({ field, label }) => (
                <div key={field} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <label htmlFor={`hs-${field}`} className="flex min-w-0 items-center gap-2 text-sm font-medium text-slate-700">
                    <span className={`h-2 w-2 flex-none rounded-full ${STATUS_DOT[form[field]] || STATUS_DOT.unknown}`} aria-hidden="true" />
                    {label}
                  </label>
                  <select id={`hs-${field}`} value={form[field]} onChange={(e) => set(field, e.target.value)} className={`${INPUT_CLASS} sm:w-48 sm:flex-none`}>
                    {statusOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-6">
              <Check id="hs-portable_equipment" checked={form.portable_equipment} onChange={(v) => set('portable_equipment', v)} label="มีอุปกรณ์แบบพกพา" />
              <Check id="hs-has_educational_materials" checked={form.has_educational_materials} onChange={(v) => set('has_educational_materials', v)} label="มีสื่อสุขศึกษา" />
            </div>
          </Section>

          {/* 3. การให้บริการ */}
          <Section title="การให้บริการ">
            <Check id="hs-is_open" checked={form.is_open} onChange={(v) => set('is_open', v)} label="เปิดให้บริการ" />
            <Field id="hs-open_hours" label="เวลาทำการ">
              <input id="hs-open_hours" type="text" value={form.open_hours} onChange={(e) => set('open_hours', e.target.value)} className={INPUT_CLASS} placeholder="เช่น 08:00-16:00 จ-ศ" />
            </Field>
            <div>
              <Check id="hs-has_aom_assigned" checked={form.has_aom_assigned} onChange={(v) => set('has_aom_assigned', v)} label="มี AOM (อาสาสมัครสาธารณสุข) รับผิดชอบ" />
              {form.has_aom_assigned && (
                <div className="mt-2">
                  <Field id="hs-aom_schedule" label="ตารางปฏิบัติงาน AOM">
                    <input id="hs-aom_schedule" type="text" value={form.aom_schedule} onChange={(e) => set('aom_schedule', e.target.value)} className={INPUT_CLASS} placeholder="ตารางปฏิบัติงาน AOM" />
                  </Field>
                </div>
              )}
            </div>
          </Section>

          {/* 4. พิกัด */}
          <Section title="พิกัด" description="พิมพ์พิกัด หรือกดปุ่มแล้วคลิกตำแหน่งบนแผนที่">
            <div className="grid grid-cols-2 gap-3">
              <Field id="hs-lat" label="Latitude">
                <input id="hs-lat" type="number" step="any" inputMode="decimal" value={form.lat} onChange={(e) => set('lat', e.target.value)} className={`${INPUT_CLASS} tabular-nums`} placeholder="6.xxxxxx" />
              </Field>
              <Field id="hs-lon" label="Longitude">
                <input id="hs-lon" type="number" step="any" inputMode="decimal" value={form.lon} onChange={(e) => set('lon', e.target.value)} className={`${INPUT_CLASS} tabular-nums`} placeholder="100.xxxxxx" />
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
                healthStations={previewHealthStations}
                pickCoords={picking}
                onPickCoords={handleMapPick}
              />
            </div>
          </Section>

          {/* 5. การสำรวจและหมายเหตุ */}
          <Section title="การสำรวจและหมายเหตุ">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field id="hs-surveyor" label="ผู้สำรวจ">
                <input id="hs-surveyor" type="text" value={form.surveyor} onChange={(e) => set('surveyor', e.target.value)} className={INPUT_CLASS} placeholder="ชื่อผู้สำรวจ" />
              </Field>
              <Field id="hs-surveyed_at" label="วันที่สำรวจ">
                <input id="hs-surveyed_at" type="text" value={form.surveyed_at} onChange={(e) => set('surveyed_at', e.target.value)} className={INPUT_CLASS} placeholder="เช่น 15/06/2569" />
              </Field>
            </div>
            <Field id="hs-notes" label="หมายเหตุ">
              <textarea id="hs-notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} className={`${INPUT_CLASS} resize-y py-2`} placeholder="ข้อมูลเพิ่มเติม..." />
            </Field>
          </Section>
        </form>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
          <button type="button" onClick={onClose} className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
            ยกเลิก
          </button>
          <button type="submit" form="hs-form" disabled={saving} className="inline-flex min-h-10 items-center rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60">
            {saving ? 'กำลังบันทึก...' : isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มสถานี'}
          </button>
        </div>
      </div>
    </div>
  );
}
