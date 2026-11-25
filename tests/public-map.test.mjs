import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizePlaces,
  distanceKm,
  formatDistance,
  filterPlaces,
  sortPlaces,
  directionsUrl,
} from '../app/lib/public-map.js';

const raw = {
  aed: [
    { id: 1, location_name: 'ห้อง ER รพ.ควนกาหลง', district_name: 'ควนกาหลง', tambon_name: 'ควนกาหลง', is_active: '1', lat: '6.86', lon: '99.97', manager_phone: '083-0000000', manager_name: 'นาย ก' },
    { id: 2, location_name: 'ไม่มีพิกัด', district_name: 'ละงู', is_active: 1, lat: null, lon: null },
  ],
  facilities: [{ id: 1, name: 'รพ.สตูล', typecode: 'รพ.ทั่วไป', district_name: 'เมืองสตูล', tambon: '', lat: '6.619', lon: '100.07', is_active: 1 }],
  dental: [{ id: 1, facility_name: 'บ้านปาเต๊ะ', district_name: 'เมืองสตูล', tambon_name: null, status: 0, lat: 6.73, lon: 99.98, service_days: 'ทุกวันจันทร์' }],
  healthStations: [{ id: 1, station_name: 'รพ.สต.คลองขุด', district_name: 'เมืองสตูล', tambon_name: 'คลองขุด', is_open: '1', lat: '6.67', lon: '100.11' }],
};

test('normalizePlaces gives one shape per kind, drops rows without coords, keys unique across kinds', () => {
  const places = normalizePlaces(raw);
  assert.equal(places.length, 4);
  const keys = places.map((p) => p.key);
  assert.equal(new Set(keys).size, 4);
  const aed = places.find((p) => p.kind === 'aed');
  assert.equal(aed.name, 'ห้อง ER รพ.ควนกาหลง');
  assert.equal(aed.lat, 6.86);
  assert.equal(aed.available, true);
  const dental = places.find((p) => p.kind === 'dental');
  assert.equal(dental.available, false);
  assert.equal(dental.tambon, '');
});

test('normalizePlaces never exposes AED manager personal data', () => {
  const aed = normalizePlaces(raw).find((p) => p.kind === 'aed');
  const text = JSON.stringify(aed);
  assert.ok(!text.includes('083-0000000'));
  assert.ok(!text.includes('นาย ก'));
});

test('distanceKm is roughly right (Satun town to Khuan Kalong ~ 30km)', () => {
  const d = distanceKm({ lat: 6.619, lon: 100.07 }, { lat: 6.865, lon: 99.974 });
  assert.ok(d > 25 && d < 35, `got ${d}`);
});

test('formatDistance uses metres under 1 km', () => {
  assert.equal(formatDistance(0.35), '350 ม.');
  assert.equal(formatDistance(1.234), '1.2 กม.');
  assert.equal(formatDistance(12.6), '13 กม.');
  assert.equal(formatDistance(null), '');
});

test('filterPlaces by category, district and free text (name/tambon/district)', () => {
  const places = normalizePlaces(raw);
  assert.equal(filterPlaces(places, { category: 'aed' }).length, 1);
  assert.equal(filterPlaces(places, { category: 'all', district: 'เมืองสตูล' }).length, 3);
  assert.equal(filterPlaces(places, { query: 'คลองขุด' }).length, 1);
  assert.equal(filterPlaces(places, { query: '  ควนกาหลง ' }).length, 1);
  assert.equal(filterPlaces(places, { district: 'อำเภอเมืองสตูล' }).length, 3);
});

test('sortPlaces by distance when origin given, adds distanceKm', () => {
  const places = normalizePlaces(raw);
  const sorted = sortPlaces(places, { lat: 6.62, lon: 100.07 });
  assert.equal(sorted[0].name, 'รพ.สตูล');
  assert.ok(typeof sorted[0].distanceKm === 'number');
  assert.equal(sorted.at(-1).kind, 'aed');
});

test('sortPlaces without origin: AED first, then available before unavailable, then name', () => {
  const sorted = sortPlaces(normalizePlaces(raw), null);
  assert.equal(sorted[0].kind, 'aed');
  assert.equal(sorted[0].distanceKm, null);
});

test('directionsUrl points Google Maps at the coordinates', () => {
  assert.equal(
    directionsUrl({ lat: 6.5, lon: 100.1 }),
    'https://www.google.com/maps/dir/?api=1&destination=6.5,100.1',
  );
});
