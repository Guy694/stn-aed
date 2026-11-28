import { redirect } from 'next/navigation';
import { requireReportAccess } from '@/app/lib/aed-report-auth';
import { loadReports, loadReportOptions } from '@/app/lib/aed-report-data';
import { describeReportFilters, parseReportFilters, summarizeReports } from '@/app/lib/aed-report-filters';
import { REPORT_HEADERS, SUMMARY_LABELS, reportCells } from '@/app/lib/aed-report-display';
import { formatThaiDate } from '@/app/lib/format';
import PrintControls from './controls';
import './print.css';

export const metadata = { title: 'รายงานปัญหาเครื่อง AED จังหวัดสตูล', robots: { index: false, follow: false } };

export default async function ReportPrintPage({ searchParams }) {
  const { response, session } = await requireReportAccess(true);
  if (response) redirect(session ? '/staff' : '/login');
  const input = await searchParams;
  const [rows, options] = await Promise.all([loadReports(input, true), loadReportOptions()]);
  const summary = summarizeReports(rows);
  const filters = describeReportFilters(parseReportFilters(input), options);
  return <main className="aed-report-print">
    <PrintControls />
    <header><h1>รายงานปัญหาเครื่อง AED จังหวัดสตูล</h1><p>ออกเมื่อ {formatThaiDate(new Date())}</p></header>
    <h2>เงื่อนไขตัวกรอง</h2>
    <dl className="aed-print-filters">{filters.map(([label, value]) => <div key={label}><dt>{label}: </dt><dd>{value}</dd></div>)}</dl>
    <h2>สรุป · {rows.length} รายงาน</h2>
    <div className="aed-print-summary">{Object.entries(summary).map(([key, entries]) => <table key={key}>
      <thead><tr><th>{SUMMARY_LABELS[key]}</th><th>จำนวน</th></tr></thead>
      <tbody>{entries.length ? entries.map(([label, n], i) => <tr key={i}><td>{label}</td><td>{n}</td></tr>) : <tr><td>—</td><td>0</td></tr>}</tbody>
    </table>)}</div>
    <h2>รายการรายงาน</h2>
    <table className="aed-print-rows">
      <thead><tr>{REPORT_HEADERS.map((header) => <th scope="col" key={header}>{header}</th>)}</tr></thead>
      <tbody>{rows.length ? rows.map((r, i) => <tr key={r.id}>{reportCells(r, i).map((value, j) => <td key={j}>{value}</td>)}</tr>)
        : <tr><td colSpan={REPORT_HEADERS.length}>ไม่พบรายงานตามตัวกรอง</td></tr>}</tbody>
    </table>
  </main>;
}
