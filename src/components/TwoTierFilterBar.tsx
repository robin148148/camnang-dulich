'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Bookmark,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type {
  DestinationCategory,
  MacroRegion,
  NationalDestinationPOI,
} from '@/types/destination';
import {
  CATEGORY_META,
  REGION_META,
  cn,
  getAllPoiRoutes,
  poiMatchesWard,
} from '@/lib/utils';

interface TwoTierFilterBarProps {
  allDestinations: NationalDestinationPOI[];
  selectedRegion: MacroRegion | 'ALL';
  onSelectRegion: (region: MacroRegion | 'ALL') => void;
  selectedProvince: string;
  onSelectProvince: (province: string) => void;
  selectedWard: string;
  onSelectWard: (ward: string) => void;
  selectedPoiId: string;
  onSelectPoiId: (poiId: string) => void;
  selectedRoute: string;
  onSelectRoute: (route: string) => void;
  selectedCategory: DestinationCategory | 'ALL';
  onSelectCategory: (category: DestinationCategory | 'ALL') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  showBookmarksOnly: boolean;
  onToggleBookmarksOnly: () => void;
  bookmarksCount: number;
  filteredCount: number;
  onResetAll: () => void;
}

const REGION_TABS: (MacroRegion | 'ALL')[] = [
  'ALL',
  'Bac',
  'Trung',
  'TayNguyen',
  'Nam',
];

export default function TwoTierFilterBar({
  allDestinations,
  selectedRegion,
  onSelectRegion,
  selectedProvince,
  onSelectProvince,
  selectedWard,
  onSelectWard,
  selectedPoiId,
  onSelectPoiId,
  selectedRoute,
  onSelectRoute,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  showBookmarksOnly,
  onToggleBookmarksOnly,
  bookmarksCount,
  filteredCount,
  onResetAll,
}: TwoTierFilterBarProps) {
  const [showAdvancedMobile, setShowAdvancedMobile] = useState(false);

  const regionCounts = useMemo(() => {
    const counts: Record<MacroRegion | 'ALL', number> = {
      ALL: allDestinations.length,
      Bac: 0,
      Trung: 0,
      TayNguyen: 0,
      Nam: 0,
    };
    for (const poi of allDestinations) {
      counts[poi.location.region] += 1;
    }
    return counts;
  }, [allDestinations]);

  const availableProvinces = useMemo(() => {
    const subset =
      selectedRegion === 'ALL'
        ? allDestinations
        : allDestinations.filter((d) => d.location.region === selectedRegion);

    const provMap = new Map<string, { poiCount: number; wards: Set<string> }>();
    for (const poi of subset) {
      const p = poi.location.province;
      if (!provMap.has(p)) provMap.set(p, { poiCount: 0, wards: new Set() });
      const entry = provMap.get(p)!;
      entry.poiCount += 1;
      entry.wards.add(poi.location.ward);
      for (const aw of poi.location.associatedWards ?? []) {
        entry.wards.add(aw.ward);
      }
    }

    return Array.from(provMap.entries())
      .map(([province, info]) => ({
        province,
        poiCount: info.poiCount,
        wardCount: info.wards.size,
      }))
      .sort((a, b) => a.province.localeCompare(b.province, 'vi'));
  }, [allDestinations, selectedRegion]);

  const availableWards = useMemo(() => {
    let subset =
      selectedRegion === 'ALL'
        ? allDestinations
        : allDestinations.filter((d) => d.location.region === selectedRegion);

    if (selectedProvince !== 'ALL') {
      subset = subset.filter((d) => d.location.province === selectedProvince);
    }

    const wardRecordMap = new Map<
      string,
      {
        ward: string;
        province: string;
        lat: number;
        lng: number;
        isPrimary: boolean;
      }
    >();

    for (const d of subset) {
      const mainKey = `${d.location.province}|${d.location.ward}`;
      wardRecordMap.set(mainKey, {
        ward: d.location.ward,
        province: d.location.province,
        lat: d.coordinates.lat,
        lng: d.coordinates.lng,
        isPrimary: true,
      });

      for (const aw of d.location.associatedWards ?? []) {
        const assocKey = `${d.location.province}|${aw.ward}`;
        if (!wardRecordMap.has(assocKey)) {
          wardRecordMap.set(assocKey, {
            ward: aw.ward,
            province: d.location.province,
            lat: aw.lat,
            lng: aw.lng,
            isPrimary: false,
          });
        }
      }
    }

    return Array.from(wardRecordMap.values()).sort((a, b) =>
      a.ward.localeCompare(b.ward, 'vi')
    );
  }, [allDestinations, selectedRegion, selectedProvince]);

  const availablePoisForSelector = useMemo(() => {
    return allDestinations.filter((d) => {
      if (selectedRegion !== 'ALL' && d.location.region !== selectedRegion)
        return false;
      if (
        selectedProvince !== 'ALL' &&
        d.location.province !== selectedProvince
      )
        return false;
      if (!poiMatchesWard(d, selectedWard)) return false;
      if (selectedCategory !== 'ALL' && d.category !== selectedCategory)
        return false;
      return true;
    });
  }, [
    allDestinations,
    selectedRegion,
    selectedProvince,
    selectedWard,
    selectedCategory,
  ]);

  const allAvailableRoutes = useMemo(() => {
    const set = new Set<string>();
    for (const poi of allDestinations) {
      getAllPoiRoutes(poi).forEach((r) => set.add(r));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [allDestinations]);

  const detailedFilterCount = [
    selectedProvince !== 'ALL',
    selectedWard !== 'ALL',
    selectedPoiId !== 'ALL',
    selectedCategory !== 'ALL',
    selectedRoute !== 'ALL',
  ].filter(Boolean).length;

  const hasActiveFilters =
    selectedRegion !== 'ALL' ||
    detailedFilterCount > 0 ||
    searchQuery.trim() !== '' ||
    showBookmarksOnly;

  return (
    <section
      id="tourism-filter-section"
      aria-label="Tìm kiếm và lọc điểm du lịch"
      className="bg-[#111A2E] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      {/* Row 1: Search + Region Tabs + Saved + Mobile Toggle + Reset */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        {/* Search Input */}
        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Tìm kiếm điểm du lịch"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm điểm đến, tỉnh, món ăn..."
            className="w-full pl-10 pr-14 py-2.5 bg-[#0E1626] border border-slate-700 rounded-xl text-sm sm:text-base text-slate-50 placeholder:text-slate-400 focus:outline-none focus:border-sky-400 min-h-[44px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-200 hover:text-white px-2 py-1 rounded-lg bg-slate-800"
            >
              Xóa
            </button>
          )}
        </div>

        {/* Region Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x flex-1">
          {REGION_TABS.map((reg) => {
            const active = selectedRegion === reg;
            return (
              <button
                key={reg}
                type="button"
                onClick={() => onSelectRegion(reg)}
                className={cn(
                  'px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors shrink-0 inline-flex items-center gap-2 border min-h-[42px] touch-manipulation',
                  active
                    ? 'bg-sky-600 text-white border-sky-500'
                    : 'bg-[#0E1626] text-slate-200 border-slate-700 hover:border-slate-500'
                )}
              >
                <span>{REGION_META[reg].shortLabel}</span>
                <span
                  className={cn(
                    'text-xs px-1.5 py-0.5 rounded-md font-bold tabular-nums',
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-800 text-slate-300'
                  )}
                >
                  {regionCounts[reg]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleBookmarksOnly}
            className={cn(
              'px-3.5 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 border transition-colors min-h-[42px]',
              showBookmarksOnly
                ? 'bg-amber-500/15 text-amber-300 border-amber-400/50'
                : 'bg-[#0E1626] text-slate-200 border-slate-700 hover:border-slate-500'
            )}
          >
            <Bookmark
              className={cn(
                'w-4 h-4',
                showBookmarksOnly && 'fill-amber-400 text-amber-400'
              )}
            />
            <span>Đã lưu ({bookmarksCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAdvancedMobile((prev) => !prev)}
            className="lg:hidden px-3.5 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 bg-[#0E1626] text-slate-200 border border-slate-700 min-h-[42px]"
          >
            <SlidersHorizontal className="w-4 h-4 text-sky-400" />
            <span>
              Lọc chi tiết{detailedFilterCount > 0 ? ` (${detailedFilterCount})` : ''}
            </span>
            {showAdvancedMobile ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetAll}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors min-h-[42px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Đặt lại</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Unified 5-Column Detailed Filters (Always open on lg+, collapsible on mobile) */}
      <div
        className={cn(
          'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-800',
          showAdvancedMobile ? 'grid' : 'hidden lg:grid'
        )}
      >
        <div>
          <label
            htmlFor="filter-province"
            className="block text-xs font-semibold text-slate-300 mb-1.5"
          >
            Tỉnh / Thành phố ({availableProvinces.length})
          </label>
          <select
            id="filter-province"
            value={selectedProvince}
            onChange={(e) => onSelectProvince(e.target.value)}
            className="w-full px-3 py-2.5 bg-[#0E1626] border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-400 min-h-[44px]"
          >
            <option value="ALL">
              Tất cả Tỉnh/TP ({availableProvinces.length})
            </option>
            {availableProvinces.map((item) => (
              <option key={item.province} value={item.province}>
                {item.province} ({item.poiCount} điểm)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-ward"
            className="block text-xs font-semibold text-slate-300 mb-1.5"
          >
            Xã / Phường ({availableWards.length})
          </label>
          <select
            id="filter-ward"
            value={selectedWard}
            onChange={(e) => onSelectWard(e.target.value)}
            className="w-full px-3 py-2.5 bg-[#0E1626] border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-400 min-h-[44px]"
          >
            <option value="ALL">
              Tất cả Xã/Phường ({availableWards.length})
            </option>
            {availableWards.map((item) => (
              <option key={`${item.province}-${item.ward}`} value={item.ward}>
                {item.ward}
                {selectedProvince === 'ALL' ? ` (${item.province})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-poi"
            className="block text-xs font-semibold text-slate-300 mb-1.5"
          >
            Điểm du lịch ({availablePoisForSelector.length})
          </label>
          <select
            id="filter-poi"
            value={selectedPoiId}
            onChange={(e) => onSelectPoiId(e.target.value)}
            className="w-full px-3 py-2.5 bg-[#0E1626] border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-400 min-h-[44px]"
          >
            <option value="ALL">
              Tất cả điểm ({availablePoisForSelector.length})
            </option>
            {availablePoisForSelector.map((poi) => (
              <option key={poi.id} value={poi.id}>
                {poi.name} ({poi.location.province})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-semibold text-slate-300 mb-1.5"
          >
            Loại hình
          </label>
          <select
            id="filter-category"
            value={selectedCategory}
            onChange={(e) =>
              onSelectCategory(e.target.value as DestinationCategory | 'ALL')
            }
            className="w-full px-3 py-2.5 bg-[#0E1626] border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-400 min-h-[44px]"
          >
            <option value="ALL">Mọi loại hình</option>
            {(Object.keys(CATEGORY_META) as DestinationCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-route"
            className="block text-xs font-semibold text-slate-300 mb-1.5"
          >
            Tuyến đường (CT/QL/ĐT)
          </label>
          <select
            id="filter-route"
            value={selectedRoute}
            onChange={(e) => onSelectRoute(e.target.value)}
            className="w-full px-3 py-2.5 bg-[#0E1626] border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-400 min-h-[44px]"
          >
            <option value="ALL">Mọi tuyến đường</option>
            {allAvailableRoutes.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Concise Status Line */}
      <div className="flex items-center justify-between text-xs sm:text-sm text-slate-300 pt-1">
        <span>
          Đang hiển thị{' '}
          <strong className="text-sky-400 font-bold tabular-nums">
            {filteredCount}
          </strong>{' '}
          / {allDestinations.length} điểm du lịch
        </span>
      </div>
    </section>
  );
}
