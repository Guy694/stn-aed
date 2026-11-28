# Staff Facility, AED Report History and Export Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Run inline; do not dispatch.

**Goal:** Let administrators assign master facilities, let staff see and submit AED reports province-wide, and let report managers export the exact filtered report set.

**Architecture:** Store account identity and facility snapshots in MySQL. Share SQL filter compilation, report labels, and summary counts across the authenticated list, workbook and standalone print page. Preserve existing report status and notification workflows.

**Tech Stack:** Next.js 16 App Router (JS), mysql2, Tailwind 4, existing UI kit, ExcelJS.

**Spec:** `docs/superpowers/specs/2026-11-27-staff-facility-aed-report-history-export-design.md`

## Global Constraints

- Only new direct dependency: `exceljs`. PDF via browser print, not server PDF generation.
- Report/history/count permissions: `my_reports`, `manage_aed`, or admin. Exports: `manage_aed` or admin. Unchanged public AED API.
- Thai UI, short Buddhist Era dates in Asia/Bangkok and `—` for missing values. Date filters use Thai calendar days (+07:00).
- Idempotent migration 007; no physical facility FK; apply migration before new production code, by user only.
- Local checkout only; no push, deployment, worker dispatch or test notification delivery. Leave changes unstaged.

## Review Focus

- Rerunning migration must not reassign a facility deliberately cleared after first backfill (Task 1).
- Ambiguous duplicate facility names must not silently assign the wrong location (Task 1).
- Changing a user's facility must not move their existing reports; peers cannot see phone numbers (Task 2).
- Last minute of the Thai end date must match; following midnight must not; `%` and `_` search literally (Task 3).
- Empty export retains headers, zero summary and filters; long reports print on multiple pages with table headings (Task 4).

### Task 1: Facility schema and account assignment

**Files:** `database/migrations/007_user_facility_and_report_reporter.sql`, `scripts/migrate.mjs`, `app/lib/staff-facilities.js`, `app/api/admin/users/{route.js,[id]/route.js}`, `app/api/admin/registration-requests/[id]/approve/route.js`, `app/admin/users/page.js`, `app/components/FacilityPicker.js`, `tests/staff-facilities.test.mjs`.

**Interfaces:** `parseFacilityId(value)` returns positive integer, `null` for explicit blank, `undefined` for invalid; `matchFacilityId(name, facilities)` returns a unique active exact trimmed match or `null`. Users return assigned `facility_id`, `facility_name` and separate `registration_facility_name`.

- [ ] Write assertions for invalid `12abc`, explicit blank, exact trim and duplicate names; prepare local migration rerun and clear-assignment checks.
- [ ] Run `node --test tests/staff-facilities.test.mjs`; expect missing facility behavior before implementation.
- [ ] Add columns and indexes with information_schema guards, run backfill once using latest approved registration and unique binary match, and register 005–007. Add active master options to admin API; allow clear and preserve omitted fields on edit. Add facility to audit before/after. Use searchable picker on creation, editing and approval; preselect exact match, show unassigned legacy name and filter by ID.
- [ ] Run targeted suite and migrate against local MySQL twice; confirm schema and repeatability.

### Task 2: Private province-wide reporting and machine history

**Files:** `app/lib/aed-report-access.js`, `app/api/aed/[id]/{report,reports}/route.js`, `app/api/aed/open-report-counts/route.js`, `app/api/reports/route.js`, `app/components/AEDReportModal.js`, `app/my-reports/page.js`, `scripts/dev-tour-accounts.mjs`, `tests/aed-report-access.test.mjs`.

**Interfaces:** `reportAccess(role, permissions)` returns `{ canReport, canManage }`; history returns `{ reports, reporter }` with reporter name/current facility, list of previous reports with snapshot unit and no phone/note; counts keyed by AED ID.

- [ ] Test permission matrix, trusted snapshot construction and privacy projection. In local runtime verify first submission, unit change, second staff sees unresolved count and previous reporter/unit but not phone, and can submit again.
- [ ] Run focused tests, expect failures for missing role/projection behavior.
- [ ] Reuse report access guard; resolve reporter from account on submit, leave optional phone, use explicit safe SQL projection, exclude private fields for staff. Add modal history, empty/error state, expandable details, warning/count badge and read-only identity. Refresh history/count after submit. Dev cleanup deletes reports by reporter_user_id (plus existing legacy cleanup).
- [ ] Run focused tests and authenticated flow on isolated local dev database.

### Task 3: Shared report filters and on-screen management

**Files:** `app/lib/aed-report-filters.js`, `app/lib/aed-report-data.js`, `app/api/reports/route.js`, `app/admin/aed/page.js`, `app/components/AEDReportFilters.js`, `tests/aed-report-filters.test.mjs`.

**Interfaces:** `parseReportFilters(params)` accepts URLSearchParams or page search object, keys `status,type,district,facility,from,to,q`; `buildReportWhere(filters)` returns `{ where, params }`; `summarizeReports(rows)` returns `{ status,type,district,facility }` as arrays of `[label, count]`; `loadReports(input, canManage)` returns filtered rows; options loaded separately.

- [ ] Test combined filters, date rollover/inclusive endpoints, invalid input, literal LIKE wildcards and all four summary dimensions using fixed counts.
- [ ] Run `node --test tests/aed-report-filters.test.mjs`; expect shared module missing.
- [ ] Compile parameterized SQL; use local DATETIME dates with exclusive day-after upper bound. Preserve unfiltered staff view and legacy report GET array. Add admin filter metadata from stable distinct districts/facilities, controls that update query string and preserve tab, summary badges and reporter/unit column. Refetch after status change to avoid stale filter membership.
- [ ] Run targeted suite and verify browser URL roundtrip and report membership.

### Task 4: Excel and print from identical report query

**Files:** `package.json`, `package-lock.json`, `app/lib/aed-report-xlsx.js`, `app/api/reports/export.xlsx/route.js`, `app/admin/aed/layout.js`, `app/admin/aed/(workspace)/{layout,page}.js`, `app/admin/aed/reports/print/{page,controls}.js` and print CSS, `tests/aed-report-xlsx.test.mjs`.

**Interfaces:** `createReportWorkbook(rows, filters, options, exportedAt)` returns `.xlsx` buffer; export sends RFC 5987 filename `รายงานปัญหา-AED-YYYYMMDD.xlsx`. Report/summary labels and options come from Task 3.

- [ ] Test XLSX roundtrip: sheets `รายการ`, `สรุป`, literal Thai text, explicit missing cells, frozen headers, summary counts, and empty input. Test print output in Chromium with multipage fixture and browser PDF generation.
- [ ] Run targeted test, expect missing builder behavior.
- [ ] Add only ExcelJS, authorized no-store Excel route, and SSR print page outside workspace shell using route groups. Include report/filter/timestamp/summary, A4 landscape, repeat headings/nonbreaking rows, auto-print after fonts ready and manual print/close actions hidden in print. Link both endpoints with the same URLSearchParams.
- [x] Run `npm test`, `npm run lint`, isolated `npm run build`; compare same fixture totals in browser, downloaded workbook and printed PDF. Verify ordinary staff denial and authorized `manage_aed` access. Clean only disposable accounts/reports and verify zero leftovers. Self-review local changes, no staging/push/deploy.

## Local execution record

- Facility parser, reporter attribution/access, report filters and workbook tests were added before their implementations and exercised RED → GREEN. Final `npm test`: 42 pass; ESLint and isolated Next.js build passed.
- Migration 007 ran twice on local `stn_aed`; the full runner also passed twice on the isolated `stn_aed_feature_qa` database. Docker execution needs explicit `MYSQL_PWD` forwarding into the container.
- Chromium: assigned both staff facilities, submitted two reports on one machine, confirmed the first reporter’s previous unit survived reassignment, and confirmed that per-machine history omitted phone and admin note. Report-only staff were denied Excel and print; `manage_aed` could use both.
- Filtered table, XLSX readback and print page each returned one report. Chromium printed a 76-report fixture to nine A4 landscape pages with repeated table headings. Cleanup reported zero remaining QA accounts, permissions and reports.
- Ruling: put print under `app/(report-print)/admin/aed/reports/print` rather than moving the existing admin layout. The public URL is unchanged and the admin shell never mounts for print; access is rechecked in the server page.
- Seeded backfill test assigned the unique exact trimmed match, skipped case mismatch and ambiguous duplicates, and preserved a manual clear on replay. Registration approval’s picker default is unit-tested; the approval click-through was not exercised.
- Reviewed locally; no independent reviewer dispatched.
