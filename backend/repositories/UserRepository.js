const { get, run, all } = require('../utils/dbAsync');
const User = require('../models/User');

class UserRepository {
  async findByEmailAndPassword(email, password) {
    const row = await get('SELECT * FROM users WHERE email = ? AND password = ?', [email, password]);
    return row ? new User(row) : null;
  }

  async create({ full_name, email, password, role = 'customer' }) {
    const result = await run(
      'INSERT INTO users (full_name, email, password, role) VALUES (?, ?, ?, ?)',
      [full_name, email, password, role]
    );
    return result.lastID;
  }

  async findNearestDriverExcept(driverId) {
    const sql = `SELECT id, full_name, current_distance_km, phone
                 FROM users
                 WHERE role = 'driver' AND (? IS NULL OR id != ?)
                 ORDER BY current_distance_km ASC, id ASC
                 LIMIT 1`;
    return get(sql, [driverId ?? null, driverId ?? null]);
  }

  async findById(id) {
    const row = await get('SELECT * FROM users WHERE id = ?', [id]);
    return row ? new User(row) : null;
  }
}

module.exports = UserRepository;
