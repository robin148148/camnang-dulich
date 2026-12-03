'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  PhoneCall,
  Wrench,
  Truck,
  HeartPulse,
  Shield,
  X,
  MapPin,
  Zap,
  History,
  Trash2,
} from 'lucide-react';
import type {
  EmergencyCallLogItem,
  NationalDestinationPOI,
} from '@/types/destination';
import { getAllPoiRoutes } from '@/lib/utils';

interface SOSModalProps {
  isOpen: boolean;
  onClose: () => void;
  allDestinations: NationalDestinationPOI[];
  activePoi: NationalDestinationPOI;
  onSelectPoi: (poi: NationalDestinationPOI) => void;
}

const EMERGENCY_LOG_STORAGE_KEY = 'vn_tourism_offline_emergency_logs_v1';

export default function SOSModal({
  isOpen,
  onClose,
  allDestinations,
  activePoi,
  onSelectPoi,
}: SOSModalProps) {
  const [callLogs, setCallLogs] = useState<EmergencyCallLogItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(EMERGENCY_LOG_STORAGE_KEY);
      if (raw) {
        setCallLogs(JSON.parse(raw));
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  function recordEmergencyAction(serviceType: string, phone: string) {
    const newItem: EmergencyCallLogItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      poiId: activePoi.id,
      poiName: activePoi.name,
      ward: activePoi.location.ward,
      province: activePoi.location.province,
      serviceType,
      phone,
      timestamp: new Date().toLocaleString('vi-VN'),
    };
    const next = [newItem, ...callLogs].slice(0, 12);
    setCallLogs(next);
    try {
      localStorage.setItem(EMERGENCY_LOG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }

  function clearEmergencyLogs() {
    setCallLogs([]);
    try {
      localStorage.removeItem(EMERGENCY_LOG_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  if (!isOpen) return null;

  const connectedRoutesList = getAllPoiRoutes(activePoi);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-modal-title"
      className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full max-w-2xl bg-[#111A2E] border border-slate-700 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* High-contrast Emergency Header */}
        <div className="bg-red-700 px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2
                id="sos-modal-title"
                className="text-base sm:text-lg font-bold text-white"
              >
                Danh bạ Cứu hộ Khẩn cấp 24/7
              </h2>
              <p className="text-xs text-red-100">
                Bấm trực tiếp để gọi lực lượng hỗ trợ tại {activePoi.location.ward}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng cứu hộ"
            className="p-2.5 rounded-xl bg-black/25 hover:bg-black/40 text-white min-w-[42px] min-h-[42px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Location Switcher */}
          <div className="bg-[#0E1626] border border-slate-800 rounded-xl p-3.5 space-y-2">
            <label
              htmlFor="sos-location-select"
              className="block text-xs font-semibold text-slate-300 flex items-center gap-1.5"
            >
              <MapPin className="w-4 h-4 text-red-400" />
              Địa bàn Xã / Phường đang chọn:
            </label>
            <select
              id="sos-location-select"
              value={activePoi.id}
              onChange={(e) => {
                const found = allDestinations.find(
                  (item) => item.id === e.target.value
                );
                if (found) onSelectPoi(found);
              }}
              className="w-full px-3.5 py-2.5 bg-[#111A2E] border border-slate-700 rounded-xl text-sm font-semibold text-white focus:outline-none focus:border-sky-400 min-h-[44px]"
            >
              {allDestinations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.location.ward}, {item.location.province} — ({item.name})
                </option>
              ))}
            </select>

            {connectedRoutesList.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs text-slate-400">Tuyến đường:</span>
                {connectedRoutesList.map((r) => (
                  <span
                    key={r}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 text-xs font-medium"
                  >
                    {r}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 4 Uniform, High-Contrast Emergency Dial Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={`tel:${activePoi.emergencyLocalServices.rescueTowingPhone}`}
              onClick={() =>
                recordEmergencyAction(
                  'Cứu hộ kéo xe giao thông',
                  activePoi.emergencyLocalServices.rescueTowingPhone
                )
              }
              className="group p-4 rounded-xl bg-[#0E1626] hover:border-sky-400 border border-slate-700 transition-colors flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400">
                  <Truck className="w-4 h-4" />
                  Cứu hộ kéo xe
                </span>
                <p className="text-xs text-slate-300">
                  Ứng cứu trên{' '}
                  {activePoi.connectedRoutes.nationalHighways[0] ?? 'tuyến chính'}
                </p>
                <p className="text-xl font-bold text-white tabular-nums pt-0.5">
                  {activePoi.emergencyLocalServices.rescueTowingPhone}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-sky-600 text-white shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
            </a>

            <a
              href={`tel:${activePoi.emergencyLocalServices.mobileTireRepairPhone}`}
              onClick={() =>
                recordEmergencyAction(
                  'Vá vỏ & sửa xe lưu động',
                  activePoi.emergencyLocalServices.mobileTireRepairPhone
                )
              }
              className="group p-4 rounded-xl bg-[#0E1626] hover:border-sky-400 border border-slate-700 transition-colors flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400">
                  <Wrench className="w-4 h-4" />
                  Vá vỏ & sửa xe lưu động
                </span>
                <p className="text-xs text-slate-300">
                  Hỗ trợ tận nơi tại {activePoi.location.ward}
                </p>
                <p className="text-xl font-bold text-white tabular-nums pt-0.5">
                  {activePoi.emergencyLocalServices.mobileTireRepairPhone}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-sky-600 text-white shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
            </a>

            <a
              href={`tel:${activePoi.emergencyLocalServices.policePhone}`}
              onClick={() =>
                recordEmergencyAction(
                  `Công an ${activePoi.location.ward}`,
                  activePoi.emergencyLocalServices.policePhone
                )
              }
              className="group p-4 rounded-xl bg-[#0E1626] hover:border-red-400 border border-slate-700 transition-colors flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400">
                  <Shield className="w-4 h-4" />
                  Công an {activePoi.location.ward}
                </span>
                <p className="text-xs text-slate-300">
                  Trực ban an ninh trật tự địa bàn
                </p>
                <p className="text-xl font-bold text-white tabular-nums pt-0.5">
                  {activePoi.emergencyLocalServices.policePhone}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-red-600 text-white shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
            </a>

            <a
              href={`tel:${activePoi.emergencyLocalServices.medicalClinicPhone}`}
              onClick={() =>
                recordEmergencyAction(
                  `Trạm Y tế ${activePoi.location.ward}`,
                  activePoi.emergencyLocalServices.medicalClinicPhone
                )
              }
              className="group p-4 rounded-xl bg-[#0E1626] hover:border-emerald-400 border border-slate-700 transition-colors flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <HeartPulse className="w-4 h-4" />
                  Trạm Y tế {activePoi.location.ward}
                </span>
                <p className="text-xs text-slate-300">
                  Sơ cấp cứu và hỗ trợ y tế khẩn cấp
                </p>
                <p className="text-xl font-bold text-white tabular-nums pt-0.5">
                  {activePoi.emergencyLocalServices.medicalClinicPhone}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-600 text-white shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
            </a>
          </div>

          {activePoi.emergencyLocalServices.evChargingStationNearby && (
            <div className="p-3.5 rounded-xl bg-[#0E1626] border border-slate-800 flex items-center gap-3 text-xs sm:text-sm">
              <Zap className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <span className="font-semibold text-white block">
                  Trạm sạc xe điện (EV) gần nhất:
                </span>
                <span className="text-slate-300">
                  {activePoi.emergencyLocalServices.evChargingStationNearby}
                </span>
              </div>
            </div>
          )}

          {/* Offline Call Log */}
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <History className="w-4 h-4 text-sky-400" />
                Nhật ký cuộc gọi khẩn cấp ({callLogs.length})
              </span>
              {callLogs.length > 0 && (
                <button
                  type="button"
                  onClick={clearEmergencyLogs}
                  className="text-xs text-slate-400 hover:text-red-400 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa
                </button>
              )}
            </div>

            {callLogs.length === 0 ? (
              <p className="text-xs text-slate-400">
                Chưa có cuộc gọi nào được ghi nhận trên thiết bị này.
              </p>
            ) : (
              <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                {callLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 text-xs bg-[#0E1626] border border-slate-800 px-3 py-2 rounded-lg"
                  >
                    <div className="truncate">
                      <span className="font-semibold text-white">
                        {log.serviceType}
                      </span>{' '}
                      <span className="text-slate-400">({log.ward})</span>
                    </div>
                    <a
                      href={`tel:${log.phone}`}
                      className="font-bold text-sky-400 hover:underline shrink-0 tabular-nums"
                    >
                      {log.phone}
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer National Hotlines */}
        <div className="px-5 py-3.5 bg-[#0E1626] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-300 font-medium">Quốc gia:</span>
            <a
              href="tel:113"
              className="px-2.5 py-1 rounded-lg bg-red-600/20 text-red-200 border border-red-500/40 font-bold"
            >
              113 Công an
            </a>
            <a
              href="tel:114"
              className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-100 border border-slate-700 font-bold"
            >
              114 Cứu hỏa
            </a>
            <a
              href="tel:115"
              className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-100 border border-slate-700 font-bold"
            >
              115 Cấp cứu
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold min-h-[40px]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
