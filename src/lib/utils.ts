import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type {
  DestinationCategory,
  MacroRegion,
  NationalDestinationPOI,
} from '@/types/destination';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Strip Vietnamese diacritics for instant accent-insensitive search
 */
export function normalizeVietnamese(input: string): string {
  if (!input) return '';
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export const REGION_META: Record<
  MacroRegion | 'ALL',
  { label: string; shortLabel: string; center: [number, number]; zoom: number }
> = {
  ALL: {
    label: 'Tất cả vùng miền',
    shortLabel: 'Tất cả',
    center: [16.05, 106.8],
    zoom: 6,
  },
  Bac: {
    label: 'Miền Bắc',
    shortLabel: 'Miền Bắc',
    center: [21.35, 105.3],
    zoom: 7,
  },
  Trung: {
    label: 'Miền Trung',
    shortLabel: 'Miền Trung',
    center: [15.85, 108.1],
    zoom: 7,
  },
  TayNguyen: {
    label: 'Tây Nguyên',
    shortLabel: 'Tây Nguyên',
    center: [13.45, 108.15],
    zoom: 7,
  },
  Nam: {
    label: 'Miền Nam',
    shortLabel: 'Miền Nam',
    center: [10.35, 105.65],
    zoom: 7,
  },
};

export const CATEGORY_META: Record<
  DestinationCategory,
  {
    label: string;
    badgeBg: string;
    badgeText: string;
    markerColor: string;
    accentBorder: string;
  }
> = {
  nature: {
    label: 'Sinh thái & Tự nhiên',
    badgeBg: 'bg-slate-800/90 border-slate-700',
    badgeText: 'text-slate-200',
    markerColor: '#34d399',
    accentBorder: 'border-slate-700',
  },
  mountain_trekking: {
    label: 'Núi cao & Săn mây',
    badgeBg: 'bg-slate-800/90 border-slate-700',
    badgeText: 'text-slate-200',
    markerColor: '#38bdf8',
    accentBorder: 'border-slate-700',
  },
  beach_island: {
    label: 'Biển đảo & Vịnh',
    badgeBg: 'bg-slate-800/90 border-slate-700',
    badgeText: 'text-slate-200',
    markerColor: '#22d3ee',
    accentBorder: 'border-slate-700',
  },
  cultural_heritage: {
    label: 'Di sản Văn hóa',
    badgeBg: 'bg-slate-800/90 border-slate-700',
    badgeText: 'text-slate-200',
    markerColor: '#fbbf24',
    accentBorder: 'border-slate-700',
  },
  spiritual: {
    label: 'Tâm linh & Danh thắng',
    badgeBg: 'bg-slate-800/90 border-slate-700',
    badgeText: 'text-slate-200',
    markerColor: '#cbd5e1',
    accentBorder: 'border-slate-700',
  },
};

export const FEATURED_ARTERIAL_ROUTES = [
  'Quốc lộ 1A',
  'Quốc lộ 14',
  'Đường Hồ Chí Minh',
  'Cao tốc Bắc - Nam (CT.01)',
  'Quốc lộ 20',
  'Quốc lộ 32',
  'Quốc lộ 4D',
  'Quốc lộ 24',
  'Quốc lộ 27',
  'Quốc lộ 91',
];

export function getAllPoiRoutes(poi: NationalDestinationPOI): string[] {
  return [
    ...(poi.connectedRoutes.expressways ?? []),
    ...(poi.connectedRoutes.nationalHighways ?? []),
    ...(poi.connectedRoutes.provincialRoads ?? []),
  ];
}

export function poiMatchesWard(
  poi: NationalDestinationPOI,
  selectedWard: string
): boolean {
  if (!selectedWard || selectedWard === 'ALL') return true;
  if (poi.location.ward === selectedWard) return true;
  return (poi.location.associatedWards ?? []).some(
    (aw) => aw.ward === selectedWard
  );
}

export function findWardCoordinates(
  allDestinations: NationalDestinationPOI[],
  wardName: string,
  provinceName?: string
): { poi: NationalDestinationPOI; ward: string; province: string; lat: number; lng: number } | null {
  for (const poi of allDestinations) {
    if (provinceName && provinceName !== 'ALL' && poi.location.province !== provinceName) {
      continue;
    }
    if (poi.location.ward === wardName) {
      return {
        poi,
        ward: poi.location.ward,
        province: poi.location.province,
        lat: poi.coordinates.lat,
        lng: poi.coordinates.lng,
      };
    }
    const foundAssoc = (poi.location.associatedWards ?? []).find(
      (aw) => aw.ward === wardName
    );
    if (foundAssoc) {
      return {
        poi,
        ward: foundAssoc.ward,
        province: poi.location.province,
        lat: foundAssoc.lat,
        lng: foundAssoc.lng,
      };
    }
  }
  return null;
}

export function matchesConnectedRoute(
  poi: NationalDestinationPOI,
  selectedRoute: string
): boolean {
  if (!selectedRoute || selectedRoute === 'ALL') return true;
  const routes = getAllPoiRoutes(poi);
  const normSelected = normalizeVietnamese(selectedRoute);

  if (normSelected.includes('ct.01') || normSelected.includes('cao toc bac - nam')) {
    return routes.some((r) => normalizeVietnamese(r).includes('ct.01'));
  }

  return routes.some((r) => normalizeVietnamese(r).includes(normSelected));
}

/**
 * Valid Google Maps Directions URL using exact WGS84 coordinates (lat,lng)
 */
export function buildGoogleMapsDirectionsUrl(
  lat: number,
  lng: number,
  _name?: string
): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(4)},${lng.toFixed(4)}&travelmode=driving`;
}

/**
 * Valid Google Maps Pin Search URL for viewing exact ward/POI coordinates on Google Maps
 */
export function buildGoogleMapsLocationUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(4)},${lng.toFixed(4)}`;
}
