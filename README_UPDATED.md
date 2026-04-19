# Food Order Demo - bản nâng cấp UI/UX 2.0

## Điểm đã nâng cấp thêm

### 1) Nâng cấp giao diện theo phong cách app đặt đồ ăn thật
- Tông màu cam/xanh lá kiểu food delivery app.
- Card quán lớn có:
  - ảnh cover
  - rating
  - tag món
  - promo / voucher
  - ETA giao hàng
- Card món ăn có:
  - ảnh món
  - rating
  - số lượng đã bán
  - thời gian chuẩn bị

### 2) Giao diện khách hàng
- Tìm kiếm quán và tìm kiếm món.
- Giỏ hàng sticky bên phải.
- Áp voucher theo từng quán.
- Hiển thị ETA giả lập.
- Live tracking cho đơn đang chạy.
- Modal chi tiết đơn với event timeline.

### 3) Giao diện nhà hàng
- Dashboard kiểu studio / operation board.
- Hero của quán với ảnh cover, rating, promo, phí ship, ETA.
- Queue đơn hàng chia 3 cột:
  - đơn mới
  - bếp đang chuẩn bị
  - đang giao
- Quản lý menu trực quan:
  - ảnh món
  - trạng thái đang bán / tạm ẩn
  - số lượng bán
  - rating
- Form thêm món mới có category, prep time, image URL.

### 4) Giao diện tài xế
- Dashboard kiểu app tài xế:
  - trạng thái online
  - xe đang dùng
  - ETA
  - pickup / dropoff
- Thẻ chuyến đi rõ ràng cho:
  - đơn mới được gán
  - đơn đang giao
  - lịch sử hoàn tất
- Modal chi tiết có:
  - tuyến đường
  - danh sách món
  - sự kiện giao hàng

### 5) Cơ sở dữ liệu / backend đã mở rộng
Bổ sung cột mới để hỗ trợ UI đẹp và gần thực tế hơn:

#### `restaurants`
- `cover_image_url`
- `cuisine_tags`
- `rating`
- `eta_min`
- `eta_max`
- `delivery_fee`
- `promo_text`

#### `menu_items`
- `category`
- `image_url`
- `rating`
- `sold_count`
- `prep_time_min`

#### `orders`
- `shipping_fee`
- `voucher_code`
- `voucher_discount`
- `eta_minutes`
- `estimated_delivery_at`

#### `order_events`
- lưu lịch sử trạng thái đơn theo từng sự kiện

### 6) API / logic mới
- Tính voucher giả lập ở backend.
- Tính ETA giả lập khi tạo đơn.
- Thêm endpoint lấy profile nhà hàng theo owner.
- Thêm endpoint chi tiết đơn cho tài xế.
- Thêm endpoint bật / tắt trạng thái bán của món ăn.

## File chính đã sửa
- `frontend/src/pages/Customer.jsx`
- `frontend/src/pages/Restaurant.jsx`
- `frontend/src/pages/Driver.jsx`
- `frontend/src/pages/Login.jsx`
- `frontend/src/App.css`
- `frontend/public/mock/*`
- `backend/seed.js`
- `backend/repositories/RestaurantRepository.js`
- `backend/repositories/MenuRepository.js`
- `backend/repositories/OrderRepository.js`
- `backend/services/CustomerService.js`
- `backend/services/RestaurantService.js`
- `backend/services/DriverService.js`
- `backend/controllers/RestaurantController.js`
- `backend/controllers/DriverController.js`
- `backend/routes/restaurant.js`
- `backend/routes/driver.js`
- `backend/food_demo.db`

## Cách chạy

### Backend
```bash
cd backend
npm install
node seed.js
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Tài khoản demo
- Khách hàng: `customer@test.com / 123456`
- Nhà hàng: `owner@test.com / 123456`
- Tài xế: `driver@test.com / 123456`

## Ghi chú
- Frontend đã build thành công trong môi trường chỉnh sửa.
- Backend source đã được cập nhật đầy đủ; SQLite database mẫu `food_demo.db` cũng đã được seed lại.
- Bản zip giao là source sạch, không kèm `node_modules`.
