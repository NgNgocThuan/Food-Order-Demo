const { run, all } = require('../utils/dbAsync');

class EventRepository {
  async create({ order_id, event_type, title, description = '', status_snapshot = '', actor_role = '', actor_name = '' }) {
    return run(
      `INSERT INTO order_events (order_id, event_type, title, description, status_snapshot, actor_role, actor_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [order_id, event_type, title, description, status_snapshot, actor_role, actor_name]
    );
  }

  async findByOrderId(orderId) {
    return all(
      `SELECT * FROM order_events WHERE order_id = ? ORDER BY datetime(created_at) ASC, id ASC`,
      [orderId]
    );
  }
}

module.exports = EventRepository;
