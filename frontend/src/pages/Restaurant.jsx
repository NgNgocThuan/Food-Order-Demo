import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const statusLabel = {
  WAITING_RESTAURANT_CONFIRM: 'Đơn mới',
  CONFIRMED_PREPARING: 'Đang chuẩn bị',
  REJECTED: 'Đã từ chối',
  DRIVER_ASSIGNED_WAITING_RESPONSE: 'Đang chờ tài xế',
  DRIVER_ACCEPTED: 'Tài xế đã nhận',
  DELIVERING: 'Đang giao',
  DELIVERED: 'Đã giao thành công',
};

function formatPrice(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} đ`;
}

function formatTime(value) {
  return value ? new Date(value).toLocaleString('vi-VN') : '—';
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

export default function Restaurant({ user, onLogout }) {
  const [restaurant, setRestaurant] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [menuForm, setMenuForm] = useState({
    itemName: '',
    price: '',
    description: '',
    category: '',
    imageUrl: '',
  });

  const loadProfile = useCallback(async () => {
    const res = await api.get(`/restaurant/profile/by-owner/${user.id}`);
    setRestaurant(res.data);
  }, [user.id]);

  const loadOrders = useCallback(async () => {
    const res = await api.get(`/restaurant/orders/by-owner/${user.id}`);
    setOrders(res.data);
  }, [user.id]);

  const loadMenu = useCallback(async () => {
    const res = await api.get(`/restaurant/menu/by-owner/${user.id}`);
    setMenuItems(res.data);
  }, [user.id]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadProfile();
      loadOrders();
      loadMenu();
    });
    const timer = setInterval(() => {
      loadOrders();
      loadMenu();
    }, 3000);
    return () => clearInterval(timer);
  }, [loadMenu, loadOrders, loadProfile]);

  const openOrderDetail = async (orderId) => {
    const res = await api.get(`/restaurant/orders/${orderId}/detail`);
    setSelectedOrder(res.data);
    setRejectReason('');
  };

  const acceptOrder = async (orderId) => {
    await api.put(`/restaurant/orders/${orderId}/accept`);
    loadOrders();
    if (selectedOrder?.id === orderId) openOrderDetail(orderId);
  };

  const rejectOrder = async (orderId) => {
    if (!rejectReason.trim()) return alert('Vui lòng nhập lý do từ chối.');
    await api.put(`/restaurant/orders/${orderId}/reject`, { reason: rejectReason });
    setSelectedOrder(null);
    setRejectReason('');
    loadOrders();
  };

  const markPrepared = async (orderId) => {
    const res = await api.put(`/restaurant/orders/${orderId}/prepared`);
    alert(`${res.data.message}. Tài xế được gán: ${res.data.driver.full_name}`);
    loadOrders();
    if (selectedOrder?.id === orderId) openOrderDetail(orderId);
  };

  const addMenuItem = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/restaurant/menu/by-owner/${user.id}`, menuForm);
      setMenuForm({
        itemName: '',
        price: '',
        description: '',
        category: '',
        imageUrl: '',
      });
      loadMenu();
      alert('Thêm món ăn thành công');
    } catch (error) {
      alert(error?.response?.data?.message || 'Không thể thêm món ăn');
    }
  };

  const toggleMenuItem = async (itemId) => {
    await api.put(`/restaurant/menu/by-owner/${user.id}/${itemId}/toggle`);
    loadMenu();
  };

  const newOrders = orders.filter((o) => o.status === 'WAITING_RESTAURANT_CONFIRM');
  const preparingOrders = orders.filter((o) => o.status === 'CONFIRMED_PREPARING');
  const deliveringOrders = orders.filter((o) => ['DRIVER_ASSIGNED_WAITING_RESPONSE', 'DRIVER_ACCEPTED', 'DELIVERING'].includes(o.status));
  const revenue = orders.filter((o) => o.status === 'DELIVERED').reduce((sum, item) => sum + Number(item.total_amount), 0);

  const bestSeller = useMemo(() => [...menuItems].sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0)).slice(0, 3), [menuItems]);

  return (
    <div className="dashboard-page">
      <header className="topbar glass topbar--brand">
        <div>
          <div className="eyebrow">Restaurant studio</div>
          <h1>{restaurant?.name || user.full_name}</h1>
          <p className="topbar-subtitle"></p>
        </div>
        <button className="ghost-btn" onClick={onLogout}>Đăng xuất</button>
      </header>

      {restaurant && (
        <section className="store-hero glass">
          <img src={restaurant.cover_image_url} alt={restaurant.name} className="store-hero__image" />
          <div className="store-hero__content">
            <span className="chip chip-accent">⭐ {Number(restaurant.rating).toFixed(1)} rating</span>
            <h2>{restaurant.name}</h2>
            <p>{restaurant.address} • {restaurant.cuisine_tags}</p>
            <div className="store-hero__meta">
              <span>🚚 Ship {formatPrice(restaurant.delivery_fee)}</span>
              <span>🕒 {restaurant.eta_min} - {restaurant.eta_max} phút</span>
              <span>🎁 {restaurant.promo_text}</span>
            </div>
          </div>
        </section>
      )}

      <section className="stats-grid">
        <div className="stat-card">
          <span>Đơn mới</span>
          <strong>{newOrders.length}</strong>
        </div>
        <div className="stat-card">
          <span>Đang chuẩn bị</span>
          <strong>{preparingOrders.length}</strong>
        </div>
        <div className="stat-card">
          <span>Đang giao / chờ shipper</span>
          <strong>{deliveringOrders.length}</strong>
        </div>
        <div className="stat-card">
          <span>Doanh thu demo</span>
          <strong>{formatPrice(revenue)}</strong>
        </div>
      </section>

      <section className="studio-layout">
        <div className="studio-main">
          <section className="panel glass">
            <div className="panel-head">
              <div>
                <h3>Queue xử lý đơn hàng</h3>
                <p className="panel-subtitle">Phân tách rõ đơn mới, bếp và giao hàng để demo trực quan.</p>
              </div>
            </div>

            <div className="kanban-grid">
              <div className="kanban-column">
                <div className="kanban-column__head"><strong>🆕 Đơn mới</strong><span>{newOrders.length}</span></div>
                {newOrders.length === 0 && <div className="empty-state">Không có đơn mới.</div>}
                {newOrders.map((order) => (
                  <article className="order-card order-card--new" key={order.id}>
                    <div className="order-card__head">
                      <div>
                        <h4>#{order.id} • {order.customer_name}</h4>
                        <p>{order.customer_phone}</p>
                      </div>
                      <span className="status-pill status-pill--warning">{statusLabel[order.status]}</span>
                    </div>
                    <div className="order-card__body grid-two">
                      <p><strong>Địa chỉ:</strong> {order.delivery_address}</p>
                      <p><strong>Tổng:</strong> {formatPrice(order.total_amount)}</p>
                      <p><strong>ETA:</strong> {order.eta_minutes} phút</p>
                      <p><strong>Voucher:</strong> {order.voucher_code || 'Không dùng'}</p>
                    </div>
                    <div className="order-card__actions">
                      <button className="success-btn" onClick={() => acceptOrder(order.id)}>Xác nhận</button>
                      <button className="ghost-btn" onClick={() => openOrderDetail(order.id)}>Chi tiết</button>
                    </div>
                  </article>
                ))}
              </div>

              <div className="kanban-column">
                <div className="kanban-column__head"><strong>🍳 Bếp đang làm</strong><span>{preparingOrders.length}</span></div>
                {preparingOrders.length === 0 && <div className="empty-state">Chưa có món nào đang chuẩn bị.</div>}
                {preparingOrders.map((order) => (
                  <article className="order-card" key={order.id}>
                    <div className="order-card__head">
                      <div>
                        <h4>#{order.id} • {order.customer_name}</h4>
                        <p>Đặt lúc {formatTime(order.created_at)}</p>
                      </div>
                      <span className="status-pill">{statusLabel[order.status]}</span>
                    </div>
                    <div className="order-card__body grid-two">
                      <p><strong>Giao tới:</strong> {order.delivery_address}</p>
                      <p><strong>Tổng:</strong> {formatPrice(order.total_amount)}</p>
                    </div>
                    <div className="order-card__actions">
                      <button className="primary-btn" onClick={() => markPrepared(order.id)}>Đã chuẩn bị xong</button>
                      <button className="ghost-btn" onClick={() => openOrderDetail(order.id)}>Chi tiết</button>
                    </div>
                  </article>
                ))}
              </div>

              <div className="kanban-column">
                <div className="kanban-column__head"><strong>🛵 Đang giao</strong><span>{deliveringOrders.length}</span></div>
                {deliveringOrders.length === 0 && <div className="empty-state">Chưa có đơn nào ở khâu giao hàng.</div>}
                {deliveringOrders.map((order) => (
                  <article className="order-card" key={order.id}>
                    <div className="order-card__head">
                      <div>
                        <h4>#{order.id} • {order.customer_name}</h4>
                        <p>{order.driver_name || 'Đang chờ tài xế'}</p>
                      </div>
                      <span className="status-pill">{statusLabel[order.status] || order.status}</span>
                    </div>
                    <div className="order-card__body grid-two">
                      <p><strong>Khách:</strong> {order.customer_phone}</p>
                      <p><strong>ETA:</strong> {formatTime(order.estimated_delivery_at)}</p>
                    </div>
                    <div className="order-card__actions">
                      <button className="ghost-btn" onClick={() => openOrderDetail(order.id)}>Chi tiết</button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="panel glass">
            <div className="panel-head">
              <div>
                <h3>Menu trực quan</h3>
                <p className="panel-subtitle">Có ảnh món, rating, số lượng bán và bật tắt đang bán.</p>
              </div>
            </div>

            <div className="menu-management-grid">
              {menuItems.map((item) => (
                <article className={`menu-management-card ${item.is_available ? '' : 'menu-management-card--off'}`} key={item.id}>
                  <img src={item.image_url || '/mock/dish-default.svg'} alt={item.item_name} className="menu-management-card__image" />
                  <div className="menu-management-card__body">
                    <div className="menu-management-card__top">
                      <div>
                        <h4>{item.item_name}</h4>
                        <p>{item.category}</p>
                      </div>
                      <span className={`chip ${item.is_available ? 'chip-soft' : 'chip-outline'}`}>
                        {item.is_available ? 'Đang bán' : 'Tạm ẩn'}
                      </span>
                    </div>
                    <p>{item.description}</p>
                    <div className="menu-management-card__meta">
                      <span>⭐ {Number(item.rating || 4.8).toFixed(1)}</span>
                      <span>{item.sold_count || 0}+ đã bán</span>
            
                    </div>
                    <div className="menu-management-card__footer">
                      <strong>{formatPrice(item.price)}</strong>
                      <button className="ghost-btn" onClick={() => toggleMenuItem(item.id)}>
                        {item.is_available ? 'Tắt bán' : 'Mở bán'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="studio-sidebar">
          <section className="panel glass">
            <div className="panel-head">
              <div>
                <h3>Thêm món mới</h3>
                <p className="panel-subtitle">Cho phép nhập ảnh URL hoặc để hệ thống chọn ảnh mock.</p>
              </div>
            </div>

            <form className="action-stack" onSubmit={addMenuItem}>
              <label>Tên món</label>
              <input value={menuForm.itemName} onChange={(e) => setMenuForm({ ...menuForm, itemName: e.target.value })} placeholder="Ví dụ: Cơm gà xối mỡ" />
              <label>Giá bán</label>
              <input type="number" value={menuForm.price} onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })} placeholder="45000" />
              <label>Danh mục</label>
              <input value={menuForm.category} onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })} placeholder="Món chính / Đồ uống..." />
              <label>Ảnh món (URL)</label>
              <input value={menuForm.imageUrl} onChange={(e) => setMenuForm({ ...menuForm, imageUrl: e.target.value })} placeholder="Để trống để dùng ảnh mock" />
          
              <label>Mô tả</label>
              <textarea className="reject-textarea pretty-textarea" value={menuForm.description} onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })} placeholder="Mô tả ngắn về món ăn" />
              <button type="submit" className="primary-btn">Thêm món ăn</button>
            </form>
          </section>

          <section className="panel glass">
            <div className="panel-head">
              <div>
                <h3>Best sellers</h3>
                <p className="panel-subtitle">Những món bán chạy nhất trong demo.</p>
              </div>
            </div>

            <div className="card-list compact">
              {bestSeller.map((item) => (
                <div className="mini-card mini-card--photo" key={item.id}>
                  <img src={item.image_url || '/mock/dish-default.svg'} alt={item.item_name} className="mini-card__thumb" />
                  <div>
                    <strong>{item.item_name}</strong>
                    <p>{item.sold_count || 0}+ đã bán • ⭐ {Number(item.rating || 4.8).toFixed(1)}</p>
                  </div>
                  <span>{formatPrice(item.price)}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </section>

      {selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <div className="modal-card large" onClick={(e) => e.stopPropagation()}>
            <div className="panel-head">
              <div>
                <h3>Chi tiết đơn #{selectedOrder.id}</h3>
                <p className="panel-subtitle">{selectedOrder.customer_name} • {statusLabel[selectedOrder.status] || selectedOrder.status}</p>
              </div>
              <button className="ghost-btn" onClick={() => setSelectedOrder(null)}>Đóng</button>
            </div>

            <div className="detail-grid">
              <div className="detail-column">
                <section className="detail-section">
                  <h4>Món ăn</h4>
                  <div className="card-list compact">
                    {selectedOrder.items.map((item) => (
                      <div className="mini-card mini-card--photo" key={item.id}>
                        <img src={item.image_url || '/mock/dish-default.svg'} alt={item.item_name} className="mini-card__thumb" />
                        <div>
                          <strong>{item.item_name}</strong>
                          <p>Số lượng: {item.quantity}</p>
                        </div>
                        <span>{formatPrice(item.quantity * item.price)}</span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="detail-section">
                  <h4>Thông tin xử lý</h4>
                  <div className="info-box">
                    <p><strong>Khách:</strong> {selectedOrder.customer_name}</p>
                    <p><strong>SĐT:</strong> {selectedOrder.customer_phone}</p>
                    <p><strong>Địa chỉ giao:</strong> {selectedOrder.delivery_address}</p>
                    <p><strong>ETA dự kiến:</strong> {formatTime(selectedOrder.estimated_delivery_at)}</p>
                    <p><strong>Tổng tiền:</strong> {formatPrice(selectedOrder.total_amount)}</p>
                    <p><strong>Tài xế:</strong> {selectedOrder.driver_name || 'Chưa gán'}</p>
                    <p><strong>Voucher:</strong> {selectedOrder.voucher_code || 'Không dùng'}</p>
                  </div>

                  {selectedOrder.status === 'WAITING_RESTAURANT_CONFIRM' && (
                    <div className="action-stack reject-box">
                      <button className="primary-btn" onClick={() => acceptOrder(selectedOrder.id)}>Chấp nhận đơn</button>
                      <label>Lý do từ chối</label>
                      <textarea
                        className="reject-textarea pretty-textarea"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Ví dụ: Món tạm hết, quán đang quá tải..."
                      />
                      <button className="danger-btn" onClick={() => rejectOrder(selectedOrder.id)}>Từ chối đơn</button>
                    </div>
                  )}

                  {selectedOrder.status === 'CONFIRMED_PREPARING' && (
                    <div className="action-stack">
                      <button className="primary-btn" onClick={() => markPrepared(selectedOrder.id)}>Đã chuẩn bị xong</button>
                    </div>
                  )}
                </section>
              </div>

              <div className="detail-column">
                <section className="detail-section">
                  <h4>Lịch sử sự kiện</h4>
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
