class DriverController {
  constructor(driverService) {
    this.driverService = driverService;
  }

  getOrders = async (req, res) => {
    const data = await this.driverService.getDriverOrders(req.params.driverId);
    res.json(data);
  };

  getOrderDetail = async (req, res) => {
    const data = await this.driverService.getDriverOrderDetail(req.params.driverId, req.params.orderId);
    res.json(data);
  };

  acceptOrder = async (req, res) => {
    await this.driverService.acceptOrder(req.params.orderId);
    res.json({ message: 'Tài xế đã chấp nhận đơn hàng' });
  };

  rejectOrder = async (req, res) => {
    const result = await this.driverService.rejectOrder(req.params.orderId);
    res.json({
      message: result.reassigned
        ? 'Tài xế đã từ chối. Hệ thống đã gán cho tài xế khác.'
        : 'Tài xế đã từ chối đơn hàng',
    });
  };

  startDelivery = async (req, res) => {
    await this.driverService.startDelivery(req.params.orderId);
    res.json({ message: 'Tài xế đang giao hàng' });
  };

  markDelivered = async (req, res) => {
    await this.driverService.markDelivered(req.params.orderId);
    res.json({ message: 'Đơn hàng đã được giao thành công' });
  };
}

module.exports = DriverController;
