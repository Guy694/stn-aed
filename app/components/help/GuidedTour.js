'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { buildStaffTour, matchesStepHref, tourStorageKeys } from '@/app/lib/help/staff-tour';
import { TOUR_START_EVENT } from '@/app/lib/help/tour-events';

// Until the destination pages get their planned data-tour markers, use the
// existing controls. Prefer markers whenever present; never click a target.
const existingTargets = {
  'dash-filters': '[data-dashboard-header] select[aria-label="กรองอำเภอ"]',
  'dash-kpis': '#aed + div > :first-child',
  'reports-search': '#my-reports-panel-report input[aria-label="ค้นหาเครื่อง AED"]',
  'reports-report-btn': '#my-reports-panel-report button[aria-label^="แจ้งปัญหา "]',
  'reports-tabs': '#my-reports-tab-history',
  'aed-filters': '#aed-panel-aed input[aria-label="ค้นหา"]',
  'aed-edit': '#aed-panel-aed button[title="แก้ไข"]',
  'aed-tabs': '#aed-tab-reports',
  'dental-list': 'main input[aria-label="ค้นหาหน่วยทันตกรรม"]',
  'dental-edit': 'main button[title="แก้ไข"]',
  'hs-list': 'main input[aria-label="ค้นหา Health Station"]',
  'hs-edit': 'main button[title="แก้ไข"]',
};

const MAX_ATTEMPTS = 3;
const RETRY_MS = 2400;
const PAD = 8;
const home = '/staff';

function read(storage, key) {
  try { return window[storage].getItem(key); } catch { return null; }
}

function write(storage, key, value) {
  try {
    if (value === null) window[storage].removeItem(key);
    else window[storage].setItem(key, value);
  } catch { /* Storage can be blocked; the current page still works. */ }
}

function readRun(key) {
  try {
    const raw = JSON.parse(read('sessionStorage', key));
    if (typeof raw?.stepId === 'string' && Number.isInteger(raw.attempts) && raw.attempts >= 0 && raw.attempts <= MAX_ATTEMPTS) return raw;
  } catch { /* Ignore corrupt or obsolete storage. */ }
  return null;
}

function visibleTarget(target) {
  for (const key of [target].flat()) {
    if (!key) continue;
    for (const selector of [`[data-tour="${key}"]`, existingTargets[key]].filter(Boolean)) {
      for (const el of document.querySelectorAll(selector)) {
        if (el.getClientRects().length && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility === 'visible') return el;
      }
    }
  }
  return null;
}

function spotlightBox(rect, vw, vh) {
  if (!rect) return null;
  const left = Math.max(4, rect.left - PAD);
  const top = Math.max(4, rect.top - PAD);
  const width = Math.min(vw - 4, rect.right + PAD) - left;
  const height = Math.min(vh - 4, rect.bottom + PAD) - top;
  return width > 0 && height > 0 ? { left, top, width, height } : null;
}

function cardStyle(spot, vw, vh) {
  if (!spot) return { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' };
  const bottom = spot.top + spot.height;
  if (vw < 640) return { left: 12, ...(spot.top + spot.height / 2 > vh / 2 ? { top: 12 } : { bottom: 12 }) };
  const left = Math.min(Math.max(12, spot.left), vw - 392);
  if (vh - bottom >= 270) return { left, top: bottom + 12 };
  if (spot.top >= 270) return { left, bottom: vh - spot.top + 12 };
  if (spot.left >= 404) return { left: 12, bottom: 12 };
  return { right: 12, bottom: 12 };
}

export default function GuidedTour({ user, permissions }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const { done: doneKey, run: runKey } = tourStorageKeys(user.id);
  const steps = useMemo(() => buildStaffTour({ role: user.role, permissions }), [user.role, permissions]);
  const [run, setRun] = useState(null);
  const [view, setView] = useState(null);
  const dismissed = useRef(false);
  const launcher = useRef(null);
  const dialog = useRef(null);
  const nextButton = useRef(null);
  const titleId = useId();
  const bodyId = useId();
  const index = run ? steps.findIndex(({ id }) => id === run.stepId) : -1;
  const step = steps[index];
  const onPage = Boolean(step && matchesStepHref(step.href, pathname, search));

  const save = useCallback((next) => {
    write('sessionStorage', runKey, next ? JSON.stringify(next) : null);
    setRun(next);
  }, [runKey]);

  const finish = useCallback(() => {
    dismissed.current = true;
    write('localStorage', doneKey, '1');
    save(null);
    const previous = launcher.current;
    launcher.current = null;
    requestAnimationFrame(() => {
      (previous?.isConnected ? previous : visibleTarget(['nav-tour', 'mobile-menu']))?.focus({ preventScroll: true });
    });
  }, [doneKey, save]);

  useEffect(() => {
    const start = () => {
      launcher.current = document.activeElement;
      save({ stepId: steps[0].id, attempts: 0 });
    };
    window.addEventListener(TOUR_START_EVENT, start);
    return () => window.removeEventListener(TOUR_START_EVENT, start);
  }, [save, steps]);

  useEffect(() => {
    if (run) return undefined;
    const frame = requestAnimationFrame(() => {
      const saved = readRun(runKey);
      if (saved && steps.some(({ id }) => id === saved.stepId)) setRun(saved);
      else if (!dismissed.current && matchesStepHref(home, pathname) && !read('localStorage', doneKey)) {
        save({ stepId: steps[0].id, attempts: 0 });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [doneKey, pathname, run, runKey, save, steps]);

  useEffect(() => {
    if (!step) return undefined;
    if (onPage) {
      write('sessionStorage', runKey, JSON.stringify({ stepId: step.id, attempts: 0 }));
      return undefined;
    }
    const saved = readRun(runKey);
    let attempts = saved?.stepId === step.id ? saved.attempts : run.attempts;
    let timer;
    const attempt = () => {
      if (attempts >= MAX_ATTEMPTS) {
        const next = steps[index + 1];
        if (next) save({ stepId: next.id, attempts: 0 });
        else finish();
        return;
      }
      attempts += 1;
      // Persist before navigating: App Router remounts the shell across layout boundaries.
      write('sessionStorage', runKey, JSON.stringify({ stepId: step.id, attempts }));
      router.push(step.href);
      timer = window.setTimeout(attempt, RETRY_MS);
    };
    timer = window.setTimeout(attempt, attempts ? RETRY_MS : 0);
    return () => window.clearTimeout(timer);
  }, [finish, index, onPage, router, run, runKey, save, step, steps]);

  useEffect(() => {
    if (!onPage) return undefined;
    let frame;
    let lastElement;
    let lastSignature;
    const tick = () => {
      const target = visibleTarget(step.target);
      if (target && target !== lastElement) {
        lastElement = target;
        const r = target.getBoundingClientRect();
        if (r.top < 64 || r.bottom > window.innerHeight || r.left < 0 || r.right > window.innerWidth) {
          target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        }
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const spot = spotlightBox(target?.getBoundingClientRect(), vw, vh);
      const signature = JSON.stringify([vw, vh, spot]);
      if (signature !== lastSignature) {
        lastSignature = signature;
        setView({ run, vw, vh, spot });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [onPage, run, step]);

  useLayoutEffect(() => {
    if (step) (nextButton.current || dialog.current)?.focus({ preventScroll: true });
  }, [onPage, run, step]);

  useEffect(() => {
    if (!step) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finish();
      } else if (event.key === 'Tab') {
        const buttons = [...(dialog.current?.querySelectorAll('button:not([disabled])') || [])];
        const at = buttons.indexOf(document.activeElement);
        if (at < 0 || (event.shiftKey ? at === 0 : at === buttons.length - 1)) {
          event.preventDefault();
          (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [finish, step]);

  if (!step) return null;
  const last = index === steps.length - 1;
  const move = (to) => save({ stepId: steps[to].id, attempts: 0 });
  const currentView = onPage && view?.run === run ? view : null;
  const spot = currentView?.spot;
  const style = currentView ? cardStyle(spot, currentView.vw, currentView.vh) : cardStyle(null);

  return (
    <div data-staff-tour className="fixed inset-0 z-[5000] touch-none" onWheel={(event) => { if (!dialog.current?.contains(event.target)) event.stopPropagation(); }}>
      {spot ? (
        <div data-tour-spotlight aria-hidden="true" className="pointer-events-none fixed rounded-xl ring-2 ring-brand-2" style={{ ...spot, boxShadow: '0 0 0 9999px rgb(18 59 73 / 58%)' }} />
      ) : <div aria-hidden="true" className="fixed inset-0 bg-brand/60" />}
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={bodyId} tabIndex={-1}
        className="fixed max-h-[calc(100dvh-24px)] w-[min(380px,calc(100vw-24px))] touch-auto overflow-y-auto overscroll-contain rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-card sm:p-5" style={style}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="num text-xs font-medium text-muted-foreground" aria-live="polite">ขั้นที่ {index + 1} จาก {steps.length}</p>
            <h2 id={titleId} className="mt-0.5 font-semibold text-brand">{onPage ? step.title : 'กำลังเปิดหน้าที่เกี่ยวข้อง'}</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={finish} aria-label="ปิดแนะนำการใช้งาน" className="-mr-2 -mt-1"><X aria-hidden="true" /></Button>
        </div>
        <p id={bodyId} className="mt-2 break-words leading-relaxed">{onPage ? step.body : 'รอสักครู่ หรือกดปิดเพื่อออกจากคำแนะนำ'}</p>
        <div className="mt-3 flex gap-1" aria-hidden="true">
          {steps.map(({ id }, i) => <span key={id} className={`h-1 flex-1 rounded-full ${i <= index ? 'bg-brand-2' : 'bg-muted'}`} />)}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {index === 0 ? <Button variant="ghost" onClick={finish}>ข้าม</Button> : (
            <Button variant="outline" onClick={() => move(index - 1)}><ChevronLeft aria-hidden="true" />ย้อนกลับ</Button>
          )}
          {onPage && (
            <Button ref={nextButton} onClick={last ? finish : () => move(index + 1)} className="ml-auto">
              {last ? 'เริ่มใช้งาน' : index === 0 ? 'เริ่มแนะนำ' : 'ถัดไป'}{!last && <ChevronRight aria-hidden="true" />}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
