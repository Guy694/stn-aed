---
version: alpha
name: STN PC-QAS
description: ระบบงานภาครัฐด้านสาธารณสุข สะอาด น่าเชื่อถือ อ่านง่าย โทนน้ำเงินเข้ม–เขียวทะเลสตูล ภาษาไทยเป็นหลัก เน้นการเข้าถึง (WCAG 2.2 AA)
colors:
  primary: "#123b49"
  secondary: "#008f83"
  accent: "#ddf2ec"
  background: "#f4f7f9"
  surface: "#ffffff"
  text: "#243746"
  muted: "#edf2f5"
  muted-text: "#53636f"
  border: "#dbe4ea"
  input-border: "#c9d5dd"
  on-primary: "#ffffff"
  success: "#0e7a5a"
  success-soft: "#e3f4ec"
  warning: "#8a5a00"
  warning-soft: "#fdf1d8"
  danger: "#b42318"
  danger-soft: "#fde8e6"
  info: "#1d5d9b"
  info-soft: "#e5effa"
  neutral: "#53636f"
  neutral-soft: "#edf2f5"
  banner-eyebrow: "#bfe9df"
  footer-bottom: "#0c2d38"
  footer-accent: "#65e6d3"
  footer-muted: "#b5dad9"
  chart-1: "#123b49"
  chart-2: "#008f83"
  chart-3: "#4fb5a8"
  chart-4: "#e3a33b"
  chart-5: "#8aa4b3"
  chart-6: "#1d5d9b"
  chart-7: "#b42318"
typography:
  page-title:
    fontFamily: Bai Jamjuree
    fontSize: 1.75rem
    fontWeight: 600
    lineHeight: 1.3
  banner-title:
    fontFamily: Bai Jamjuree
    fontSize: 1.875rem
    fontWeight: 600
    lineHeight: 1.3
  section-title:
    fontFamily: Bai Jamjuree
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.3
  kpi-value:
    fontFamily: Bai Jamjuree
    fontSize: 1.75rem
    fontWeight: 600
    lineHeight: 1.2
    fontFeature: "tnum"
  body:
    fontFamily: Bai Jamjuree
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  control:
    fontFamily: Bai Jamjuree
    fontSize: 0.95rem
    fontWeight: 500
    lineHeight: 1.4
  body-sm:
    fontFamily: Bai Jamjuree
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Bai Jamjuree
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: Bai Jamjuree
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: 8px
  md: 10px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
  surface-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    padding: 20px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.control}"
    rounded: "{rounded.lg}"
    height: 40px
    padding: 0 16px
  button-primary-lg:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.lg}"
    height: 48px
    padding: 0 20px
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    height: 40px
  button-destructive:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    rounded: "{rounded.lg}"
    height: 40px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    height: 40px
    padding: 0 12px
  field-label:
    textColor: "{colors.primary}"
    typography: "{typography.label}"
  nav-item:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    height: 44px
    padding: 0 12px
  nav-item-hover:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary}"
  nav-item-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  nav-badge:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning}"
    rounded: "{rounded.full}"
  avatar:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    size: 40px
  user-chip:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
  welcome-banner:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.banner-title}"
    rounded: "{rounded.xl}"
    padding: 28px 32px
  banner-eyebrow:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.banner-eyebrow}"
  kpi-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.kpi-value}"
    rounded: "{rounded.xl}"
    padding: 20px
  kpi-icon-teal:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    size: 48px
  kpi-icon-brand:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    size: 48px
  badge-success:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
  badge-warning:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning}"
    rounded: "{rounded.full}"
  badge-danger:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    rounded: "{rounded.full}"
  badge-info:
    backgroundColor: "{colors.info-soft}"
    textColor: "{colors.info}"
    rounded: "{rounded.full}"
  badge-neutral:
    backgroundColor: "{colors.neutral-soft}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.full}"
  badge-brand:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
  table-header:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.primary}"
    typography: "{typography.body-sm}"
    padding: 10px 12px
  table-cell:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    padding: 10px 12px
  helper-text:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted-text}"
    typography: "{typography.body-sm}"
  alert-error:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    rounded: "{rounded.lg}"
    padding: 12px
  progress-track:
    backgroundColor: "{colors.muted}"
    rounded: "{rounded.full}"
    height: 8px
  progress-fill:
    backgroundColor: "{colors.secondary}"
    rounded: "{rounded.full}"
  footer:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  footer-bottom-bar:
    backgroundColor: "{colors.footer-bottom}"
    textColor: "{colors.footer-muted}"
  footer-link-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.footer-accent}"
---

# DESIGN.md — STN PC-QAS (ระบบประเมิน คปคม. สสจ.สตูล)

> ไฟล์นี้ใช้เป็นคำสั่งให้ AI สร้างหน้าจอใหม่ให้หน้าตาเหมือนระบบนี้ ค่าใน YAML ด้านบนคือค่าที่ต้องใช้ตรงตามนั้น ส่วนเนื้อหาด้านล่างอธิบายว่าใช้อย่างไรและเพราะอะไร
> ต้นฉบับค่าจริงอยู่ที่ `src/app/globals.css` และคอมโพเนนต์ใน `src/components/app/*` / `src/components/ui/*`

## Overview

ระบบงานของสำนักงานสาธารณสุขจังหวัด ผู้ใช้คือเจ้าหน้าที่ รพ.สต. กรรมการประเมิน และผู้ดูแลระบบ หลายคนใช้งานบนมือถือ อายุหลากหลาย
บุคลิกของ UI: **เรียบ น่าเชื่อถือ แบบหน่วยงานรัฐยุคใหม่** ไม่หวือหวา ใช้พื้นที่ว่างมาก การ์ดขาวขอบมนบนพื้นเทาอมฟ้าอ่อน
โทนสีมาจากทะเลสตูล คือน้ำเงินเข้ม `#123b49` เป็นสีหลัก และเขียวทะเล `#008f83` เป็นสีเน้น

หลักที่ใช้ทุกหน้า:
- **ภาษาไทยทั้งหมด** ทั้งป้าย ปุ่ม ข้อความผิดพลาด และ empty state ห้ามมีคำอังกฤษ เช่น “Dashboard” “Submit” หรือ “Loading”
- **สถานะต้องมีไอคอนและข้อความเสมอ** ห้ามบอกด้วยสีอย่างเดียว (WCAG 1.4.1)
- **ไม่มีข้อมูลให้แสดง “—”** ห้ามแสดง `0` แทนค่าที่ยังไม่มี
- **มือถือ 390 px ต้องใช้งานได้ครบ** ห้ามล้นจอแนวนอน จุดกดสูงอย่างน้อย 40–44 px
- **ตัวเลขใช้ tabular-nums** (class `num`) เพื่อให้หลักตรงกันในตารางและการ์ด

Stack ที่ใช้: Next.js (App Router) + Tailwind CSS 4 + shadcn/ui สไตล์ `base-nova` (Base UI) + ไอคอน `lucide-react` + กราฟ ECharts + แจ้งเตือนแบบ toast ด้วย `sonner` (`top-center`, `richColors`)

## Colors

| บทบาท | ค่า | ใช้กับ |
|---|---|---|
| Primary `#123b49` | น้ำเงินเข้ม | หัวข้อ h1–h4 ทุกระดับ ปุ่มหลัก เมนูที่เลือก แบนเนอร์ footer ตัวเลข KPI |
| Secondary `#008f83` | เขียวทะเล | focus ring ไอคอนในเมนู แถบความคืบหน้า avatar ลิงก์รอง (`text-brand-2`) |
| Accent `#ddf2ec` | เขียวอ่อน | hover ของเมนู พื้นป้าย brand พื้นไอคอน KPI แบบ teal |
| Background `#f4f7f9` | เทาอมฟ้า | พื้นหลังหน้า |
| Surface `#ffffff` | ขาว | การ์ด dialog เมนูด้านข้าง input |
| Text `#243746` | ตัวอักษรหลัก | เนื้อหา |
| Muted text `#53636f` | เทาเข้ม (6.0:1 บนขาว) | คำอธิบาย hint ข้อความรอง |
| Muted `#edf2f5` | เทาอ่อน | หัวตาราง ราง progress พื้นกล่องข้อมูลรอง |
| Border `#dbe4ea` / Input `#c9d5dd` | เส้นขอบ | การ์ด ตาราง / ช่องกรอก |

**สีสถานะ:** ใช้เป็นคู่ “สีเข้มสำหรับข้อความและไอคอน + สีอ่อน (`-soft`) สำหรับพื้น + ขอบสีเข้มที่ความโปร่ง 25%” เสมอ
- success `#0e7a5a` / `#e3f4ec` สำหรับส่งแล้ว ยืนยันแล้ว ใช้งาน และเปิดประเมิน
- warning `#8a5a00` / `#fdf1d8` สำหรับร่าง กำลังประเมิน รออนุมัติ และ badge จำนวนงานรอดำเนินการในเมนู
- danger `#b42318` / `#fde8e6` สำหรับส่งกลับแก้ไข ระงับ ข้อผิดพลาด และปุ่มลบ
- info `#1d5d9b` / `#e5effa` สำหรับปิดแล้วและข้อมูลประกอบ
- neutral `#53636f` / `#edf2f5` สำหรับยังไม่เริ่มและไม่อนุมัติ

**เกรดคะแนน** (ใช้ใน `GradeBadge` และกราฟ):
- ดีเลิศ ≥90 `#0e7a5a` (Award)
- ดีมาก ≥80 `#008f83` (Medal)
- ดี ≥70 `#1d5d9b` (ThumbsUp)
- พอใช้ ≥60 `#c48a1a` (Star)
- ต้องปรับปรุง `#b42318` (AlertTriangle)
- ไม่มีข้อมูล `#a7b5bf` (CircleDashed)

**กราฟ:** ใช้ลำดับสี `#123b49, #008f83, #4fb5a8, #e3a33b, #8aa4b3, #1d5d9b, #b42318` ทุกกราฟต้องมี label หรือตารางข้อความประกอบสำหรับโปรแกรมอ่านหน้าจอ

**ข้อจำกัดคอนทราสต์ของเขียวทะเล `#008f83`:** บนพื้นขาวได้ 3.99:1 จึงผ่านเกณฑ์ของไอคอน เส้น focus ring และตัวอักษรขนาดใหญ่ตั้งแต่ 18.66px ตัวหนา (≥3:1) แต่**ไม่ผ่าน**กับตัวอักษรปกติ (ต้องได้ 4.5:1) ถ้าจะใช้เป็นสีตัวอักษรขนาดปกติหรือพื้นใต้ตัวขาวขนาดเล็ก ให้ใช้น้ำเงิน primary แทน ส่วนไอคอนเขียวทะเลบนพื้น accent ได้ 3.42:1 ซึ่งใช้ได้กับไอคอนเท่านั้น

`input-border #c9d5dd` ใช้เป็นเส้นขอบช่องกรอกเท่านั้น ไม่ใช้เป็นสีตัวอักษร

ห้ามใช้ gradient สีสด สีม่วง/ชมพู/นีออน หรือพื้นหลังเข้มทั้งหน้า (ไม่มี dark mode)

## Typography

- ฟอนต์เดียวทั้งระบบคือ **Bai Jamjuree** (Google Fonts, subsets `thai` + `latin`, น้ำหนัก 400/500/600/700) ผ่าน `next/font` เป็นตัวแปร `--font-sans` ส่วนฟอนต์ mono ใช้ฟอนต์ระบบ
- ฐาน `html` 16px และ `body` line-height 1.6 ภาษาไทยต้องการบรรทัดโปร่ง ห้ามบีบต่ำกว่า 1.4
- หัวข้อ h1–h4 ใช้สี primary น้ำหนัก 600 line-height 1.3
- ลำดับขนาด:
  - หัวหน้า (`PageHeader`) `text-2xl` และ `sm:text-[1.75rem]`
  - หัวแบนเนอร์ `text-2xl` และ `sm:text-3xl` สีขาว
  - หัวส่วน (`SectionTitle`) `text-lg`
  - ตัวเลข KPI `1.75rem` น้ำหนัก 600
  - ปุ่ม/input/select `0.95rem` น้ำหนัก 500
  - label `text-sm` น้ำหนัก 500 สี primary
  - ตาราง/hint/คำอธิบาย `text-sm`
  - badge `text-xs` หรือ `0.8125rem`
- ห้ามใช้ `uppercase` หรือ `tracking-wide` กับภาษาไทย ห้ามใช้ตัวเอียง ห้ามใช้น้ำหนัก 300 หรือต่ำกว่า
- ตัวเลขทุกจุดที่เป็นคะแนน จำนวน ร้อยละ หรือวันที่ในตารางให้ใส่ class `num` (`font-variant-numeric: tabular-nums`)
- วันที่แสดงแบบไทย พ.ศ. ย่อ เช่น `27 พ.ย. 69 13:58`

## Layout

- **Shell ของระบบหลังล็อกอิน (`AppShell`):**
  - เดสก์ท็อป (`lg` ขึ้นไป) มีเมนูซ้ายติดขอบ `sticky h-dvh` กว้าง 280px ย่อเหลือ 84px ได้ พื้นขาว และมีเส้นขอบขวา `#e3eaef`
  - เมนูซ้ายเรียงจากบนลงล่างดังนี้
    - แถบโลโก้สูง 64px
    - กลุ่มเมนูที่มีหัวกลุ่ม `text-xs` สี muted
    - ส่วนท้ายมีปุ่ม “แนะนำการใช้งาน” การ์ดผู้ใช้ และปุ่มออกจากระบบสีแดง
  - มือถือมีแถบบนติดหัวจอสูง 64px (`bg-card/95 backdrop-blur-sm`) และเปิดเมนูเป็น drawer ซ้ายกว้าง 300px (`max-w-[85vw]`)
  - เนื้อหาอยู่ใน `<main id="main">` กว้างสุด 1440px padding `px-4 py-6`, `sm:px-6` และ `lg:px-8 lg:py-8`
  - มีลิงก์ “ข้ามไปยังเนื้อหาหลัก” ที่มองเห็นเมื่อ focus
- **หน้าสาธารณะ:** header ติดบนสูง 64px มีโลโก้ทางซ้าย และปุ่ม “แดชบอร์ด” (ghost) กับ “เข้าสู่ระบบ” (primary) ทางขวา เนื้อหากว้างสุด `max-w-7xl`
- **หน้าเข้าสู่ระบบ/ลงทะเบียน:** การ์ดกลางจอ `surface p-6 sm:p-8` บนพื้นหลังภาพจางที่มีชื่อระบบ
- **ลำดับในหน้า:** `PageHeader` (มี breadcrumb ได้ ชื่อหน้า คำอธิบาย `max-w-3xl` และปุ่ม actions ทางขวา ซึ่งบนมือถือจะลงมาอยู่ใต้หัว) → แบนเนอร์หรือการ์ด KPI → เนื้อหาหลักเป็นการ์ด `surface`
- **Grid:**
  - การ์ด KPI ใช้ `grid gap-4 sm:grid-cols-2 xl:grid-cols-4`
  - เนื้อหาสองคอลัมน์ใช้ `grid gap-6 xl:grid-cols-2`
  - ระยะห่างระหว่างการ์ด/ส่วน `gap-6` หรือ `mt-6` ภายในการ์ด `p-5 sm:p-6` และระหว่างฟิลด์ฟอร์ม `space-y-4`
- **Breakpoints (Tailwind):** `sm` 640, `md` 768 (ตารางเปลี่ยนเป็นการ์ดต่ำกว่านี้), `lg` 1024 (เมนูซ้ายปรากฏ), `xl` 1280

## Elevation & Depth

- มีเงาระดับเดียวคือ `--shadow-card: 0 1px 2px rgb(18 59 73 / .04), 0 4px 16px rgb(18 59 73 / .06)` ซึ่งเป็นเงาอมน้ำเงิน ใช้กับ `.surface` และแบนเนอร์
- Dialog ใช้ `ring-1 ring-foreground/10` แทนเงาหนา ส่วนแถบบนบนมือถือใช้ความโปร่ง 95% กับ blur
- **ภาพถ่าย** ใช้ได้เฉพาะ 3 แบบ
  1. ภาพพื้นหลังทั้งหน้าแบบจางมาก opacity 3–6% (`PageBackground`)
  2. แบนเนอร์ต้อนรับพื้น primary ที่วางภาพ opacity 10–18% (`WelcomeBanner`)
  3. ภาพประกอบ footer ใต้ gradient เข้ม
- ห้ามวางภาพหลังตาราง ฟอร์ม หรือข้อความยาว

## Shapes

- `--radius` = 12px เป็นฐาน
  - ปุ่ม input select และรายการเมนูใช้ `rounded-xl` (12px)
  - การ์ด `.surface` แบนเนอร์ และ empty state ใช้ `rounded-2xl` (16px)
  - badge avatar progress และตัวนับใช้ `rounded-full`
  - กล่องไอคอนของ KPI ใช้ `size-12 rounded-xl`
- เส้นขอบ 1px สี `border` เส้นประใช้กับ empty state เท่านั้น
- ไอคอนใช้ lucide เส้นบาง ขนาด 16px ในปุ่ม/ป้าย 20px ในเมนู 24px ใน KPI และ 40px ใน empty state ใส่ `aria-hidden` เสมอเมื่อมีข้อความกำกับ

## Components

ใช้คอมโพเนนต์ที่มีอยู่ก่อนสร้างใหม่เสมอ:

- **`.surface`** คือการ์ดมาตรฐาน (`rounded-2xl border bg-card shadow-card`) ทุกกล่องเนื้อหาใช้ class นี้
- **Button** (`@/components/ui/button`) สูง `h-10` ค่าเริ่มต้น, `h-9` (sm) และ `h-12` (lg สำหรับปุ่มหลักในหน้าเข้าสู่ระบบ) รูปแบบที่มี:
  - `default` พื้น primary hover เข้มขึ้น 15%
  - `secondary` เขียวทะเล
  - `outline` ขอบเทาพื้นอ่อน
  - `ghost`
  - `destructive` พื้นแดงอ่อนตัวแดง ไม่ใช่พื้นแดงทึบ
  - `link`
  - ปุ่มหลักมีทั้งไอคอนและข้อความ ปุ่มรองที่เป็นไอคอนอย่างเดียวต้องมี `aria-label` และ tooltip
  - หน้าหนึ่งมีปุ่ม primary ได้หนึ่งปุ่มต่อกลุ่มงาน
  - ขณะทำงานให้ใช้ไอคอน `Loader2 animate-spin` กับข้อความ “กำลัง…” แล้ว disable ปุ่ม
- **ฟอร์ม:** ใช้ `Field` (label สี primary, `*` สีแดงพร้อม sr-only “(จำเป็น)”, hint `text-sm` muted, error `role="alert"` สีแดง) ครอบ `Input` หรือ `NativeSelect` (สูง 40px `rounded-xl` ขอบ `input` และ focus ring เขียวทะเล 3px) ฟอร์มเพิ่ม/แก้ไขทุกฟอร์มเปิดใน **Dialog กลางจอ** ไม่ใช้ sheet หรือ drawer
- **StatusBadge / StatusFrom:** ป้ายทรงแคปซูล มีไอคอนและข้อความ ใช้แผนที่สถานะกลาง `SELF_STATUS`, `CMTE_STATUS`, `SECTION_STATUS`, `USER_STATUS`, `YEAR_STATUS`, `SEVERITY` ห้ามตั้งชื่อสถานะใหม่เอง
- **GradeBadge:** ป้ายเกรดตามตารางสีเกรด
- **KpiCard:** การ์ดที่มีกล่องไอคอน 48px ทางซ้าย (โทน brand/teal/success/warning/info) และป้ายเล็ก ตัวเลขใหญ่สี primary หน่วย และ hint ทางขวา
- **WelcomeBanner:** แบนเนอร์บนสุดของหน้าแรก พื้น primary ตัวขาว eyebrow สี `#bfe9df` และมีภาพจางด้านหลัง
- **ProgressMeter:** แถบความคืบหน้าที่มีข้อความประกอบเสมอ เช่น “3/8 ข้อ” และ `role="progressbar"` ครบทุก aria
- **SortableList / DataTable:**
  - หัวตารางพื้น `bg-muted/60` ตัว primary กดเรียงได้ทุกคอลัมน์ (`aria-sort`)
  - แถวมีเส้นคั่นบน และ hover `bg-accent/30` คอลัมน์ตัวเลขชิดขวา
  - มีแบ่งหน้า “แสดง a–b จาก n รายการ” เลือกได้ 10/20/50/100 ต่อหน้า
  - ต่ำกว่า `md` เปลี่ยนเป็นรายการการ์ดพร้อมตัวเลือก “เรียงตาม”
  - ตารางกว้างต้องอยู่ในกล่อง `overflow-x-auto` ที่มี `role="region"` และ `aria-label`
- **EmptyState:** กล่องเส้นประ `rounded-2xl` ไอคอน 40px สี muted หัวข้อสี primary คำอธิบาย และปุ่มทางไปต่อ เขียนบอกว่าทำอะไรต่อได้ ไม่ใช่แค่ “ไม่พบข้อมูล”
- **กล่องข้อความแจ้ง:** `rounded-xl border p-3 text-sm` ใช้คู่สีสถานะ เช่น `border-danger/25 bg-danger-soft text-danger` พร้อมไอคอน (`AlertCircle`, `CheckCircle2`, `Info`) และใช้ `role="alert"` หรือ `role="status"`
- **แท็บมุมมอง:** ลิงก์ตัวหนา `text-sm` มีเส้นใต้ 2px สี primary เมื่อเลือก (`aria-current="page"`) และเส้นล่างรวมสี border
- **Toast:** `sonner` ด้านบนกลาง ใช้สีตามผล ข้อความภาษาไทยสั้น ๆ
- **Footer:** พื้น `#123b49` แถบล่าง `#0c2d38` ลิงก์ `#c7e1e3` hover `#65e6d3` และลิงก์สูงอย่างน้อย 44px
- **ทัวร์แนะนำการใช้งาน:** กล่องลอยที่ไฮไลต์ element ผ่าน `data-tour="..."` แสดง “ขั้นที่ x จาก n” มีปุ่ม “ข้าม” และ “ถัดไป”

## Do's and Don'ts

**ควรทำ**
- ใช้ token และคอมโพเนนต์เดิม (`surface`, `Button`, `Field`, `StatusBadge`, `KpiCard`, `SortableList`, `EmptyState`) ก่อนเขียน class เอง
- ทดสอบทุกหน้าที่ 1440 px และ 390 px ให้ `scrollWidth` ไม่เกินความกว้างจอ ชื่อยาวให้ตัดขึ้นบรรทัดใหม่ (`min-w-0` กับ `break-words`) แทนการตัดด้วย `…` เมื่อเป็นข้อมูลสำคัญ
- คอนทราสต์ข้อความอย่างน้อย 4.5:1 และ focus มองเห็นชัด (outline 3px `#008f83` offset 2px)
- ปิดแอนิเมชันเมื่อ `prefers-reduced-motion`
- บอกสถานะที่ยังไม่ครบด้วยคำที่ตรง เช่น “ยืนยันแล้ว 3/8 ส่วน” และยังไม่แสดงร้อยละหรือเกรดจนกว่าข้อมูลครบ
- เขียนข้อความผิดพลาดว่าเกิดอะไรขึ้นและต้องทำอะไรต่อ เช่น “การยืนยันหมดเวลา กรุณาลองใหม่”

**ไม่ควรทำ**
- ไม่ใช้คำภาษาอังกฤษใน UI ไม่ใช้ emoji แทนไอคอน
- ไม่บอกสถานะด้วยสีอย่างเดียว ไม่แสดง `0` แทนค่าที่ไม่มี
- ไม่ใช้ side sheet/drawer กับฟอร์ม (drawer ใช้ได้เฉพาะเมนูนำทางบนมือถือ)
- ไม่ใช้เงาหนา ขอบมนเกิน 16px กับการ์ด หรือ gradient ฉูดฉาด
- ไม่ใช้ `uppercase`, `tracking-*` หรือฟอนต์อื่นนอกจาก Bai Jamjuree
- ไม่วางปุ่มหรือลิงก์ที่สูงน้อยกว่า 40px บนมือถือ
