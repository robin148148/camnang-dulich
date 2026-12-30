'use client';

import React, { useState } from 'react';
import {
  Compass,
  CloudSun,
  Utensils,
  ShieldAlert,
  PhoneCall,
  MapPin,
  Bookmark,
  Navigation,
  Car,
  Home,
  Calendar,
  Zap,
  Route,
  ExternalLink,
} from 'lucide-react';
import type {
  FocusedWardTarget,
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
import WeatherRadarWidget from './WeatherRadarWidget';

interface DestinationCardProps {
  poi: NationalDestinationPOI;
  weather?: MicroWeatherItem;
  wardWeatherMap?: Record<string, MicroWeatherItem>;
  isSelected?: boolean;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onFocusOnMap: (poi: NationalDestinationPOI) => void;
  onFocusWardOnMap?: (target: FocusedWardTarget) => void;
  onOpenSOS: (poi: NationalDestinationPOI) => void;
  onSelectRouteFilter?: (route: string) => void;
}

type CardTab = 'routes' | 'dining' | 'lodging' | 'weather';

const LODGING_TYPE_LABEL: Record<string, string> = {
  homestay: 'Homestay',
  resort: 'Resort',
  hotel: 'Khách sạn',
  motel: 'Nhà nghỉ',
};

export default function DestinationCard({
  poi,
  weather,
  wardWeatherMap = {},
  isSelected = false,
  isBookmarked,
  onToggleBookmark,
  onFocusOnMap,
  onFocusWardOnMap,
  onOpenSOS,
  onSelectRouteFilter,
}: DestinationCardProps) {
  const [activeTab, setActiveTab] = useState<CardTab>('routes');

  const catMeta = CATEGORY_META[poi.category];
  const regMeta = REGION_META[poi.location.region];
  const allRoutes = getAllPoiRoutes(poi);

  const googleMapsUrl = buildGoogleMapsDirectionsUrl(
    poi.coordinates.lat,
    poi.coordinates.lng
  );

  return (
    <article
      id={`poi-card-${poi.id}`}
      className={cn(
        'rounded-2xl bg-[#111A2E] border transition-colors flex flex-col justify-between overflow-hidden',
        isSelected
          ? 'border-sky-400 ring-1 ring-sky-400/60'
          : 'border-slate-800 hover:border-slate-700'
      )}
    >
      {/* Top Card Header (Clean, high contrast, minimal visual noise) */}
      <div className="p-4 sm:p-5 space-y-3 border-b border-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-slate-400">
              {regMeta.label} • {catMeta.label}
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight leading-snug">
              {poi.name}
            </h3>
            <p className="text-xs sm:text-sm font-medium text-slate-200 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                {poi.location.ward}, {poi.location.province}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(poi.id)}
            title={isBookmarked ? 'Bỏ lưu điểm đến' : 'Lưu vào danh sách yêu thích'}
            aria-label={isBookmarked ? 'Bỏ lưu điểm đến' : 'Lưu điểm đến'}
            className={cn(
              'p-2.5 rounded-xl border transition-colors shrink-0 min-w-[42px] min-h-[42px] flex items-center justify-center',
              isBookmarked
                ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                : 'bg-[#0E1626] border-slate-700 text-slate-300 hover:text-white'
            )}
          >
            <Bookmark
              className={cn(
                'w-4 h-4',
                isBookmarked && 'fill-amber-400 text-amber-400'
              )}
            />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <WeatherRadarWidget poi={poi} weather={weather} compact />
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">
          {poi.description}
        </p>
      </div>

      {/* 4 Unified Navigation Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-800 bg-[#0E1626] text-xs sm:text-sm font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('routes')}
          className={cn(
            'py-2.5 px-2 flex flex-col sm:flex-row items-center justify-center gap-1 border-b-2 transition-colors min-h-[44px]',
            activeTab === 'routes'
              ? 'border-sky-400 text-sky-300 bg-sky-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-100'
          )}
        >
          <Compass className="w-4 h-4 shrink-0" />
          <span className="truncate">Tuyến đường</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('dining')}
          className={cn(
            'py-2.5 px-2 flex flex-col sm:flex-row items-center justify-center gap-1 border-b-2 transition-colors min-h-[44px]',
            activeTab === 'dining'
              ? 'border-sky-400 text-sky-300 bg-sky-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-100'
          )}
        >
          <Utensils className="w-4 h-4 shrink-0" />
          <span className="truncate">Ẩm thực ({poi.diningSpots.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('lodging')}
          className={cn(
            'py-2.5 px-2 flex flex-col sm:flex-row items-center justify-center gap-1 border-b-2 transition-colors min-h-[44px]',
            activeTab === 'lodging'
              ? 'border-sky-400 text-sky-300 bg-sky-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-100'
          )}
        >
          <Home className="w-4 h-4 shrink-0" />
          <span className="truncate">Lưu trú ({poi.lodgingOptions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('weather')}
          className={cn(
            'py-2.5 px-2 flex flex-col sm:flex-row items-center justify-center gap-1 border-b-2 transition-colors min-h-[44px]',
            activeTab === 'weather'
              ? 'border-sky-400 text-sky-300 bg-sky-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-100'
          )}
        >
          <CloudSun className="w-4 h-4 shrink-0" />
          <span className="truncate">Thời tiết</span>
        </button>
      </div>

      {/* Tab Content Body (Flat layout with dividers, no nested borders) */}
      <div className="p-4 sm:p-5 flex-1 space-y-4">
        {activeTab === 'routes' && (
          <div className="space-y-4">
            {/* Connected Routes */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Route className="w-4 h-4 text-sky-400" />
                Tuyến đường kết nối tới {poi.location.ward}
              </h4>
              <div className="flex flex-wrap gap-2">
                {allRoutes.map((routeName) => (
                  <button
                    key={routeName}
                    type="button"
                    onClick={() => onSelectRouteFilter?.(routeName)}
                    className="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-[#0E1626] hover:border-sky-400 text-slate-100 border border-slate-700 transition-colors min-h-[36px]"
                  >
                    {routeName}
                  </button>
                ))}
              </div>
            </div>

            {/* Associated Neighboring Wards (Flat divide-y list) */}
            {(poi.location.associatedWards ?? []).length > 0 && (
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-400" />
                  Xã / Phường lân cận trong cụm ({poi.location.province})
                </h4>
                <div className="divide-y divide-slate-800">
                  {(poi.location.associatedWards ?? []).map((aw) => {
                    const wKey = `${poi.location.province}|${aw.ward}`;
                    const awWeather = wardWeatherMap[wKey] ?? weather;
                    return (
                      <div
                        key={aw.ward}
                        className="py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            {aw.ward}
                          </p>
                          <p className="text-xs text-slate-400 tabular-nums">
                            {awWeather
                              ? `${awWeather.temperatureC}°C • Ẩm ${awWeather.humidityPercent}% • Mây ${awWeather.cloudHuntingIndex}%`
                              : `${aw.lat.toFixed(4)}°N, ${aw.lng.toFixed(4)}°E`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onFocusWardOnMap?.({
                                poi,
                                ward: aw.ward,
                                province: poi.location.province,
                                lat: aw.lat,
                                lng: aw.lng,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[#0E1626] hover:bg-slate-800 text-sky-300 border border-slate-700 text-xs font-semibold min-h-[34px]"
                          >
                            Xem bản đồ
                          </button>
                          <a
                            href={buildGoogleMapsLocationUrl(aw.lat, aw.lng)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Mở ${aw.ward} trên Google Maps`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0E1626] hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1 min-h-[34px]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Maps</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Best Season & EV Charging */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-800 text-xs sm:text-sm">
              <div className="space-y-1">
                <p className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Mùa đẹp nhất</span>
                </p>
                <p className="text-slate-300 leading-relaxed">{poi.bestSeason}</p>
              </div>

              {poi.emergencyLocalServices.evChargingStationNearby && (
                <div className="space-y-1">
                  <p className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Trụ sạc xe điện (EV)</span>
                  </p>
                  <p className="text-slate-300 leading-relaxed">
                    {poi.emergencyLocalServices.evChargingStationNearby}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'dining' && (
          <div className="divide-y divide-slate-800 max-h-[360px] overflow-y-auto pr-1">
            {poi.diningSpots.map((spot) => {
              const hasPhone = /\d{7,}/.test(spot.phone);
              const mapsSearch = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${spot.name} ${poi.location.province}`)}`;
              return (
              <div key={spot.name} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm sm:text-base font-bold text-white">
                      {spot.name}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                      Đặc sản: {spot.specialty}
                    </p>
                  </div>

                  {hasPhone ? (
                    <a
                      href={`tel:${spot.phone}`}
                      className="px-3 py-1.5 rounded-xl bg-[#0E1626] hover:bg-slate-800 text-slate-100 border border-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 min-h-[38px]"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-sky-400" />
                      <span className="tabular-nums">{spot.phone}</span>
                    </a>
                  ) : (
                    <a
                      href={mapsSearch}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-[#0E1626] hover:bg-slate-800 text-sky-300 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1 shrink-0 min-h-[36px]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Xem Maps</span>
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    {spot.addressNote}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                    <Car className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    {spot.parkingCapacity}
                  </span>
                </div>
              </div>
              );
            })}
          </div>
        )}

        {activeTab === 'lodging' && (
          <div className="divide-y divide-slate-800 max-h-[360px] overflow-y-auto pr-1">
            {poi.lodgingOptions.map((lodge) => {
              const hasPhone = /\d{7,}/.test(lodge.directContact);
              const mapsSearch = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lodge.name} ${poi.location.province}`)}`;
              return (
              <div
                key={lodge.name}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-semibold text-sky-400">
                    {LODGING_TYPE_LABEL[lodge.type] ?? lodge.type}
                  </p>
                  <h4 className="text-sm sm:text-base font-bold text-white">
                    {lodge.name}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300">
                    Giá tham khảo: {lodge.priceRange}
                  </p>
                </div>

                {hasPhone ? (
                  <a
                    href={`tel:${lodge.directContact}`}
                    className="px-3.5 py-2 rounded-xl bg-[#0E1626] hover:bg-slate-800 text-slate-100 border border-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 min-h-[40px]"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-sky-400" />
                    <span className="tabular-nums">{lodge.directContact}</span>
                  </a>
                ) : (
                  <a
                    href={mapsSearch}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-[#0E1626] hover:bg-slate-800 text-sky-300 border border-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1 shrink-0 min-h-[38px]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Xem trên Maps</span>
                  </a>
                )}
              </div>
              );
            })}
          </div>
        )}

        {activeTab === 'weather' && (
          <WeatherRadarWidget poi={poi} weather={weather} />
        )}
      </div>

      {/* Bottom Action Footer: 3 Clear Actions */}
      <div className="px-4 py-3 bg-[#0E1626] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onFocusOnMap(poi)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 border border-slate-700 transition-colors min-h-[42px]"
          >
            <MapPin className="w-4 h-4 text-sky-400" />
            <span>Định vị bản đồ</span>
          </button>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors min-h-[42px]"
          >
            <Navigation className="w-4 h-4" />
            <span>Chỉ đường</span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => onOpenSOS(poi)}
          className="px-3.5 py-2 rounded-xl bg-red-600/15 hover:bg-red-600 text-red-200 hover:text-white border border-red-500/40 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors min-h-[42px]"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Cứu hộ SOS</span>
        </button>
      </div>
    </article>
  );
}
