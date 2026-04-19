const { all, get } = require('../utils/dbAsync');

class RestaurantRepository {
  async findOpenRestaurants() {
    return all(
      `SELECT *
       FROM restaurants
       WHERE status = 'OPEN'
       ORDER BY rating DESC, id DESC`
    );
  }

  async findOrdersByOwner(ownerId) {
    return all(
      `SELECT 
        o.*,
        r.name AS restaurant_name,
        r.cover_image_url,
        r.rating AS restaurant_rating,
        u.full_name AS customer_name,
        u.phone AS customer_phone,
        d.driver_id,
        du.full_name AS driver_name
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      JOIN users u ON o.customer_id = u.id
      LEFT JOIN deliveries d ON d.order_id = o.id
      LEFT JOIN users du ON du.id = d.driver_id
      WHERE r.owner_id = ?
      ORDER BY o.id DESC`,
      [ownerId]
    );
  }

  async findByOwnerId(ownerId) {
    return get('SELECT * FROM restaurants WHERE owner_id = ?', [ownerId]);
  }

  async findById(id) {
    return get('SELECT * FROM restaurants WHERE id = ?', [id]);
  }
}

module.exports = RestaurantRepository;
