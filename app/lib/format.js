// Display helpers shared by the staff UI. Missing values render as "—",
// dates as Thai Buddhist-era short dates in Asia/Bangkok (e.g. "27 พ.ย. 69 13:58").

export const DASH = '—';

const dateFormatter = new Intl.DateTimeFormat('th-TH', {
  timeZone: 'Asia/Bangkok',
  day: 'numeric',
  month: 'short',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const numberFormatter = new Intl.NumberFormat('th-TH');

function toDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatThaiDate(value, { time = true } = {}) {
  const date = toDate(value);
  if (!date) return DASH;
  // Assemble from parts so the output is identical across Node and browsers.
  const parts = Object.fromEntries(
    dateFormatter.formatToParts(date).map((p) => [p.type, p.value]),
  );
  const day = `${parts.day} ${parts.month} ${parts.year}`;
  return time ? `${day} ${parts.hour}:${parts.minute}` : day;
}

export function dash(value) {
  return value === null || value === undefined || value === '' ? DASH : value;
}

export function formatNumber(n) {
  if (n === null || n === undefined || n === '') return DASH;
  const num = Number(n);
  return Number.isFinite(num) ? numberFormatter.format(num) : DASH;
}
