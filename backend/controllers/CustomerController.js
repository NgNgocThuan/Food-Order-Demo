class CustomerController {
  constructor(customerService) {
    this.customerService = customerService;
  }

  getRestaurants = async (req, res) => {
    const data = await this.customerService.getRestaurants();
    res.json(data);
  };

  getRestaurantMenu = async (req, res) => {
    const data = await this.customerService.getRestaurantMenu(req.params.id);
    res.json(data);
  };

  createOrder = async (req, res) => {
    const result = await this.customerService.createOrder(req.body);
    res.json({ message: 'Tạo đơn hàng thành công', ...result });
  };

  getOrders = async (req, res) => {
    const data = await this.customerService.getCustomerOrders(req.params.customerId);
    res.json(data);
  };

  getOrderDetail = async (req, res) => {
    const data = await this.customerService.getCustomerOrderDetail(req.params.customerId, req.params.orderId);
    res.json(data);
  };
}

module.exports = CustomerController;
