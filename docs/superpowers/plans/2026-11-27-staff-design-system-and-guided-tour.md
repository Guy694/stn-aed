# Staff Design System + Guided Tour Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle every signed-in page of stn-aed to `DESIGN.md` (STN PC-QAS look) and add a PC-QAS-style permission-aware guided tour plus an in-app manual for service-unit staff.

**Architecture:** Tailwind v4 `@theme` tokens + a small JS component kit in `app/components/ui/`; the existing single shell (`StaffShell` → `StaffShellFrame`) is rebuilt as a white collapsible sidebar and hosts the tour runner. Tour steps and manual topics are pure modules (`app/lib/help/*.js`) tested with `node --test`; the runner is a client component ported from `~/dev/stn-pc-qas/src/components/help/committee-tour.tsx`.

**Tech Stack:** Next.js 16 App Router (JS), React 19, Tailwind CSS 4, lucide-react, `next/font/google` (Bai Jamjuree), `node:test`.

**Spec:** `docs/superpowers/specs/2026-11-27-staff-design-system-and-guided-tour-design.md` (read it first). Design source: `DESIGN.md`. Reference code: `~/dev/stn-pc-qas` (`src/components/app/app-shell.tsx`, `src/components/help/committee-tour.tsx`, `src/lib/help/*`, `src/app/app/help/*`, `src/app/globals.css`).

## Global Constraints
- No new npm dependencies. No DB schema, API, auth-flow or permission-logic changes.
- UI copy Thai only (keep "AED"); statuses = icon + text; missing value = "—"; numbers get class `num`; Thai BE short dates (`27 พ.ย. 69 13:58`).
- Colors/typography/radii exactly from `DESIGN.md` YAML; font Bai Jamjuree 400/500/600/700, `thai`+`latin`; no `uppercase`/`tracking-*`, no weight ≤300, no gradients, card radius ≤16px, one shadow `--shadow-card`.
- Focus ring 3px `#008f83` offset 2px; touch targets ≥40px; honour `prefers-reduced-motion`.
- No horizontal overflow at 390px and 1440px on every touched page.
- basePath is env-driven (`/stn-service` dev, `/stn-aed` prod) and `trailingSlash: true`: navigate with `next/link`/`router.push` (no basePath in hrefs), assets via `publicPath()`; compare pathnames after stripping trailing `/`.
- Forms stay in centered dialogs; drawers only for mobile nav.
- Tour never fills, saves or submits data.
- Work ends on dev; do not touch the server. Commits go to a local branch `feat/staff-design-tour` (no push) — the user reviews, merges, pushes and deploys. Do not commit `DESIGN.md`/`thaid/` changes that the user has pending — commit only files this plan touches.

## Review Focus
1. Tour step whose page the user cannot open (layout redirects to `/staff`) → must never loop; `buildStaffTour` only emits permitted steps, and the runner skips a step if its page is not reached after 3 navigations. (Task 10 test + Task 11 guard)
2. Tour target hidden (mobile sidebar closed, empty table without row buttons) → card shows centered, tour continues. (Task 11)
3. Run state from another account in the same browser tab → keys include user id; a run for user A never shows for user B. (Task 11)
4. `?tab=reports` / `?module=aed` steps → page match must include the query param, otherwise the tour stalls on the wrong tab. (Task 10 `matchesStepHref` test)
5. Long Thai facility/AED names at 390px → wrap (`min-w-0 break-words`), never widen the page. (Task 14 scrollWidth check)

---

### Task 1: Design tokens and font

**Files:** Modify `app/globals.css`, `app/layout.js`

- [ ] Step 1: In `globals.css` replace the `:root` sky/slate variables with a Tailwind v4 `@theme` block holding every `DESIGN.md` color as `--color-<name>` (names: `brand`=primary `#123b49`, `brand-2`=secondary `#008f83`, `accent`, `background`, `card`=surface, `foreground`=text, `muted`, `muted-foreground`, `border`, `input`, `success`/`success-soft`, `warning`/`warning-soft`, `danger`/`danger-soft`, `info`/`info-soft`, `neutral`/`neutral-soft`), `--font-sans: var(--font-bai)`, `--radius` 12px, `--shadow-card: 0 1px 2px rgb(18 59 73 / .04), 0 4px 16px rgb(18 59 73 / .06)`. Add `.surface` (`rounded-2xl border border-border bg-card shadow-card`), `.num` (tabular-nums), global `:focus-visible` ring, h1–h4 color brand weight 600 lh 1.3, body lh 1.6, reduced-motion rule. Keep Leaflet/user-location rules (retint to tokens).
- [ ] Step 2: `layout.js`: `Bai_Jamjuree({ weight: ['400','500','600','700'], subsets: ['thai','latin'], variable: '--font-bai', display: 'swap' })`; apply `variable` + `font-sans` on `<html>`; body `bg-background text-foreground`.
- [ ] Step 3: `npm run build` → succeeds. `npm run dev`, open `/stn-service/map/` → computed `font-family` of body starts with Bai Jamjuree.
- [ ] Step 4: Commit `style: design tokens and Bai Jamjuree font from DESIGN.md`.

### Task 2: Format helpers + UI kit

**Files:** Create `app/lib/format.js`, `tests/format.test.mjs`, `app/components/ui/{button,field,status-badge,page-header,kpi-card,empty-state,notice,section-title,view-tabs,table-region,welcome-banner}.js`; Modify `app/components/AdminPageHeader.js`

**Interfaces — Produces:**
- `formatThaiDate(value, { time = true } = {}) -> string` (`'—'` for null/invalid), `dash(value) -> string|number` (`'—'` for null/undefined/''), `formatNumber(n) -> string` (`th-TH`, `'—'` for null).
- `Button({ variant='default'|'secondary'|'outline'|'ghost'|'destructive'|'link', size='default'|'sm'|'lg'|'icon', loading=false, loadingText, asChild? no — use `href` prop to render next/link, ...props })` heights 40/36/48px, `rounded-xl`, loading = `Loader2 animate-spin` + `loadingText` (default "กำลังดำเนินการ…") and disabled.
- `Field({ label, required, hint, error, htmlFor, children })`, `Input`, `NativeSelect`, `Textarea` (40px, `rounded-xl`, border `input`).
- `StatusBadge({ tone: 'success'|'warning'|'danger'|'info'|'neutral'|'brand', icon, children })`.
- `PageHeader({ breadcrumb?: {label, href?}[], title, description, actions })`; `AdminPageHeader` keeps its props and renders `PageHeader` (`icon`/`kicker` ignored).
- `KpiCard({ icon, tone: 'brand'|'teal'|'success'|'warning'|'info', label, value, unit, hint, href })`; `EmptyState({ icon, title, description, action })`; `Notice({ tone, title, children, role })`; `SectionTitle({ children, actions })`; `ViewTabs({ tabs: {key,label,href?,onClick?}[], active })` (underline style, `aria-current`); `TableRegion({ label, children })` (`overflow-x-auto role="region" aria-label`); `WelcomeBanner({ eyebrow, title, children })`.

- [ ] Step 1: Write `tests/format.test.mjs`:
  - `formatThaiDate('2026-11-27T13:58:00+07:00')` → `'27 พ.ย. 69 13:58'`; with `{time:false}` → `'27 พ.ย. 69'`; `formatThaiDate(null)` and `formatThaiDate('nope')` → `'—'`.
  - `dash(null)`, `dash('')` → `'—'`; `dash(0)` → `0`.
  - `formatNumber(1234)` → `'1,234'`; `formatNumber(null)` → `'—'`.
- [ ] Step 2: `npm test` → format tests FAIL (module missing).
- [ ] Step 3: Implement `format.js` (format in `Asia/Bangkok` timezone, Buddhist year 2-digit) and the components above, copying class strings from PC-QAS `src/components/ui/*` / `src/components/app/*` and mapping to the Task 1 tokens.
- [ ] Step 4: `npm test` PASS; `npm run lint` clean.
- [ ] Step 5: Commit `feat: ui kit and Thai format helpers`.

### Task 3: Thai nav labels + help entry

**Files:** Modify `app/lib/staff-nav.js`, `tests/staff-nav.test.mjs`

- [ ] Step 1: Add tests: every item label matches `/^[\u0E00-\u0E7F0-9\s()AED]+$/` (Thai + "AED" only); `buildStaffNav({role:'user', permissions: none})` keys = `['home','help']`; admin keys include `help`; `findActiveNavItem(nav, '/staff/help/')` → key `help`.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Labels: `dashboard` "แดชบอร์ด", `manage_health_stations` "สถานีสุขภาพ", `audit` "ประวัติการใช้งาน". New group `{ key:'help', label:'ช่วยเหลือ', items:[{ key:'help', label:'คู่มือการใช้งาน', href:'/staff/help', icon:'help' }] }` last, visible to everyone. Update existing assertions that list exact keys.
- [ ] Step 4: `npm test` PASS. Commit `feat: Thai-only staff nav labels and help entry`.

### Task 4: Shell (white collapsible sidebar)

**Files:** Modify `app/components/shell/StaffShellFrame.js`, `app/components/shell/StaffShell.js`; Create `app/lib/help/tour-events.js`

**Interfaces — Produces:** `TOUR_START_EVENT = 'stnaed:tour:start'`, `startGuidedTour()` in `tour-events.js` (client-safe, no imports). `StaffShell` passes `user = { id: session.userId, name, role }` and `permissions` to `StaffShellFrame` (Task 11 needs both). `StaffShellFrame` renders `{tour}` slot prop (Task 11 fills it).

- [ ] Step 1: Rebuild per `DESIGN.md › Layout` and PC-QAS `app-shell.tsx`: desktop `lg+` sticky `h-dvh` aside 280px / 84px collapsed (toggle button, state in localStorage `stnaed.sidebar.collapsed`, icons-only + `title` when collapsed), logo bar 64px, group headings `text-xs text-muted-foreground`, item = nav-item tokens (active `bg-brand text-white`, hover `bg-accent text-brand`, badge `bg-warning-soft text-warning`), footer: "แนะนำการใช้งาน" outline button (`startGuidedTour`, `data-tour="nav-help"`), user card (avatar `bg-brand`), destructive "ออกจากระบบ" button. Mobile: top bar 64px `bg-card/95 backdrop-blur-sm` with menu button `data-tour="mobile-menu"`, drawer 300px `max-w-[85vw]` (keep Esc/close-on-navigate/focus logic). `<a href="#main">ข้ามไปยังเนื้อหาหลัก</a>` visible on focus; `<main id="main" className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">`. Each nav link gets `data-tour={`nav-${item.key}`}`. Icon map adds `help: LifeBuoy`.
- [ ] Step 2: Remove per-page outer padding wrappers that would double the new `<main>` padding only where they now look doubled (check `/staff`, `/dashboard`, `/my-reports`, `/admin/*` visually); keep page logic intact.
- [ ] Step 3: `npm run lint && npm run build` pass; dev check at 1440 & 390: sidebar, collapse persists across reload, drawer opens/closes, logout works.
- [ ] Step 4: Commit `feat: white collapsible staff shell per DESIGN.md`.

### Task 5: `/staff` home + checkpoint

**Files:** Modify `app/staff/page.js`

- [ ] Step 1: `WelcomeBanner` (eyebrow "ระบบข้อมูลสุขภาพ สตูล", title = greeting + name), KPI grid `grid gap-4 sm:grid-cols-2 xl:grid-cols-4` with `KpiCard` (AED brand, หน่วยบริการ info, ทันตกรรม teal, สถานีสุขภาพ success), "งานที่รอคุณ" `SectionTitle` and each task list as `.surface` with `StatusBadge` for report status (รอรับเรื่อง = warning, กำลังดำเนินการ = info), `EmptyState` for empty lists and for the no-permission case (action: link to `/staff/help`). Wrap the task area in `data-tour="staff-tasks"`, banner `data-tour="staff-home"`. Dates via `formatThaiDate`.
- [ ] Step 2: Fix the null-session crash seen in prod logs: `if (!session) redirect('/login')` before reading `session.role`.
- [ ] Step 3: lint/build pass; screenshot `/staff` at 1440 and 390 as admin and as a no-permission user (accounts from Task 14 Step 1 — create them now).
- [ ] Step 4: Commit `feat: staff home in DESIGN.md style`.
- [ ] Step 5: **CHECKPOINT — send both screenshots to the user and wait for OK before Task 6.**

### Task 6: `/my-reports`

**Files:** Modify `app/my-reports/page.js`, `app/components/AEDReportModal.js`

- [ ] Step 1: `PageHeader` ("แจ้งปัญหา AED"), `ViewTabs` for the existing tabs, search `Input` in a `.surface` toolbar (`data-tour="reports-search"`), AED rows/cards with the report `Button` (`data-tour="reports-report-btn"` on the first row's button), status tab list (`data-tour="reports-tabs"` on the tabs, `data-tour="reports-list"` on the list) using `StatusBadge`, `EmptyState`s, dates via `formatThaiDate`. Modal: `Field`/`Input`/`Textarea`/`Button`, centered dialog kept.
- [ ] Step 2: lint/build; dev check with `my_reports`-only user: search, open modal, cancel, submit one report, see it in status tab (then delete that test report in Task 14 cleanup).
- [ ] Step 3: Commit `feat: my-reports in DESIGN.md style`.

### Task 7: `/dashboard`

**Files:** Modify `app/dashboard/page.js`

- [ ] Step 1: `PageHeader` "แดชบอร์ด", module switcher as `ViewTabs` (`data-tour="dash-modules"`), filters toolbar `.surface` with `NativeSelect` (`data-tour="dash-filters"`), KPI cards as `KpiCard` grid (`data-tour="dash-kpis"`), chart cards `.surface`; chart colors = `DESIGN.md` chart-1..7 in that order; English labels → Thai; null values → "—".
- [ ] Step 2: lint/build; dev check each `?module=` value renders without console errors.
- [ ] Step 3: Commit `feat: dashboard in DESIGN.md style`.

### Task 8: `/admin/aed` + AED modals

**Files:** Modify `app/admin/aed/page.js`, `app/components/AEDModal.js`, `app/components/AEDPointModal.js`

- [ ] Step 1: `PageHeader` "จัดการ AED" with primary `Button` "เพิ่มจุด AED" (`data-tour="aed-add"`); tabs → `ViewTabs` (`data-tour="aed-tabs"`); filter toolbar (`data-tour="aed-filters"`); table inside `TableRegion` with header `bg-muted/60 text-brand`, row hover `bg-accent/30`, numeric cols right-aligned `num`; first row edit button `data-tour="aed-edit"`; reports tab list with status `StatusBadge` and status control `data-tour="aed-report-status"`; delete confirm uses `destructive`; toast restyled to `Notice` tones. Modals: `Field` kit.
- [ ] Step 2: lint/build; dev check with `manage_aed` user: filter, open add & edit dialogs, cancel; switch to reports tab via URL `?tab=reports`.
- [ ] Step 3: Commit `feat: AED admin in DESIGN.md style`.

### Task 9: `/admin/dental`, `/admin/health-stations` + modals

**Files:** Modify `app/admin/dental/page.js`, `app/admin/health-stations/page.js`, `app/components/DentalModal.js`, `app/components/HealthStationModal.js`

- [ ] Step 1: Same pattern as Task 8. `data-tour` keys: `dental-add`, `dental-list`, `dental-edit`, `hs-add`, `hs-list`, `hs-edit`. Page titles "จัดการทันตกรรม", "จัดการสถานีสุขภาพ".
- [ ] Step 2: lint/build; dev check with mixed-permission user.
- [ ] Step 3: Commit `feat: dental and health-station admin in DESIGN.md style`.

### Task 10: Tour step builder (pure)

**Files:** Create `app/lib/help/staff-tour.js`, `tests/staff-tour.test.mjs`

**Interfaces — Produces:**
- `TOUR_VERSION = 'v1'`
- `buildStaffTour({ role, permissions }) -> TourStep[]`, `TourStep = { id, href: string /* path without basePath, may include ?query */, target?: string | string[], title, body }`
- `matchesStepHref(href, pathname, searchParams: URLSearchParams) -> boolean` — path equal after stripping trailing `/`; every query key in `href` must equal the current value.
- `tourStorageKeys(userId) -> { done: 'stnaed.tour.v1:<id>', run: 'stnaed.tour.v1:<id>:run' }`

- [ ] Step 1: Tests (`none` = all six permissions false):
  - no-permission user ids = `['welcome','home-tasks','nav','no-access','account','finish']`.
  - `my_reports` only: contains `reports-search`, `reports-report`, `reports-status`; contains no id starting `aed-`, `dental-`, `hs-`, `dash-`.
  - `manage_aed` only: contains `aed-list`, `aed-edit`, `aed-reports`; the `aed-reports` step href is `/admin/aed?tab=reports`.
  - admin: contains every module step + `admin-menu`; last id is `finish`.
  - every step of every permission combo (iterate all 64 combos for `user`) has `href` whose path is `/staff` or a path the same user's `buildStaffNav` exposes (prevents redirect loops).
  - `map` step exists only with `map` permission and its href is `/staff` (map page has no shell) with target `nav-map`.
  - `matchesStepHref('/admin/aed?tab=reports', '/admin/aed/', new URLSearchParams('tab=reports'))` → true; with `tab=aed` → false; `matchesStepHref('/staff', '/staff/', new URLSearchParams())` → true.
  - `tourStorageKeys(7).done === 'stnaed.tour.v1:7'`.
- [ ] Step 2: `npm test` → FAIL.
- [ ] Step 3: Implement with spec §4 step list. Thai copy: title ≤ 40 chars, body 1–3 sentences, describes real UI (read each page), never says the tour will act. Targets use Task 4–9 `data-tour` keys; nav steps target `[`nav-<key>`, 'mobile-menu']`. `no-access` body: ask the system admin of สสจ.สตูล for module rights.
- [ ] Step 4: `npm test` PASS. Commit `feat: permission-aware staff tour steps`.

### Task 11: GuidedTour runner

**Files:** Create `app/components/help/GuidedTour.js`; Modify `app/components/shell/StaffShellFrame.js` (render `<GuidedTour user={user} permissions={permissions} />` via the `tour` slot, inside `<Suspense>` because it uses `useSearchParams`)

**Interfaces — Consumes:** Task 10 exports; `TOUR_START_EVENT` (Task 4).

- [ ] Step 1: Port `TourRunner` from PC-QAS `committee-tour.tsx` to JS with these differences: steps from `buildStaffTour` (no server load); page match via `matchesStepHref`; storage keys via `tourStorageKeys(user.id)`; auto-start only when pathname (trailing `/` stripped) is `/staff` and `done` key absent; on start navigate to `/staff` if elsewhere; **navigation guard**: count `router.push` attempts per step index, after 3 without `onPage` advance to the next step (or finish if last); spotlight/card placement, mobile docking, Esc, focus, "ขั้นที่ x จาก n", progress bar, buttons ข้าม/ย้อนกลับ/ถัดไป/เริ่มแนะนำ/เริ่มใช้งาน — same as reference, restyled to tokens (`ring-brand-2`, `bg-card`, `rounded-2xl`). Smooth scroll disabled under reduced motion. z-index above Leaflet/modals (`z-[5000]`).
- [ ] Step 2: lint/build; dev: as `my_reports` user clear localStorage, open `/staff/` → tour auto-starts; walk every step to the end (pages change, targets highlight); reload mid-tour → resumes same step; press Esc → closes and does not auto-start again; launch from sidebar button → restarts; at 390px targets hidden in closed drawer fall back to `mobile-menu`/centered card.
- [ ] Step 3: Commit `feat: guided tour runner in staff shell`.

### Task 12: Manual + `/staff/help`

**Files:** Create `app/lib/help/manual.js`, `tests/manual.test.mjs`, `app/staff/help/page.js`, `app/staff/help/HelpManual.js` (client: search + accordion), `app/staff/help/PrintButton.js`, `app/staff/help/help.css`

**Interfaces — Produces:** `MANUAL_GROUPS: {id,label}[]` (ids `start`, `map-dashboard`, `reports`, `data`, `account`, `admin`), `MANUAL: ManualTopic[]` (`{ id, group, title, permission?, adminOnly?, summary, steps: string[], tips?, warnings?, link: {href,label}, keywords? }`), `manualFor({ role, permissions }) -> ManualTopic[]`, `groupTopics(topics) -> {id,label,topics}[]` (drops empty groups, keeps `MANUAL_GROUPS` order).

- [ ] Step 1: Tests: ids unique; every `group` is in `MANUAL_GROUPS`; every `link.href` path is `/staff`, `/staff/help`, `/map`, `/login`, `/register` or an href returned by `buildStaffNav({role:'admin', permissions:{}})`; `manualFor` for no-permission user returns only topics without `permission`/`adminOnly`; `my_reports` user gets the reports topics and no `data` topics; admin gets all; `groupTopics` drops empty groups.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Write topics from the real pages (read login/register/ThaiD/LINE routes, `app-settings` login toggles, `SessionIdleTimeout` 15 min, my-reports, dashboard, admin AED/dental/HS, users/settings/audit for admin topics). Page: server component, `getSession` (redirect `/login` if none), permissions → `manualFor`; `PageHeader` "คู่มือการใช้งาน" with actions `Button` "แนะนำการใช้งาน" (`startGuidedTour`) + print button; `HelpManual` = search input filtering title/summary/steps/keywords, groups as `SectionTitle`, topics as `<details>` `.surface` with numbered steps, tips (`Notice info`), warnings (`Notice warning`), "ไปที่เมนูนี้" link; `EmptyState` when search has no match. Print CSS: hide shell aside/header/buttons, open all `<details>`.
- [ ] Step 4: `npm test` PASS; lint/build; dev check search + print preview.
- [ ] Step 5: Commit `feat: in-app staff manual`.

### Task 13: Admin pages

**Files:** Modify `app/admin/users/page.js`, `app/admin/facilities/page.js`, `app/admin/audit/page.js`, `app/admin/settings/page.js`

- [ ] Step 1: Apply the Task 8 pattern (PageHeader, toolbar, TableRegion, StatusBadge, EmptyState, Field kit, Thai copy, `formatThaiDate`, `num`). Add `data-tour="admin-users"` on the users page header (target of the `admin-menu` step is the nav item; this is optional extra).
- [ ] Step 2: lint/build; dev check as admin: approve-request dialog opens, permission toggles render, audit filters work, settings toggles render (do not change real settings).
- [ ] Step 3: Commit `feat: admin pages in DESIGN.md style`.

### Task 14: Verification + cleanup

**Files:** Create `scripts/dev-tour-accounts.mjs` (dev only, refuses to run unless `DB_HOST` is `localhost`/`127.0.0.1`)

- [ ] Step 1 (run during Task 5): script `create` makes users `tour_test_none`, `tour_test_reports` (`my_reports`), `tour_test_aed` (`manage_aed`), `tour_test_mixed` (`map`,`dashboard`,`my_reports`,`manage_dental`,`manage_health_stations`), `tour_test_admin` (role admin), bcrypt password from env `TOUR_TEST_PASSWORD`, rows in `user_module_permissions`; `delete` removes those users, their permission rows, and `aed_reports` rows they created.
- [ ] Step 2: `npm test && npm run lint && npm run build` all pass.
- [ ] Step 3: Browser (dev server on port 3100) for each account: full tour start→finish without stall; every touched page at 1440 and 390: `document.documentElement.scrollWidth <= innerWidth`; no console errors.
- [ ] Step 4: `node scripts/dev-tour-accounts.mjs delete`; verify `SELECT COUNT(*) FROM users WHERE username LIKE 'tour_test_%'` = 0.
- [ ] Step 5: Commit script + any fixes `chore: dev tour test accounts script`. Report to user: what changed, screenshots, what to commit/deploy (they deploy).
