'use client';
import { Suspense, useCallback, useEffect, useState, useMemo } from 'react';

import { apiFetch } from '@/app/lib/client-api';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import {
  Heart, Building2, MapPin, Activity, AlertTriangle, CheckCircle,
  ChevronDown, RefreshCw, Zap, Filter, X,
  Stethoscope, RadioTower,
} from 'lucide-react';

// ─── Colour palette ───────────────────────────────────────────
const PALETTE = [
  '#3b82f6','#ef4444','#22c55e','#f97316','#8b5cf6',
  '#14b8a6','#ec4899','#eab308','#06b6d4','#84cc16',
  '#f43f5e','#a855f7','#10b981','#fb923c','#60a5fa',
];

const COORD_COLORS = {
  sheet_exact:     '#22c55e',
  facility_match:  '#3b82f6',
  tambon_centroid: '#f97316',
  manual:          '#8b5cf6',
  unknown:         '#ef4444',
};

const COORD_LABEL = {
  sheet_exact:     'พิกัดจากเอกสาร',
  facility_match:  'จับคู่หน่วยบริการ',
  tambon_centroid: 'จุดศูนย์กลางตำบล',
  manual:          'กรอกเอง',
  unknown:         'ไม่ทราบ',
};

// ─── Helpers ──────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub, color = 'sky', warn = false }) {
  const tone = {
    sky:     'bg-sky-50 text-sky-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    red:     'bg-red-50 text-red-700',
    amber:   'bg-amber-50 text-amber-700',
    violet:  'bg-violet-50 text-violet-700',
    cyan:    'bg-cyan-50 text-cyan-700',
    fuchsia: 'bg-fuchsia-50 text-fuchsia-700',
    teal:    'bg-teal-50 text-teal-700',
  }[color];
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-slate-600">{label}</p>
        <p className="mt-1 text-2xl font-semibold leading-tight tabular-nums text-slate-950">{value?.toLocaleString()}</p>
        {sub && <p className="mt-1 text-xs leading-5 text-slate-500">{sub}</p>}
      </div>
      {warn ? (
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-amber-50 text-amber-700" title="ต้องดำเนินการ">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">ต้องดำเนินการ</span>
        </span>
      ) : (
        <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg ${tone}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

function ChartCard({ title, children, className = '' }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-4 ${className}`}>
      <h3 className="mb-3 text-sm font-semibold text-slate-900">{title}</h3>
      {children}
    </div>
  );
}

function TableCard({ title, children }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function SectionHeader({ id, title, description }) {
  return (
    <div id={id} className="scroll-mt-64 border-b border-slate-200 pb-3 sm:scroll-mt-48 xl:scroll-mt-36">
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}
    </div>
  );
}

const TOPIC_SECTIONS = [
  { id: 'aed', label: 'AED', icon: Heart },
  { id: 'facilities', label: 'หน่วยบริการ', icon: Building2 },
  { id: 'dental', label: 'ทันตกรรม', icon: Stethoscope },
  { id: 'health-stations', label: 'Health Station', icon: RadioTower },
];

function TopicAnchorNav({ activeId }) {
  return (
    <nav aria-label="หัวข้อใน Dashboard" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
      <div className="flex min-w-max gap-1 border-b border-slate-200">
        {TOPIC_SECTIONS.map(({ id, label, icon: Icon }) => {
          const active = activeId === id;
          return (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active ? 'location' : undefined}
              className={`-mb-px inline-flex min-h-10 items-center gap-2 border-b-2 px-3 text-sm font-medium ${
                active
                  ? 'border-sky-600 text-sky-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}

const TH = 'whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-600';
const TH_NUM = 'whitespace-nowrap bg-slate-50 px-3 py-2.5 text-right text-xs font-medium text-slate-600';
const TD_NAME = 'px-3 py-2.5 text-sm font-medium text-slate-900';
const TD_NUM = 'px-3 py-2.5 text-right text-sm tabular-nums text-slate-700';
const TR = 'border-t border-slate-100 hover:bg-slate-50/70';

function PieSummary({ items }) {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
      {items.map((d) => (
        <div key={d.name} className="text-center">
          <p className="text-2xl font-semibold tabular-nums text-slate-950">{Number(d.value).toLocaleString()}</p>
          <p className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <span className="h-2 w-2 rounded-full" style={{ background: d.fill }} aria-hidden="true" />
            {d.name}
          </p>
        </div>
      ))}
    </div>
  );
}

// Custom tooltip shared styles
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xl px-4 py-3 text-xs">
      <p className="font-bold text-slate-800 mb-1">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color || p.fill }} />
          <span className="text-slate-600">{p.name}:</span>
          <span className="font-semibold text-slate-900">{Number(p.value).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xl px-4 py-3 text-xs">
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.payload.fill }} />
        <span className="font-bold text-slate-800">{p.name}</span>
      </div>
      <p className="text-slate-600 mt-1">จำนวน: <span className="font-bold text-slate-900">{Number(p.value).toLocaleString()}</span></p>
      <p className="text-slate-400">{p.payload.percent?.toFixed(1)}%</p>
    </div>
  );
}

// ─── Axis tick truncated ───────────────────────────────────────
function ShortTick({ x, y, payload, maxLen = 8 }) {
  const t = String(payload.value ?? '');
  const label = t.length > maxLen ? t.slice(0, maxLen) + '…' : t;
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fill="#64748b" fontSize={11}>
      {label}
    </text>
  );
}

function DashboardLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" aria-hidden="true" />
        <p className="text-sm text-slate-600">กำลังโหลดข้อมูล Dashboard...</p>
      </div>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────
function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState(undefined);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestedModule = searchParams.get('module');
  const dashboardModule = ['aed', 'dental', 'health-stations'].includes(requestedModule)
    ? requestedModule
    : null;

  // Filters
  const [filterDistrict, setFilterDistrict] = useState('');
  const [filterSource, setFilterSource] = useState('');
  const stats = useMemo(() => data?.totalStats || {}, [data]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/dashboard${dashboardModule ? `?module=${dashboardModule}` : ''}`);
      if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ');
      setData(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [dashboardModule]);

  useEffect(() => {
    let ignore = false;

    async function init() {
      setLoading(true);
      try {
        const sessionRes = await apiFetch(`/api/auth/me`);
        if (!sessionRes.ok) {
          if (!ignore) {
            setUser(null);
            router.replace('/login');
          }
          return;
        }

        const sessionUser = await sessionRes.json();
        if (ignore) return;
        setUser(sessionUser);
        await load();
      } catch {
        if (!ignore) {
          setUser(null);
          router.replace('/login');
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    init();

    return () => {
      ignore = true;
    };
  }, [load, router]);

  // ── Derived: districts list ──
  const allDistricts = useMemo(() => {
    if (!data) return [];
    const sourceRows = dashboardModule === 'dental'
      ? data.dentalByDistrict
      : dashboardModule === 'health-stations'
        ? data.hsByDistrict
        : data.aedByDistrict;
    return [...new Set((sourceRows || []).map((d) => d.name).filter(Boolean))].sort();
  }, [data, dashboardModule]);

  const allSources = useMemo(() => {
    if (!data) return [];
    return [...new Set(data.aedBySheet.map((d) => d.name).filter(Boolean))];
  }, [data]);

  // ── Filtered tambon data ──
  const tambonData = useMemo(() => {
    if (!data) return [];
    let rows = data.aedByTambon;
    if (filterDistrict) rows = rows.filter((r) => r.district_name === filterDistrict);
    if (filterSource) {
      // no source on tambon level — skip
    }
    return rows.slice(0, 20);
  }, [data, filterDistrict, filterSource]);

  // ── Coordinate source enriched with labels/colors ──
  const coordData = useMemo(() => {
    if (!data) return [];
    const total = data.aedByCoordSource.reduce((s, r) => s + Number(r.total), 0);
    return data.aedByCoordSource.map((r) => ({
      ...r,
      fill: COORD_COLORS[r.name] || '#94a3b8',
      label: COORD_LABEL[r.name] || r.name,
      percent: total ? (Number(r.total) / total) * 100 : 0,
    }));
  }, [data]);

  // ── Active/inactive pie ──
  const activeData = useMemo(() => {
    if (!data) return [];
    const map = Object.fromEntries(data.aedActiveInactive.map((r) => [r.is_active, Number(r.total)]));
    return [
      { name: 'ใช้งานได้', value: map[1] || 0, fill: '#22c55e' },
      { name: 'ปิดใช้งาน', value: map[0] || 0, fill: '#ef4444' },
    ];
  }, [data]);

  // ── Sheet pie ──
  const sheetData = useMemo(() => {
    if (!data) return [];
    const total = data.aedBySheet.reduce((s, r) => s + Number(r.total), 0);
    return data.aedBySheet.map((r, i) => ({
      ...r,
      total: Number(r.total),
      fill: PALETTE[i % PALETTE.length],
      percent: total ? (Number(r.total) / total) * 100 : 0,
    }));
  }, [data]);

  const typecodeData = useMemo(() => {
    if (!data) return [];
    return data.aedByTypecode.map((r, i) => ({ ...r, total: Number(r.total), fill: PALETTE[i % PALETTE.length] }));
  }, [data]);

  const dentalDistrictData = useMemo(() => {
    if (!data) return [];
    const rows = data.dentalByDistrict || [];
    if (!filterDistrict) return rows;
    return rows.filter((r) => r.name === filterDistrict);
  }, [data, filterDistrict]);

  const hsDistrictData = useMemo(() => {
    if (!data) return [];
    const rows = data.hsByDistrict || [];
    if (!filterDistrict) return rows;
    return rows.filter((r) => r.name === filterDistrict);
  }, [data, filterDistrict]);

  const dentalReadyData = useMemo(() => {
    const ready = Number(stats?.dental_units_ready || 0);
    const total = Number(stats?.dental_units_total || 0);
    return [
      { name: 'พร้อมใช้', value: ready, fill: '#22c55e', percent: total ? (ready / total) * 100 : 0 },
      { name: 'ยังไม่พร้อม', value: Math.max(total - ready, 0), fill: '#ef4444', percent: total ? ((total - ready) / total) * 100 : 0 },
    ];
  }, [stats]);

  const hsOpenData = useMemo(() => {
    const open = Number(stats?.hs_open || 0);
    const total = Number(stats?.hs_total || 0);
    return [
      { name: 'เปิดบริการ', value: open, fill: '#0ea5e9', percent: total ? (open / total) * 100 : 0 },
      { name: 'ปิดบริการ', value: Math.max(total - open, 0), fill: '#94a3b8', percent: total ? ((total - open) / total) * 100 : 0 },
    ];
  }, [stats]);

  // Highlight the in-page anchor tab for the section currently in view.
  const [activeTopic, setActiveTopic] = useState('aed');
  useEffect(() => {
    if (dashboardModule || !data) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      // A section counts as current once its header passes the sticky page header.
      const header = document.querySelector('[data-dashboard-header]');
      const threshold = (header ? header.getBoundingClientRect().bottom : 180) + 48;
      let current = TOPIC_SECTIONS[0].id;
      TOPIC_SECTIONS.forEach(({ id }) => {
        const node = document.getElementById(id);
        if (node && node.getBoundingClientRect().top <= threshold) current = id;
      });
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) current = TOPIC_SECTIONS[TOPIC_SECTIONS.length - 1].id;
      setActiveTopic(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', update);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('hashchange', update);
    };
  }, [dashboardModule, data]);

  if (loading || user === undefined) {
    return <DashboardLoading />;
  }

  // Guard: the API answered without data (e.g. session expired mid-way).
  if (!data || !stats) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-amber-600" aria-hidden="true" />
          <p className="mt-2 font-medium text-slate-800">{error || 'ไม่พบข้อมูล Dashboard'}</p>
          <button type="button" onClick={load} className="mt-3 inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">ลองใหม่</button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4" role="alert">
        <div className="flex flex-col items-center gap-3 text-center">
          <AlertTriangle className="h-8 w-8 text-red-600" aria-hidden="true" />
          <p className="font-medium text-red-700">{error}</p>
          <button type="button" onClick={load} className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            ลองใหม่
          </button>
        </div>
      </div>
    );
  }

  const s = stats;
  const isAdmin = user?.role === 'admin';
  const isStaff = Boolean(user?.role && user.role !== 'admin');
  const modulePermissionByDashboard = {
    aed: 'manage_aed',
    dental: 'manage_dental',
    'health-stations': 'manage_health_stations',
  };
  const canOpenFullDashboard = isAdmin || Boolean(user?.modulePermissions?.dashboard);
  const canOpenModuleDashboard = isAdmin || (
    dashboardModule &&
    Boolean(user?.modulePermissions?.[modulePermissionByDashboard[dashboardModule]])
  );
  const canViewDashboard = dashboardModule ? canOpenModuleDashboard || canOpenFullDashboard : canOpenFullDashboard;
  const showAed = !dashboardModule || dashboardModule === 'aed';
  const showDental = !dashboardModule || dashboardModule === 'dental';
  const showHealthStations = !dashboardModule || dashboardModule === 'health-stations';
  const dashboardTitle = dashboardModule === 'aed'
    ? 'Dashboard AED'
    : dashboardModule === 'dental'
      ? 'Dashboard ทันตกรรม'
      : dashboardModule === 'health-stations'
        ? 'Dashboard Health Station'
        : 'Dashboard ข้อมูลสุขภาพ สตูล';
  const dashboardDescription = dashboardModule
    ? 'แสดงข้อมูลเฉพาะโมดูลที่เลือก'
    : 'แยกข้อมูลตามหัวข้อ AED, ทันตกรรม และ Health Station';

  if (isStaff && !canViewDashboard) {
    return (
      <div>
        <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-600" aria-hidden="true" />
            <h1 className="mt-3 text-xl font-bold text-slate-900">ยังไม่มีสิทธิ์เข้า Dashboard นี้</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              กรุณากลับไปเลือกโมดูลที่ได้รับสิทธิ์ หรือขอให้แอดมินเปิดสิทธิ์เพิ่มเติม
            </p>
            <Link
              href="/staff"
              className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700"
            >
              กลับหน้าโมดูลของฉัน
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div>
      {/* ── Page header + filters (sticks under the shell's top bar) ── */}
      <div data-dashboard-header className="sticky top-16 z-20 -mx-4 -mt-6 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-white/85 sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-8 lg:-mt-8 lg:px-8">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold leading-tight text-slate-950">{dashboardTitle}</h1>
              <p className="truncate text-sm text-slate-500">{dashboardDescription}</p>
            </div>
          </div>

          {/* Filter bar */}
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center xl:w-auto xl:flex-1 xl:justify-end">
            <div className={`relative w-full sm:w-52 ${showAed ? '' : 'col-span-2'}`}>
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={filterDistrict}
                onChange={(e) => setFilterDistrict(e.target.value)}
                aria-label="กรองอำเภอ"
                className="min-h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="">ทุกอำเภอ</option>
                {allDistricts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            </div>
            {showAed && <div className="relative w-full sm:w-56">
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                aria-label="กรองแหล่งข้อมูล"
                className="min-h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="">ทุกแหล่งข้อมูล</option>
                {allSources.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            </div>}
            {(filterDistrict || (showAed && filterSource)) && (
              <button
                type="button"
                onClick={() => { setFilterDistrict(''); setFilterSource(''); }}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />ล้างฟิลเตอร์
              </button>
            )}
            <button
              type="button"
              onClick={load}
              className={`${filterDistrict || (showAed && filterSource) ? '' : 'col-span-2'} inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50`}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              รีเฟรช
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-8 pt-6">
        {!dashboardModule && <TopicAnchorNav activeId={activeTopic} />}

        {showAed && <section className="space-y-5">
          <SectionHeader
            id="aed"
            title="ข้อมูล AED"
            description="แสดงเฉพาะข้อมูลจุดบริการ AED และสถานะเครื่อง"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard icon={Heart} color="sky" label="AED รวมทั้งหมด" value={s?.aed_total} sub={`ใช้งานได้ ${s?.aed_active} เครื่อง`} />
            <StatCard icon={CheckCircle} color="emerald" label="AED พร้อมใช้งาน" value={s?.aed_active} sub={`${s?.aed_total ? ((s.aed_active/s.aed_total)*100).toFixed(0) : 0}% ของทั้งหมด`} />
            <StatCard icon={AlertTriangle} color="amber" label="รอใส่พิกัด" value={s?.aed_no_coords} warn={Number(s?.aed_no_coords) > 0} sub="จุดที่ยังไม่มีพิกัด" />
            <StatCard icon={Zap} color="cyan" label="จำนวนเครื่องรวม" value={data.aedQuantityByDistrict.reduce((sum, row) => sum + Number(row.quantity || 0), 0)} sub="รวมจาก field quantity" />
          </div>

        {/* ── Row 2: AED by district + active/inactive pie ── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <ChartCard title="จำนวน AED แยกตามอำเภอ" className="xl:col-span-2">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={filterDistrict
                  ? data.aedByDistrict.filter((r) => r.name === filterDistrict)
                  : data.aedByDistrict}
                layout="vertical"
                margin={{ left: 80, right: 30, top: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="name" tick={<ShortTick maxLen={10} />} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="active" name="ใช้งานได้" stackId="a" fill="#22c55e" radius={[0, 0, 0, 0]} />
                <Bar dataKey="total" name="รวม" fill="#3b82f6" radius={[0, 4, 4, 0]}
                  label={{ position: 'right', fontSize: 11, fill: '#475569' }} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="สัดส่วน AED ที่ใช้งานได้">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={activeData}
                  cx="50%"
                  cy="45%"
                  innerRadius={68}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {activeData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
                <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <PieSummary items={activeData} />
          </ChartCard>
        </div>

        {/* ── Row 3: AED by tambon + coordinate source pie ── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <ChartCard
            title={`AED แยกตามตำบล${filterDistrict ? ` (อ.${filterDistrict})` : ' (แสดง 20 อันดับแรก)'}`}
            className="xl:col-span-2"
          >
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={tambonData}
                layout="vertical"
                margin={{ left: 110, right: 30, top: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={<ShortTick maxLen={13} />} width={110} />
                <Tooltip
                  content={(props) => {
                    const { active, payload, label } = props;
                    if (!active || !payload?.length) return null;
                    const row = tambonData.find((r) => r.name === label);
                    return (
                      <div className="bg-white border border-slate-200 rounded-xl shadow-xl px-4 py-3 text-xs">
                        <p className="font-bold text-slate-800">{label}</p>
                        <p className="text-slate-400 text-[11px] mb-1">{row?.district_name}</p>
                        {payload.map((p, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full" style={{ background: p.fill }} />
                            <span className="text-slate-600">{p.name}:</span>
                            <span className="font-semibold">{p.value}</span>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                <Bar dataKey="total" name="AED" radius={[0, 4, 4, 0]}>
                  {tambonData.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="ที่มาของพิกัด AED">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={coordData}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="total"
                  nameKey="label"
                >
                  {coordData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-3 space-y-2">
              {coordData.map((d) => (
                <div key={d.name} className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: d.fill }} aria-hidden="true" />
                  <span className="text-xs text-slate-700 flex-1 truncate">{d.label}</span>
                  <span className="text-xs font-semibold tabular-nums text-slate-900">{Number(d.total)}</span>
                  <span className="w-10 text-right text-xs tabular-nums text-slate-500">{d.percent.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>

        {/* ── Row 4: AED by source sheet + by typecode + quantity ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <ChartCard title="AED แยกตามแหล่งงบประมาณ / แท็บต้นทาง">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={sheetData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={3}
                  dataKey="total"
                  nameKey="name"
                >
                  {sheetData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-3 space-y-1.5">
              {sheetData.map((d) => (
                <div key={d.name} className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: d.fill }} aria-hidden="true" />
                  <span className="text-xs text-slate-700 flex-1 truncate">{d.name}</span>
                  <span className="text-xs font-semibold tabular-nums text-slate-900">{d.total}</span>
                  <span className="w-10 text-right text-xs tabular-nums text-slate-500">{d.percent.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </ChartCard>

          <ChartCard title="AED แยกตามประเภทหน่วยดูแล">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={typecodeData.slice(0, 10)}
                layout="vertical"
                margin={{ left: 70, right: 30, top: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={<ShortTick maxLen={9} />} width={70} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total" name="AED" radius={[0, 4, 4, 0]}>
                  {typecodeData.slice(0, 10).map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="จำนวนเครื่อง AED (quantity) แยกตามอำเภอ">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={filterDistrict
                  ? data.aedQuantityByDistrict.filter((r) => r.name === filterDistrict)
                  : data.aedQuantityByDistrict}
                layout="vertical"
                margin={{ left: 80, right: 30, top: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={<ShortTick maxLen={10} />} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="quantity" name="เครื่องทั้งหมด" stackId="a" fill="#3b82f6" />
                <Bar dataKey="damaged"  name="ชำรุด"          stackId="a" fill="#ef4444" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* ── Row 5: Health facilities ── */}
        {!dashboardModule && <>
        <SectionHeader
          id="facilities"
          title="ข้อมูลหน่วยบริการสาธารณสุข"
          description="แสดงเฉพาะจำนวนหน่วยบริการ แยกตามประเภทและอำเภอ"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard icon={Building2} color="violet" label="หน่วยบริการทั้งหมด" value={s?.fac_total} sub={`ใช้งานได้ ${s?.fac_active} หน่วย`} />
          <StatCard icon={MapPin} color="cyan" label="พื้นที่ให้บริการ" value={data.facByDistrict.length} sub="จำนวนอำเภอที่มีข้อมูลหน่วยบริการ" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <ChartCard title="หน่วยบริการสาธารณสุข แยกตามประเภท">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={data.facByTypecode}
                layout="vertical"
                margin={{ left: 70, right: 30, top: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={<ShortTick maxLen={9} />} width={70} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total" name="หน่วยบริการ" radius={[0, 4, 4, 0]}>
                  {data.facByTypecode.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="หน่วยบริการสาธารณสุข แยกตามอำเภอ">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={filterDistrict
                  ? data.facByDistrict.filter((r) => r.name === filterDistrict)
                  : data.facByDistrict}
                layout="vertical"
                margin={{ left: 80, right: 30, top: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={<ShortTick maxLen={10} />} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total" name="หน่วยบริการ" radius={[0, 4, 4, 0]}>
                  {data.facByDistrict.map((_, i) => (
                    <Cell key={i} fill={PALETTE[(i + 5) % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
        </>}

        {/* ── Row 6: Detail tables ── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* AED by district table */}
          <TableCard title="ตารางสรุป AED รายอำเภอ">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr>
                    <th className={TH}>อำเภอ</th>
                    <th className={TH_NUM}>AED รวม</th>
                    <th className={TH_NUM}>ใช้งานได้</th>
                    <th className={TH_NUM}>%ใช้งาน</th>
                  </tr>
                </thead>
                <tbody>
                  {(filterDistrict
                    ? data.aedByDistrict.filter((r) => r.name === filterDistrict)
                    : data.aedByDistrict
                  ).map((row) => {
                    const pct = row.total ? ((Number(row.active) / Number(row.total)) * 100).toFixed(0) : 0;
                    return (
                      <tr key={row.name} className={TR}>
                        <td className={TD_NAME}>{row.name || '-'}</td>
                        <td className={TD_NUM}>{Number(row.total)}</td>
                        <td className={TD_NUM}>{Number(row.active)}</td>
                        <td className="px-3 py-2.5 text-right text-sm">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 bg-slate-100 rounded-full h-1.5">
                              <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="w-9 text-right text-xs tabular-nums text-slate-600">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </TableCard>

          {/* AED quantity table */}
          <TableCard title="จำนวนเครื่อง AED (total vs ชำรุด) รายอำเภอ">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr>
                    <th className={TH}>อำเภอ</th>
                    <th className={TH_NUM}>เครื่องทั้งหมด</th>
                    <th className={TH_NUM}>ชำรุด</th>
                    <th className={TH_NUM}>%สภาพดี</th>
                  </tr>
                </thead>
                <tbody>
                  {(filterDistrict
                    ? data.aedQuantityByDistrict.filter((r) => r.name === filterDistrict)
                    : data.aedQuantityByDistrict
                  ).map((row) => {
                    const ok = Number(row.quantity) - Number(row.damaged);
                    const pct = row.quantity ? ((ok / Number(row.quantity)) * 100).toFixed(0) : 0;
                    return (
                      <tr key={row.name} className={TR}>
                        <td className={TD_NAME}>{row.name || '-'}</td>
                        <td className={TD_NUM}>{Number(row.quantity)}</td>
                        <td className={`${TD_NUM} ${Number(row.damaged) > 0 ? 'font-medium text-red-700' : ''}`}>{Number(row.damaged)}</td>
                        <td className="px-3 py-2.5 text-right text-sm">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 bg-slate-100 rounded-full h-1.5">
                              <div className="h-1.5 rounded-full bg-sky-500" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="w-9 text-right text-xs tabular-nums text-slate-600">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </TableCard>
        </div>

        <p className="pb-4 text-center text-xs text-slate-500">
          ระบบ AED จังหวัดสตูล · ข้อมูล ณ วันที่นำเข้าล่าสุด
        </p>
        </section>}

        {/* ── Row 7: Dental section ── */}
        {showDental && <section className="space-y-5">
          <SectionHeader
            id="dental"
            title="ข้อมูลทันตกรรม"
            description="แสดงเฉพาะข้อมูลหน่วยทันตกรรมและความพร้อมของยูนิต"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard icon={Stethoscope} color="fuchsia" label="หน่วยทันตกรรม" value={s?.dental_total} sub={`เปิดบริการ ${s?.dental_active} หน่วย`} />
            <StatCard icon={CheckCircle} color="emerald" label="ยูนิตพร้อมใช้" value={s?.dental_units_ready} sub={`จากทั้งหมด ${s?.dental_units_total} ตัว`} />
            <StatCard icon={Activity} color="violet" label="อัตราพร้อมใช้" value={s?.dental_units_total ? `${((s.dental_units_ready / s.dental_units_total) * 100).toFixed(0)}%` : '0%'} sub="พร้อมใช้เทียบกับยูนิตทั้งหมด" />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <ChartCard title="หน่วยทันตกรรม รายอำเภอ" className="xl:col-span-2">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart
                  data={dentalDistrictData}
                  layout="vertical"
                  margin={{ left: 80, right: 30, top: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={<ShortTick maxLen={10} />} width={80} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="total" name="หน่วยบริการ" stackId="a" fill="#a855f7" />
                  <Bar dataKey="ready_count" name="เก้าอี้พร้อมใช้" fill="#22c55e" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="สัดส่วนเก้าอี้ทันตกรรมพร้อมใช้">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={dentalReadyData}
                    cx="50%"
                    cy="48%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {dentalReadyData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <PieSummary items={dentalReadyData} />
            </ChartCard>
          </div>

          <TableCard title="ตารางหน่วยทันตกรรม รายอำเภอ">
            {dentalDistrictData.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr>
                      <th className={TH}>อำเภอ</th>
                      <th className={TH_NUM}>หน่วยบริการ</th>
                      <th className={TH_NUM}>เก้าอี้ทั้งหมด</th>
                      <th className={TH_NUM}>พร้อมใช้</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dentalDistrictData.map((row) => (
                      <tr key={row.name} className={TR}>
                        <td className={TD_NAME}>{row.name || '-'}</td>
                        <td className={TD_NUM}>{Number(row.total)}</td>
                        <td className={TD_NUM}>{Number(row.unit_count)}</td>
                        <td className={TD_NUM}>{Number(row.ready_count)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-12 text-slate-500">
                <Stethoscope className="h-6 w-6 text-slate-400" aria-hidden="true" />
                <p className="text-sm">ไม่พบข้อมูลทันตกรรมตามฟิลเตอร์ที่เลือก</p>
              </div>
            )}
          </TableCard>
        </section>}

        {/* ── Row 8: Health Station section ── */}
        {showHealthStations && <section className="space-y-5">
          <SectionHeader
            id="health-stations"
            title="ข้อมูล Health Station"
            description="แสดงเฉพาะข้อมูลสถานี Health Station และสถานะเปิดบริการ"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard icon={RadioTower} color="teal" label="Health Station" value={s?.hs_total} sub={`เปิดให้บริการ ${s?.hs_open} สถานี`} />
            <StatCard icon={CheckCircle} color="emerald" label="เปิดบริการ" value={s?.hs_open} sub={`${s?.hs_total ? ((s.hs_open / s.hs_total) * 100).toFixed(0) : 0}% ของทั้งหมด`} />
            <StatCard icon={Activity} color="cyan" label="มี อสม. ประจำ" value={s?.hs_aom} sub="สถานีที่มี อสม. รับผิดชอบ" />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <ChartCard title="Health Station รายอำเภอ" className="xl:col-span-2">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart
                  data={hsDistrictData}
                  layout="vertical"
                  margin={{ left: 80, right: 30, top: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={<ShortTick maxLen={10} />} width={80} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="total" name="สถานีทั้งหมด" stackId="a" fill="#06b6d4" />
                  <Bar dataKey="open_count" name="เปิดให้บริการ" fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="สัดส่วนสถานีที่เปิดให้บริการ">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={hsOpenData}
                    cx="50%"
                    cy="48%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {hsOpenData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <PieSummary items={hsOpenData} />
            </ChartCard>
          </div>

          <TableCard title="ตาราง Health Station รายอำเภอ">
            {hsDistrictData.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr>
                      <th className={TH}>อำเภอ</th>
                      <th className={TH_NUM}>สถานี</th>
                      <th className={TH_NUM}>เปิดให้บริการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hsDistrictData.map((row) => (
                      <tr key={row.name} className={TR}>
                        <td className={TD_NAME}>{row.name || '-'}</td>
                        <td className={TD_NUM}>{Number(row.total)}</td>
                        <td className={TD_NUM}>{Number(row.open_count)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-12 text-slate-500">
                <RadioTower className="h-6 w-6 text-slate-400" aria-hidden="true" />
                <p className="text-sm">ไม่พบข้อมูล Health Station ตามฟิลเตอร์ที่เลือก</p>
              </div>
            )}
          </TableCard>
        </section>}

        <p className="pb-4 text-center text-xs text-slate-500">
          ระบบข้อมูลสุขภาพ สตูล · ข้อมูล ณ วันที่นำเข้าล่าสุด
        </p>
      </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardContent />
    </Suspense>
  );
}
