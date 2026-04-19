const { all, get, run } = require('../utils/dbAsync');

class MenuRepository {
  async findAvailableByRestaurant(restaurantId) {
    return all(
      `SELECT * FROM menu_items
       WHERE restaurant_id = ? AND is_available = 1
       ORDER BY sold_count DESC, id ASC`,
      [restaurantId]
    );
  }

  async findByRestaurant(restaurantId) {
    return all(
      'SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY is_available DESC, sold_count DESC, id DESC',
      [restaurantId]
    );
  }

  async create({ restaurantId, itemName, price, description, category, imageUrl, rating = 4.8, soldCount = 0, prepTimeMin = 15, isAvailable = 1 }) {
    const result = await run(
      `INSERT INTO menu_items (
        restaurant_id, item_name, price, description, category, image_url, rating, sold_count, prep_time_min, is_available
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [restaurantId, itemName, price, description, category, imageUrl, rating, soldCount, prepTimeMin, isAvailable]
    );

    return get('SELECT * FROM menu_items WHERE id = ?', [result.lastID]);
  }

  async toggleAvailabilityForOwner(ownerId, itemId) {
    await run(
      `UPDATE menu_items
       SET is_available = CASE WHEN is_available = 1 THEN 0 ELSE 1 END
       WHERE id = ? AND restaurant_id IN (SELECT id FROM restaurants WHERE owner_id = ?)`,
      [itemId, ownerId]
    );

    return get(
      `SELECT mi.*
       FROM menu_items mi
       JOIN restaurants r ON r.id = mi.restaurant_id
       WHERE mi.id = ? AND r.owner_id = ?`,
      [itemId, ownerId]
    );
  }
}

module.exports = MenuRepository;
