const { run } = require('../utils/dbAsync');

class DeliveryRepository {
  async create(orderId, driverId) {
    return run(
      `INSERT INTO deliveries (order_id, driver_id, delivery_status) VALUES (?, ?, 'WAITING_DRIVER_RESPONSE')`,
      [orderId, driverId]
    );
  }

  async updateDriver(orderId, driverId, status = 'WAITING_DRIVER_RESPONSE') {
    return run(`UPDATE deliveries SET driver_id = ?, delivery_status = ? WHERE order_id = ?`, [driverId, status, orderId]);
  }

  async updateStatus(orderId, status) {
    return run(`UPDATE deliveries SET delivery_status = ? WHERE order_id = ?`, [status, orderId]);
  }
}

module.exports = DeliveryRepository;
