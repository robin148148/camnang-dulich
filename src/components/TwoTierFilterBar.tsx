'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Bookmark,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  MapPin,
  Compass,
  X,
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
  normalizeVietnamese,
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

const FEATURED_PROVINCE_KEYWORDS = [
  'Gia Lai',
  'Lâm Đồng',
  'Đà Nẵng',
  'Khánh Hòa',
  'Lào Cai',
  'Quảng Ninh',
  'Hà Nội',
  'Hồ Chí Minh',
  'An Giang',
  'Cần Thơ',
  'Huế',
  'Đắk Lắk',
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
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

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

  // Quick-pick prominent provinces that actually exist in dataset
  const featuredProvinces = useMemo(() => {
    const allNames = availableProvinces.map((p) => p.province);
    const picked: string[] = [];
    for (const kw of FEATURED_PROVINCE_KEYWORDS) {
      const match = allNames.find((n) =>
        normalizeVietnamese(n).includes(normalizeVietnamese(kw))
      );
      if (match && !picked.includes(match)) picked.push(match);
    }
    return picked.slice(0, 10);
  }, [availableProvinces]);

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
      { ward: string; province: string }
    >();

    for (const d of subset) {
      const mainKey = `${d.location.province}|${d.location.ward}`;
      wardRecordMap.set(mainKey, {
        ward: d.location.ward,
        province: d.location.province,
      });

      for (const aw of d.location.associatedWards ?? []) {
        const assocKey = `${d.location.province}|${aw.ward}`;
        if (!wardRecordMap.has(assocKey)) {
          wardRecordMap.set(assocKey, {
            ward: aw.ward,
            province: d.location.province,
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

  // Instant autocomplete suggestions when typing in search box
  const instantSuggestions = useMemo(() => {
    const q = normalizeVietnamese(searchQuery.trim());
    if (!q || q.length < 2) return [];

    const results: Array<
      | { type: 'province'; label: string; sub: string; value: string }
      | { type: 'poi'; label: string; sub: string; value: string; province: string }
    > = [];

    for (const p of availableProvinces) {
      if (normalizeVietnamese(p.province).includes(q)) {
        results.push({
          type: 'province',
          label: p.province,
          sub: `Tỉnh/TP • ${p.poiCount} điểm du lịch, ${p.wardCount} xã/phường`,
          value: p.province,
        });
      }
      if (results.length >= 4) break;
    }

    for (const poi of allDestinations) {
      const hay = normalizeVietnamese(
        `${poi.name} ${poi.location.ward} ${poi.location.province} ${(poi.location.associatedWards ?? []).map((w) => w.ward).join(' ')}`
      );
      if (hay.includes(q)) {
        results.push({
          type: 'poi',
          label: poi.name,
          sub: `${poi.location.ward}, ${poi.location.province}`,
          value: poi.id,
          province: poi.location.province,
        });
      }
      if (results.length >= 8) break;
    }
    return results;
  }, [searchQuery, availableProvinces, allDestinations]);

  const advancedCount = [
    selectedRegion !== 'ALL',
    selectedPoiId !== 'ALL',
    selectedCategory !== 'ALL',
    selectedRoute !== 'ALL',
    showBookmarksOnly,
  ].filter(Boolean).length;

  const hasActiveFilters =
    selectedProvince !== 'ALL' ||
    selectedWard !== 'ALL' ||
    advancedCount > 0 ||
    searchQuery.trim() !== '';

  return (
    <section
      id="tourism-filter-section"
      aria-label="Chọn địa phương tra cứu"
      className="bg-[#111A2E] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-lg shadow-black/20"
    >
      {/* Header Prompt: Crystal Clear Guidance */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Bạn muốn tra cứu địa phương nào?</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Gõ tên nơi muốn đến hoặc chọn nhanh <strong>Tỉnh/Thành phố → Xã/Phường</strong> bên dưới
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={cn(
              'px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 border transition-colors min-h-[38px]',
              showAdvanced || advancedCount > 0
                ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                : 'bg-[#0E1626] text-slate-300 border-slate-700 hover:border-slate-500'
            )}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>
              Lọc thêm{advancedCount > 0 ? ` (${advancedCount})` : ''}
            </span>
            {showAdvanced ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetAll}
              className="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors min-h-[38px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary Lookup Bar: Search (with Live Suggestions) + Step 1 Province + Step 2 Ward */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Search Input with Instant Autocomplete */}
        <div className="relative md:col-span-5">
          <label
            htmlFor="quick-search-locality"
            className="block text-xs font-semibold text-slate-300 mb-1.5"
          >
            Tìm nhanh địa danh / đặc sản
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-sky-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="quick-search-locality"
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="VD: Pleiku, Sa Pa, Đà Lạt, Phú Quốc..."
              className="w-full pl-10 pr-9 py-2.5 bg-[#0E1626] border border-slate-700 rounded-xl text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400 min-h-[44px]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Xóa từ khóa"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown */}
          {searchFocused && instantSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-[950] rounded-xl bg-[#0E1626] border border-sky-500/50 shadow-2xl overflow-hidden divide-y divide-slate-800">
              {instantSuggestions.map((s, idx) => (
                <button
                  key={`${s.type}-${s.value}-${idx}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (s.type === 'province') {
                      onSelectProvince(s.value);
                      onSearchChange('');
                    } else {
                      onSelectProvince(s.province);
                      onSelectPoiId(s.value);
                      onSearchChange('');
                    }
                    setSearchFocused(false);
                  }}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-slate-800/90 flex items-center gap-2.5 transition-colors"
                >
                  {s.type === 'province' ? (
                    <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
                  ) : (
                    <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {s.label}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{s.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Step 1: Province Selector (ALWAYS visible on mobile & desktop) */}
        <div className="md:col-span-4">
          <label
            htmlFor="filter-province"
            className="block text-xs font-semibold text-sky-300 mb-1.5"
          >
            1. Chọn Tỉnh / Thành phố ({availableProvinces.length})
          </label>
          <select
            id="filter-province"
            value={selectedProvince}
            onChange={(e) => onSelectProvince(e.target.value)}
            className={cn(
              'w-full px-3 py-2.5 bg-[#0E1626] border rounded-xl text-sm text-white focus:outline-none focus:border-sky-400 min-h-[44px]',
              selectedProvince !== 'ALL'
                ? 'border-sky-500 ring-1 ring-sky-500/40 font-semibold'
                : 'border-slate-700'
            )}
          >
            <option value="ALL">— Tất cả Tỉnh/Thành phố —</option>
            {availableProvinces.map((item) => (
              <option key={item.province} value={item.province}>
                {item.province} ({item.poiCount} điểm)
              </option>
            ))}
          </select>
        </div>

        {/* Step 2: Ward / Commune Selector (ALWAYS visible on mobile & desktop) */}
        <div className="md:col-span-3">
          <label
            htmlFor="filter-ward"
            className="block text-xs font-semibold text-slate-300 mb-1.5"
          >
            2. Chọn Xã / Phường ({availableWards.length})
          </label>
          <select
            id="filter-ward"
            value={selectedWard}
            onChange={(e) => onSelectWard(e.target.value)}
            className={cn(
              'w-full px-3 py-2.5 bg-[#0E1626] border rounded-xl text-sm text-white focus:outline-none focus:border-sky-400 min-h-[44px]',
              selectedWard !== 'ALL'
                ? 'border-sky-500 ring-1 ring-sky-500/40 font-semibold'
                : 'border-slate-700'
            )}
          >
            <option value="ALL">
              {selectedProvince === 'ALL'
                ? '— Tất cả Xã/Phường —'
                : `— Toàn ${selectedProvince} —`}
            </option>
            {availableWards.map((item) => (
              <option key={`${item.province}-${item.ward}`} value={item.ward}>
                {item.ward}
                {selectedProvince === 'ALL' ? ` (${item.province})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick-Pick Prominent Provinces Row (1-tap selection) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x">
        <span className="text-xs font-semibold text-slate-400 shrink-0 mr-1">
          Chọn nhanh:
        </span>
        <button
          type="button"
          onClick={() => onSelectProvince('ALL')}
          className={cn(
            'px-3 py-1.5 rounded-full text-xs font-semibold transition-colors shrink-0 border',
            selectedProvince === 'ALL'
              ? 'bg-sky-600 text-white border-sky-500'
              : 'bg-[#0E1626] text-slate-300 border-slate-700 hover:border-slate-500'
          )}
        >
          Toàn quốc ({allDestinations.length})
        </button>
        {featuredProvinces.map((prov) => {
          const active = selectedProvince === prov;
          return (
            <button
              key={prov}
              type="button"
              onClick={() => onSelectProvince(active ? 'ALL' : prov)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-semibold transition-colors shrink-0 border',
                active
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-[#0E1626] text-slate-200 border-slate-700 hover:border-sky-500/60'
              )}
            >
              {prov}
            </button>
          );
        })}
      </div>

      {/* Collapsible Advanced Filters (Hidden by default to keep UI clean) */}
      {showAdvanced && (
        <div className="pt-3 border-t border-slate-800 space-y-3">
          {/* Region Tabs + Saved */}
          <div className="flex flex-wrap items-center gap-1.5">
            {REGION_TABS.map((reg) => {
              const active = selectedRegion === reg;
              return (
                <button
                  key={reg}
                  type="button"
                  onClick={() => onSelectRegion(reg)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border',
                    active
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-[#0E1626] text-slate-300 border-slate-700 hover:border-slate-500'
                  )}
                >
                  {REGION_META[reg].shortLabel}
                </button>
              );
            })}

            <button
              type="button"
              onClick={onToggleBookmarksOnly}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ml-auto',
                showBookmarksOnly
                  ? 'bg-amber-500/15 text-amber-300 border-amber-400/50'
                  : 'bg-[#0E1626] text-slate-200 border-slate-700 hover:border-slate-500'
              )}
            >
              <Bookmark
                className={cn(
                  'w-3.5 h-3.5',
                  showBookmarksOnly && 'fill-amber-400 text-amber-400'
                )}
              />
              <span>Đã lưu ({bookmarksCount})</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="filter-poi"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Điểm du lịch cụ thể ({availablePoisForSelector.length})
              </label>
              <select
                id="filter-poi"
                value={selectedPoiId}
                onChange={(e) => onSelectPoiId(e.target.value)}
                className="w-full px-3 py-2 bg-[#0E1626] border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-400 min-h-[40px]"
              >
                <option value="ALL">Tất cả điểm ({availablePoisForSelector.length})</option>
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
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Loại hình du lịch
              </label>
              <select
                id="filter-category"
                value={selectedCategory}
                onChange={(e) =>
                  onSelectCategory(e.target.value as DestinationCategory | 'ALL')
                }
                className="w-full px-3 py-2 bg-[#0E1626] border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-400 min-h-[40px]"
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
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Tuyến đường (CT/QL/ĐT)
              </label>
              <select
                id="filter-route"
                value={selectedRoute}
                onChange={(e) => onSelectRoute(e.target.value)}
                className="w-full px-3 py-2 bg-[#0E1626] border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-400 min-h-[40px]"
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
        </div>
      )}

      {/* Active Selection Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 pt-1 border-t border-slate-800/70">
        <span>
          Tìm thấy{' '}
          <strong className="text-sky-400 font-bold tabular-nums">
            {filteredCount}
          </strong>{' '}
          điểm du lịch
          {selectedProvince !== 'ALL' && (
            <>
              {' '}tại <strong className="text-white">{selectedProvince}</strong>
              {selectedWard !== 'ALL' && (
                <> → <strong className="text-sky-300">{selectedWard}</strong></>
              )}
            </>
          )}
        </span>
      </div>
    </section>
  );
}
