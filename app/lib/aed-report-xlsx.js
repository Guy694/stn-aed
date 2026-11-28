import ExcelJS from 'exceljs';
import { formatThaiDate } from './format.js';
import { summarizeReports, describeReportFilters } from './aed-report-filters.js';

import { REPORT_HEADERS, SUMMARY_LABELS, reportCells } from './aed-report-display.js';

export function reportWorkbookFilename(date) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `รายงานปัญหา-AED-${year}${month}${day}.xlsx`;
}

export async function createReportWorkbook(rows, filters, options, exportedAt) {
  const book = new ExcelJS.Workbook();
  const addSheet = (name, headers, widths) => {
    const sheet = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    sheet.columns = widths.map((width) => ({ width, style: { font: { name: 'Tahoma', size: 10 }, alignment: { vertical: 'top', wrapText: true } } }));
    sheet.addRow(headers).font = { name: 'Tahoma', size: 10, bold: true };
    return sheet;
  };
  const list = addSheet('รายการ', REPORT_HEADERS, [8, 19, 38, 18, 27, 55, 28, 38, 20, 23, 45, 20]);
  rows.forEach((r, i) => list.addRow(reportCells(r, i)));
  const summary = addSheet('สรุป', ['กลุ่ม', 'รายการ', 'จำนวน / ค่า'], [29, 50, 38]);
  summary.addRow(['รวม', 'รายงานทั้งหมด', rows.length]);
  for (const [key, entries] of Object.entries(summarizeReports(rows))) {
    for (const [label, count] of entries) summary.addRow([SUMMARY_LABELS[key], label, count]);
  }
  for (const [label, value] of describeReportFilters(filters, options)) summary.addRow(['ตัวกรอง', label, value]);
  summary.addRow(['วันเวลาที่ส่งออก', '—', formatThaiDate(exportedAt)]);
  return book.xlsx.writeBuffer();
}
