'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  ShieldAlert,
  Route,
  Map,
  SlidersHorizontal,
  List,
} from 'lucide-react';
import destinationsRaw from '../../data/destinations_national.json';
import weatherSnapshotRaw from '../../data/weather_snapshot.json';
import type {
  DestinationCategory,
  FocusedWardTarget,
  MacroRegion,
  NationalDestinationPOI,
  WeatherSnapshotFile,
} from '@/types/destination';
import {
  findWardCoordinates,
  getAllPoiRoutes,
  matchesConnectedRoute,
  normalizeVietnamese,
  poiMatchesWard,
} from '@/lib/utils';
import TwoTierFilterBar from '@/components/TwoTierFilterBar';
import NationalMap from '@/components/NationalMap';
import DestinationCard from '@/components/DestinationCard';
import SOSModal from '@/components/SOSModal';
import AutomationControlCenter from '@/components/AutomationControlCenter';

const BOOKMARKS_STORAGE_KEY = 'vn_tourism_two_tier_bookmarks_v1';
const PHONE_OVERRIDES_STORAGE_KEY = 'vn_tourism_phone_overrides_v1';
const PAGE_SIZE = 12;

const INITIAL_DESTINATIONS = destinationsRaw as NationalDestinationPOI[];
const INITIAL_WEATHER_SNAPSHOT = weatherSnapshotRaw as WeatherSnapshotFile;

export default function NationalTourismPortalPage() {
  const [destinations, setDestinations] =
    useState<NationalDestinationPOI[]>(INITIAL_DESTINATIONS);
  const [weatherSnapshot, setWeatherSnapshot] = useState<WeatherSnapshotFile>(
    INITIAL_WEATHER_SNAPSHOT
  );

  const [selectedRegion, setSelectedRegion] = useState<MacroRegion | 'ALL'>(
    'ALL'
  );
  const [selectedProvince, setSelectedProvince] = useState<string>('ALL');
  const [selectedWard, setSelectedWard] = useState<string>('ALL');
  const [selectedPoiId, setSelectedPoiId] = useState<string>('ALL');
  const [selectedRoute, setSelectedRoute] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<
    DestinationCategory | 'ALL'
  >('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showBookmarksOnly, setShowBookmarksOnly] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  const [selectedMapPoi, setSelectedMapPoi] =
    useState<NationalDestinationPOI | null>(null);
  const [focusedWardTarget, setFocusedWardTarget] =
    useState<FocusedWardTarget | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'map' | 'both'>('list');
  const [sosActivePoi, setSosActivePoi] = useState<NationalDestinationPOI>(
    INITIAL_DESTINATIONS[0]
  );
  const [isSosOpen, setIsSosOpen] = useState<boolean>(false);
  const [isAutomationModalOpen, setIsAutomationModalOpen] =
    useState<boolean>(false);

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const savedBookmarks = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
      if (savedBookmarks) {
        setBookmarkedIds(JSON.parse(savedBookmarks));
      }

      const savedPhones = localStorage.getItem(PHONE_OVERRIDES_STORAGE_KEY);
      if (savedPhones) {
        const overrides: Record<string, NationalDestinationPOI> =
          JSON.parse(savedPhones);
        setDestinations((prev) =>
          prev.map((item) => overrides[item.id] ?? item)
        );
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  // Reset pagination whenever active filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedRegion,
    selectedProvince,
    selectedWard,
    selectedPoiId,
    selectedRoute,
    selectedCategory,
    searchQuery,
    showBookmarksOnly,
  ]);

  const totalWardCoordinates = useMemo(
    () =>
      destinations.reduce(
        (acc, poi) => acc + 1 + (poi.location.associatedWards?.length ?? 0),
        0
      ),
    [destinations]
  );

  const totalDiningCount = useMemo(
    () => destinations.reduce((acc, poi) => acc + poi.diningSpots.length, 0),
    [destinations]
  );

  const totalLodgingCount = useMemo(
    () => destinations.reduce((acc, poi) => acc + poi.lodgingOptions.length, 0),
    [destinations]
  );

  function handleToggleBookmark(id: string) {
    const next = bookmarkedIds.includes(id)
      ? bookmarkedIds.filter((item) => item !== id)
      : [...bookmarkedIds, id];
    setBookmarkedIds(next);
    try {
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }

  function handleDestinationPhoneUpdated(updatedPoi: NationalDestinationPOI) {
    setDestinations((prev) =>
      prev.map((item) => (item.id === updatedPoi.id ? updatedPoi : item))
    );
    if (sosActivePoi.id === updatedPoi.id) {
      setSosActivePoi(updatedPoi);
    }
    try {
      const raw = localStorage.getItem(PHONE_OVERRIDES_STORAGE_KEY);
      const current = raw ? JSON.parse(raw) : {};
      current[updatedPoi.id] = updatedPoi;
      localStorage.setItem(
        PHONE_OVERRIDES_STORAGE_KEY,
        JSON.stringify(current)
      );
    } catch {
      // Ignore
    }
  }

  function handleSelectRegion(region: MacroRegion | 'ALL') {
    setSelectedRegion(region);
    setSelectedProvince('ALL');
    setSelectedWard('ALL');
    setSelectedPoiId('ALL');
    setSelectedMapPoi(null);
    setFocusedWardTarget(null);
  }

  function handleSelectProvince(province: string) {
    setSelectedProvince(province);
    setSelectedWard('ALL');
    setSelectedPoiId('ALL');
    setSelectedMapPoi(null);
    setFocusedWardTarget(null);
  }

  function handleSelectWard(ward: string) {
    setSelectedWard(ward);
    setSelectedPoiId('ALL');
    if (ward !== 'ALL') {
      const target = findWardCoordinates(destinations, ward, selectedProvince);
      if (target) {
        setSelectedMapPoi(target.poi);
        setFocusedWardTarget(target);
        setSosActivePoi(target.poi);
      }
    } else {
      setSelectedMapPoi(null);
      setFocusedWardTarget(null);
    }
  }

  function handleSelectPoiId(poiId: string) {
    setSelectedPoiId(poiId);
    if (poiId !== 'ALL') {
      const found = destinations.find((d) => d.id === poiId);
      if (found) {
        setSelectedMapPoi(found);
        setFocusedWardTarget({
          poi: found,
          ward: found.location.ward,
          province: found.location.province,
          lat: found.coordinates.lat,
          lng: found.coordinates.lng,
        });
        setSosActivePoi(found);
      }
    } else {
      setSelectedMapPoi(null);
      setFocusedWardTarget(null);
    }
  }

  function handleResetAllFilters() {
    setSelectedRegion('ALL');
    setSelectedProvince('ALL');
    setSelectedWard('ALL');
    setSelectedPoiId('ALL');
    setSelectedRoute('ALL');
    setSelectedCategory('ALL');
    setSearchQuery('');
    setShowBookmarksOnly(false);
    setSelectedMapPoi(null);
    setFocusedWardTarget(null);
  }

  const filteredDestinations = useMemo(() => {
    const normQuery = normalizeVietnamese(searchQuery);

    return destinations.filter((poi) => {
      if (selectedRegion !== 'ALL' && poi.location.region !== selectedRegion) {
        return false;
      }
      if (
        selectedProvince !== 'ALL' &&
        poi.location.province !== selectedProvince
      ) {
        return false;
      }
      if (!poiMatchesWard(poi, selectedWard)) {
        return false;
      }
      if (selectedPoiId !== 'ALL' && poi.id !== selectedPoiId) {
        return false;
      }
      if (selectedCategory !== 'ALL' && poi.category !== selectedCategory) {
        return false;
      }
      if (!matchesConnectedRoute(poi, selectedRoute)) {
        return false;
      }
      if (showBookmarksOnly && !bookmarkedIds.includes(poi.id)) {
        return false;
      }

      if (normQuery) {
        const assocWardsText = (poi.location.associatedWards ?? [])
          .map((aw) => aw.ward)
          .join(' ');
        const searchableText = normalizeVietnamese(
          [
            poi.name,
            poi.location.province,
            poi.location.ward,
            assocWardsText,
            poi.description,
            ...getAllPoiRoutes(poi),
            ...poi.diningSpots.map((s) => `${s.name} ${s.specialty}`),
            ...poi.lodgingOptions.map((l) => l.name),
          ].join(' ')
        );
        if (!searchableText.includes(normQuery)) {
          return false;
        }
      }

      return true;
    });
  }, [
    destinations,
    selectedRegion,
    selectedProvince,
    selectedWard,
    selectedPoiId,
    selectedCategory,
    selectedRoute,
    showBookmarksOnly,
    bookmarkedIds,
    searchQuery,
  ]);

  const displayedDestinations = useMemo(
    () => filteredDestinations.slice(0, visibleCount),
    [filteredDestinations, visibleCount]
  );

  const remainingCount = Math.max(
    0,
    filteredDestinations.length - displayedDestinations.length
  );

  function handleFocusPoiOnMap(poi: NationalDestinationPOI) {
    setSelectedMapPoi(poi);
    setFocusedWardTarget({
      poi,
      ward: poi.location.ward,
      province: poi.location.province,
      lat: poi.coordinates.lat,
      lng: poi.coordinates.lng,
    });
    setSosActivePoi(poi);
    if (viewMode === 'list') setViewMode('map');
    setTimeout(() => {
      const mapEl = document.getElementById('national-gis-map-section');
      if (mapEl) {
        mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  }

  function handleFocusSpecificWardOnMap(target: FocusedWardTarget) {
    setSelectedMapPoi(target.poi);
    setFocusedWardTarget(target);
    setSosActivePoi(target.poi);
    if (viewMode === 'list') setViewMode('map');
    setTimeout(() => {
      const mapEl = document.getElementById('national-gis-map-section');
      if (mapEl) {
        mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  }

  function handleOpenSOSForPoi(poi: NationalDestinationPOI) {
    setSosActivePoi(poi);
    setIsSosOpen(true);
  }

  function scrollToSection(elementId: string) {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0b1220] text-slate-50 pb-24 sm:pb-12">
      {/* Clean Single-Row Sticky Header */}
      <header className="border-b border-slate-800 bg-[#0b1220]/95 sticky top-0 z-[900] backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-600 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-white tracking-tight truncate">
                Cẩm Nang Du Lịch Việt Nam
              </h1>
              <p className="text-xs text-slate-400 truncate">
                {destinations.length} điểm du lịch • {totalDiningCount} nhà hàng • {totalLodgingCount} khách sạn • {totalWardCoordinates} xã/phường
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <AutomationControlCenter
              destinations={destinations}
              weatherSnapshot={weatherSnapshot}
              onWeatherSnapshotUpdated={(nextSnap) => setWeatherSnapshot(nextSnap)}
              onDestinationPhoneUpdated={handleDestinationPhoneUpdated}
              externalOpenModal={isAutomationModalOpen}
              onCloseExternalModal={() => setIsAutomationModalOpen(false)}
            />

            <button
              type="button"
              onClick={() => setIsSosOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors min-h-[42px]"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Cứu hộ SOS</span>
              <span className="sm:hidden">SOS</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 py-5 space-y-6">
        {/* Section 1: Unified Filter Bar */}
        <TwoTierFilterBar
          allDestinations={destinations}
          selectedRegion={selectedRegion}
          onSelectRegion={handleSelectRegion}
          selectedProvince={selectedProvince}
          onSelectProvince={handleSelectProvince}
          selectedWard={selectedWard}
          onSelectWard={handleSelectWard}
          selectedPoiId={selectedPoiId}
          onSelectPoiId={handleSelectPoiId}
          selectedRoute={selectedRoute}
          onSelectRoute={(route) => {
            setSelectedRoute(route);
            setSelectedMapPoi(null);
            setFocusedWardTarget(null);
          }}
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            setSelectedPoiId('ALL');
            setSelectedMapPoi(null);
            setFocusedWardTarget(null);
          }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          showBookmarksOnly={showBookmarksOnly}
          onToggleBookmarksOnly={() => setShowBookmarksOnly((prev) => !prev)}
          bookmarksCount={bookmarkedIds.length}
          filteredCount={filteredDestinations.length}
          onResetAll={handleResetAllFilters}
        />

        {/* View Mode Switcher: Clean Separation of List vs Map */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#111A2E] border border-slate-800 gap-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'list'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
              <span>Danh sách ({filteredDestinations.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'map'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Map className="w-4 h-4" />
              <span>Bản đồ GIS</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('both')}
              className={`hidden sm:inline-flex px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold items-center gap-1.5 transition-colors ${
                viewMode === 'both'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>Bản đồ + Danh sách</span>
            </button>
          </div>

          {selectedProvince !== 'ALL' && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/35 text-xs sm:text-sm text-sky-200 font-semibold">
              <span>
                Đang xem: <strong className="text-white">{selectedProvince}</strong>
                {selectedWard !== 'ALL' ? ` • ${selectedWard}` : ''}
              </span>
              <button
                type="button"
                onClick={() => handleSelectProvince('ALL')}
                className="text-sky-400 hover:underline ml-1"
              >
                Đổi tỉnh
              </button>
            </div>
          )}
        </div>

        {/* Section 2: Interactive Map (shown when map or both mode is active) */}
        {(viewMode === 'map' || viewMode === 'both') && (
        <section id="national-gis-map-section" className="space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-white">
              Bản đồ Du lịch & Thời tiết Xã/Phường
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Chạm vào điểm bất kỳ trên bản đồ để xem thời tiết và chỉ đường
            </p>
          </div>

          <NationalMap
            destinations={filteredDestinations}
            weatherMap={weatherSnapshot.items}
            wardWeatherMap={weatherSnapshot.wardItems}
            selectedRegion={selectedRegion}
            selectedPoi={selectedMapPoi}
            focusedWardTarget={focusedWardTarget}
            onSelectPoi={(poi) => {
              setSelectedMapPoi(poi);
              if (poi) setSosActivePoi(poi);
            }}
            onFocusWard={(target) => {
              setFocusedWardTarget(target);
              if (target) setSosActivePoi(target.poi);
            }}
            onOpenSOS={handleOpenSOSForPoi}
          />
        </section>
        )}

        {/* Section 3: Destination Cards Grid with Pagination */}
        {(viewMode === 'list' || viewMode === 'both') && (
        <section id="destination-cards-section" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Danh sách Điểm du lịch ({filteredDestinations.length})
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Thông tin tuyến đường, quán ăn đỗ ô tô, lưu trú và thời tiết theo xã/phường
              </p>
            </div>

            {selectedRoute !== 'ALL' && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs sm:text-sm font-semibold">
                <Route className="w-4 h-4 text-sky-400" />
                <span>Tuyến: {selectedRoute}</span>
                <button
                  type="button"
                  onClick={() => setSelectedRoute('ALL')}
                  className="ml-1 text-sky-400 hover:underline"
                >
                  Bỏ lọc
                </button>
              </div>
            )}
          </div>

          {filteredDestinations.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#111A2E] p-8 sm:p-10 text-center space-y-3">
              <Compass className="w-10 h-10 text-slate-500 mx-auto" />
              <h3 className="text-base font-bold text-white">
                Không tìm thấy điểm du lịch phù hợp
              </h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Hãy thử đổi vùng miền, xóa từ khóa tìm kiếm hoặc đặt lại toàn bộ bộ lọc.
              </p>
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold min-h-[44px]"
              >
                Hiện toàn bộ {destinations.length} điểm du lịch
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                {displayedDestinations.map((poi) => (
                  <DestinationCard
                    key={poi.id}
                    poi={poi}
                    weather={weatherSnapshot.items[poi.id]}
                    wardWeatherMap={weatherSnapshot.wardItems}
                    isSelected={selectedMapPoi?.id === poi.id}
                    isBookmarked={bookmarkedIds.includes(poi.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onFocusOnMap={handleFocusPoiOnMap}
                    onFocusWardOnMap={handleFocusSpecificWardOnMap}
                    onOpenSOS={handleOpenSOSForPoi}
                    onSelectRouteFilter={(route) => setSelectedRoute(route)}
                  />
                ))}
              </div>

              {remainingCount > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold min-h-[46px] transition-colors"
                  >
                    Xem thêm {Math.min(PAGE_SIZE, remainingCount)} điểm (còn{' '}
                    {remainingCount} điểm)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredDestinations.length)}
                    className="px-4 py-3 rounded-xl bg-[#111A2E] hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-semibold min-h-[46px] transition-colors"
                  >
                    Hiện tất cả ({filteredDestinations.length})
                  </button>
                </div>
              )}
            </>
          )}
        </section>
        )}
      </main>

      {/* Clean 4-Button Mobile Bottom Navigation */}
      <nav
        aria-label="Thanh điều hướng nhanh trên điện thoại"
        className="fixed bottom-0 inset-x-0 z-[1050] sm:hidden bg-[#0b1220]/95 border-t border-slate-800 backdrop-blur-md px-2 py-1.5 grid grid-cols-4 gap-1"
      >
        <button
          type="button"
          onClick={() => scrollToSection('tourism-filter-section')}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl text-slate-200 active:bg-slate-800 min-h-[48px]"
        >
          <SlidersHorizontal className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold mt-0.5">Chọn nơi</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode('map');
            setTimeout(() => scrollToSection('national-gis-map-section'), 60);
          }}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl active:bg-slate-800 min-h-[48px] ${
            viewMode === 'map' ? 'bg-sky-600/20 text-sky-300' : 'text-slate-200'
          }`}
        >
          <Map className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold mt-0.5">Bản đồ</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode('list');
            setTimeout(() => scrollToSection('destination-cards-section'), 60);
          }}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl active:bg-slate-800 min-h-[48px] ${
            viewMode === 'list' ? 'bg-sky-600/20 text-sky-300' : 'text-slate-200'
          }`}
        >
          <List className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold mt-0.5">
            Kết quả ({filteredDestinations.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsSosOpen(true)}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl bg-red-600/20 text-red-200 border border-red-500/40 min-h-[48px]"
        >
          <ShieldAlert className="w-4 h-4 text-red-400" />
          <span className="text-xs font-bold mt-0.5">SOS</span>
        </button>
      </nav>

      {/* SOS Emergency Directory Modal */}
      <SOSModal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
        allDestinations={destinations}
        activePoi={sosActivePoi}
        onSelectPoi={(poi) => setSosActivePoi(poi)}
      />
    </div>
  );
}
