const HttpError = require('../utils/HttpError');

class AuthService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async login(email, password) {
    const user = await this.userRepository.findByEmailAndPassword(email, password);
    if (!user) throw new HttpError(401, 'Sai tài khoản hoặc mật khẩu');
    return user;
  }

  async register(payload) {
    try {
      const userId = await this.userRepository.create(payload);
      return { userId };
    } catch (error) {
      throw new HttpError(400, error.message);
    }
  }
}

module.exports = AuthService;
