import { formatThaiDate, dash } from './format.js';
import { REPORT_TYPES, REPORT_STATUSES, FILTER_LABELS } from './aed-report-filters.js';

export const REPORT_HEADERS = ['ลำดับ', 'วันที่แจ้ง', 'จุดติดตั้ง', 'อำเภอ', 'ประเภทปัญหา', 'รายละเอียด', 'ผู้แจ้ง', 'หน่วยผู้แจ้ง', 'เบอร์ผู้แจ้ง', 'สถานะ', 'หมายเหตุผู้ดูแล', 'วันที่แก้ไขเสร็จ'];
export const SUMMARY_LABELS = { status: FILTER_LABELS.status, type: FILTER_LABELS.type, district: FILTER_LABELS.district, facility: FILTER_LABELS.facility };

export function reportCells(r, i) {
  return [i + 1, formatThaiDate(r.created_at), dash(r.location_name), dash(r.district_name),
    REPORT_TYPES[r.report_type] || '—', dash(r.description), dash(r.reporter_name), dash(r.reporter_facility_name),
    dash(r.reporter_phone), REPORT_STATUSES[r.status] || '—', dash(r.admin_note), formatThaiDate(r.resolved_at)];
}

