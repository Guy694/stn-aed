import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import * as exports from '../app/lib/aed-report-xlsx.js';

const now = new Date('2026-11-27T18:00:00Z');
const options = { facilities: [{ id: 5, name: 'หน่วยทดสอบ' }] };

async function read(rows) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await exports.createReportWorkbook(rows, { facility: 5 }, options, now));
  return workbook;
}

test('Excel roundtrip preserves Thai text, optional values and literal cell text', async () => {
  const book = await read([{ location_name: 'จุดทดสอบ', status: 'pending', report_type: 'other', description: '=1+2', reporter_facility_id: 5, reporter_facility_name: 'หน่วยทดสอบ' }]);
  assert.deepEqual(book.worksheets.map((sheet) => sheet.name), ['รายการ', 'สรุป']);
  const list = book.getWorksheet('รายการ');
  assert.equal(list.views[0].ySplit, 1);
  assert.equal(list.getCell('C2').value, 'จุดทดสอบ');
  assert.equal(list.getCell('F2').value, '=1+2');
  assert.equal(list.getCell('I2').value, '—');
  const summary = book.getWorksheet('สรุป').getSheetValues().slice(1).map((v) => v.slice(1));
  assert.ok(summary.some((row) => row[0] === 'สถานะ' && row[1] === 'รอรับเรื่อง' && row[2] === 1));
  assert.ok(summary.some((row) => row[0] === 'หน่วยบริการผู้แจ้ง' && row[1] === 'หน่วยทดสอบ' && row[2] === 1));
  assert.equal(exports.reportWorkbookFilename(now), 'รายงานปัญหา-AED-20261128.xlsx');
});

test('empty Excel retains headers and a zero total', async () => {
  const book = await read([]);
  assert.equal(book.getWorksheet('รายการ').rowCount, 1);
  assert.equal(book.getWorksheet('สรุป').getCell('C2').value, 0);
});
