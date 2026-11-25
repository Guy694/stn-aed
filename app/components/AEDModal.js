'use client';
import { useEffect, useState } from 'react';

import { apiFetch } from '@/app/lib/client-api';
import dynamic from 'next/dynamic';
import { X, Save, Crosshair } from 'lucide-react';

const MapView = dynamic(() => import('./MapView'), { ssr: false });

const TYPECODES = [
  'รพ.ทั่วไป', 'รพ.ชุมชน', 'รพ.สต.', 'ศสช.', 'สสจ.', 'สสอ.', 'สอน.', 'หน่วยงานอื่น'
];

const DEFAULT_FORM = {
  name: '',
  typecode: 'รพ.สต.',
  changwat: 'สตูล',
  address: '',
  tambon: '',
  district_name: '',
  lat: '',
  lon: '',
  is_active: 1,
};

const INPUT_CLS =
  'min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20';
const LABEL_CLS = 'mb-1.5 block text-sm font-medium text-slate-700';

export default function AEDModal({ facility, onClose, onSave }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [picking, setPicking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isEdit = !!facility?.id;

  useEffect(() => {
    if (facility) {
      setForm({
        name: facility.name || '',
        typecode: facility.typecode || 'รพ.สต.',
        changwat: facility.changwat || 'สตูล',
        address: facility.address || '',
        tambon: facility.tambon || '',
        district_name: facility.district_name || '',
        lat: facility.lat != null ? String(facility.lat) : '',
        lon: facility.lon != null ? String(facility.lon) : '',
        is_active: facility.is_active ?? 1,
      });
    } else {
      setForm(DEFAULT_FORM);
    }
    setError('');
  }, [facility]);

  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (checked ? 1 : 0) : value,
    }));
  };

  const handleMapPick = (lat, lng) => {
    setForm((prev) => ({
      ...prev,
      lat: lat.toFixed(6),
      lon: lng.toFixed(6),
    }));
    setPicking(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name || !form.typecode || !form.lat || !form.lon) {
      setError('กรุณากรอกข้อมูลที่จำเป็น: ชื่อ, ประเภท, และพิกัด');
      return;
    }

    setLoading(true);
    try {
      const url = isEdit
        ? `/api/facilities/${facility.id}`
        : '/api/facilities';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          lat: parseFloat(form.lat),
          lon: parseFloat(form.lon),
          is_active: Number(form.is_active),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'เกิดข้อผิดพลาด');
        return;
      }
      onSave(data);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setLoading(false);
    }
  };

  // Preview marker for mini map
  const previewFacilities =
    form.lat && form.lon
      ? [{ id: 0, name: form.name || 'ตำแหน่งที่เลือก', typecode: form.typecode, lat: parseFloat(form.lat), lon: parseFloat(form.lon), is_active: 1 }]
      : [];

  return (
    // z-[2000]: must sit above Leaflet panes/controls (z-index 400–1000) when a page map is open.
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={onClose} />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="aed-facility-modal-title"
        className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-none items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id="aed-facility-modal-title" className="text-lg font-semibold text-slate-900">
              {isEdit ? 'แก้ไขข้อมูล AED' : 'เพิ่มจุด AED ใหม่'}
            </h2>
            <p className="mt-0.5 truncate text-sm text-slate-500">
              {isEdit ? `แก้ไขข้อมูล: ${facility.name}` : 'กรอกข้อมูลจุดติดตั้งเครื่อง AED'}
            </p>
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

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {/* Basic info */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Name */}
              <div className="md:col-span-2">
                <label htmlFor="facility-name" className={LABEL_CLS}>
                  ชื่อหน่วยบริการ <span className="text-red-600">*</span>
                </label>
                <input
                  id="facility-name"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="เช่น รพ.สต.บ้านควน"
                  className={INPUT_CLS}
                  required
                />
              </div>

              {/* Type */}
              <div>
                <label htmlFor="facility-typecode" className={LABEL_CLS}>
                  ประเภท <span className="text-red-600">*</span>
                </label>
                <select
                  id="facility-typecode"
                  name="typecode"
                  value={form.typecode}
                  onChange={handleChange}
                  className={INPUT_CLS}
                >
                  {TYPECODES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* District */}
              <div>
                <label htmlFor="facility-district" className={LABEL_CLS}>อำเภอ</label>
                <input
                  id="facility-district"
                  type="text"
                  name="district_name"
                  value={form.district_name}
                  onChange={handleChange}
                  placeholder="เช่น เมืองสตูล"
                  className={INPUT_CLS}
                />
              </div>

              {/* Tambon */}
              <div>
                <label htmlFor="facility-tambon" className={LABEL_CLS}>ตำบล</label>
                <input
                  id="facility-tambon"
                  type="text"
                  name="tambon"
                  value={form.tambon}
                  onChange={handleChange}
                  placeholder="เช่น พิมาน"
                  className={INPUT_CLS}
                />
              </div>

              {/* Address */}
              <div>
                <label htmlFor="facility-address" className={LABEL_CLS}>ที่อยู่</label>
                <input
                  id="facility-address"
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="ที่อยู่"
                  className={INPUT_CLS}
                />
              </div>

              {/* Status */}
              <div className="flex items-end md:col-span-2">
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-3">
                  <span className="relative inline-flex items-center">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={Number(form.is_active) === 1}
                      onChange={handleChange}
                      className="peer sr-only"
                    />
                    <span className="h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-emerald-600 peer-checked:after:translate-x-full peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500/40" />
                  </span>
                  <span className="text-sm font-medium text-slate-700">เปิดใช้งาน</span>
                </label>
              </div>
            </div>

            {/* Coordinates */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-700">
                  พิกัด (Lat, Lon) <span className="text-red-600">*</span>
                </span>
                <button
                  type="button"
                  onClick={() => setPicking(!picking)}
                  aria-pressed={picking}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-sm font-medium ${
                    picking
                      ? 'border-sky-300 bg-sky-50 text-sky-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Crosshair className="h-4 w-4" />
                  {picking ? 'กำลังเลือก...' : 'คลิกจากแผนที่'}
                </button>
              </div>

              <div className="mb-3 grid grid-cols-2 gap-3">
                <input
                  type="number"
                  name="lat"
                  aria-label="ละติจูด (Lat)"
                  value={form.lat}
                  onChange={handleChange}
                  placeholder="ละติจูด (Lat)"
                  step="0.000001"
                  className={`${INPUT_CLS} tabular-nums`}
                />
                <input
                  type="number"
                  name="lon"
                  aria-label="ลองจิจูด (Lon)"
                  value={form.lon}
                  onChange={handleChange}
                  placeholder="ลองจิจูด (Lon)"
                  step="0.000001"
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              {picking && (
                <p className="mb-2 text-sm text-slate-600">คลิกบนแผนที่เพื่อกำหนดตำแหน่ง</p>
              )}

              {/* Mini map */}
              <div className="h-56 overflow-hidden rounded-xl border border-slate-200">
                <MapView
                  facilities={previewFacilities}
                  pickCoords={picking}
                  onPickCoords={handleMapPick}
                  showLayers={false}
                />
              </div>
            </div>

            {error && (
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
              disabled={loading}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มจุด AED'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
