import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const statusLabel = {
  DRIVER_ASSIGNED_WAITING_RESPONSE: 'Đơn được gán - chờ phản hồi',
  DRIVER_ACCEPTED: 'Đã nhận đơn',
  DELIVERING: 'Đang giao hàng',
  DELIVERED: 'Đã giao thành công',
};

function formatPrice(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} đ`;
}

function formatTime(value) {
  return value ? new Date(value).toLocaleString('vi-VN') : '—';
}

function relativeEta(estimatedDeliveryAt) {
  if (!estimatedDeliveryAt) return 'Đang tính ETA';
  const diff = Math.max(0, Math.round((new Date(estimatedDeliveryAt).getTime() - Date.now()) / 60000));
  return diff > 0 ? `${diff} phút` : 'Sắp đến nơi';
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

export default function Driver({ user, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = useCallback(async () => {
    const res = await api.get(`/driver/orders/${user.id}`);
    setOrders(res.data);
  }, [user.id]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadOrders();
    });
    const timer = setInterval(() => {
      loadOrders();
    }, 3000);
    return () => clearInterval(timer);
  }, [loadOrders]);

  const acceptOrder = async (orderId) => {
    await api.put(`/driver/orders/${orderId}/accept`);
    loadOrders();
  };

  const rejectOrder = async (orderId) => {
    await api.put(`/driver/orders/${orderId}/reject`);
    loadOrders();
  };

  const startDelivery = async (orderId) => {
    await api.put(`/driver/orders/${orderId}/start`);
    loadOrders();
  };

  const markDelivered = async (orderId) => {
    await api.put(`/driver/orders/${orderId}/delivered`);
    loadOrders();
  };

  const openOrderDetail = async (orderId) => {
    const res = await api.get(`/driver/orders/${user.id}/${orderId}/detail`);
    setSelectedOrder(res.data);
  };

  const assignedOrders = orders.filter((o) => o.status === 'DRIVER_ASSIGNED_WAITING_RESPONSE');
  const activeOrders = orders.filter((o) => o.status === 'DRIVER_ACCEPTED' || o.status === 'DELIVERING');
  const completedOrders = orders.filter((o) => o.status === 'DELIVERED');

  const fakeEarnings = useMemo(() => orders.reduce((sum, order) => sum + 18000 + Number(order.shipping_fee || 0) * 0.3, 0), [orders]);

  return (
    <div className="dashboard-page">
      <header className="topbar glass topbar--brand">
        <div>
          <div className="eyebrow">Driver app</div>
          <h1>Xin chào {user.full_name}</h1>
        </div>
        <button className="ghost-btn" onClick={onLogout}>Đăng xuất</button>
      </header>

      <section className="driver-hero glass">
        <div className="driver-hero__summary">
          <span className="chip chip-accent">🟢 Online</span>
          <h2>{user.vehicle_info || 'Xe máy giao hàng'}</h2>
          
        </div>
        <div className="driver-hero__stats">
          <div className="hero-mini-card"><span>Đơn chờ nhận</span><strong>{assignedOrders.length}</strong></div>
          <div className="hero-mini-card"><span>Đang giao</span><strong>{activeOrders.length}</strong></div>
          <div className="hero-mini-card"><span>Thu nhập demo</span><strong>{formatPrice(fakeEarnings)}</strong></div>
        </div>
      </section>

      <section className="driver-board">
        <div className="driver-main">
          <section className="panel glass">
            <div className="panel-head">
              <div>
                <h3>Đơn mới được gán</h3>
                <p className="panel-subtitle">Hiển thị rõ pickup, dropoff, ETA và nút hành động nhanh.</p>
              </div>
            </div>

            <div className="card-list">
              {assignedOrders.length === 0 && <div className="empty-state">Chưa có đơn nào được gán.</div>}
              {assignedOrders.map((order) => (
                <article className="driver-trip-card" key={order.id}>
                  <div className="driver-trip-card__head">
                    <div>
                      <h4>Đơn #{order.id} • {order.restaurant_name}</h4>
                      <p>{statusLabel[order.status] || order.status}</p>
                    </div>
                    <span className="chip chip-accent">ETA {relativeEta(order.estimated_delivery_at)}</span>
                  </div>

                  <div className="route-card">
                    <div className="route-stop">
                      <span className="route-stop__dot" />
                      <div>
                        <strong>Lấy hàng</strong>
                        <p>{order.restaurant_address}</p>
                      </div>
                    </div>
                    <div className="route-stop route-stop--destination">
                      <span className="route-stop__dot" />
                      <div>
                        <strong>Giao đến</strong>
                        <p>{order.delivery_address}</p>
                      </div>
                    </div>
                  </div>

                  <div className="driver-trip-card__meta">
                    <span>👤 {order.customer_name} • {order.customer_phone}</span>
                    <span>💵 {formatPrice(order.total_amount)}</span>
                    <span>📍 {order.current_distance_km || 0.8} km tới quán</span>
                  </div>

                  <div className="order-card__actions separated-actions">
                    <button className="success-btn" onClick={() => acceptOrder(order.id)}>Nhận đơn</button>
                    <button className="danger-btn" onClick={() => rejectOrder(order.id)}>Từ chối</button>
                    <button className="ghost-btn" onClick={() => openOrderDetail(order.id)}>Chi tiết</button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="panel glass">
            <div className="panel-head">
              <div>
                <h3>Đơn đang xử lý</h3>
                <p className="panel-subtitle">Luồng công việc từ nhận đơn đến giao thành công.</p>
              </div>
            </div>

            <div className="card-list">
              {activeOrders.length === 0 && <div className="empty-state">Chưa có đơn nào đang xử lý.</div>}
              {activeOrders.map((order) => (
                <article className="driver-trip-card" key={order.id}>
                  <div className="driver-trip-card__head">
                    <div>
                      <h4>#{order.id} • {order.restaurant_name}</h4>
                      <p>Khách: {order.customer_name}</p>
                    </div>
                    <span className="status-pill">{statusLabel[order.status] || order.status}</span>
                  </div>

                  <div className="route-card route-card--soft">
                    <div className="route-stop">
                      <span className="route-stop__dot" />
                      <div>
                        <strong>Nhà hàng</strong>
                        <p>{order.restaurant_address}</p>
                      </div>
                    </div>
                    <div className="route-stop route-stop--destination">
                      <span className="route-stop__dot" />
                      <div>
                        <strong>Điểm giao</strong>
                        <p>{order.delivery_address}</p>
                      </div>
                    </div>
                  </div>

                  <div className="driver-trip-card__meta">
                    <span>🕒 Giao trước {formatTime(order.estimated_delivery_at)}</span>
                    <span>💳 {order.payment_method}</span>
                  </div>

                  <div className="order-card__actions separated-actions">
                    {order.status === 'DRIVER_ACCEPTED' && (
                      <button className="warning-btn" onClick={() => startDelivery(order.id)}>Bắt đầu giao</button>
                    )}
                    {order.status === 'DELIVERING' && (
                      <button className="primary-btn" onClick={() => markDelivered(order.id)}>Xác nhận đã giao</button>
                    )}
                    <button className="ghost-btn" onClick={() => openOrderDetail(order.id)}>Chi tiết</button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="driver-sidebar">
          <section className="panel glass">
            <div className="panel-head">
              <div>
                <h3>Lịch sử hoàn tất</h3>
                <p className="panel-subtitle">Các đơn đã giao thành công.</p>
              </div>
            </div>

            <div className="card-list compact">
              {completedOrders.length === 0 && <div className="empty-state">Chưa có đơn hoàn tất.</div>}
              {completedOrders.map((order) => (
                <div className="mini-card" key={order.id}>
                  <div>
                    <strong>#{order.id} • {order.restaurant_name}</strong>
                    <p>{order.delivery_address}</p>
                  </div>
                  <span>{formatPrice(order.total_amount)}</span>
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
                <h3>Chi tiết chuyến #{selectedOrder.id}</h3>
                <p className="panel-subtitle">{selectedOrder.restaurant_name} • {statusLabel[selectedOrder.status] || selectedOrder.status}</p>
              </div>
              <button className="ghost-btn" onClick={() => setSelectedOrder(null)}>Đóng</button>
            </div>

            <div className="detail-grid">
              <div className="detail-column">
                <section className="detail-section">
                  <h4>Tuyến đường</h4>
                  <div className="route-card">
                    <div className="route-stop">
                      <span className="route-stop__dot" />
                      <div>
                        <strong>Pickup</strong>
                        <p>{selectedOrder.restaurant_address}</p>
                      </div>
                    </div>
                    <div className="route-stop route-stop--destination">
                      <span className="route-stop__dot" />
                      <div>
                        <strong>Dropoff</strong>
                        <p>{selectedOrder.delivery_address}</p>
                      </div>
                    </div>
                  </div>
                  <div className="info-box">
                    <p><strong>Khách:</strong> {selectedOrder.customer_name}</p>
                    <p><strong>SĐT:</strong> {selectedOrder.customer_phone}</p>
                    <p><strong>Tổng đơn:</strong> {formatPrice(selectedOrder.total_amount)}</p>
                    <p><strong>ETA:</strong> {formatTime(selectedOrder.estimated_delivery_at)}</p>
                  </div>
                </section>

                <section className="detail-section">
                  <h4>Món ăn cần giao</h4>
                  <div className="card-list compact">
                    {selectedOrder.items.map((item) => (
                      <div className="mini-card mini-card--photo" key={item.id}>
                        <img src={item.image_url || '/mock/dish-default.svg'} alt={item.item_name} className="mini-card__thumb" />
                        <div>
                          <strong>{item.item_name}</strong>
                          <p>{item.quantity} x {formatPrice(item.price)}</p>
                        </div>
                        <span>{formatPrice(item.quantity * item.price)}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="detail-column">
                <section className="detail-section">
                  <h4>Sự kiện giao hàng</h4>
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
