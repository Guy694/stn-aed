'use client';
import { useEffect, useState } from 'react';

import { apiFetch } from '@/app/lib/client-api';
import dynamic from 'next/dynamic';
import { X, Save, Crosshair, Plus } from 'lucide-react';

const MapView = dynamic(() => import('./MapView'), { ssr: false });

const DEFAULT_FORM = {
  location_name: '',
  district_name: '',
  aed_affiliation: '',
  quantity: 1,
  manager_name: '',
  manager_phone: '',
  lat: '',
  lon: '',
  is_active: 1,
};

const INPUT_CLS =
  'min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20';
const LABEL_CLS = 'mb-1.5 block text-sm font-medium text-slate-700';

export default function AEDPointModal({ aed, onClose, onSave }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [picking, setPicking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isEdit = !!aed?.id;

  useEffect(() => {
    if (aed) {
      setForm({
        location_name: aed.location_name || '',
        district_name: aed.district_name || '',
        aed_affiliation: aed.manager_typecode || '',
        quantity: aed.quantity_total ?? 1,
        manager_name: aed.manager_name || '',
        manager_phone: aed.manager_phone || '',
        lat: aed.lat != null ? String(aed.lat) : '',
        lon: aed.lon != null ? String(aed.lon) : '',
        is_active: aed.is_active ?? 1,
      });
    } else {
      setForm(DEFAULT_FORM);
    }
    setError('');
  }, [aed]);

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
    setForm((prev) => ({ ...prev, lat: lat.toFixed(6), lon: lng.toFixed(6) }));
    setPicking(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.location_name.trim()) {
      setError('กรุณาระบุชื่อจุดบริการ');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        location_name: form.location_name.trim(),
        district_name: form.district_name || null,
        aed_affiliation: form.aed_affiliation || null,
        quantity: form.quantity ? parseInt(form.quantity) : 1,
        manager_name: form.manager_name || null,
        manager_phone: form.manager_phone || null,
        lat: form.lat !== '' ? parseFloat(form.lat) : null,
        lon: form.lon !== '' ? parseFloat(form.lon) : null,
        is_active: Number(form.is_active),
      };
      const res = await apiFetch(
        isEdit ? `/api/aed/${aed.id}` : '/api/aed',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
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

  const previewAed =
    form.lat && form.lon
      ? [{ id: 0, location_name: form.location_name || 'ตำแหน่งที่เลือก', manager_typecode: '', lat: parseFloat(form.lat), lon: parseFloat(form.lon), is_active: 1 }]
      : [];

  return (
    // z-[2000]: must sit above Leaflet panes/controls (z-index 400–1000) when the page map is open.
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="aed-point-modal-title"
        className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-none items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id="aed-point-modal-title" className="text-lg font-semibold text-slate-900">
              {isEdit ? 'แก้ไขจุดบริการ AED' : 'เพิ่มจุดบริการ AED'}
            </h2>
            {isEdit && (
              <p className="mt-0.5 truncate text-sm text-slate-500">{aed?.location_name}</p>
            )}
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
            {/* Fields */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="aed-location-name" className={LABEL_CLS}>
                  ชื่อจุดบริการ <span className="text-red-600">*</span>
                </label>
                <input
                  id="aed-location-name"
                  type="text"
                  name="location_name"
                  value={form.location_name}
                  onChange={handleChange}
                  placeholder="ชื่อสถานที่ติดตั้งเครื่อง AED"
                  required
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="aed-district" className={LABEL_CLS}>อำเภอ</label>
                <input
                  id="aed-district"
                  type="text"
                  name="district_name"
                  value={form.district_name}
                  onChange={handleChange}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="aed-affiliation" className={LABEL_CLS}>สังกัด AED</label>
                <input
                  id="aed-affiliation"
                  type="text"
                  name="aed_affiliation"
                  value={form.aed_affiliation}
                  onChange={handleChange}
                  placeholder="หน่วยงานที่ดูแล"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="aed-manager-name" className={LABEL_CLS}>ผู้ดูแลเครื่อง</label>
                <input
                  id="aed-manager-name"
                  type="text"
                  name="manager_name"
                  value={form.manager_name}
                  onChange={handleChange}
                  placeholder="ชื่อ-นามสกุล"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="aed-manager-phone" className={LABEL_CLS}>เบอร์ติดต่อ</label>
                <input
                  id="aed-manager-phone"
                  type="text"
                  name="manager_phone"
                  value={form.manager_phone}
                  onChange={handleChange}
                  placeholder="0xx-xxxxxxx"
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="aed-quantity" className={LABEL_CLS}>จำนวนเครื่อง</label>
                <input
                  id="aed-quantity"
                  type="number"
                  name="quantity"
                  value={form.quantity}
                  onChange={handleChange}
                  min="0"
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              {/* Status toggle */}
              <div className="flex items-end">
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

            {/* Coordinates + map picker */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-700">พิกัด (Lat, Lon)</span>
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
              <div className="h-56 overflow-hidden rounded-xl border border-slate-200">
                <MapView
                  aedPoints={previewAed}
                  pickCoords={picking}
                  onPickCoords={handleMapPick}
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
              {isEdit ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {loading ? 'กำลังบันทึก...' : (isEdit ? 'บันทึก' : 'เพิ่มจุดบริการ')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
