'use client';

import { useEffect, useState } from 'react';
import { IdCard, Loader2, MessageCircle, Save, Settings2, ShieldCheck } from 'lucide-react';

import { apiFetch } from '@/app/lib/client-api';
import AdminPageHeader from '@/app/components/AdminPageHeader';

const CHANNELS = [
  {
    key: 'lineEnabled',
    title: 'LINE Login',
    description: 'แสดงปุ่มเข้าสู่ระบบด้วย LINE และอนุญาต callback จาก LINE',
    Icon: MessageCircle,
  },
  {
    key: 'thaiDEnabled',
    title: 'ThaiD Login',
    description: 'แสดงปุ่มเข้าสู่ระบบด้วย ThaiD และอนุญาต callback จาก ThaiD',
    Icon: IdCard,
  },
];

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({ lineEnabled: false, thaiDEnabled: false });
  const [initialSettings, setInitialSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const hasChanges = initialSettings
    && (
      initialSettings.lineEnabled !== settings.lineEnabled
      || initialSettings.thaiDEnabled !== settings.thaiDEnabled
    );

  const loadSettings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/admin/auth-settings');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'โหลดการตั้งค่าไม่สำเร็จ');
      const next = {
        lineEnabled: Boolean(data.lineEnabled),
        thaiDEnabled: Boolean(data.thaiDEnabled),
      };
      setSettings(next);
      setInitialSettings(next);
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const toggleChannel = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
    setError('');
    setNotice('');
  };

  const saveSettings = async () => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/api/admin/auth-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'บันทึกการตั้งค่าไม่สำเร็จ');
      const next = {
        lineEnabled: Boolean(data.lineEnabled),
        thaiDEnabled: Boolean(data.thaiDEnabled),
      };
      setSettings(next);
      setInitialSettings(next);
      setNotice('บันทึกการตั้งค่าเข้าสู่ระบบเรียบร้อยแล้ว');
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 px-4 py-6 lg:px-8">
      <AdminPageHeader
        icon={Settings2}
        title="ตั้งค่าการเข้าสู่ระบบ"
        description="เปิดหรือปิดการแสดงปุ่ม LINE และ ThaiD บนหน้าเข้าสู่ระบบ เจ้าหน้าที่ยังสามารถใช้ username และรหัสผ่านได้เสมอ"
        actions={(
          <>
            {hasChanges && !saving && (
              <span className="text-sm text-amber-700">มีการเปลี่ยนแปลงที่ยังไม่บันทึก</span>
            )}
            <button
              type="button"
              onClick={saveSettings}
              disabled={loading || saving || !hasChanges}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
              {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
            </button>
          </>
        )}
      />

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <section className="max-w-3xl rounded-xl border border-slate-200 bg-white" aria-labelledby="login-channels-title">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 id="login-channels-title" className="text-base font-semibold text-slate-900">ช่องทางเข้าสู่ระบบ</h2>
          <p className="mt-0.5 text-sm text-slate-600">การเข้าสู่ระบบด้วย username และรหัสผ่านเปิดใช้งานเสมอ</p>
        </div>

        {loading ? (
          <ul className="divide-y divide-slate-100" aria-busy="true">
            {CHANNELS.map(({ key }) => (
              <li key={key} className="flex items-center gap-4 px-5 py-4">
                <span className="h-10 w-10 flex-none animate-pulse rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <span className="block h-4 w-32 animate-pulse rounded bg-slate-100" />
                  <span className="block h-3 w-64 max-w-full animate-pulse rounded bg-slate-100" />
                </div>
                <span className="h-6 w-11 flex-none animate-pulse rounded-full bg-slate-100" />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="divide-y divide-slate-100">
            {CHANNELS.map(({ key, title, description, Icon }) => {
              const enabled = Boolean(settings[key]);
              const changed = initialSettings && initialSettings[key] !== enabled;
              return (
                <li key={key} className="flex items-start gap-4 px-5 py-4">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                        <span className={`h-2 w-2 rounded-full ${enabled ? 'bg-emerald-500' : 'bg-slate-400'}`} aria-hidden="true" />
                        {enabled ? 'เปิดใช้งาน' : 'ปิดอยู่'}
                      </span>
                      {changed && <span className="text-xs text-amber-700">ยังไม่บันทึก</span>}
                    </div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
                    <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-slate-500">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden="true" />
                      {enabled ? 'ผู้ใช้จะเห็นปุ่มนี้บนหน้าเข้าสู่ระบบ' : 'ปุ่มนี้จะถูกซ่อน และ OAuth route จะไม่อนุญาตให้เข้า'}
                    </p>
                  </div>

                  <label className="inline-flex min-h-10 flex-none cursor-pointer items-center gap-2">
                    <span className="sr-only">{title}</span>
                    <input
                      type="checkbox"
                      role="switch"
                      checked={enabled}
                      aria-checked={enabled}
                      onChange={() => toggleChannel(key)}
                      className="peer sr-only"
                    />
                    <span className={`relative h-6 w-11 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500/40 peer-focus-visible:ring-offset-2 ${enabled ? 'bg-sky-600' : 'bg-slate-300'}`}>
                      <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-[left] ${enabled ? 'left-6' : 'left-1'}`} />
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
