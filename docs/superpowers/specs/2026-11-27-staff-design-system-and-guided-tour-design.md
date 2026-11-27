# ปรับ UI ฝั่งเจ้าหน้าที่ตาม DESIGN.md + แนะนำการใช้งานแบบพาทำ

## เจตนา
1. หน้าหลังเข้าสู่ระบบทั้งหมดต้องหน้าตาเป็นระบบเดียวกับ STN PC-QAS ตาม `DESIGN.md` (เรียบ น่าเชื่อถือ แบบหน่วยงานรัฐยุคใหม่ ภาษาไทยล้วน)
2. เจ้าหน้าที่หน่วยบริการ (role `user` ที่ได้สิทธิ์รายโมดูล) เปิดคำแนะนำเองได้ทุกเมื่อ และได้รับคำแนะนำ **เป็นขั้นตอนแบบพาทำ** เหมือนระบบ stn-pc-qas — ไม่ต้องรอการอบรม

ความสำเร็จ: เจ้าหน้าที่ใหม่ที่ได้สิทธิ์มา เข้าระบบครั้งแรกแล้วทำงานประจำของตัวเองได้ (แจ้งปัญหา AED / ดูแดชบอร์ด / แก้ข้อมูลจุดบริการ) โดยไม่ต้องโทรถามผู้ดูแลระบบ

## การตัดสินใจของผู้ใช้
- รับ `DESIGN.md` ทั้งหมด รวมถึง: เมนูซ้าย **สีขาว** (แทนเมนูเข้มตาม spec 2026-11-25), ฟอนต์ Bai Jamjuree ทั้งแอป, สี `#123b49` / `#008f83`, ภาษาไทยล้วนใน UI
- ขอบเขต UI = หน้าหลังเข้าสู่ระบบ (`/staff`, `/admin/*`, `/dashboard`, `/my-reports`) ทำเป็นชุด ๆ เริ่มจาก shell + หน้าแรก + component กลาง
- เจ้าหน้าที่เปิดคู่มือเอง แต่ต้องมี guide เป็นขั้นตอน **เหมือน stn-pc-qas**
- แนวทาง **ก.** — ยกรูปแบบ PC-QAS มาเขียนใหม่ใน stn-aed (JS) ไม่ใช้ library ทัวร์

## แนวทางที่พิจารณา (Approaches)
- **ก. พอร์ตรูปแบบ PC-QAS เป็น JS (เลือก)** — `GuidedTour` + หน้าคู่มือ + component เบาของ stn-aed เอง ใช้ class/โทเคนแบบ PC-QAS. ได้หน้าตาและพฤติกรรมเหมือนกัน ผู้ใช้ที่รู้จัก PC-QAS คุ้นทันที ไม่มี dependency ใหม่ แลกกับโค้ดทัวร์ ~300 บรรทัด
- ข. library ทัวร์ (driver.js / react-joyride) — โค้ดน้อยกว่า แต่หน้าตาไม่ตรง PC-QAS และยังต้องเขียนส่วนข้ามหน้า/ตามสิทธิ์เอง — ปัดตก
- ค. หน้าคู่มือ/ภาพนิ่งอย่างเดียว — ไม่เป็น "ขั้นตอนพาทำ" ตามที่ขอ — ปัดตก
- UI: ติดตั้ง shadcn/ui base-nova แบบ PC-QAS — ปัดตก เพราะโปรเจกต์เป็น JS ไม่มี shadcn, เพิ่ม dependency หลายตัว; ใช้ component เบาที่เลียน class ของ PC-QAS แทน

## ข้อจำกัด
- Next.js 16 App Router, JavaScript, Tailwind CSS 4, lucide-react (มีอยู่แล้ว) — ไม่เพิ่ม dependency นอกจากฟอนต์ผ่าน `next/font/google`
- ไม่เปลี่ยน schema DB, API, flow login/ThaiD/LINE, logic สิทธิ์ (`buildStaffNav`, `getUserModulePermissions`)
- basePath `/stn-aed` (prod) / `/stn-service` (dev) และ `trailingSlash: true` — ลิงก์ใช้ `next/link`/`publicPath()` ตามเดิม
- รองรับ 1440px และ 390px โดยไม่ล้นแนวนอน, จุดกด ≥ 40px, WCAG AA, `prefers-reduced-motion`

## ส่วนที่ 1 — Design tokens และ component กลาง
- `app/globals.css`: แทนตัวแปรสีเดิม (sky/slate) ด้วยโทเคนจาก YAML ของ `DESIGN.md` ผ่าน Tailwind v4 `@theme` (เช่น `--color-brand`, `--color-brand-2`, `--color-accent`, `--color-muted`, `--color-success(-soft)` ฯลฯ), `--shadow-card`, class `.surface`, `.num`, focus ring `#008f83` 3px offset 2px, reduced-motion
- `app/layout.js`: เปลี่ยน Prompt → Bai Jamjuree (400/500/600/700, thai+latin) — มีผลทั้งแอป รวมหน้าแผนที่สาธารณะ (ยอมรับแล้ว)
- component ใหม่ใน `app/components/ui/` (JS): `Button` (default/secondary/outline/ghost/destructive/link, size sm/default/lg/icon, สถานะกำลังทำงาน), `Field` + `Input` + `NativeSelect` + `Textarea`, `StatusBadge` (ไอคอน+ข้อความเสมอ), `PageHeader` (breadcrumb/title/description/actions), `KpiCard`, `EmptyState`, `Notice` (กล่องข้อความแจ้ง role=alert/status), `SectionTitle`, `ViewTabs`, `TableRegion` (กล่อง overflow-x-auto role=region)
- `AdminPageHeader` คง API เดิม แต่ภายในเรียก `PageHeader` ใหม่ (หน้าที่ยังไม่ปรับจะได้หน้าตาใหม่ทันที)

## ส่วนที่ 2 — Shell หลังเข้าสู่ระบบ (`StaffShellFrame`)
ตาม `DESIGN.md › Layout`:
- เดสก์ท็อป `lg+`: เมนูซ้ายพื้นขาว sticky กว้าง 280px ย่อเหลือ 84px (จำใน localStorage), แถบโลโก้ 64px, กลุ่มเมนูมีหัวกลุ่ม, รายการ active พื้น primary ตัวขาว, hover พื้น accent, badge พื้น warning-soft
- ท้ายเมนู: ปุ่ม **"แนะนำการใช้งาน"**, ลิงก์ **"คู่มือการใช้งาน"**, การ์ดผู้ใช้ (avatar primary), ปุ่มออกจากระบบสีแดง (destructive)
- มือถือ: แถบบน 64px `bg-card/95 backdrop-blur` + drawer ซ้าย 300px (`max-w-[85vw]`)
- `<main id="main">` กว้างสุด 1440px padding ตาม DESIGN.md + ลิงก์ "ข้ามไปยังเนื้อหาหลัก"
- ชื่อเมนูภาษาไทยล้วนใน `staff-nav.js`: Dashboard → "แดชบอร์ด", Health Station → "สถานีสุขภาพ", Audit Logs → "ประวัติการใช้งาน" (AED คงไว้เพราะเป็นชื่อเครื่อง); เพิ่มรายการ "คู่มือการใช้งาน" (`/staff/help`) ให้ทุกคน
- ใส่ `data-tour` บนรายการเมนู (`nav-<key>`), ปุ่มเมนูมือถือ (`mobile-menu`), ปุ่มแนะนำ (`nav-help`)

## ส่วนที่ 3 — ปรับหน้าทีละชุด
ลำดับ (แต่ละชุดใช้งานได้ครบก่อนไปชุดถัดไป):
1. shell + `/staff` (WelcomeBanner + KpiCard 4 ใบ + "งานที่รอคุณ" เป็น `.surface`) + component กลาง
2. `/my-reports` และ `/dashboard` — หน้าที่เจ้าหน้าที่หน่วยบริการใช้มากที่สุด
3. `/admin/aed`, `/admin/dental`, `/admin/health-stations` + modal ฟอร์มที่เกี่ยวข้อง (คงเป็น dialog กลางจอ)
4. หน้าผู้ดูแลระบบ: `/admin/users`, `/admin/facilities`, `/admin/audit`, `/admin/settings`

ในแต่ละหน้า: ใช้ token/component ใหม่แทน class slate/sky, ข้อความอังกฤษ → ไทย, ค่าว่างแสดง "—", ตัวเลขใส่ `num`, วันที่แบบไทย พ.ศ. ย่อ, สถานะใช้ `StatusBadge` — **logic/ข้อมูล/API ไม่เปลี่ยน**

## ส่วนที่ 4 — แนะนำการใช้งานแบบพาทำ (GuidedTour)
พฤติกรรมเหมือน PC-QAS `src/components/help/committee-tour.tsx` (อ้างอิงได้ที่ `~/dev/stn-pc-qas`):
- spotlight รอบ element `data-tour` + ฉากมืด, การ์ด "ขั้นที่ x จาก n", แถบความคืบหน้า, ปุ่ม ข้าม / ย้อนกลับ / ถัดไป / "เริ่มใช้งาน" (ขั้นสุดท้าย), Esc ปิด, โฟกัสปุ่มถัดไป
- หา target ไม่เจอ (เช่นซ่อนบนมือถือ) → แสดงกล่องกลางจอ; target ระบุได้หลายตัว ใช้ตัวแรกที่มองเห็น
- ข้ามหน้าได้: เก็บขั้นปัจจุบันใน sessionStorage แล้ว `router.push` ไปหน้าของขั้นถัดไป
- เปิดเองครั้งแรกเมื่อผู้ใช้เข้า `/staff` (จำ "ดูแล้ว" ใน localStorage ต่อ user id + เวอร์ชันทัวร์ `stnaed.tour.v1:<userId>`); เรียกซ้ำได้จากปุ่ม "แนะนำการใช้งาน" (window event)
- **ทัวร์ไม่กรอก ไม่บันทึก ไม่ส่งข้อมูลแทนผู้ใช้** — ชี้และอธิบายเท่านั้น
- ตัวทัวร์อยู่ใน `StaffShellFrame` จึงทำงานได้เฉพาะหน้าที่อยู่ใน shell; หน้า `/map` (เต็มจอ ไม่มี shell) อธิบายจากเมนูเท่านั้น ไม่พาเข้า

ขั้นตอนสร้างจากสิทธิ์ในโมดูลบริสุทธิ์ `app/lib/help/staff-tour.js` → `buildStaffTour({ role, permissions })` (ทดสอบด้วย `node --test`). ไม่ต้องมี server action — สิทธิ์มีอยู่ใน props ของ shell แล้ว
1. ต้อนรับ (`/staff`, กลางจอ)
2. หน้าแรก "งานที่รอคุณ" (`/staff`, `staff-tasks`)
3. เมนูซ้าย/ปุ่มเมนูมือถือ — เมนูแสดงตามสิทธิ์ ขอสิทธิ์เพิ่มจากผู้ดูแลระบบ
4. ถ้ามี `map`: เมนูแผนที่สาธารณะ (อธิบายบนเมนู)
5. ถ้ามี `dashboard`: `/dashboard` — ตัวกรอง/เลือกโมดูล, การ์ดสรุป
6. ถ้ามี `my_reports`: `/my-reports` — ค้นหา AED, ปุ่มแจ้งปัญหา (อธิบายฟอร์มโดยไม่เปิด), แท็บติดตามสถานะรายงาน
7. ถ้ามี `manage_aed`: `/admin/aed?tab=aed` — ค้นหา/กรอง, ปุ่มเพิ่ม, ปุ่มแก้ไขในแถว; `/admin/aed?tab=reports` — เปลี่ยนสถานะรายงาน
8. ถ้ามี `manage_dental`: `/admin/dental` — รายการ + ปุ่มเพิ่ม/แก้ไข
9. ถ้ามี `manage_health_stations`: `/admin/health-stations` — รายการ + ปุ่มเพิ่ม/แก้ไข
10. ความปลอดภัยบัญชี: ระบบออกจากระบบเองเมื่อไม่ใช้งาน 15 นาที, ปุ่มออกจากระบบ
11. จบ: ชี้ปุ่ม "แนะนำการใช้งาน"/"คู่มือการใช้งาน" — เปิดซ้ำได้ทุกเมื่อ

ผู้ใช้ที่ยังไม่มีสิทธิ์โมดูลใดเลย: ทัวร์สั้น (1–3, 10–11) + ขั้นอธิบายว่าต้องติดต่อผู้ดูแลระบบเพื่อขอสิทธิ์

## ส่วนที่ 5 — หน้าคู่มือการใช้งาน (`/staff/help`)
เหมือน PC-QAS `/app/help`:
- เนื้อหาใน `app/lib/help/manual.js`: หัวข้อ `{ id, group, title, permission?, adminOnly?, summary, steps[], tips?, warnings?, link{href,label}, keywords? }` จัดกลุ่ม: เริ่มต้นใช้งาน (เข้าสู่ระบบ ThaiD/LINE/รหัสผ่าน, ลงทะเบียน/รออนุมัติ, เมนูและสิทธิ์), แผนที่และแดชบอร์ด, แจ้งปัญหา AED, จัดการข้อมูลจุดบริการ (AED/ทันตกรรม/สถานีสุขภาพ), บัญชีและความปลอดภัย, ผู้ดูแลระบบ
- แสดงเฉพาะหัวข้อที่ผู้ใช้มีสิทธิ์ (แอดมินเห็นทั้งหมด), กดหัวข้อเพื่อขยายขั้นตอน, ช่องค้นหา, ปุ่ม "ไปที่เมนูนี้", ปุ่ม "แนะนำการใช้งาน", ปุ่มพิมพ์ (print CSS ขยายทุกหัวข้อ ซ่อน shell)
- เนื้อหาเขียนจากพฤติกรรมจริงของแต่ละหน้า (อ่านโค้ดหน้านั้นก่อนเขียน) — ไม่แต่งฟีเจอร์ที่ไม่มี
- test: ทุก `link.href` ชี้ path ที่มีอยู่ใน `staff-nav` หรือ route จริง; `buildStaffTour` ให้ผลถูกตามชุดสิทธิ์

## การตรวจรับ
- `npm test`, `npm run lint`, `npm run build` ผ่าน
- เปิดจริงในเบราว์เซอร์ (dev) ด้วยบัญชี user ที่มีสิทธิ์ต่างกัน + admin: ทัวร์ครบทุกขั้น ข้ามหน้าถูก ไม่ค้าง; `scrollWidth` ≤ ความกว้างจอที่ 1440 และ 390 ทุกหน้าที่ปรับ
- บัญชีทดสอบ: ผู้สร้างสร้างเองในฐาน dev `stn_aed` (เครื่อง local, container `stn-eoc-db-1`) — user ไม่มีสิทธิ์เลย / `my_reports` อย่างเดียว / `manage_aed` อย่างเดียว / ผสมหลายโมดูล + admin 1 บัญชี ตั้งชื่อขึ้นต้น `tour_test_` และ**ลบทิ้ง (users + user_module_permissions) เมื่อเสร็จ**
- **งานจบที่ dev** — ผู้ใช้ commit/push และ deploy ขึ้น server เอง ผู้สร้างไม่แตะ server

## Non-goals
- ไม่ปรับหน้าสาธารณะ `/map`, `/login`, `/register` นอกจากผลของฟอนต์/โทเคนสี
- ไม่ทำทัวร์แยกสำหรับแอดมิน (แอดมินได้ทัวร์เดียวกันตามสิทธิ์เต็ม + ขั้นเมนูผู้ดูแลระบบ 1 ขั้น)
- ไม่ทำ dark mode, ไม่ทำค้นหารวม (⌘K), ไม่ทำแบบสอบถามความพึงพอใจ
- ไม่แปลงตารางเป็นการ์ดบนมือถือในรอบนี้ (คงเลื่อนแนวนอนใน `TableRegion`) และไม่เพิ่มการเรียง/แบ่งหน้าที่ยังไม่มี

## การตัดสินใจของผู้สร้าง (builder's calls — ตรวจได้)
- คำไทย: "แดชบอร์ด", "สถานีสุขภาพ", "ประวัติการใช้งาน"; คง "AED"
- แอดมินใช้ทัวร์เดียวกัน; ไม่มีตัวเลือก "ดูคู่มือในมุมมองของ…" แบบ PC-QAS
- ทัวร์เริ่มเองเฉพาะครั้งแรกที่หน้า `/staff`; สถานะ "ดูแล้ว" เก็บในเบราว์เซอร์ (ไม่บันทึก DB) — เปลี่ยนเครื่องจะเห็นอีกครั้ง
- ตารางบนมือถือคงเลื่อนแนวนอน
- ลำดับส่งงาน: ชุด 1 (shell+component+`/staff`) → **หยุดให้ผู้ใช้ดูภาพหน้าจอ 1 ครั้ง** → ชุด 2 → ชุด 3 → ทัวร์ + คู่มือ (ทำหลังหน้าปลายทางปรับเสร็จ ใส่ `data-tour` บน markup ใหม่ครั้งเดียว) → ชุด 4
- `/staff/module/[moduleKey]` ได้หน้าตาใหม่ผ่าน shell/โทเคนเท่านั้น ไม่ปรับรายหน้า
- ไม่ใช้ภาพพื้นหลังจาง (`PageBackground`) จนกว่าจะมีภาพสตูลที่เหมาะสม; WelcomeBanner ใช้พื้น primary เรียบ
