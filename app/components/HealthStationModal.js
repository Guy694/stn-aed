'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { X, RadioTower, AlertCircle } from 'lucide-react';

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

export default function HealthStationModal({ station, onClose, onSave }) {
  const isEdit = !!station?.id;
  const [form, setForm] = useState(() => createFormState(station));
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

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

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center">
              <RadioTower className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">{isEdit ? 'แก้ไข Health Station' : 'เพิ่ม Health Station'}</h2>
              <p className="text-xs text-slate-500">{isEdit ? `แก้ไข #${station.id}` : 'เพิ่มสถานีใหม่'}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-all">
            <X className="w-4 h-4 text-slate-600" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
            </div>
          )}

          {/* ข้อมูลพื้นฐาน */}
          <fieldset>
            <legend className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">ข้อมูลสถานี</legend>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">รหัสหน่วยบริการ</label>
                  <input type="text" value={form.facility_code} onChange={(e) => set('facility_code', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500" placeholder="เช่น 09604" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ประเภทหน่วยบริการ</label>
                  <input type="text" value={form.service_unit_type} onChange={(e) => set('service_unit_type', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500" placeholder="เช่น รพ.สต." />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อสถานี <span className="text-red-500">*</span></label>
                <input type="text" value={form.station_name} onChange={(e) => set('station_name', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500" placeholder="เช่น Health Station บ้านโต๊ะสลา" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">อำเภอ</label>
                  <input type="text" value={form.district_name} onChange={(e) => set('district_name', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500" placeholder="เช่น เมืองสตูล" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ตำบล</label>
                  <input type="text" value={form.tambon_name} onChange={(e) => set('tambon_name', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500" placeholder="เช่น พิมาน" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">พื้นที่เป้าหมาย</label>
                  <input type="text" value={form.target_area} onChange={(e) => set('target_area', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500" placeholder="เช่น หมู่ 1-3" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ประเภทสถานี</label>
                  <select value={form.station_type} onChange={(e) => set('station_type', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 bg-white">
                    <option value="community">สถานีชุมชน</option>
                    <option value="rphst">รพ.สต.</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.is_pilot} onChange={(e) => set('is_pilot', e.target.checked)} className="w-4 h-4 rounded accent-teal-600" />
                <span className="text-sm text-slate-700 font-medium">หน่วยนำร่อง</span>
              </label>
            </div>
          </fieldset>

          {/* เครื่องมือและอุปกรณ์ */}
          <fieldset>
            <legend className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">เครื่องมือและอุปกรณ์</legend>
            <div className="space-y-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.portable_equipment} onChange={(e) => set('portable_equipment', e.target.checked)} className="w-4 h-4 rounded accent-teal-600" />
                <span className="text-sm text-slate-700 font-medium">มีอุปกรณ์แบบพกพา</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {equipmentItems.map(({ field, label }) => (
                  <label key={field} className="block">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">{label}</span>
                    <select value={form[field]} onChange={(e) => set(field, e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 bg-white">
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                <input type="checkbox" checked={form.has_educational_materials} onChange={(e) => set('has_educational_materials', e.target.checked)} className="w-4 h-4 rounded accent-teal-600" />
                <span className="text-sm text-slate-700 font-medium">มีสื่อสุขศึกษา</span>
              </label>
            </div>
          </fieldset>

          {/* การให้บริการ */}
          <fieldset>
            <legend className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">การให้บริการ</legend>
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={form.is_open} onChange={(e) => set('is_open', e.target.checked)} className="w-4 h-4 rounded accent-teal-600" />
                  <span className="text-sm text-slate-700 font-medium">เปิดให้บริการ</span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">เวลาทำการ</label>
                <input type="text" value={form.open_hours} onChange={(e) => set('open_hours', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500" placeholder="เช่น 08:00-16:00 จ-ศ" />
              </div>
              <div>
                <label className="flex items-center gap-2.5 cursor-pointer mb-2">
                  <input type="checkbox" checked={form.has_aom_assigned} onChange={(e) => set('has_aom_assigned', e.target.checked)} className="w-4 h-4 rounded accent-teal-600" />
                  <span className="text-sm text-slate-700 font-medium">มี AOM (อาสาสมัครสาธารณสุข) รับผิดชอบ</span>
                </label>
                {form.has_aom_assigned && (
                  <input type="text" value={form.aom_schedule} onChange={(e) => set('aom_schedule', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 ml-6" placeholder="ตารางปฏิบัติงาน AOM" />
                )}
              </div>
            </div>
          </fieldset>

          {/* พิกัดและหมายเหตุ */}
          <fieldset>
            <legend className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">พิกัดและหมายเหตุ</legend>
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-slate-700">ปักหมุดจากแผนที่</span>
                <button
                  type="button"
                  onClick={() => setPicking((prev) => !prev)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
                    picking
                      ? 'bg-teal-50 text-teal-600 border-teal-200'
                      : 'bg-white text-slate-600 hover:text-slate-900 border-slate-200'
                  }`}
                >
                  {picking ? 'กำลังเลือก...' : 'คลิกจากแผนที่'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                  <input type="number" step="any" value={form.lat} onChange={(e) => set('lat', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 font-mono" placeholder="6.xxxxxx" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
                  <input type="number" step="any" value={form.lon} onChange={(e) => set('lon', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 font-mono" placeholder="100.xxxxxx" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ผู้สำรวจ</label>
                  <input type="text" value={form.surveyor} onChange={(e) => set('surveyor', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500" placeholder="ชื่อผู้สำรวจ" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">วันที่สำรวจ</label>
                  <input type="text" value={form.surveyed_at} onChange={(e) => set('surveyed_at', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500" placeholder="เช่น 15/06/2569" />
                </div>
              </div>
              <div className="h-56 rounded-xl overflow-hidden border border-slate-200">
                <MapView
                  healthStations={previewHealthStations}
                  pickCoords={picking}
                  onPickCoords={handleMapPick}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">หมายเหตุ</label>
                <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 resize-none" placeholder="ข้อมูลเพิ่มเติม..." />
              </div>
            </div>
          </fieldset>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 shrink-0">
          <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 border border-slate-200 transition-all">
            ยกเลิก
          </button>
          <button onClick={handleSubmit} disabled={saving} className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-teal-500 to-cyan-600 text-white hover:from-teal-400 hover:to-cyan-500 disabled:opacity-60 transition-all shadow-md">
            {saving ? 'กำลังบันทึก...' : isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มสถานี'}
          </button>
        </div>
      </div>
    </div>
  );
}
