import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title:
    'Cẩm Nang Du Lịch Việt Nam — Thời Tiết Vi Vùng & Cứu Hộ Địa Phương',
  description:
    'Hệ thống bản đồ GIS Du lịch 4 vùng miền (Bắc - Trung - Tây Nguyên - Nam), thời tiết từng Xã/Phường và danh bạ cứu hộ khẩn cấp 24/7.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="dark">
      <body className="min-h-screen bg-[#0b1220] text-slate-50 text-base">
        {children}
      
        <script defer src="https://webapp-tracker.sunnyrobin148.workers.dev/t.js" data-site="robin148148/camnang-dulich" />
      </body>
    </html>
  );
}
