'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Compass } from 'lucide-react';
import type { NationalMapProps } from './NationalMapInner';

const NationalMapInner = dynamic(() => import('./NationalMapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[430px] sm:h-[520px] rounded-2xl border border-slate-800 bg-slate-900/90 flex flex-col items-center justify-center gap-3 text-slate-300">
      <Compass className="w-9 h-9 text-sky-400 animate-spin" />
      <div className="text-center">
        <p className="text-sm font-bold text-white">
          Đang khởi tạo Bản đồ GIS Toàn Quốc (WGS84)...
        </p>
        <p className="text-xs text-slate-400 mt-0.5">
          Tải lớp nền vệ tinh & danh mục Điểm đến 2 cấp Hành chính
        </p>
      </div>
    </div>
  ),
});

export default function NationalMap(props: NationalMapProps) {
  return <NationalMapInner {...props} />;
}
