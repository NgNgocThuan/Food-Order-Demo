class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  login = async (req, res) => {
    const { email, password } = req.body;
    const user = await this.authService.login(email, password);
    res.json({ message: 'Đăng nhập thành công', user });
  };

  register = async (req, res) => {
    const result = await this.authService.register(req.body);
    res.json({ message: 'Đăng ký thành công', userId: result.userId });
  };
}

module.exports = AuthController;
