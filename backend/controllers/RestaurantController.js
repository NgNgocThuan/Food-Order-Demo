class RestaurantController {
  constructor(restaurantService) {
    this.restaurantService = restaurantService;
  }

  getOrdersByOwner = async (req, res) => {
    const data = await this.restaurantService.getOrdersByOwner(req.params.ownerId);
    res.json(data);
  };

  getProfileByOwner = async (req, res) => {
    const data = await this.restaurantService.getRestaurantProfile(req.params.ownerId);
    res.json(data);
  };

  getOrderDetail = async (req, res) => {
    const data = await this.restaurantService.getOrderDetail(req.params.orderId);
    res.json(data);
  };

  acceptOrder = async (req, res) => {
    await this.restaurantService.acceptOrder(req.params.orderId);
    res.json({ message: 'Nhà hàng đã xác nhận đơn hàng' });
  };

  rejectOrder = async (req, res) => {
    const reason = await this.restaurantService.rejectOrder(req.params.orderId, req.body.reason);
    res.json({ message: 'Đã từ chối đơn hàng', reason });
  };

  markPrepared = async (req, res) => {
    const driver = await this.restaurantService.markPrepared(req.params.orderId);
    res.json({
      message: 'Đã chuẩn bị xong và gán đơn cho tài xế gần quán',
      driver,
    });
  };

  getMenuByOwner = async (req, res) => {
    const data = await this.restaurantService.getRestaurantMenuByOwner(req.params.ownerId);
    res.json(data);
  };

  addMenuItem = async (req, res) => {
    const item = await this.restaurantService.addMenuItem(req.params.ownerId, req.body);
    res.json({ message: 'Thêm món ăn thành công', item });
  };

  toggleMenuItem = async (req, res) => {
    const item = await this.restaurantService.toggleMenuItem(req.params.ownerId, req.params.itemId);
    res.json({ message: 'Cập nhật trạng thái món ăn thành công', item });
  };
}

module.exports = RestaurantController;
