'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

import {
  GeoLayer,
  InjectUserLocStyle,
  TileLayerSwitcher,
  USER_LOCATION_ICON,
  fetchBoundaryGeoJson,
} from '@/app/components/MapView';
import { publicPath } from '@/app/lib/client-api';
import { PLACE_KINDS } from '@/app/lib/public-map';

const SATUN_CENTER = [6.75, 99.95];

const iconCache = new Map();
function placeIcon(kind, available, selected, compact) {
  const cacheKey = `${kind}-${available}-${selected}-${compact}`;
  if (iconCache.has(cacheKey)) return iconCache.get(cacheKey);
  const meta = PLACE_KINDS[kind];
  if (compact && !selected) {
    // Province-level zoom: small coloured dots keep the map readable.
    const s = kind === 'aed' ? 14 : 12;
    const dot = L.divIcon({
      className: '',
      html: `<div style="width:${s}px;height:${s}px;border-radius:50%;background:${available ? meta.color : '#94a3b8'};box-shadow:0 0 0 2px #fff,0 1px 4px rgba(15,23,42,.35)"></div>`,
      iconSize: [s, s],
      iconAnchor: [s / 2, s / 2],
    });
    iconCache.set(cacheKey, dot);
    return dot;
  }
  const size = selected ? 48 : 34;
  const ring = selected
    ? `box-shadow:0 0 0 4px #fff,0 0 0 7px ${meta.color},0 8px 18px rgba(15,23,42,.35);`
    : 'box-shadow:0 0 0 2px #fff,0 3px 8px rgba(15,23,42,.28);';
  const icon = L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:#fff;${ring}display:flex;align-items:center;justify-content:center;transition:transform .15s ease;${available ? '' : 'filter:grayscale(1);opacity:.7;'}">
      <img src="${publicPath(meta.icon)}" alt="" style="width:${Math.round(size * 0.82)}px;height:${Math.round(size * 0.82)}px;object-fit:contain;display:block" />
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
  iconCache.set(cacheKey, icon);
  return icon;
}

function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    const zoom = Math.max(map.getZoom(), target.zoom || 15);
    const point = map.project([target.lat, target.lon], zoom);
    // Shift the target up so it is not hidden under the mobile bottom sheet.
    const shifted = map.unproject(point.add([0, (target.padY || 0) / 2]), zoom);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) map.setView(shifted, zoom);
    else map.flyTo(shifted, zoom, { duration: 0.9 });
  }, [target, map]);
  return null;
}

// Fit the whole province once, as soon as the first data arrives.
function FitOnce({ places, insets }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current || places.length === 0) return;
    done.current = true;
    const bounds = L.latLngBounds(places.map((p) => [p.lat, p.lon]));
    map.fitBounds(bounds, {
      paddingTopLeft: [24, insets?.top ?? 24],
      paddingBottomRight: [insets?.right ?? 24, insets?.bottom ?? 24],
      animate: false,
    });
  }, [places, map, insets]);
  return null;
}

function ZoomWatcher({ onZoom }) {
  const map = useMapEvents({ zoomend: () => onZoom(map.getZoom()) });
  return null;
}

function MapReady({ onReady }) {
  const map = useMap();
  useEffect(() => {
    onReady?.(map);
  }, [map, onReady]);
  return null;
}

function useBoundary(enabled, path) {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!enabled || data) return;
    let cancelled = false;
    fetchBoundaryGeoJson(path, path)
      .then((d) => { if (!cancelled) setData(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [enabled, data, path]);
  return enabled ? data : null;
}

export default function PublicMapCanvas({
  places,
  selectedKey,
  onSelect,
  userLocation,
  flyTarget,
  fitInsets,
  tileKey = 'street',
  showDistricts = true,
  showTambons = false,
  onReady,
}) {
  const districts = useBoundary(showDistricts, '/api/geo/districts');
  const tambons = useBoundary(showTambons, '/api/geo/tambons');
  const [zoom, setZoom] = useState(10);
  const compact = zoom < 13;

  const markers = useMemo(() => places.map((p) => (
    <Marker
      key={p.key}
      position={[p.lat, p.lon]}
      icon={placeIcon(p.kind, p.available, p.key === selectedKey, compact)}
      zIndexOffset={p.key === selectedKey ? 900 : p.kind === 'aed' ? 200 : 0}
      title={p.name}
      alt={`${PLACE_KINDS[p.kind].label}: ${p.name}`}
      keyboard
      eventHandlers={{ click: () => onSelect?.(p) }}
    />
  )), [places, selectedKey, onSelect, compact]);

  return (
    <MapContainer
      center={SATUN_CENTER}
      zoom={10}
      className="h-full w-full"
      zoomControl={false}
      attributionControl
    >
      <TileLayerSwitcher tileKey={tileKey} />
      <InjectUserLocStyle />
      <MapReady onReady={onReady} />
      <ZoomWatcher onZoom={setZoom} />
      <FitOnce places={places} insets={fitInsets} />
      {districts && <GeoLayer data={districts} color="#0284c7" opacity={0.05} />}
      {tambons && <GeoLayer data={tambons} color="#0f766e" opacity={0.03} />}
      {markers}
      {userLocation && (
        <Marker position={[userLocation.lat, userLocation.lon]} icon={USER_LOCATION_ICON} zIndexOffset={1000} interactive={false} />
      )}
      <FlyTo target={flyTarget} />
    </MapContainer>
  );
}
