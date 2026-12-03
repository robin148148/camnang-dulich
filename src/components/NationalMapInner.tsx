'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Layers,
  Navigation,
  ShieldAlert,
  CloudSun,
  Mountain,
  MapPin,
  Maximize2,
  Droplets,
  Wind,
  ExternalLink,
  Eye,
  Route,
} from 'lucide-react';
import type {
  FocusedWardTarget,
  MacroRegion,
  MicroWeatherItem,
  NationalDestinationPOI,
} from '@/types/destination';
import {
  CATEGORY_META,
  REGION_META,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsLocationUrl,
  cn,
  getAllPoiRoutes,
} from '@/lib/utils';

export interface NationalMapProps {
  destinations: NationalDestinationPOI[];
  weatherMap: Record<string, MicroWeatherItem>;
  wardWeatherMap?: Record<string, MicroWeatherItem>;
  selectedRegion: MacroRegion | 'ALL';
  selectedPoi: NationalDestinationPOI | null;
  focusedWardTarget?: FocusedWardTarget | null;
  onSelectPoi: (poi: NationalDestinationPOI | null) => void;
  onFocusWard?: (target: FocusedWardTarget | null) => void;
  onOpenSOS: (poi: NationalDestinationPOI) => void;
}

type MapTileMode = 'google_hybrid' | 'google_road' | 'osm_road';

function MapCameraController({
  selectedRegion,
  selectedPoi,
  focusedWardTarget,
  destinations,
  onZoomChange,
}: {
  selectedRegion: MacroRegion | 'ALL';
  selectedPoi: NationalDestinationPOI | null;
  focusedWardTarget?: FocusedWardTarget | null;
  destinations: NationalDestinationPOI[];
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    const syncZoom = () => onZoomChange(map.getZoom());
    syncZoom();
    map.on('zoomend', syncZoom);
    return () => {
      map.off('zoomend', syncZoom);
    };
  }, [map, onZoomChange]);

  useEffect(() => {
    if (focusedWardTarget) {
      map.flyTo([focusedWardTarget.lat, focusedWardTarget.lng], 13, {
        duration: 1.0,
      });
      return;
    }

    if (selectedPoi) {
      map.flyTo(
        [selectedPoi.coordinates.lat, selectedPoi.coordinates.lng],
        12,
        { duration: 1.0 }
      );
      return;
    }

    if (destinations.length === 1) {
      const only = destinations[0];
      map.flyTo([only.coordinates.lat, only.coordinates.lng], 11, {
        duration: 0.9,
      });
      return;
    }

    if (destinations.length > 1 && selectedRegion === 'ALL') {
      const bounds = L.latLngBounds(
        destinations.map((d) => [d.coordinates.lat, d.coordinates.lng])
      );
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 9 });
      return;
    }

    const meta = REGION_META[selectedRegion];
    map.flyTo(meta.center, meta.zoom, { duration: 0.9 });
  }, [map, selectedRegion, selectedPoi, focusedWardTarget, destinations]);

  return null;
}

function shortenWardLabel(ward: string): string {
  return ward
    .replace(/^Phường\s+/i, 'P.')
    .replace(/^Xã\s+/i, 'X.')
    .replace(/^Thị trấn\s+/i, 'TT.')
    .replace(/^Đặc khu\s+/i, 'ĐK.')
    .split('(')[0]
    .trim();
}

function createCategoryDivIcon(
  poi: NationalDestinationPOI,
  weather?: MicroWeatherItem,
  isSelected?: boolean,
  compact?: boolean
): L.DivIcon {
  const meta = CATEGORY_META[poi.category];

  if (compact && !isSelected) {
    const dotHtml = `<div style="width:14px;height:14px;border-radius:9999px;background:${meta.markerColor};border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.55);"></div>`;
    return L.divIcon({
      className: 'custom-national-poi-marker',
      html: dotHtml,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      popupAnchor: [0, -10],
    });
  }

  const tempText = weather ? `${Math.round(weather.temperatureC)}°` : '25°';
  const shortWard = shortenWardLabel(poi.location.ward);
  const bg = isSelected ? '#0284c7' : '#0f172a';
  const borderColor = isSelected ? '#ffffff' : '#cbd5e1';
  const tempColor = isSelected ? '#e0f2fe' : '#7dd3fc';
  const shadow = isSelected
    ? '0 4px 14px rgba(2,132,199,0.55)'
    : '0 2px 8px rgba(0,0,0,0.55)';

  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-14px);">
      <div style="background:${bg};color:#f8fafc;font-weight:700;font-size:11px;padding:2px 7px;border-radius:9999px;border:1.5px solid ${borderColor};white-space:nowrap;display:flex;align-items:center;gap:4px;box-shadow:${shadow};">
        <span style="width:7px;height:7px;border-radius:9999px;background:${meta.markerColor};display:inline-block;flex-shrink:0;"></span>
        <span>${shortWard}</span>
        <span style="color:${tempColor};font-weight:800;">${tempText}</span>
      </div>
      <div style="width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:6px solid ${borderColor};margin-top:-1px;"></div>
    </div>
  `;

  return L.divIcon({
    className: 'custom-national-poi-marker',
    html,
    iconSize: [96, 32],
    iconAnchor: [48, 28],
    popupAnchor: [0, -24],
  });
}

function createAssociatedWardDivIcon(
  wardName: string,
  tempC: number,
  isFocused: boolean
): L.DivIcon {
  const shortWard = shortenWardLabel(wardName);
  const bgCol = isFocused ? '#0284c7' : '#1e293b';
  const borderCol = isFocused ? '#facc15' : '#64748b';
  const tempColor = isFocused ? '#fef08a' : '#93c5fd';

  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-10px);">
      <div style="background:${bgCol};color:#f8fafc;font-weight:600;font-size:10px;padding:1.5px 6px;border-radius:9999px;border:1.5px solid ${borderCol};white-space:nowrap;display:flex;align-items:center;gap:4px;box-shadow:0 2px 6px rgba(0,0,0,0.45);">
        <span>${shortWard}</span>
        <span style="color:${tempColor};font-weight:700;">${Math.round(tempC)}°</span>
      </div>
    </div>
  `;

  return L.divIcon({
    className: 'custom-national-poi-marker',
    html,
    iconSize: [84, 24],
    iconAnchor: [42, 16],
    popupAnchor: [0, -16],
  });
}

export default function NationalMapInner({
  destinations,
  weatherMap,
  wardWeatherMap = {},
  selectedRegion,
  selectedPoi,
  focusedWardTarget,
  onSelectPoi,
  onFocusWard,
  onOpenSOS,
}: NationalMapProps) {
  const [tileMode, setTileMode] = useState<MapTileMode>('google_hybrid');
  const [showSatelliteWards, setShowSatelliteWards] = useState<boolean>(false);
  const [mapZoom, setMapZoom] = useState<number>(REGION_META.ALL.zoom);

  const compactPinMode = mapZoom < 9 && destinations.length > 15;

  const markerIcons = useMemo(() => {
    const record: Record<string, L.DivIcon> = {};
    for (const poi of destinations) {
      record[poi.id] = createCategoryDivIcon(
        poi,
        weatherMap[poi.id],
        selectedPoi?.id === poi.id,
        compactPinMode
      );
    }
    return record;
  }, [destinations, weatherMap, selectedPoi, compactPinMode]);

  const satelliteWardMarkers = useMemo(() => {
    const list: {
      key: string;
      poi: NationalDestinationPOI;
      ward: string;
      province: string;
      lat: number;
      lng: number;
      weather: MicroWeatherItem;
    }[] = [];

    for (const poi of destinations) {
      const parentWeather = weatherMap[poi.id];
      for (const aw of poi.location.associatedWards ?? []) {
        const wKey = `${poi.location.province}|${aw.ward}`;
        const wItem: MicroWeatherItem = wardWeatherMap[wKey] ?? {
          poiId: poi.id,
          name: `${aw.ward} (${poi.name})`,
          province: poi.location.province,
          ward: aw.ward,
          coordinates: { lat: aw.lat, lng: aw.lng },
          temperatureC: parentWeather?.temperatureC ?? 25.0,
          humidityPercent: parentWeather?.humidityPercent ?? 76,
          precipitationMm: parentWeather?.precipitationMm ?? 0,
          windSpeedKmh: parentWeather?.windSpeedKmh ?? 10.5,
          cloudCoverPercent: parentWeather?.cloudCoverPercent ?? 45,
          cloudHuntingIndex: parentWeather?.cloudHuntingIndex ?? 80,
          scenicBeautyScore: parentWeather?.scenicBeautyScore ?? 85,
          weatherConditionLabel:
            parentWeather?.weatherConditionLabel ?? 'Mây tầng xen nắng nhẹ',
          safetyAlertLevel: parentWeather?.safetyAlertLevel ?? 'normal',
          safetyAlertMessage:
            parentWeather?.safetyAlertMessage ??
            'Hạ tầng giao thông khô ráo, thuận lợi di chuyển.',
          updatedAt: parentWeather?.updatedAt ?? new Date().toISOString(),
        };

        list.push({
          key: `${poi.id}__${aw.ward}`,
          poi,
          ward: aw.ward,
          province: poi.location.province,
          lat: aw.lat,
          lng: aw.lng,
          weather: wItem,
        });
      }
    }
    return list;
  }, [destinations, weatherMap, wardWeatherMap]);

  const effectiveShowSatelliteWards =
    showSatelliteWards ||
    selectedPoi !== null ||
    focusedWardTarget !== null ||
    destinations.length <= 5;

  const totalWardPinsCount =
    destinations.length +
    (effectiveShowSatelliteWards ? satelliteWardMarkers.length : 0);

  return (
    <div className="relative w-full h-[440px] sm:h-[520px] rounded-2xl overflow-hidden border border-slate-800 shadow-lg bg-[#0b1220]">
      {/* Top Floating Map Controls */}
      <div className="absolute top-3 left-3 right-3 z-[800] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1 bg-[#0b1220]/95 border border-slate-700 rounded-xl p-1 shadow-md">
          <button
            type="button"
            onClick={() => setTileMode('google_hybrid')}
            className={cn(
              'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors min-h-[36px]',
              tileMode === 'google_hybrid'
                ? 'bg-sky-600 text-white'
                : 'text-slate-300 hover:text-white'
            )}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Vệ tinh</span>
          </button>

          <button
            type="button"
            onClick={() => setTileMode('google_road')}
            className={cn(
              'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors min-h-[36px]',
              tileMode === 'google_road'
                ? 'bg-sky-600 text-white'
                : 'text-slate-300 hover:text-white'
            )}
          >
            <span>Đường bộ</span>
          </button>

          <button
            type="button"
            onClick={() => setTileMode('osm_road')}
            className={cn(
              'px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors min-h-[36px]',
              tileMode === 'osm_road'
                ? 'bg-sky-600 text-white'
                : 'text-slate-300 hover:text-white'
            )}
          >
            <span>OSM</span>
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSatelliteWards((prev) => !prev)}
            className={cn(
              'px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors min-h-[40px]',
              effectiveShowSatelliteWards
                ? 'bg-sky-600 border-sky-500 text-white'
                : 'bg-[#0b1220]/95 border-slate-700 text-slate-200 hover:border-slate-500'
            )}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">
              {effectiveShowSatelliteWards
                ? `Đang hiện ${totalWardPinsCount} Xã/Phường`
                : `Hiện thêm Xã vệ tinh (${destinations.length} điểm chính)`}
            </span>
            <span className="sm:hidden">
              {effectiveShowSatelliteWards
                ? `${totalWardPinsCount} Xã/Phường`
                : `${destinations.length} Điểm chính`}
            </span>
          </button>

          {(selectedPoi || focusedWardTarget) && (
            <button
              type="button"
              onClick={() => {
                onSelectPoi(null);
                onFocusWard?.(null);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#0b1220]/95 hover:bg-slate-800 text-slate-100 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 shadow-md min-h-[40px]"
            >
              <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Toàn cảnh</span>
            </button>
          )}
        </div>
      </div>

      {/* Focused Ward Weather & Coordinates Floating HUD */}
      {focusedWardTarget && (
        <div className="absolute bottom-3 sm:bottom-12 right-3 left-3 sm:left-auto sm:w-[380px] z-[800] pointer-events-auto bg-[#0b1220]/95 border border-slate-700 rounded-2xl p-4 shadow-xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-sm sm:text-base font-bold text-white">
                {focusedWardTarget.ward}, {focusedWardTarget.province}
              </h4>
              <p className="text-xs text-slate-300 font-mono mt-0.5 tabular-nums">
                {focusedWardTarget.lat.toFixed(4)}°N,{' '}
                {focusedWardTarget.lng.toFixed(4)}°E
              </p>
            </div>
            <button
              type="button"
              onClick={() => onFocusWard?.(null)}
              className="text-xs font-semibold text-slate-200 hover:text-white px-2.5 py-1 rounded-lg bg-slate-800 min-h-[32px]"
            >
              Đóng
            </button>
          </div>

          {(() => {
            const wKey = `${focusedWardTarget.province}|${focusedWardTarget.ward}`;
            const w =
              wardWeatherMap[wKey] ?? weatherMap[focusedWardTarget.poi.id];
            if (!w) return null;
            return (
              <div className="grid grid-cols-3 gap-2 bg-[#111A2E] border border-slate-800 rounded-xl p-2.5 text-xs">
                <div>
                  <span className="text-slate-400 block">Nhiệt độ</span>
                  <strong className="text-white text-sm tabular-nums">
                    {w.temperatureC}°C
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Độ ẩm / Gió</span>
                  <strong className="text-slate-100 text-xs tabular-nums">
                    {w.humidityPercent}% • {w.windSpeedKmh}km/h
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Săn mây</span>
                  <strong className="text-sky-400 text-sm tabular-nums">
                    {w.cloudHuntingIndex}%
                  </strong>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 gap-2">
            <a
              href={buildGoogleMapsLocationUrl(
                focusedWardTarget.lat,
                focusedWardTarget.lng
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-700 min-h-[40px]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Xem Google Maps</span>
            </a>
            <a
              href={buildGoogleMapsDirectionsUrl(
                focusedWardTarget.lat,
                focusedWardTarget.lng
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[40px]"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Chỉ đường</span>
            </a>
          </div>
        </div>
      )}

      {/* Compact Bottom Legend Bar */}
      <div className="absolute bottom-3 left-3 z-[800] pointer-events-auto hidden sm:flex flex-wrap items-center gap-3 bg-[#0b1220]/90 border border-slate-700 px-3 py-1.5 rounded-xl text-xs text-slate-200">
        {(Object.keys(CATEGORY_META) as (keyof typeof CATEGORY_META)[]).map(
          (cat) => (
            <span key={cat} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                style={{ backgroundColor: CATEGORY_META[cat].markerColor }}
              />
              <span>{CATEGORY_META[cat].label}</span>
            </span>
          )
        )}
      </div>

      <MapContainer
        center={REGION_META.ALL.center}
        zoom={REGION_META.ALL.zoom}
        scrollWheelZoom={true}
        zoomControl={false}
        className="w-full h-full z-0"
      >
        {tileMode === 'google_hybrid' && (
          <TileLayer
            attribution='&copy; Google Maps Hybrid'
            url="https://mt1.google.com/vt/lyrs=y&hl=vi&x={x}&y={y}&z={z}"
            maxZoom={20}
          />
        )}

        {tileMode === 'google_road' && (
          <TileLayer
            attribution='&copy; Google Maps Road'
            url="https://mt1.google.com/vt/lyrs=m&hl=vi&x={x}&y={y}&z={z}"
            maxZoom={20}
          />
        )}

        {tileMode === 'osm_road' && (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        )}

        <MapCameraController
          selectedRegion={selectedRegion}
          selectedPoi={selectedPoi}
          focusedWardTarget={focusedWardTarget}
          destinations={destinations}
          onZoomChange={setMapZoom}
        />

        {/* 1. Primary Destination Ward Markers */}
        {destinations.map((poi) => {
          const w = weatherMap[poi.id];
          const routes = getAllPoiRoutes(poi);
          const gmapsDirectionsUrl = buildGoogleMapsDirectionsUrl(
            poi.coordinates.lat,
            poi.coordinates.lng
          );
          const gmapsPinUrl = buildGoogleMapsLocationUrl(
            poi.coordinates.lat,
            poi.coordinates.lng
          );

          return (
            <Marker
              key={poi.id}
              position={[poi.coordinates.lat, poi.coordinates.lng]}
              icon={markerIcons[poi.id]}
              eventHandlers={{
                click: () => {
                  onSelectPoi(poi);
                  onFocusWard?.({
                    poi,
                    ward: poi.location.ward,
                    province: poi.location.province,
                    lat: poi.coordinates.lat,
                    lng: poi.coordinates.lng,
                  });
                },
              }}
            >
              {compactPinMode && selectedPoi?.id !== poi.id && (
                <Tooltip direction="top" offset={[0, -8]}>
                  {poi.name} ({poi.location.ward})
                  {w ? ` • ${Math.round(w.temperatureC)}°C` : ''}
                </Tooltip>
              )}
              <Popup className="national-poi-popup" minWidth={260} maxWidth={300}>
                <div className="space-y-2.5 text-slate-900 p-0.5">
                  <div>
                    <p className="text-xs font-semibold text-sky-700 mb-0.5">
                      {REGION_META[poi.location.region].label} •{' '}
                      {CATEGORY_META[poi.category].label}
                    </p>
                    <h4 className="font-bold text-base text-slate-950 leading-snug">
                      {poi.name}
                    </h4>
                    <p className="text-xs font-semibold text-slate-700 flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                      <span>
                        {poi.location.ward}, {poi.location.province}
                      </span>
                    </p>
                  </div>

                  {routes.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {routes.slice(0, 4).map((r) => (
                        <span
                          key={r}
                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Route className="w-3 h-3 text-slate-600 shrink-0" />
                          <span>{r}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {w && (
                    <div className="bg-slate-100 border border-slate-200 rounded-lg p-2.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <CloudSun className="w-4 h-4 text-sky-600" />
                          <span>
                            {w.temperatureC}°C • {w.weatherConditionLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 font-bold text-sky-700">
                          <Mountain className="w-3.5 h-3.5" />
                          <span>{w.cloudHuntingIndex}%</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-600 pt-1 border-t border-slate-200">
                        <span className="inline-flex items-center gap-1">
                          <Droplets className="w-3.5 h-3.5 text-sky-600" />
                          Ẩm {w.humidityPercent}%
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Wind className="w-3.5 h-3.5 text-slate-600" />
                          {w.windSpeedKmh} km/h
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <a
                      href={gmapsPinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#ffffff' }}
                      className="popup-action-btn px-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 !text-white text-xs font-semibold flex items-center justify-center gap-1 no-underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-white shrink-0" />
                      <span className="text-white">Vị trí</span>
                    </a>

                    <a
                      href={gmapsDirectionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#ffffff' }}
                      className="popup-action-btn px-2 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 !text-white text-xs font-semibold flex items-center justify-center gap-1 no-underline"
                    >
                      <Navigation className="w-3.5 h-3.5 text-white shrink-0" />
                      <span className="text-white">Đường đi</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => onOpenSOS(poi)}
                      className="px-2 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-white shrink-0" />
                      <span className="text-white">SOS</span>
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* 2. Associated Neighboring Ward Markers */}
        {effectiveShowSatelliteWards &&
          satelliteWardMarkers.map((sat) => {
            const isFocused =
              focusedWardTarget?.ward === sat.ward &&
              focusedWardTarget?.province === sat.province;
            const icon = createAssociatedWardDivIcon(
              sat.ward,
              sat.weather.temperatureC,
              isFocused
            );
            const gmapsDirectionsUrl = buildGoogleMapsDirectionsUrl(
              sat.lat,
              sat.lng
            );
            const gmapsPinUrl = buildGoogleMapsLocationUrl(sat.lat, sat.lng);

            return (
              <Marker
                key={sat.key}
                position={[sat.lat, sat.lng]}
                icon={icon}
                eventHandlers={{
                  click: () => {
                    onFocusWard?.({
                      poi: sat.poi,
                      ward: sat.ward,
                      province: sat.province,
                      lat: sat.lat,
                      lng: sat.lng,
                    });
                  },
                }}
              >
                <Popup className="national-poi-popup" minWidth={260} maxWidth={300}>
                  <div className="space-y-2 text-slate-900 p-0.5">
                    <div>
                      <p className="text-xs font-semibold text-sky-700 mb-0.5">
                        Xã/Phường liên kết • {sat.poi.name}
                      </p>
                      <h4 className="font-bold text-base text-slate-950">
                        {sat.ward}, {sat.province}
                      </h4>
                      <p className="text-xs font-mono text-slate-600 mt-0.5">
                        {sat.lat.toFixed(4)}°N, {sat.lng.toFixed(4)}°E
                      </p>
                    </div>

                    <div className="bg-slate-100 border border-slate-200 rounded-lg p-2.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span className="flex items-center gap-1">
                          <CloudSun className="w-4 h-4 text-sky-600" />
                          {sat.weather.temperatureC}°C •{' '}
                          {sat.weather.weatherConditionLabel}
                        </span>
                        <span className="text-sky-700">
                          Săn mây: {sat.weather.cloudHuntingIndex}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-600 pt-1 border-t border-slate-200">
                        <span>Độ ẩm: {sat.weather.humidityPercent}%</span>
                        <span>Gió: {sat.weather.windSpeedKmh} km/h</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <a
                        href={gmapsPinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#ffffff' }}
                        className="popup-action-btn px-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 !text-white text-xs font-semibold flex items-center justify-center gap-1 no-underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-white shrink-0" />
                        <span className="text-white">Vị trí</span>
                      </a>

                      <a
                        href={gmapsDirectionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#ffffff' }}
                        className="popup-action-btn px-2 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 !text-white text-xs font-semibold flex items-center justify-center gap-1 no-underline"
                      >
                        <Navigation className="w-3.5 h-3.5 text-white shrink-0" />
                        <span className="text-white">Đường đi</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => onOpenSOS(sat.poi)}
                        className="px-2 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center justify-center gap-1"
                      >
                        <ShieldAlert className="w-3.5 h-3.5 text-white shrink-0" />
                        <span className="text-white">SOS</span>
                      </button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
      </MapContainer>
    </div>
  );
}
