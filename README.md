# Cẩm Nang Du Lịch Việt Nam — Thời Tiết Vi Vùng & Cứu Hộ Địa Phương

- **Trang web chính (GitHub Pages):** https://robin148148.github.io/camnang-dulich/
- **Trang web dự phòng (Netlify):** https://camnang-dulich.netlify.app/

## Tính năng chính
- **85 điểm du lịch toàn quốc & 247 xã/phường** theo 4 vùng miền (`Miền Bắc`, `Miền Trung`, `Tây Nguyên`, `Miền Nam`).
- **Bản đồ GIS tương tác (Google Hybrid / Đường bộ / OpenStreetMap):** Tự động thu gọn điểm khi xem toàn quốc, hiện tên xã/phường và nhiệt độ khi phóng to hoặc chọn điểm.
- **Thời tiết vi vùng Open-Meteo:** Tự động cập nhật nhiệt độ, độ ẩm, tốc độ gió, chỉ số săn mây và cảnh báo an toàn đèo dốc.
- **Danh bạ Cứu hộ Khẩn cấp 24/7:** Bấm gọi trực tiếp 1 chạm tới kéo xe, vá vỏ lưu động, Công an và Trạm Y tế từng xã/phường.
- **Tự động hóa GitHub Actions:** Đồng bộ dữ liệu thời tiết định kỳ hằng ngày (`.github/workflows/weather_refresh.yml`) và tự động xuất bản trang web lên GitHub Pages (`.github/workflows/deploy_pages.yml`).

## Phát triển cục bộ
```bash
npm install
npm run dev
```
