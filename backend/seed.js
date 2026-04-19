const db = require('./db');

const statements = [
  `DROP TABLE IF EXISTS order_events`,
  `DROP TABLE IF EXISTS deliveries`,
  `DROP TABLE IF EXISTS order_items`,
  `DROP TABLE IF EXISTS orders`,
  `DROP TABLE IF EXISTS menu_items`,
  `DROP TABLE IF EXISTS restaurants`,
  `DROP TABLE IF EXISTS users`,

  `CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    vehicle_info TEXT,
    current_distance_km REAL DEFAULT 0
  )`,

  `CREATE TABLE restaurants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT,
    status TEXT DEFAULT 'OPEN',
    owner_id INTEGER,
    cover_image_url TEXT,
    cuisine_tags TEXT,
    rating REAL DEFAULT 4.5,
    eta_min INTEGER DEFAULT 20,
    eta_max INTEGER DEFAULT 30,
    delivery_fee REAL DEFAULT 15000,
    promo_text TEXT,
    FOREIGN KEY(owner_id) REFERENCES users(id)
  )`,

  `CREATE TABLE menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurant_id INTEGER,
    item_name TEXT NOT NULL,
    price REAL NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'Món chính',
    image_url TEXT,
    rating REAL DEFAULT 4.7,
    sold_count INTEGER DEFAULT 0,
    is_available INTEGER DEFAULT 1,
    FOREIGN KEY(restaurant_id) REFERENCES restaurants(id)
  )`,

  `CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    restaurant_id INTEGER NOT NULL,
    delivery_address TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    payment_status TEXT DEFAULT 'PENDING',
    status TEXT DEFAULT 'WAITING_RESTAURANT_CONFIRM',
    shipping_fee REAL DEFAULT 0,
    voucher_code TEXT,
    voucher_discount REAL DEFAULT 0,
    eta_minutes INTEGER DEFAULT 30,
    estimated_delivery_at TEXT,
    total_amount REAL DEFAULT 0,
    rejection_reason TEXT DEFAULT '',
    assigned_driver_id INTEGER,
    driver_response TEXT DEFAULT 'PENDING',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    delivered_at TEXT,
    FOREIGN KEY(customer_id) REFERENCES users(id),
    FOREIGN KEY(restaurant_id) REFERENCES restaurants(id),
    FOREIGN KEY(assigned_driver_id) REFERENCES users(id)
  )`,

  `CREATE TABLE order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    menu_item_id INTEGER,
    quantity INTEGER,
    price REAL,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(menu_item_id) REFERENCES menu_items(id)
  )`,

  `CREATE TABLE deliveries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    driver_id INTEGER,
    delivery_status TEXT DEFAULT 'WAITING',
    assigned_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(driver_id) REFERENCES users(id)
  )`,

  `CREATE TABLE order_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    event_type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status_snapshot TEXT,
    actor_role TEXT,
    actor_name TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id)
  )`,

  `INSERT INTO users (full_name, email, password, role, phone, address, vehicle_info, current_distance_km) VALUES
    ('Nguyễn Văn Bình', 'customer@test.com', '123456', 'customer', '0988000111', 'Số 1 Cầu Giấy, Hà Nội', NULL, 0),
    ('Cơm Tấm Owner', 'owner@test.com', '123456', 'restaurantOwner', '0909000111', '123 Nguyễn Trãi, Hà Nội', NULL, 0),
    ('Tài xế Minh', 'driver@test.com', '123456', 'driver', '0911000111', 'Gần quán', 'Xe máy Vision', 0.8),
    ('Tài xế Long', 'driver2@test.com', '123456', 'driver', '0911000222', 'Quanh quận Đống Đa', 'Xe máy Air Blade', 1.2),
    ('Tài xế Nam', 'driver3@test.com', '123456', 'driver', '0911000333', 'Quanh quận Thanh Xuân', 'Xe máy Sirius', 2.0),
    ('Bún Bò Owner', 'owner2@test.com', '123456', 'restaurantOwner', '0909000222', '45 Chùa Láng, Hà Nội', NULL, 0),
    ('Gà Rán Owner', 'owner3@test.com', '123456', 'restaurantOwner', '0909000333', '89 Trần Duy Hưng, Hà Nội', NULL, 0)`,

  `INSERT INTO restaurants (name, address, status, owner_id, cover_image_url, cuisine_tags, rating, eta_min, eta_max, delivery_fee, promo_text) VALUES
    ('Cơm Tấm Sài Gòn', '123 Nguyễn Trãi, Hà Nội', 'OPEN', 2, '/mock/restaurant-comtam.svg', 'Cơm tấm • Đồ nướng • Cơm văn phòng', 4.8, 18, 28, 18000, 'FREESHIP20 • Giảm phí giao hàng tối đa 20k'),
    ('Bún Bò Huế 1988', '45 Chùa Láng, Hà Nội', 'OPEN', 6, '/mock/restaurant-bunbo.svg', 'Bún bò • Món nước • Đậm vị Huế', 4.7, 22, 32, 16000, 'BUNBO20 • Giảm 20k cho món nước'),
    ('Gà Rán Seoul', '89 Trần Duy Hưng, Hà Nội', 'OPEN', 7, '/mock/restaurant-garan.svg', 'Gà rán • Burger • Combo', 4.9, 16, 26, 19000, 'GA30 • Giảm 30k cho combo')`,

  `INSERT INTO menu_items (restaurant_id, item_name, price, description, category, image_url, rating, sold_count, is_available) VALUES
    (1, 'Cơm tấm sườn', 45000, 'Sườn nướng, bì, chả, dưa leo và mỡ hành.', 'Món chính', '/mock/dish-comtam.svg', 4.9, 520, 1),
    (1, 'Trà đào', 20000, 'Mát lạnh, ít ngọt, topping đào miếng.', 'Đồ uống', '/mock/dish-tra-dao.svg', 4.8, 320, 1),
    (1, 'Canh rong biển', 15000, 'Ăn kèm thanh vị, nấu nóng theo từng đơn.', 'Ăn kèm', '/mock/dish-canh.svg', 4.7, 180, 1),
    (2, 'Bún bò đặc biệt', 55000, 'Nước dùng đậm vị, bò tái, chả cua và giò.', 'Món nước', '/mock/dish-bunbo.svg', 4.8, 410, 1),
    (2, 'Chả cua Huế', 22000, 'Ăn kèm bún bò, mềm và thơm.', 'Ăn kèm', '/mock/dish-cha-cua.svg', 4.7, 190, 1),
    (2, 'Trà tắc', 18000, 'Giải nhiệt, vị chua ngọt dễ uống.', 'Đồ uống', '/mock/dish-tra-tac.svg', 4.8, 280, 1),
    (3, 'Gà rán combo 2 miếng', 69000, 'Ăn kèm khoai tây và sốt cay ngọt.', 'Fast food', '/mock/dish-garan.svg', 4.9, 610, 1),
    (3, 'Burger gà cay', 59000, 'Vị cay nhẹ dễ ăn, bánh mềm.', 'Fast food', '/mock/dish-burger.svg', 4.8, 335, 1),
    (3, 'Pepsi lon', 15000, 'Đồ uống có ga dùng lạnh.', 'Đồ uống', '/mock/dish-pepsi.svg', 4.7, 450, 1)`,

  `INSERT INTO orders (
    customer_id, restaurant_id, delivery_address, payment_method, payment_status, status,
    shipping_fee, voucher_code, voucher_discount, eta_minutes, estimated_delivery_at, total_amount,
    rejection_reason, assigned_driver_id, driver_response, created_at, delivered_at
  ) VALUES
    (1, 1, 'Tòa nhà Detech, Cầu Giấy, Hà Nội', 'COD', 'COD_PENDING', 'WAITING_RESTAURANT_CONFIRM', 18000, 'FREESHIP20', 18000, 26, datetime('now', '+26 minutes'), 80000, '', NULL, 'PENDING', datetime('now', '-5 minutes'), NULL),
    (1, 1, 'Số 12 Trần Thái Tông, Hà Nội', 'BANK', 'PAID', 'DRIVER_ASSIGNED_WAITING_RESPONSE', 18000, 'COMTAM15', 15000, 24, datetime('now', '+24 minutes'), 83000, '', 3, 'PENDING', datetime('now', '-16 minutes'), NULL),
    (1, 1, 'Keangnam Landmark, Phạm Hùng, Hà Nội', 'COD', 'COD_PENDING', 'DELIVERING', 18000, NULL, 0, 20, datetime('now', '+20 minutes'), 63000, '', 3, 'ACCEPTED', datetime('now', '-28 minutes'), NULL),
    (1, 2, 'Ngõ 65 Phạm Ngọc Thạch, Hà Nội', 'COD', 'COD_PENDING', 'DELIVERED', 16000, 'BUNBO20', 20000, 27, datetime('now', '-3 minutes'), 71000, '', 3, 'ACCEPTED', datetime('now', '-80 minutes'), datetime('now', '-3 minutes'))`,

  `INSERT INTO order_items (order_id, menu_item_id, quantity, price) VALUES
    (1, 1, 1, 45000), (1, 2, 1, 20000), (1, 3, 1, 15000),
    (2, 1, 1, 45000), (2, 2, 1, 20000), (2, 3, 1, 15000),
    (3, 1, 1, 45000),
    (4, 4, 1, 55000), (4, 5, 1, 22000)`,

  `INSERT INTO deliveries (order_id, driver_id, delivery_status, assigned_at) VALUES
    (2, 3, 'WAITING_DRIVER_RESPONSE', datetime('now', '-4 minutes')),
    (3, 3, 'DELIVERING', datetime('now', '-18 minutes')),
    (4, 3, 'DELIVERED', datetime('now', '-50 minutes'))`,

  `INSERT INTO order_events (order_id, event_type, title, description, status_snapshot, actor_role, actor_name, created_at) VALUES
    (1, 'ORDER_CREATED', 'Đơn hàng đã được tạo', 'Khách hàng đặt 3 món và đang chờ nhà hàng xác nhận.', 'WAITING_RESTAURANT_CONFIRM', 'customer', 'Nguyễn Văn Bình', datetime('now', '-5 minutes')),

    (2, 'ORDER_CREATED', 'Đơn hàng đã được tạo', 'Khách hàng đặt 3 món và dùng voucher COMTAM15.', 'WAITING_RESTAURANT_CONFIRM', 'customer', 'Nguyễn Văn Bình', datetime('now', '-16 minutes')),
    (2, 'RESTAURANT_ACCEPTED', 'Nhà hàng đã xác nhận đơn', 'Bếp bắt đầu chuẩn bị món ăn.', 'CONFIRMED_PREPARING', 'restaurant', 'Cơm Tấm Sài Gòn', datetime('now', '-12 minutes')),
    (2, 'ORDER_PREPARED', 'Nhà hàng đã chuẩn bị xong', 'Đơn được gán cho tài xế Minh.', 'DRIVER_ASSIGNED_WAITING_RESPONSE', 'restaurant', 'Cơm Tấm Sài Gòn', datetime('now', '-4 minutes')),

    (3, 'ORDER_CREATED', 'Đơn hàng đã được tạo', 'Khách hàng đặt 1 phần cơm tấm sườn.', 'WAITING_RESTAURANT_CONFIRM', 'customer', 'Nguyễn Văn Bình', datetime('now', '-28 minutes')),
    (3, 'RESTAURANT_ACCEPTED', 'Nhà hàng đã xác nhận đơn', 'Bếp bắt đầu chuẩn bị món ăn.', 'CONFIRMED_PREPARING', 'restaurant', 'Cơm Tấm Sài Gòn', datetime('now', '-25 minutes')),
    (3, 'ORDER_PREPARED', 'Nhà hàng đã chuẩn bị xong', 'Đơn được gán cho tài xế Minh.', 'DRIVER_ASSIGNED_WAITING_RESPONSE', 'restaurant', 'Cơm Tấm Sài Gòn', datetime('now', '-18 minutes')),
    (3, 'DRIVER_ACCEPTED', 'Tài xế đã nhận đơn', 'Tài xế Minh đã đến quán và nhận đơn.', 'DRIVER_ACCEPTED', 'driver', 'Tài xế Minh', datetime('now', '-16 minutes')),
    (3, 'DELIVERY_STARTED', 'Tài xế bắt đầu giao hàng', 'Đơn đang trên đường đến địa chỉ của khách.', 'DELIVERING', 'driver', 'Tài xế Minh', datetime('now', '-8 minutes')),

    (4, 'ORDER_CREATED', 'Đơn hàng đã được tạo', 'Khách hàng đặt bún bò và chả cua.', 'WAITING_RESTAURANT_CONFIRM', 'customer', 'Nguyễn Văn Bình', datetime('now', '-80 minutes')),
    (4, 'RESTAURANT_ACCEPTED', 'Nhà hàng đã xác nhận đơn', 'Bếp bắt đầu chuẩn bị món ăn.', 'CONFIRMED_PREPARING', 'restaurant', 'Bún Bò Huế 1988', datetime('now', '-72 minutes')),
    (4, 'ORDER_PREPARED', 'Nhà hàng đã chuẩn bị xong', 'Đơn được gán cho tài xế Minh.', 'DRIVER_ASSIGNED_WAITING_RESPONSE', 'restaurant', 'Bún Bò Huế 1988', datetime('now', '-60 minutes')),
    (4, 'DRIVER_ACCEPTED', 'Tài xế đã nhận đơn', 'Tài xế Minh xác nhận đơn.', 'DRIVER_ACCEPTED', 'driver', 'Tài xế Minh', datetime('now', '-56 minutes')),
    (4, 'DELIVERY_STARTED', 'Tài xế bắt đầu giao hàng', 'Đơn đang trên đường đến khách.', 'DELIVERING', 'driver', 'Tài xế Minh', datetime('now', '-36 minutes')),
    (4, 'DELIVERED', 'Đơn hàng đã giao thành công', 'Khách hàng đã nhận món.', 'DELIVERED', 'driver', 'Tài xế Minh', datetime('now', '-3 minutes'))`
];

function runStatements(index = 0) {
  if (index >= statements.length) {
    console.log('Seed data completed');
    db.close();
    return;
  }

  db.run(statements[index], (err) => {
    if (err) {
      console.error('Seed error:', err.message);
      db.close();
      return;
    }
    runStatements(index + 1);
  });
}

runStatements();
