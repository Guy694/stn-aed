'use client';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle, ArrowLeft, ChevronRight, Crosshair, Layers, LocateFixed, LogIn,
  Minus, Navigation, Phone, Plus, RefreshCw, Search, SlidersHorizontal, UserRound, X,
} from 'lucide-react';

import { apiFetch, publicPath } from '@/app/lib/client-api';
import {
  KIND_ORDER, PLACE_KINDS, directionsUrl, districtsOf, filterPlaces,
  formatDistance, normalizePlaces, sortPlaces,
} from '@/app/lib/public-map';

const PublicMapCanvas = dynamic(() => import('@/app/components/public/PublicMapCanvas'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-slate-200" />,
});

const CATEGORIES = [{ key: 'all', label: 'ทั้งหมด' }, ...KIND_ORDER.map((k) => ({ key: k, label: PLACE_KINDS[k].label }))];
const PAGE_SIZE = 40;
const SHEET = { peek: 184, half: 0.52, full: 0.86 };

async function fetchList(path) {
  const res = await apiFetch(path, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return desktop;
}

function KindIcon({ kind, available = true, size = 'md' }) {
  const meta = PLACE_KINDS[kind];
  const box = size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-xl';
  return (
    <span
      className={`flex flex-none items-center justify-center ${box} ${available ? '' : 'grayscale opacity-70'}`}
      style={{ background: meta.soft, boxShadow: `inset 0 0 0 1px ${meta.color}22` }}
      aria-hidden="true"
    >
      <span
        className={size === 'lg' ? 'h-9 w-9 bg-contain bg-center bg-no-repeat' : 'h-7 w-7 bg-contain bg-center bg-no-repeat'}
        style={{ backgroundImage: `url("${publicPath(meta.icon)}")` }}
      />
    </span>
  );
}

function StatusText({ place }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${place.available ? 'text-emerald-700' : 'text-slate-500'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${place.available ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      {place.statusLabel}
    </span>
  );
}

function locationLine(place) {
  return [place.tambon && `ต.${place.tambon}`, place.district && `อ.${place.district}`].filter(Boolean).join(' ');
}

function EmergencyCall({ compact = false }) {
  return (
    <a
      href="tel:1669"
      className={`inline-flex flex-none items-center gap-1.5 rounded-full border border-red-200 bg-red-50 font-semibold text-red-700 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${compact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'}`}
    >
      <Phone className="h-3.5 w-3.5" />
      ฉุกเฉิน 1669
    </a>
  );
}

function PlaceRow({ place, onSelect }) {
  const meta = PLACE_KINDS[place.kind];
  return (
    <li className="group flex items-center gap-3 border-t border-slate-100 px-4 py-3 first:border-t-0 hover:bg-slate-50">
      <button
        type="button"
        onClick={() => onSelect(place)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none"
      >
        <KindIcon kind={place.kind} available={place.available} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 group-hover:text-slate-950">{place.name}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span style={{ color: meta.color }} className="font-medium">{meta.label}</span>
            {locationLine(place) && <span>{locationLine(place)}</span>}
          </span>
          <span className="mt-0.5 flex items-center gap-2 text-xs">
            <StatusText place={place} />
            {place.distanceKm != null && <span className="font-semibold tabular-nums text-slate-700">· {formatDistance(place.distanceKm)}</span>}
          </span>
        </span>
      </button>
      <a
        href={directionsUrl(place)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`นำทางไป ${place.name}`}
        title="นำทาง"
        className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <Navigation className="h-4 w-4" />
      </a>
    </li>
  );
}

function PlaceDetail({ place, onBack }) {
  const meta = PLACE_KINDS[place.kind];
  return (
    <div className="px-4 pb-6 pt-1">
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <ArrowLeft className="h-4 w-4" /> กลับไปรายการ
      </button>

      <div className="mt-2 flex items-start gap-3">
        <KindIcon kind={place.kind} available={place.available} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold" style={{ color: meta.color }}>{meta.label}</p>
          <h2 className="text-lg font-bold leading-snug text-slate-950">{place.name}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
            <StatusText place={place} />
            {place.distanceKm != null && <span className="font-semibold tabular-nums text-slate-700">· ห่าง {formatDistance(place.distanceKm)}</span>}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2">
        <a
          href={directionsUrl(place)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
        >
          <Navigation className="h-4 w-4" /> นำทางด้วย Google Maps
        </a>
      </div>

      {place.kind === 'aed' && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-relaxed text-red-900">
          <p className="font-semibold">พบคนหมดสติ ไม่หายใจ</p>
          <p className="mt-0.5">โทร <a href="tel:1669" className="font-bold underline underline-offset-2">1669</a> ทันที เริ่มกดหน้าอก แล้วให้อีกคนไปนำเครื่อง AED จุดนี้มา เครื่องจะบอกขั้นตอนเป็นเสียง</p>
        </div>
      )}

      <dl className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
        {locationLine(place) && (
          <div className="flex gap-3 px-3 py-2.5">
            <dt className="w-28 flex-none text-slate-500">ที่ตั้ง</dt>
            <dd className="text-slate-800">{locationLine(place)}</dd>
          </div>
        )}
        {place.details.map(([label, value]) => (
          <div key={label} className="flex gap-3 px-3 py-2.5">
            <dt className="w-28 flex-none text-slate-500">{label}</dt>
            <dd className="text-slate-800">{value}</dd>
          </div>
        ))}
        <div className="flex gap-3 px-3 py-2.5">
          <dt className="w-28 flex-none text-slate-500">พิกัด</dt>
          <dd className="tabular-nums text-slate-800">{place.lat.toFixed(5)}, {place.lon.toFixed(5)}</dd>
        </div>
      </dl>
    </div>
  );
}

function ListSkeleton() {
  return (
    <ul aria-hidden="true" className="px-4">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex items-center gap-3 border-t border-slate-100 py-3 first:border-t-0">
          <span className="h-10 w-10 animate-pulse rounded-xl bg-slate-100" />
          <span className="flex-1 space-y-2">
            <span className="block h-3.5 w-3/4 animate-pulse rounded bg-slate-100" />
            <span className="block h-3 w-1/2 animate-pulse rounded bg-slate-100" />
          </span>
        </li>
      ))}
    </ul>
  );
}

function FilterPanel({ open, onClose, district, setDistrict, districts, tileKey, setTileKey, showDistricts, setShowDistricts, showTambons, setShowTambons }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    ref.current?.querySelector('select')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="ตัวกรองเพิ่มเติม"
      className="absolute left-0 right-0 top-full z-[700] mt-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_16px_40px_rgba(15,23,42,0.18)]"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900">ตัวกรองเพิ่มเติม</p>
        <button type="button" onClick={onClose} aria-label="ปิดตัวกรอง" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
          <X className="h-4 w-4" />
        </button>
      </div>
      <label className="mt-3 block text-xs font-medium text-slate-600" htmlFor="filter-district">อำเภอ</label>
      <select
        id="filter-district"
        value={district}
        onChange={(e) => setDistrict(e.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
      >
        <option value="">ทุกอำเภอ</option>
        {districts.map((d) => <option key={d} value={d}>{d}</option>)}
      </select>

      <p className="mt-4 text-xs font-medium text-slate-600">แผนที่พื้นฐาน</p>
      <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="แผนที่พื้นฐาน">
        {[{ k: 'street', l: 'แผนที่ถนน' }, { k: 'satellite', l: 'ดาวเทียม' }].map((o) => (
          <button
            key={o.k}
            type="button"
            role="radio"
            aria-checked={tileKey === o.k}
            onClick={() => setTileKey(o.k)}
            className={`min-h-9 rounded-lg text-sm font-medium transition-colors ${tileKey === o.k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {o.l}
          </button>
        ))}
      </div>

      <p className="mt-4 text-xs font-medium text-slate-600">เส้นขอบเขต</p>
      <div className="mt-1 space-y-1">
        {[
          { l: 'ขอบเขตอำเภอ', v: showDistricts, set: setShowDistricts },
          { l: 'ขอบเขตตำบล', v: showTambons, set: setShowTambons },
        ].map((o) => (
          <label key={o.l} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-1 text-sm text-slate-700 hover:bg-slate-50">
            <input type="checkbox" checked={o.v} onChange={(e) => o.set(e.target.checked)} className="h-4 w-4 accent-sky-600" />
            {o.l}
          </label>
        ))}
      </div>
      {district && (
        <button type="button" onClick={() => setDistrict('')} className="mt-3 text-sm font-medium text-sky-700 hover:underline">
          ล้างตัวกรองอำเภอ
        </button>
      )}
    </div>
  );
}

export default function MapPage() {
  const isDesktop = useIsDesktop();
  const [raw, setRaw] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [user, setUser] = useState(null);

  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [tileKey, setTileKey] = useState('street');
  const [showDistricts, setShowDistricts] = useState(true);
  const [showTambons, setShowTambons] = useState(false);

  const [origin, setOrigin] = useState(null);
  const [locateState, setLocateState] = useState('idle'); // idle | locating | denied | ok
  const [selected, setSelected] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [paging, setPaging] = useState({ sig: '', n: PAGE_SIZE });
  const [sheet, setSheet] = useState('peek');
  const [dragY, setDragY] = useState(null);
  const dragRef = useRef(null);
  const mapRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    apiFetch('/api/auth/me').then((r) => (r.ok ? r.json() : null)).then(setUser).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      fetchList('/api/aed'), fetchList('/api/facilities'), fetchList('/api/dental'), fetchList('/api/health-stations'),
    ]).then((results) => {
      if (cancelled) return;
      const [aed, facilities, dental, healthStations] = results.map((r) => (r.status === 'fulfilled' ? r.value : []));
      const failed = results.filter((r) => r.status === 'rejected').length;
      setRaw({ aed, facilities, dental, healthStations });
      setLoadError(failed === 4 ? 'โหลดข้อมูลไม่สำเร็จ' : failed > 0 ? 'โหลดข้อมูลบางหมวดไม่สำเร็จ' : '');
    });
    return () => { cancelled = true; };
  }, [reloadKey]);

  const allPlaces = useMemo(() => (raw ? normalizePlaces(raw) : []), [raw]);
  const districts = useMemo(() => districtsOf(allPlaces), [allPlaces]);
  const counts = useMemo(() => {
    const scoped = filterPlaces(allPlaces, { district, query });
    const c = { all: scoped.length };
    for (const k of KIND_ORDER) c[k] = scoped.filter((p) => p.kind === k).length;
    return c;
  }, [allPlaces, district, query]);
  const visible = useMemo(
    () => sortPlaces(filterPlaces(allPlaces, { category, district, query }), origin),
    [allPlaces, category, district, query, origin],
  );

  // Reset paging whenever the filter changes (derived, no effect needed).
  const filterSig = `${category}|${district}|${query}|${origin ? 1 : 0}`;
  const limit = paging.sig === filterSig ? paging.n : PAGE_SIZE;

  const sheetPx = useCallback((state) => {
    if (typeof window === 'undefined') return SHEET.peek;
    if (state === 'peek') return SHEET.peek;
    return Math.round(window.innerHeight * SHEET[state]);
  }, []);

  const select = useCallback((place) => {
    setSelected(place);
    setFlyTarget({ lat: place.lat, lon: place.lon, zoom: 15, padY: isDesktop ? 0 : sheetPx('half'), n: Date.now() });
    if (!isDesktop) setSheet('half');
    listRef.current?.scrollTo({ top: 0 });
  }, [isDesktop, sheetPx]);

  // Keep the selected place in sync with distance info.
  const selectedPlace = useMemo(() => {
    if (!selected) return null;
    return visible.find((p) => p.key === selected.key) || allPlaces.find((p) => p.key === selected.key) || selected;
  }, [selected, visible, allPlaces]);

  const locate = useCallback(() => {
    if (!navigator.geolocation) { setLocateState('denied'); return; }
    setLocateState('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const o = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setOrigin(o);
        setLocateState('ok');
        setFlyTarget({ ...o, zoom: 14, padY: isDesktop ? 0 : sheetPx('half'), n: Date.now() });
        if (!isDesktop) setSheet('half');
      },
      () => setLocateState('denied'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, [isDesktop, sheetPx]);

  // Bottom sheet drag (mobile)
  const onDragStart = (e) => {
    dragRef.current = { startY: e.clientY, startH: sheetPx(sheet), moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onDragMove = (e) => {
    if (!dragRef.current) return;
    const dy = dragRef.current.startY - e.clientY;
    if (Math.abs(dy) > 4) dragRef.current.moved = true;
    const h = Math.min(sheetPx('full'), Math.max(120, dragRef.current.startH + dy));
    setDragY(h);
  };
  const onDragEnd = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    if (!d.moved) {
      setDragY(null);
      setSheet((s) => (s === 'peek' ? 'half' : s === 'half' ? 'full' : 'peek'));
      return;
    }
    const h = dragY ?? d.startH;
    const states = ['peek', 'half', 'full'];
    const nearest = states.reduce((best, s) => (Math.abs(sheetPx(s) - h) < Math.abs(sheetPx(best) - h) ? s : best), 'peek');
    setSheet(nearest);
    setDragY(null);
  };

  const staffHref = user ? '/staff' : '/login';
  const listTitle = origin ? `ใกล้คุณ ${visible.length.toLocaleString('th-TH')} แห่ง` : `พบ ${visible.length.toLocaleString('th-TH')} แห่ง`;

  const searchBox = (
    <div className="relative">
      <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white pl-3 pr-1 shadow-[0_6px_20px_rgba(15,23,42,0.10)] focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/20">
        <Search className="h-4 w-4 flex-none text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (!isDesktop && sheet === 'peek') setSheet('half'); }}
          placeholder="ค้นหาชื่อสถานที่ ตำบล หรืออำเภอ"
          aria-label="ค้นหาสถานที่"
          className="min-h-12 min-w-0 flex-1 bg-transparent px-1 text-[15px] text-slate-900 placeholder:text-slate-500 focus:outline-none"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="ล้างคำค้นหา" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setFilterOpen((v) => !v)}
          aria-label="ตัวกรองเพิ่มเติม"
          aria-expanded={filterOpen}
          className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${filterOpen || district ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          {district && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-sky-600" />}
        </button>
      </div>
      <FilterPanel
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        district={district}
        setDistrict={setDistrict}
        districts={districts}
        tileKey={tileKey}
        setTileKey={setTileKey}
        showDistricts={showDistricts}
        setShowDistricts={setShowDistricts}
        showTambons={showTambons}
        setShowTambons={setShowTambons}
      />
    </div>
  );

  const chips = (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist" aria-label="หมวดบริการ">
      {CATEGORIES.map((c) => {
        const active = category === c.key;
        const color = c.key === 'all' ? '#0f172a' : PLACE_KINDS[c.key].color;
        return (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => { setCategory(c.key); setSelected(null); }}
            className={`inline-flex min-h-9 flex-none items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${active ? 'text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}
            style={active ? { background: color, borderColor: color } : undefined}
          >
            {c.key !== 'all' && !active && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
            {c.label}
            <span className={`tabular-nums text-xs ${active ? 'text-white/80' : 'text-slate-400'}`}>{raw ? counts[c.key] : ''}</span>
          </button>
        );
      })}
    </div>
  );

  const listHeader = (
    <div className="flex items-center gap-2 px-4 pb-2">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{raw ? listTitle : 'กำลังโหลดข้อมูล…'}</p>
        {locateState !== 'ok' && (
          <button
            type="button"
            onClick={locate}
            disabled={locateState === 'locating'}
            className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline disabled:opacity-60"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            {locateState === 'locating' ? 'กำลังหาตำแหน่ง…' : locateState === 'denied' ? 'ใช้ตำแหน่งไม่ได้ ลองอีกครั้ง' : 'เรียงจากใกล้ที่สุด'}
          </button>
        )}
      </div>
      <EmergencyCall compact />
    </div>
  );

  const listBody = (
    <>
      {loadError && (
        <div className="mx-4 mb-2 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <AlertCircle className="h-4 w-4 flex-none" />
          <span className="flex-1">{loadError}</span>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="inline-flex items-center gap-1 font-semibold hover:underline">
            <RefreshCw className="h-3.5 w-3.5" /> ลองใหม่
          </button>
        </div>
      )}
      {locateState === 'denied' && (
        <p className="mx-4 mb-2 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
          เปิดสิทธิ์ตำแหน่งในเบราว์เซอร์ เพื่อเรียงสถานที่จากใกล้ไปไกล
        </p>
      )}
      {!raw ? <ListSkeleton /> : visible.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-semibold text-slate-800">ไม่พบสถานที่ที่ตรงกับการค้นหา</p>
          <p className="mt-1 text-sm text-slate-500">ลองคำค้นอื่น หรือเลือกหมวด &ldquo;ทั้งหมด&rdquo;</p>
          <button
            type="button"
            onClick={() => { setQuery(''); setCategory('all'); setDistrict(''); }}
            className="mt-3 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ล้างการค้นหา
          </button>
        </div>
      ) : (
        <>
          <ul>
            {visible.slice(0, limit).map((p) => <PlaceRow key={p.key} place={p} onSelect={select} />)}
          </ul>
          {visible.length > limit && (
            <div className="px-4 py-3">
              <button
                type="button"
                onClick={() => setPaging({ sig: filterSig, n: limit + PAGE_SIZE })}
                className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                แสดงเพิ่มอีก {Math.min(PAGE_SIZE, visible.length - limit)} แห่ง
              </button>
            </div>
          )}
        </>
      )}
    </>
  );

  const panelContent = selectedPlace
    ? <PlaceDetail place={selectedPlace} onBack={() => setSelected(null)} />
    : <>{listHeader}{listBody}</>;

  const brand = (
    <Link href="/map" className="flex min-w-0 items-center gap-2.5" aria-label="หน้าแรก บริการสุขภาพ จังหวัดสตูล">
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-slate-200 bg-white">
        <Image src={publicPath('/img/logo.png')} alt="" width={32} height={32} className="h-8 w-8 object-contain" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-bold leading-tight text-slate-950">บริการสุขภาพ จ.สตูล</span>
        <span className="block truncate text-xs leading-tight text-slate-500">สำนักงานสาธารณสุขจังหวัดสตูล</span>
      </span>
    </Link>
  );

  const staffLink = (
    <Link
      href={staffHref}
      className="inline-flex min-h-10 flex-none items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
    >
      {user ? <UserRound className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
      {user ? 'ระบบเจ้าหน้าที่' : 'เจ้าหน้าที่'}
    </Link>
  );

  const mapControls = (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={locate}
        aria-label="ไปที่ตำแหน่งของฉัน"
        title="ตำแหน่งของฉัน"
        className={`flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-[0_4px_14px_rgba(15,23,42,0.14)] transition-colors hover:bg-slate-50 ${locateState === 'ok' ? 'text-sky-600' : 'text-slate-700'}`}
      >
        {locateState === 'locating' ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-sky-500 border-t-transparent" /> : <Crosshair className="h-5 w-5" />}
      </button>
      <button
        type="button"
        onClick={() => setTileKey((t) => (t === 'street' ? 'satellite' : 'street'))}
        aria-label={tileKey === 'street' ? 'เปลี่ยนเป็นภาพดาวเทียม' : 'เปลี่ยนเป็นแผนที่ถนน'}
        title="สลับแผนที่"
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-[0_4px_14px_rgba(15,23,42,0.14)] hover:bg-slate-50"
      >
        <Layers className="h-5 w-5" />
      </button>
      <div className="hidden flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_4px_14px_rgba(15,23,42,0.14)] lg:flex">
        <button type="button" onClick={() => mapRef.current?.zoomIn()} aria-label="ซูมเข้า" className="flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-50"><Plus className="h-5 w-5" /></button>
        <span className="h-px bg-slate-200" />
        <button type="button" onClick={() => mapRef.current?.zoomOut()} aria-label="ซูมออก" className="flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-50"><Minus className="h-5 w-5" /></button>
      </div>
    </div>
  );

  const sheetHeight = dragY ?? sheetPx(sheet);
  const onMapReady = useCallback((m) => { mapRef.current = m; }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-slate-100 text-slate-900">
      <h1 className="sr-only">แผนที่จุด AED และหน่วยบริการสุขภาพ จังหวัดสตูล</h1>

      {/* Map */}
      <div className="absolute inset-0 z-0 lg:left-[400px]">
        <PublicMapCanvas
          places={visible}
          selectedKey={selectedPlace?.key}
          onSelect={select}
          userLocation={origin}
          flyTarget={flyTarget}
          fitInsets={isDesktop ? { top: 24, right: 80, bottom: 24 } : { top: 130, right: 64, bottom: SHEET.peek + 16 }}
          tileKey={tileKey}
          showDistricts={showDistricts}
          showTambons={showTambons}
          onReady={onMapReady}
        />
      </div>

      {isDesktop ? (
        <>
          <aside className="absolute inset-y-0 left-0 z-[600] flex w-[400px] flex-col border-r border-slate-200 bg-white">
            <div className="space-y-3 border-b border-slate-100 px-4 pb-3 pt-4">
              <div className="flex items-center justify-between gap-2">{brand}{staffLink}</div>
              {searchBox}
              {chips}
            </div>
            <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain pt-3">{panelContent}</div>
          </aside>
          <div className="absolute bottom-8 right-4 z-[500]">{mapControls}</div>
        </>
      ) : (
        <>
          {/* Floating top bar */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[600] space-y-2 px-3 pt-[max(12px,env(safe-area-inset-top))]">
            <div className="pointer-events-auto flex items-center gap-2">
              <Link
                href="/map"
                aria-label="บริการสุขภาพ จังหวัดสตูล"
                className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-[0_6px_20px_rgba(15,23,42,0.10)]"
              >
                <Image src={publicPath('/img/logo.png')} alt="" width={32} height={32} className="h-8 w-8 object-contain" />
              </Link>
              <div className="min-w-0 flex-1">{searchBox}</div>
              <Link
                href={staffHref}
                aria-label={user ? 'ระบบเจ้าหน้าที่' : 'เข้าสู่ระบบเจ้าหน้าที่'}
                className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-[0_6px_20px_rgba(15,23,42,0.10)]"
              >
                {user ? <UserRound className="h-5 w-5" /> : <LogIn className="h-5 w-5" />}
              </Link>
            </div>
            <div className="pointer-events-auto">{chips}</div>
          </div>

          <div
            className="absolute right-3 z-[500] transition-[bottom] duration-200"
            style={{ bottom: Math.min(sheetHeight, sheetPx('half')) + 12 }}
          >
            {mapControls}
          </div>

          {/* Bottom sheet */}
          <section
            aria-label="รายการสถานที่"
            className={`absolute inset-x-0 bottom-0 z-[650] flex flex-col rounded-t-3xl border-t border-slate-200 bg-white shadow-[0_-10px_30px_rgba(15,23,42,0.16)] ${dragY == null ? 'transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]' : ''}`}
            style={{ height: sheetHeight, paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div
              className="flex flex-none cursor-grab touch-none justify-center pb-2 pt-2.5 active:cursor-grabbing"
              onPointerDown={onDragStart}
              onPointerMove={onDragMove}
              onPointerUp={onDragEnd}
              onPointerCancel={onDragEnd}
              role="button"
              tabIndex={0}
              aria-label={sheet === 'full' ? 'ย่อรายการ' : 'ขยายรายการ'}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSheet((s) => (s === 'peek' ? 'half' : s === 'half' ? 'full' : 'peek'));
                }
              }}
            >
              <span className="h-1.5 w-10 rounded-full bg-slate-300" />
            </div>
            <div
              ref={listRef}
              className={`min-h-0 flex-1 overscroll-contain ${sheet === 'peek' && dragY == null ? 'overflow-hidden' : 'overflow-y-auto'}`}
            >
              {panelContent}
              {!selectedPlace && sheet !== 'peek' && (
                <div className="border-t border-slate-100 px-4 py-4">
                  <Link href={staffHref} className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
                    สำหรับเจ้าหน้าที่ <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
