export type MacroRegion = 'Bac' | 'Trung' | 'TayNguyen' | 'Nam';

export type DestinationCategory =
  | 'nature'
  | 'cultural_heritage'
  | 'beach_island'
  | 'mountain_trekking'
  | 'spiritual';

export interface AssociatedWardCoordinate {
  ward: string;
  lat: number;
  lng: number;
}

export interface TwoTierAdministrativeLocation {
  region: MacroRegion;
  province: string; // Tỉnh / Thành phố trực thuộc TW
  ward: string;     // Xã / Phường / Thị trấn trung tâm
  associatedWards?: AssociatedWardCoordinate[]; // Các Xã / Phường liên kết trong cụm du lịch kèm tọa độ riêng
}

export interface ConnectedRoutes {
  expressways?: string[];     // e.g. ["CT.01 (Bắc - Nam)", "CT.05 (Hà Nội - Lào Cai)"]
  nationalHighways: string[]; // e.g. ["Quốc lộ 14", "Quốc lộ 19", "Quốc lộ 1A"]
  provincialRoads?: string[]; // e.g. ["Đường ĐT671", "Đường ĐT702"]
}

export interface DiningSpot {
  name: string;
  specialty: string;
  addressNote: string;
  parkingCapacity: string; // "Bãi đỗ ô tô 7-45 chỗ", "Bãi xe máy & ô tô con"
  phone: string;
}

export interface LodgingOption {
  name: string;
  type: 'homestay' | 'resort' | 'hotel' | 'motel';
  priceRange: string;
  directContact: string;
}

export interface EmergencyLocalServices {
  policePhone: string;          // Trực ban Công an Xã / Phường sở tại
  medicalClinicPhone: string;   // Trạm Y tế Xã / Phường
  rescueTowingPhone: string;    // Đội cứu hộ kéo xe giao thông trên tuyến
  mobileTireRepairPhone: string;// Vá vỏ / sửa chữa xe máy & ô tô lưu động
  evChargingStationNearby?: string; // Vị trí trụ sạc xe điện gần nhất
}

export interface NationalDestinationPOI {
  id: string;
  name: string; // Tên thắng cảnh / điểm đến
  category: DestinationCategory;
  location: TwoTierAdministrativeLocation;
  connectedRoutes: ConnectedRoutes;
  coordinates: { lat: number; lng: number };
  description: string;
  bestSeason: string; // Mùa trải nghiệm đẹp nhất

  // 1. Dịch vụ ẩm thực bản địa tại Xã / Phường
  diningSpots: DiningSpot[];

  // 2. Điểm lưu trú uy tín tại địa bàn
  lodgingOptions: LodgingOption[];

  // 3. Mạng lưới ứng cứu hạ tầng khẩn cấp địa phương
  emergencyLocalServices: EmergencyLocalServices;
}

export interface MicroWeatherItem {
  poiId: string;
  name: string;
  province: string;
  ward: string;
  coordinates: { lat: number; lng: number };
  temperatureC: number;
  humidityPercent: number;
  precipitationMm: number;
  windSpeedKmh: number;
  windGustKmh?: number;
  cloudCoverPercent: number;
  cloudHuntingIndex: number; // 0 - 100%
  scenicBeautyScore: number; // 0 - 100%
  weatherConditionLabel: string;
  modelAgreement?: string;   // "Tốt" | "Trung bình" | "Thấp" (ECMWF/GFS/ICON)
  rainConsensus?: string;    // VD: "0/3 mô hình mưa (tạnh ráo)"
  safetyAlertLevel: 'normal' | 'caution' | 'warning';
  safetyAlertMessage: string;
  updatedAt: string;
}

export interface WeatherSnapshotFile {
  generatedAt: string;
  source: string;
  items: Record<string, MicroWeatherItem>;
  wardItems?: Record<string, MicroWeatherItem>;
}

export interface EmergencyCallLogItem {
  id: string;
  poiId: string;
  poiName: string;
  ward: string;
  province: string;
  serviceType: string;
  phone: string;
  timestamp: string;
}

export interface FocusedWardTarget {
  poi: NationalDestinationPOI;
  ward: string;
  province: string;
  lat: number;
  lng: number;
}
