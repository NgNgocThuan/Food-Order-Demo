import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const statusLabel = {
  WAITING_RESTAURANT_CONFIRM: 'Chờ nhà hàng xác nhận',
  CONFIRMED_PREPARING: 'Nhà hàng đang chuẩn bị',
  REJECTED: 'Đơn bị từ chối',
  DRIVER_ASSIGNED_WAITING_RESPONSE: 'Đang gọi tài xế',
  DRIVER_ACCEPTED: 'Tài xế đã nhận đơn',
  DELIVERING: 'Đang giao hàng',
  DELIVERED: 'Đã giao thành công',
  DRIVER_REJECTED_REASSIGNING: 'Đang gán lại tài xế',
};

const timelineSteps = [
  { key: 'WAITING_RESTAURANT_CONFIRM', label: 'Tạo đơn' },
  { key: 'CONFIRMED_PREPARING', label: 'Bếp chuẩn bị' },
  { key: 'DRIVER_ASSIGNED_WAITING_RESPONSE', label: 'Gọi tài xế' },
  { key: 'DELIVERING', label: 'Đang giao' },
  { key: 'DELIVERED', label: 'Hoàn tất' },
];

const statusOrderMap = {
  WAITING_RESTAURANT_CONFIRM: 0,
  CONFIRMED_PREPARING: 1,
  DRIVER_ASSIGNED_WAITING_RESPONSE: 2,
  DRIVER_ACCEPTED: 2,
  DRIVER_REJECTED_REASSIGNING: 2,
  DELIVERING: 3,
  DELIVERED: 4,
};

const restaurantVouchers = {
  1: [
    { code: 'FREESHIP20', title: 'Freeship 20K', description: 'Giảm trực tiếp phí giao hàng', tag: 'Freeship' },
    { code: 'COMTAM15', title: 'Giảm 15K', description: 'Đơn từ 60K', tag: 'Best seller' },
  ],
  2: [
    { code: 'FREESHIP20', title: 'Freeship 20K', description: 'Áp dụng toàn quán', tag: 'Hot' },
    { code: 'BUNBO20', title: 'Giảm 20K', description: 'Đơn từ 70K', tag: 'Món nước' },
  ],
  3: [
    { code: 'FREESHIP20', title: 'Freeship 20K', description: 'Giảm phí giao hàng', tag: 'Tiết kiệm' },
    { code: 'GA30', title: 'Giảm 30K', description: 'Đơn fast food từ 90K', tag: 'Combo' },
  ],
};

function formatPrice(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} đ`;
}

function formatTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('vi-VN');
}

function relativeEta(estimatedDeliveryAt) {
  if (!estimatedDeliveryAt) return 'Đang tính ETA';
  const diff = Math.max(
    0,
    Math.round((new Date(estimatedDeliveryAt).getTime() - Date.now()) / 60000)
  );
  return diff > 0 ? `${diff} phút nữa` : 'Sắp đến nơi';
}

function getTimelineState(orderStatus, stepKey) {
  if (orderStatus === 'REJECTED') return 'rejected';
  const current = statusOrderMap[orderStatus] ?? -1;
  const step = timelineSteps.findIndex((s) => s.key === stepKey);
  if (step < current) return 'done';
  if (step === current) return 'active';
  return 'todo';
}

function OrderTimeline({ status }) {
  return (
    <div className="timeline modern-timeline">
      {timelineSteps.map((step, index) => {
        const state = getTimelineState(status, step.key);
        return (
          <div className={`timeline-step timeline-step--${state}`} key={step.key}>
            <div className="timeline-step__line" />
            <div className="timeline-step__dot">{index + 1}</div>
            <div className="timeline-step__label">{step.label}</div>
          </div>
        );
      })}
    </div>
  );
}

function EventTimeline({ events = [] }) {
  return (
    <div className="event-timeline">
      {events.map((event) => (
        <div className="event-timeline__item" key={event.id}>
          <div className="event-timeline__dot" />
          <div className="event-timeline__content">
            <div className="event-timeline__head">
              <strong>{event.title}</strong>
              <span>{formatTime(event.created_at)}</span>
            </div>
            <p>{event.description}</p>
            <small>{event.actor_name || event.actor_role || 'Hệ thống'}</small>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Customer({ user, onLogout }) {
  const [restaurants, setRestaurants] = useState([]);
  const [menus, setMenus] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [address, setAddress] = useState(user.address || 'Hà Nội');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [restaurantKeyword, setRestaurantKeyword] = useState('');
  const [foodKeyword, setFoodKeyword] = useState('');
  const [selectedVoucherCode, setSelectedVoucherCode] = useState('');

  const loadRestaurants = useCallback(async () => {
    const res = await api.get('/customer/restaurants');
    setRestaurants(res.data);
  }, []);

  const loadOrders = useCallback(async () => {
    const res = await api.get(`/customer/orders/${user.id}`);
    setOrders(res.data);
  }, [user.id]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadRestaurants();
      loadOrders();
    });

    const timer = setInterval(() => {
      loadOrders();
    }, 3000);

    return () => clearInterval(timer);
  }, [loadOrders, loadRestaurants]);

  const filteredRestaurants = useMemo(() => {
    const k = restaurantKeyword.trim().toLowerCase();
    if (!k) return restaurants;
    return restaurants.filter((r) =>
      [r.name, r.address, r.cuisine_tags].join(' ').toLowerCase().includes(k)
    );
  }, [restaurants, restaurantKeyword]);

  const filteredMenus = useMemo(() => {
    const k = foodKeyword.trim().toLowerCase();
    if (!k) return menus;
    return menus.filter((menu) =>
      [menu.item_name, menu.description, menu.category].join(' ').toLowerCase().includes(k)
    );
  }, [menus, foodKeyword]);

  const availableVouchers = useMemo(
    () => (selectedRestaurant ? restaurantVouchers[selectedRestaurant.id] || [] : []),
    [selectedRestaurant]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const shippingFee = selectedRestaurant ? Number(selectedRestaurant.delivery_fee || 0) : 0;

  const selectedVoucher = useMemo(
    () =>
      availableVouchers.find((voucher) => voucher.code === selectedVoucherCode) || null,
    [availableVouchers, selectedVoucherCode]
  );

  const voucherDiscount = useMemo(() => {
    if (!selectedVoucher) return 0;
    if (selectedVoucher.code === 'FREESHIP20') return Math.min(20000, shippingFee);
    if (selectedVoucher.code === 'COMTAM15' && subtotal >= 60000) return 15000;
    if (selectedVoucher.code === 'BUNBO20' && subtotal >= 70000) return 20000;
    if (selectedVoucher.code === 'GA30' && subtotal >= 90000) return 30000;
    return 0;
  }, [selectedVoucher, subtotal, shippingFee]);

  const grandTotal = Math.max(0, subtotal + shippingFee - voucherDiscount);

  const groupedMenus = useMemo(() => {
    return filteredMenus.reduce((acc, item) => {
      const category = item.category || 'Món chính';
      if (!acc[category]) acc[category] = [];
      acc[category].push(item);
      return acc;
    }, {});
  }, [filteredMenus]);

  const orderStats = useMemo(
    () => ({
      active: orders.filter((o) => !['DELIVERED', 'REJECTED'].includes(o.status)).length,
      delivered: orders.filter((o) => o.status === 'DELIVERED').length,
      total: orders.length,
    }),
    [orders]
  );

  const loadMenu = async (restaurant) => {
    const res = await api.get(`/customer/restaurants/${restaurant.id}/menu`);
    setMenus(res.data);
    setSelectedRestaurant(restaurant);
    setFoodKeyword('');
    setCart([]);
    const vouchers = restaurantVouchers[restaurant.id] || [];
    setSelectedVoucherCode(vouchers[0]?.code || '');
  };

  const addToCart = (item) => {
    setCart((prev) => {
      const found = prev.find((x) => x.menu_item_id === item.id);
      if (found) {
        return prev.map((x) =>
          x.menu_item_id === item.id ? { ...x, quantity: x.quantity + 1 } : x
        );
      }
      return [
        ...prev,
        {
          menu_item_id: item.id,
          item_name: item.item_name,
          price: Number(item.price),
          quantity: 1,
          image_url: item.image_url,
          prep_time_min: item.prep_time_min,
        },
      ];
    });
  };

  const updateQty = (menuItemId, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.menu_item_id === menuItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const placeOrder = async () => {
    if (!selectedRestaurant) return alert('Vui lòng chọn nhà hàng.');
    if (!cart.length) return alert('Giỏ hàng đang trống.');

    try {
      await api.post('/customer/orders', {
        customer_id: user.id,
        restaurant_id: selectedRestaurant.id,
        delivery_address: address,
        payment_method: paymentMethod,
        voucher_code: selectedVoucherCode || null,
        items: cart,
      });
      alert('Đặt hàng thành công. Hãy xem timeline sự kiện ở phần đơn hàng bên dưới.');
      setCart([]);
      await loadOrders();
    } catch (error) {
      alert(error?.response?.data?.message || 'Không thể đặt hàng');
    }
  };

  const openOrderDetail = async (orderId) => {
    const res = await api.get(`/customer/orders/${user.id}/${orderId}/detail`);
    setSelectedOrder(res.data);
  };

  const latestActiveOrder = orders.find(
    (order) => !['DELIVERED', 'REJECTED'].includes(order.status)
  );

  return (
    <div className="dashboard-page dashboard-page--customer">
      <header className="topbar glass topbar--brand">
        <div>
          <div className="eyebrow">Food-Order-Demo</div>
          <h1>Chào {user.full_name}</h1>
          <p className="topbar-subtitle">
            Tìm kiếm quán, xem ảnh món, áp voucher, kiểm tra ETA và theo dõi trạng thái đơn qua các sự kiện.
          </p>
        </div>
        <button className="ghost-btn" onClick={onLogout}>
          Đăng xuất
        </button>
      </header>

      <section className="hero-banner glass hero-banner--food">
        <div className="hero-banner__content">
          
          
          <div className="hero-tags">
            <span className="chip chip-soft">⭐ Rating thực đơn</span>
            <span className="chip chip-soft">🎁 Voucher theo quán</span>
            <span className="chip chip-soft">📍 ETA dự kiến</span>
          </div>
        </div>
        <div className="hero-banner__cards">
          <div className="hero-mini-card">
            <span>Đơn đang chạy</span>
            <strong>{orderStats.active}</strong>
          </div>
          <div className="hero-mini-card">
            <span>Món trong giỏ</span>
            <strong>{cartCount}</strong>
          </div>
          <div className="hero-mini-card">
            <span>Đã giao</span>
            <strong>{orderStats.delivered}</strong>
          </div>
        </div>
      </section>

      <section className="customer-app-layout">
        <div className="customer-main">
          <section className="panel glass">
            <div className="panel-head panel-head--stacked">
              <div>
                <h3>Quán nổi bật gần bạn</h3>
                <p className="panel-subtitle">Tìm theo tên quán, món hoặc khu vực.</p>
              </div>
              <input
                value={restaurantKeyword}
                onChange={(e) => setRestaurantKeyword(e.target.value)}
                placeholder="Ví dụ: cơm tấm, bún bò, Trần Duy Hưng..."
              />
            </div>

            <div className="restaurant-grid restaurant-grid--wide">
              {filteredRestaurants.map((restaurant) => (
                <button
                  type="button"
                  className={`restaurant-card restaurant-card--image ${
                    selectedRestaurant?.id === restaurant.id ? 'restaurant-card--active' : ''
                  }`}
                  key={restaurant.id}
                  onClick={() => loadMenu(restaurant)}
                >
                  <div className="restaurant-card__image-wrap">
                    <img
                      src={restaurant.cover_image_url}
                      alt={restaurant.name}
                      className="restaurant-card__image"
                    />
                    <span className="restaurant-card__badge">{restaurant.promo_text}</span>
                  </div>
                  <div className="restaurant-card__content">
                    <div className="restaurant-card__meta">
                      <div>
                        <h4>{restaurant.name}</h4>
                        <p>{restaurant.address}</p>
                      </div>
                      <span className="restaurant-rating">
                        ⭐ {Number(restaurant.rating).toFixed(1)}
                      </span>
                    </div>
                    <div className="restaurant-card__footer restaurant-card__footer--muted">
                      <span>{restaurant.cuisine_tags}</span>
                      <strong>
                        {restaurant.eta_min} - {restaurant.eta_max} phút
                      </strong>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="panel glass">
            <div className="panel-head panel-head--split-mobile">
              <div>
                <h3>
                  {selectedRestaurant
                    ? `Menu của ${selectedRestaurant.name}`
                    : 'Chọn quán để xem menu'}
                </h3>
                <p className="panel-subtitle">
                  {selectedRestaurant
                    ? `Giao dự kiến ${selectedRestaurant.eta_min} - ${selectedRestaurant.eta_max} phút • Phí ship ${formatPrice(selectedRestaurant.delivery_fee)}`
                    : 'Các món ăn sẽ hiển thị ngay sau khi chọn quán.'}
                </p>
              </div>
              <input
                value={foodKeyword}
                onChange={(e) => setFoodKeyword(e.target.value)}
                placeholder="Tìm món, đồ uống, món kèm..."
                disabled={!selectedRestaurant}
              />
            </div>

            {!selectedRestaurant && (
              <div className="empty-state empty-state--big">
                Chọn một nhà hàng ở phía trên để xem thực đơn, voucher và thêm món vào giỏ.
              </div>
            )}

            {!!selectedRestaurant && (
              <>
                <div className="selected-restaurant-banner">
                  <span>🎁 Voucher nổi bật: {selectedRestaurant.promo_text}</span>
                </div>

                <div className="menu-category-list">
                  {Object.entries(groupedMenus).map(([category, items]) => (
                    <div className="menu-category" key={category}>
                      <div className="menu-category__head">
                        <h4>{category}</h4>
                        <span>{items.length} món</span>
                      </div>

                      <div className="food-grid">
                        {items.map((item) => (
                          <article className="food-card food-card--visual" key={item.id}>
                            <img
                              src={item.image_url || '/mock/dish-default.svg'}
                              alt={item.item_name}
                              className="food-card__photo"
                            />
                            <div className="food-card__meta">
                              <span>{item.category}</span>
                              <span>
                                ⭐ {Number(item.rating || 4.8).toFixed(1)} • {item.sold_count || 0}+ đã bán
                              </span>
                            </div>
                            <div className="food-card__body">
                              <h5>{item.item_name}</h5>
                              <p>{item.description}</p>
                            </div>
                            <div className="food-card__footer">
                              <div>
                                <strong>{formatPrice(item.price)}</strong>
                                <small>{item.prep_time_min} phút chuẩn bị</small>
                              </div>
                              <button className="add-btn" onClick={() => addToCart(item)}>
                                + Thêm
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="panel glass">
            <div className="panel-head">
              <div>
                <h3>Đơn hàng của bạn</h3>
                <p className="panel-subtitle">
                  Bấm vào từng đơn để xem chi tiết sự kiện và timeline.
                </p>
              </div>
              <span className="chip chip-outline">{orderStats.total} đơn</span>
            </div>

            <div className="order-feed">
              {orders.length === 0 && <div className="empty-state">Bạn chưa có đơn nào.</div>}
              {orders.map((order) => (
                <article className="order-feed-card" key={order.id}>
                  <div className="order-feed-card__top">
                    <div>
                      <h4>
                        #{order.id} • {order.restaurant_name}
                      </h4>
                      <p>
                        {formatTime(order.created_at)} • Tổng {formatPrice(order.total_amount)}
                      </p>
                    </div>
                    <span
                      className={`status-pill ${
                        order.status === 'WAITING_RESTAURANT_CONFIRM'
                          ? 'status-pill--warning'
                          : ''
                      }`}
                    >
                      {statusLabel[order.status] || order.status}
                    </span>
                  </div>

                  <div className="order-feed-card__meta">
                    <span>📍 {order.delivery_address}</span>
                    <span>🕒 Giao trước {formatTime(order.estimated_delivery_at)}</span>
                    <span>🎟️ {order.voucher_code || 'Không dùng voucher'}</span>
                  </div>

                  <div className="timeline-wrap">
                    <OrderTimeline status={order.status} />
                  </div>

                  <div className="order-feed-card__actions">
                    <button className="ghost-btn" onClick={() => openOrderDetail(order.id)}>
                      Xem chi tiết
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="customer-sidebar">
          <div className="customer-sidebar__inner">
            <section className="panel glass cart-panel">
              <div className="panel-head">
                <div>
                  <h3>Giỏ hàng</h3>
                  <p className="panel-subtitle">Giỏ hàng sticky kiểu app thật.</p>
                </div>
                <span className="checkout-count">{cartCount}</span>
              </div>

              {selectedRestaurant && (
                <div className="selected-restaurant-banner selected-restaurant-banner--compact">
                  {selectedRestaurant.name}
                </div>
              )}

              <div className="cart-items-list">
                {cart.length === 0 && <div className="empty-state">Chưa có món nào trong giỏ.</div>}
                {cart.map((item) => (
                  <div className="cart-line cart-line--visual" key={item.menu_item_id}>
                    <img
                      src={item.image_url || '/mock/dish-default.svg'}
                      alt={item.item_name}
                      className="cart-line__thumb"
                    />
                    <div className="cart-line__main">
                      <strong>{item.item_name}</strong>
                      <span>{formatPrice(item.price)}</span>
                      <small>{item.prep_time_min} phút chuẩn bị</small>
                    </div>
                    <div className="qty-box">
                      <button className="qty-btn" onClick={() => updateQty(item.menu_item_id, -1)}>
                        -
                      </button>
                      <span>{item.quantity}</span>
                      <button className="qty-btn" onClick={() => updateQty(item.menu_item_id, 1)}>
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {!!selectedRestaurant && (
                <div className="voucher-block">
                  <label>Voucher của quán</label>
                  <div className="voucher-list">
                    {availableVouchers.map((voucher) => (
                      <button
                        type="button"
                        key={voucher.code}
                        className={`voucher-card ${
                          selectedVoucherCode === voucher.code ? 'voucher-card--active' : ''
                        }`}
                        onClick={() => setSelectedVoucherCode(voucher.code)}
                      >
                        <strong>{voucher.title}</strong>
                        <span>{voucher.description}</span>
                        <small>{voucher.tag}</small>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="checkout-fields">
                <label>Địa chỉ giao hàng</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Nhập địa chỉ giao hàng"
                />
                <label>Phương thức thanh toán</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="COD">Thanh toán khi nhận hàng</option>
                  <option value="BANK">Thanh toán online</option>
                </select>
              </div>

              <div className="checkout-summary">
                <div className="total-row">
                  <span>Tạm tính</span>
                  <strong>{formatPrice(subtotal)}</strong>
                </div>
                <div className="total-row">
                  <span>Phí giao hàng</span>
                  <strong>{formatPrice(shippingFee)}</strong>
                </div>
                <div className="total-row total-row--discount">
                  <span>Voucher</span>
                  <strong>- {formatPrice(voucherDiscount)}</strong>
                </div>
                <div className="total-row total-row--grand">
                  <span>Tổng cộng</span>
                  <strong>{formatPrice(grandTotal)}</strong>
                </div>
              </div>

              <button className="primary-btn order-cta" onClick={placeOrder}>
                Đặt đơn ngay
              </button>
            </section>

            {latestActiveOrder && (
              <section className="panel glass live-order-panel">
                <div className="panel-head">
                  <div>
                    <h3>Theo dõi nhanh đơn đang chạy</h3>
                    <p className="panel-subtitle">Khối nổi bật kiểu live tracking.</p>
                  </div>
                </div>

                <article className="live-order-card">
                  <div className="live-order-card__head">
                    <div>
                      <strong>{latestActiveOrder.restaurant_name}</strong>
                      <p>{statusLabel[latestActiveOrder.status] || latestActiveOrder.status}</p>
                    </div>
                    <span className="chip chip-accent">
                      ETA {relativeEta(latestActiveOrder.estimated_delivery_at)}
                    </span>
                  </div>

                  <div className="live-order-card__route">
                    <div className="route-stop">
                      <span className="route-stop__dot" />
                      <div>
                        <strong>Nhà hàng</strong>
                        <p>{latestActiveOrder.restaurant_name}</p>
                      </div>
                    </div>

                    <div className="route-stop route-stop--destination">
                      <span className="route-stop__dot" />
                      <div>
                        <strong>Điểm giao</strong>
                        <p>{latestActiveOrder.delivery_address}</p>
                      </div>
                    </div>
                  </div>

                  <div className="timeline-wrap">
                    <OrderTimeline status={latestActiveOrder.status} />
                  </div>

                  <button
                    className="ghost-btn ghost-btn--full"
                    onClick={() => openOrderDetail(latestActiveOrder.id)}
                  >
                    Mở chi tiết đơn
                  </button>
                </article>
              </section>
            )}
          </div>
        </aside>
      </section>

      {selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <div className="modal-card large" onClick={(e) => e.stopPropagation()}>
            <div className="panel-head">
              <div>
                <h3>Chi tiết đơn #{selectedOrder.id}</h3>
                <p className="panel-subtitle">
                  {selectedOrder.restaurant_name} •{' '}
                  {statusLabel[selectedOrder.status] || selectedOrder.status}
                </p>
              </div>
              <button className="ghost-btn" onClick={() => setSelectedOrder(null)}>
                Đóng
              </button>
            </div>

            <div className="detail-grid">
              <div className="detail-column">
                <section className="detail-section">
                  <h4>Tóm tắt đơn hàng</h4>
                  <div className="info-box">
                    <p>
                      <strong>Địa chỉ giao:</strong> {selectedOrder.delivery_address}
                    </p>
                    <p>
                      <strong>Thời gian tạo:</strong> {formatTime(selectedOrder.created_at)}
                    </p>
                    <p>
                      <strong>ETA dự kiến:</strong> {formatTime(selectedOrder.estimated_delivery_at)}
                    </p>
                    <p>
                      <strong>Tài xế:</strong> {selectedOrder.driver_name || 'Chưa có tài xế'}
                    </p>
                    <p>
                      <strong>Voucher:</strong> {selectedOrder.voucher_code || 'Không dùng'}
                    </p>
                  </div>
                </section>

                <section className="detail-section">
                  <h4>Món ăn trong đơn</h4>
                  <div className="card-list compact">
                    {selectedOrder.items.map((item) => (
                      <div className="mini-card mini-card--photo" key={item.id}>
                        <img
                          src={item.image_url || '/mock/dish-default.svg'}
                          alt={item.item_name}
                          className="mini-card__thumb"
                        />
                        <div>
                          <strong>{item.item_name}</strong>
                          <p>
                            {item.quantity} x {formatPrice(item.price)}
                          </p>
                        </div>
                        <span>{formatPrice(item.quantity * item.price)}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="detail-column">
                <section className="detail-section">
                  <h4>Tiến trình giao hàng</h4>
                  <div className="timeline-wrap">
                    <OrderTimeline status={selectedOrder.status} />
                  </div>
                  {selectedOrder.status === 'REJECTED' && (
                    <div className="timeline-rejected-note">
                      Đơn đã bị từ chối.{' '}
                      {selectedOrder.rejection_reason || 'Vui lòng đặt lại món khác.'}
                    </div>
                  )}
                </section>

                <section className="detail-section">
                  <h4>Sự kiện trạng thái</h4>
                  <EventTimeline events={selectedOrder.events} />
                </section>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}