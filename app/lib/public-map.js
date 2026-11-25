// Pure helpers for the public (citizen) map: one place shape for every kind,
// distance, filtering and sorting. No React / Leaflet imports so it can be
// unit-tested with `node --test`.

export const PLACE_KINDS = {
  aed: { label: 'AED', plural: 'จุด AED', color: '#dc2626', soft: '#fef2f2', icon: '/img/aed.png' },
  facility: { label: 'หน่วยบริการ', plural: 'หน่วยบริการ', color: '#0369a1', soft: '#f0f9ff', icon: '/img/hospital.png' },
  dental: { label: 'ทันตกรรม', plural: 'ทันตกรรม', color: '#7c3aed', soft: '#f5f3ff', icon: '/img/dental.png' },
  health: { label: 'Health Station', plural: 'Health Station', color: '#0f766e', soft: '#f0fdfa', icon: '/health.png' },
};

export const KIND_ORDER = ['aed', 'facility', 'dental', 'health'];

const num = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const truthy = (value) => value === true || Number(value) === 1;

const text = (value) => (value === null || value === undefined || value === 'None' ? '' : String(value).trim());

function place(kind, row, fields) {
  const lat = num(row.lat);
  const lon = num(row.lon);
  if (lat === null || lon === null) return null;
  return {
    key: `${kind}-${row.id}`,
    kind,
    id: row.id,
    lat,
    lon,
    district: text(row.district_name),
    ...fields,
  };
}

// Whitelist mapper: only fields that are safe and useful for citizens.
export function normalizePlaces({ aed = [], facilities = [], dental = [], healthStations = [] } = {}) {
  const out = [];

  for (const row of aed) {
    out.push(place('aed', row, {
      name: text(row.location_name) || 'จุด AED',
      tambon: text(row.tambon_name),
      available: truthy(row.is_active),
      statusLabel: truthy(row.is_active) ? 'พร้อมใช้งาน' : 'ปิดใช้งาน',
      details: [
        ['หน่วยงานดูแล', text(row.manager_typecode)],
        ['จำนวนเครื่อง', num(row.quantity_total) ? `${num(row.quantity_total)} เครื่อง` : ''],
      ],
    }));
  }

  for (const row of facilities) {
    out.push(place('facility', row, {
      name: text(row.name) || 'หน่วยบริการ',
      tambon: text(row.tambon),
      available: truthy(row.is_active),
      statusLabel: truthy(row.is_active) ? 'เปิดให้บริการ' : 'ปิดให้บริการ',
      details: [
        ['ประเภท', text(row.typecode)],
        ['ที่อยู่', text(row.address)],
      ],
    }));
  }

  for (const row of dental) {
    out.push(place('dental', row, {
      name: text(row.facility_name) || 'หน่วยทันตกรรม',
      tambon: text(row.tambon_name),
      available: truthy(row.status),
      statusLabel: truthy(row.status) ? 'เปิดบริการ' : 'ปิดบริการ',
      details: [
        ['บริการ', text(row.dental_services)],
        ['วันให้บริการ', text(row.service_days)],
        ['ทันตบุคลากรหมุนเวียน', text(row.rotating_dental_staff_schedule)],
      ],
    }));
  }

  for (const row of healthStations) {
    out.push(place('health', row, {
      name: text(row.station_name) || 'Health Station',
      tambon: text(row.tambon_name),
      available: truthy(row.is_open),
      statusLabel: truthy(row.is_open) ? 'เปิดให้บริการ' : 'ปิดชั่วคราว',
      details: [
        ['ประเภทจุด', text(row.service_unit_type) || (row.station_type === 'rphst' ? 'ใน รพ.สต.' : 'จุดชุมชน')],
        ['พื้นที่', text(row.target_area)],
        ['เวลาเปิด', text(row.open_hours)],
        ['ตาราง อสม.', text(row.aom_schedule)],
      ],
    }));
  }

  return out
    .filter(Boolean)
    .map((p) => ({ ...p, details: p.details.filter(([, v]) => v) }));
}

const toRad = (deg) => (deg * Math.PI) / 180;

export function distanceKm(a, b) {
  if (!a || !b) return null;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km) {
  if (km === null || km === undefined || !Number.isFinite(km)) return '';
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} ม.`;
  if (km < 10) return `${km.toFixed(1)} กม.`;
  return `${Math.round(km)} กม.`;
}

const squash = (value) => String(value || '').replace(/\s+/g, '').toLowerCase();
const districtKey = (value) => squash(value).replace(/^อำเภอ/, '');

export function filterPlaces(places, { category = 'all', district = '', query = '' } = {}) {
  const q = squash(query);
  const d = districtKey(district);
  return places.filter((p) => {
    if (category !== 'all' && p.kind !== category) return false;
    if (d && districtKey(p.district) !== d) return false;
    if (q) {
      const hay = squash(`${p.name} ${p.tambon} ${p.district}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function sortPlaces(places, origin) {
  const withDistance = places.map((p) => ({
    ...p,
    distanceKm: origin ? distanceKm(origin, p) : null,
  }));
  if (origin) {
    return withDistance.sort((a, b) => a.distanceKm - b.distanceKm);
  }
  return withDistance.sort((a, b) => (
    KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)
    || Number(b.available) - Number(a.available)
    || a.name.localeCompare(b.name, 'th')
  ));
}

export function directionsUrl({ lat, lon }) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
}

export function districtsOf(places) {
  return [...new Set(places.map((p) => p.district).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'th'));
}
