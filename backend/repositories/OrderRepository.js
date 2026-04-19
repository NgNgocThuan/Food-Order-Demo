const { all, get, run } = require('../utils/dbAsync');

class OrderRepository {
  async create({
    customer_id,
    restaurant_id,
    delivery_address,
    payment_method,
    payment_status,
    status,
    shipping_fee,
    voucher_code,
    voucher_discount,
    eta_minutes,
    estimated_delivery_at,
    total_amount,
  }) {
    const result = await run(
      `INSERT INTO orders (
        customer_id, restaurant_id, delivery_address, payment_method, payment_status, status,
        shipping_fee, voucher_code, voucher_discount, eta_minutes, estimated_delivery_at, total_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customer_id,
        restaurant_id,
        delivery_address,
        payment_method,
        payment_status,
        status,
        shipping_fee ?? 0,
        voucher_code || null,
        voucher_discount ?? 0,
        eta_minutes ?? 30,
        estimated_delivery_at || null,
        total_amount,
      ]
    );
    return result.lastID;
  }

  async addItem({ order_id, menu_item_id, quantity, price }) {
    return run(
      `INSERT INTO order_items (order_id, menu_item_id, quantity, price)
       VALUES (?, ?, ?, ?)`,
      [order_id, menu_item_id, quantity, price]
    );
  }

  async findByCustomer(customerId) {
    const sql = `
      SELECT o.*, r.name AS restaurant_name, r.cover_image_url, r.rating AS restaurant_rating, r.promo_text,
             u.full_name AS driver_name
      FROM orders o
      JOIN restaurants r ON r.id = o.restaurant_id
      LEFT JOIN users u ON u.id = o.assigned_driver_id
      WHERE o.customer_id = ?
      ORDER BY o.id DESC
    `;
    return all(sql, [customerId]);
  }

  async findCustomerOrderDetail(customerId, orderId) {
    const orderSql = `
      SELECT o.*, r.name AS restaurant_name, r.cover_image_url, r.rating AS restaurant_rating, r.promo_text,
             u.full_name AS driver_name
      FROM orders o
      JOIN restaurants r ON r.id = o.restaurant_id
      LEFT JOIN users u ON u.id = o.assigned_driver_id
      WHERE o.customer_id = ? AND o.id = ?
    `;
    const order = await get(orderSql, [customerId, orderId]);
    if (!order) return null;
    const items = await this.findItems(orderId);
    const events = await this.findEvents(orderId);
    return { ...order, items, events };
  }

  async findEvents(orderId) {
    return all(
      'SELECT * FROM order_events WHERE order_id = ? ORDER BY datetime(created_at) ASC, id ASC',
      [orderId]
    );
  }

  async findItems(orderId) {
    const sql = `
      SELECT oi.*, mi.item_name, mi.image_url, mi.category
      FROM order_items oi
      JOIN menu_items mi ON mi.id = oi.menu_item_id
      WHERE oi.order_id = ?
    `;
    return all(sql, [orderId]);
  }

  async findRestaurantOrderDetail(orderId) {
    const orderSql = `
      SELECT o.*, c.full_name AS customer_name, c.phone AS customer_phone,
             r.name AS restaurant_name, r.address AS restaurant_address, r.cover_image_url,
             d.full_name AS driver_name, d.current_distance_km
      FROM orders o
      JOIN users c ON c.id = o.customer_id
      JOIN restaurants r ON r.id = o.restaurant_id
      LEFT JOIN users d ON d.id = o.assigned_driver_id
      WHERE o.id = ?
    `;
    const order = await get(orderSql, [orderId]);
    if (!order) return null;
    const items = await this.findItems(orderId);
    const events = await this.findEvents(orderId);
    return { ...order, items, events };
  }

  async findDriverOrderDetail(driverId, orderId) {
    const orderSql = `
      SELECT o.*, r.name AS restaurant_name, r.address AS restaurant_address, r.cover_image_url,
             c.full_name AS customer_name, c.phone AS customer_phone,
             d.full_name AS driver_name, d.current_distance_km
      FROM orders o
      JOIN restaurants r ON r.id = o.restaurant_id
      JOIN users c ON c.id = o.customer_id
      LEFT JOIN users d ON d.id = o.assigned_driver_id
      WHERE o.id = ? AND o.assigned_driver_id = ?
    `;
    const order = await get(orderSql, [orderId, driverId]);
    if (!order) return null;
    const items = await this.findItems(orderId);
    const events = await this.findEvents(orderId);
    return { ...order, items, events };
  }

  async updateStatus(orderId, status) {
    return run('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
  }

  async confirm(orderId) {
    return run(`UPDATE orders SET status = 'CONFIRMED_PREPARING', rejection_reason = '' WHERE id = ?`, [orderId]);
  }

  async reject(orderId, reason) {
    return run(`UPDATE orders SET status = 'REJECTED', rejection_reason = ? WHERE id = ?`, [reason, orderId]);
  }

  async assignDriver(orderId, driverId) {
    return run(
      `UPDATE orders
       SET status = 'DRIVER_ASSIGNED_WAITING_RESPONSE', assigned_driver_id = ?, driver_response = 'PENDING'
       WHERE id = ?`,
      [driverId, orderId]
    );
  }

  async findDriverOrders(driverId) {
    const sql = `
      SELECT o.*, r.name AS restaurant_name, r.address AS restaurant_address, r.cover_image_url,
             c.full_name AS customer_name, c.phone AS customer_phone,
             d.current_distance_km
      FROM orders o
      JOIN restaurants r ON r.id = o.restaurant_id
      JOIN users c ON c.id = o.customer_id
      LEFT JOIN users d ON d.id = o.assigned_driver_id
      WHERE o.assigned_driver_id = ?
        AND o.status IN ('DRIVER_ASSIGNED_WAITING_RESPONSE', 'DRIVER_ACCEPTED', 'DELIVERING', 'DELIVERED', 'DRIVER_REJECTED_REASSIGNING')
      ORDER BY o.id DESC
    `;
    return all(sql, [driverId]);
  }

  async findAssignedDriver(orderId) {
    return get(`SELECT o.assigned_driver_id, u.full_name AS driver_name
                FROM orders o
                LEFT JOIN users u ON u.id = o.assigned_driver_id
                WHERE o.id = ?`, [orderId]);
  }

  async markDriverAccepted(orderId) {
    return run(`UPDATE orders SET status = 'DRIVER_ACCEPTED', driver_response = 'ACCEPTED' WHERE id = ?`, [orderId]);
  }

  async markDriverRejectedAndReassign(orderId, newDriverId) {
    return run(
      `UPDATE orders
       SET status = 'DRIVER_ASSIGNED_WAITING_RESPONSE', driver_response = 'REJECTED', assigned_driver_id = ?
       WHERE id = ?`,
      [newDriverId, orderId]
    );
  }

  async markDriverRejectedNoReplacement(orderId) {
    return run(`UPDATE orders SET status = 'DRIVER_REJECTED_REASSIGNING', driver_response = 'REJECTED' WHERE id = ?`, [orderId]);
  }

  async markDelivering(orderId) {
    return run(`UPDATE orders SET status = 'DELIVERING' WHERE id = ?`, [orderId]);
  }

  async markDelivered(orderId) {
    return run(`UPDATE orders SET status = 'DELIVERED', delivered_at = CURRENT_TIMESTAMP WHERE id = ?`, [orderId]);
  }
}

module.exports = OrderRepository;
