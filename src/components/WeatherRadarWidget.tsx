'use client';

import React, { useState } from 'react';
import {
  CloudSun,
  Wind,
  Droplets,
  CloudRain,
  Mountain,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';
import type { MicroWeatherItem, NationalDestinationPOI } from '@/types/destination';
import { cn } from '@/lib/utils';

interface WeatherRadarWidgetProps {
  poi: NationalDestinationPOI;
  weather?: MicroWeatherItem;
  compact?: boolean;
}

export default function WeatherRadarWidget({
  poi,
  weather,
  compact = false,
}: WeatherRadarWidgetProps) {
  const [liveWeather, setLiveWeather] = useState<MicroWeatherItem | undefined>(
    weather
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  const activeWeather: MicroWeatherItem = liveWeather ??
    weather ?? {
      poiId: poi.id,
      name: poi.name,
      province: poi.location.province,
      ward: poi.location.ward,
      coordinates: poi.coordinates,
      temperatureC: 24.5,
      humidityPercent: 78,
      precipitationMm: 0.0,
      windSpeedKmh: 9.2,
      cloudCoverPercent: 45,
      cloudHuntingIndex: 82,
      scenicBeautyScore: 88,
      weatherConditionLabel: 'Mây tầng xen nắng nhẹ',
      safetyAlertLevel: 'normal',
      safetyAlertMessage:
        'Hạ tầng giao thông khô ráo, tầm nhìn thoáng rộng, thuận lợi di chuyển.',
      updatedAt: new Date().toISOString(),
    };

  async function handleRefreshLiveWeather() {
    setIsRefreshing(true);
    try {
      const { lat, lng } = poi.coordinates;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,cloud_cover,weather_code&timezone=Asia%2FBangkok`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Open-Meteo HTTP error');
      const data = await res.json();
      const cur = data.current || {};

      const tempC = Number(cur.temperature_2m ?? activeWeather.temperatureC);
      const humidity = Number(
        cur.relative_humidity_2m ?? activeWeather.humidityPercent
      );
      const precip = Number(
        cur.precipitation ?? activeWeather.precipitationMm
      );
      const wind = Number(cur.wind_speed_10m ?? activeWeather.windSpeedKmh);
      const cloud = Number(cur.cloud_cover ?? activeWeather.cloudCoverPercent);

      const humScore = humidity >= 75 && humidity <= 96 ? 35 : 24;
      const windScore = wind <= 12 ? 25 : wind <= 20 ? 18 : 10;
      const cloudScore = cloud >= 35 && cloud <= 85 ? 25 : 17;
      const rainPenalty = precip >= 4 ? 30 : precip > 0.3 ? 12 : 0;
      const cloudIdx = Math.max(
        15,
        Math.min(98, humScore + windScore + cloudScore + 13 - rainPenalty)
      );

      setLiveWeather({
        ...activeWeather,
        temperatureC: Number(tempC.toFixed(1)),
        humidityPercent: Math.round(humidity),
        precipitationMm: Number(precip.toFixed(1)),
        windSpeedKmh: Number(wind.toFixed(1)),
        cloudCoverPercent: Math.round(cloud),
        cloudHuntingIndex: cloudIdx,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // Keep snapshot data on offline error
    } finally {
      setIsRefreshing(false);
    }
  }

  const alertStyles = {
    normal: {
      bg: 'bg-emerald-950/50 border-emerald-500/35 text-emerald-100',
      labelColor: 'text-emerald-300',
      title: 'An toàn giao thông & Đèo dốc: TỐT',
    },
    caution: {
      bg: 'bg-amber-950/50 border-amber-500/40 text-amber-100',
      labelColor: 'text-amber-300',
      title: 'Cảnh báo Sương mù / Đường ẩm trơn',
    },
    warning: {
      bg: 'bg-red-950/60 border-red-500/50 text-red-100',
      labelColor: 'text-red-300',
      title: 'Cảnh báo Nguy hiểm Đèo dốc / Mưa lớn',
    },
  }[activeWeather.safetyAlertLevel];

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm bg-[#0E1626] border border-slate-700/80 px-3 py-1.5 rounded-xl shrink-0">
        <span className="inline-flex items-center gap-1.5 text-slate-50 font-semibold tabular-nums">
          <CloudSun className="w-4 h-4 text-sky-400 shrink-0" />
          <span>{activeWeather.temperatureC}°C</span>
        </span>
        <span className="text-slate-600">•</span>
        <span className="inline-flex items-center gap-1 text-slate-300 font-medium tabular-nums">
          <Mountain className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>Săn mây {activeWeather.cloudHuntingIndex}%</span>
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header: Location & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <p className="text-sm font-bold text-white flex items-center gap-2">
            <CloudSun className="w-4 h-4 text-sky-400 shrink-0" />
            <span>
              Thời tiết tại {poi.location.ward} — {activeWeather.weatherConditionLabel}
            </span>
          </p>
          <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
            Tọa độ: {poi.coordinates.lat.toFixed(4)}°N, {poi.coordinates.lng.toFixed(4)}°E
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefreshLiveWeather}
          disabled={isRefreshing}
          title="Đồng bộ tức thời từ Open-Meteo API"
          className="px-3 py-1.5 rounded-xl bg-[#0E1626] hover:bg-slate-800 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 border border-slate-700 transition-colors min-h-[38px]"
        >
          <RefreshCw
            className={cn('w-3.5 h-3.5 text-sky-400', isRefreshing && 'animate-spin')}
          />
          <span>Làm mới</span>
        </button>
      </div>

      {/* 4 Core Metrics Grid (Flat, uniform color hierarchy) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0E1626] rounded-xl p-3 border border-slate-800">
        <div>
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <CloudSun className="w-3.5 h-3.5 text-sky-400" />
            Nhiệt độ
          </span>
          <p className="text-xl font-bold text-white mt-0.5 tabular-nums">
            {activeWeather.temperatureC}°C
          </p>
        </div>

        <div>
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5 text-sky-400" />
            Độ ẩm
          </span>
          <p className="text-xl font-bold text-white mt-0.5 tabular-nums">
            {activeWeather.humidityPercent}%
          </p>
        </div>

        <div>
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Wind className="w-3.5 h-3.5 text-sky-400" />
            Gió
          </span>
          <p className="text-xl font-bold text-white mt-0.5 tabular-nums">
            {activeWeather.windSpeedKmh}{' '}
            <span className="text-xs font-normal text-slate-400">km/h</span>
          </p>
        </div>

        <div>
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <CloudRain className="w-3.5 h-3.5 text-sky-400" />
            Mưa / Mây
          </span>
          <p className="text-base font-bold text-white mt-1 tabular-nums">
            {activeWeather.precipitationMm}mm • {activeWeather.cloudCoverPercent}%
          </p>
        </div>
      </div>

      {/* Cloud Hunting Index & Scenic Score Bars */}
      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
            <span className="font-medium text-slate-200">
              Chỉ số Săn mây & Biển sương
            </span>
            <span className="font-bold text-sky-400 tabular-nums">
              {activeWeather.cloudHuntingIndex}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-500 rounded-full transition-all duration-300"
              style={{ width: `${activeWeather.cloudHuntingIndex}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
            <span className="font-medium text-slate-200">
              Độ thuận lợi Trải nghiệm Ngoài trời
            </span>
            <span className="font-bold text-sky-400 tabular-nums">
              {activeWeather.scenicBeautyScore}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-500 rounded-full transition-all duration-300"
              style={{ width: `${activeWeather.scenicBeautyScore}%` }}
            />
          </div>
        </div>
      </div>

      {/* Multi-Model Consensus Strip (ECMWF / GFS / ICON) */}
      {(activeWeather.modelAgreement || activeWeather.rainConsensus) && (
        <div className="rounded-xl bg-[#0E1626] border border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-300">
            <strong className="text-sky-400">Đối chiếu 3 mô hình:</strong>{' '}
            {activeWeather.rainConsensus ?? 'Open-Meteo'}
            {activeWeather.windGustKmh ? ` • Gió giật ${activeWeather.windGustKmh} km/h` : ''}
          </span>
          {activeWeather.modelAgreement && (
            <span
              className={cn(
                'px-2 py-0.5 rounded-full font-semibold',
                activeWeather.modelAgreement === 'Tốt'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : activeWeather.modelAgreement === 'Trung bình'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-red-500/20 text-red-300'
              )}
            >
              Đồng thuận: {activeWeather.modelAgreement}
            </span>
          )}
        </div>
      )}

      {/* Safety Alert Box */}
      <div
        className={cn(
          'rounded-xl border p-3.5 flex items-start gap-2.5 text-xs sm:text-sm',
          alertStyles.bg
        )}
      >
        <ShieldAlert className={cn('w-4 h-4 shrink-0 mt-0.5', alertStyles.labelColor)} />
        <div className="space-y-1">
          <p className={cn('font-bold', alertStyles.labelColor)}>
            {alertStyles.title}
          </p>
          <p className="leading-relaxed">{activeWeather.safetyAlertMessage}</p>
        </div>
      </div>
    </div>
  );
}
