const HttpError = require('../utils/HttpError');
const Order = require('../models/Order');

const voucherRules = {
  FREESHIP20: {
    restaurantIds: [1, 2, 3],
    getDiscount: ({ shippingFee }) => Math.min(20000, shippingFee),
  },
  COMTAM15: {
    restaurantIds: [1],
    minSubtotal: 60000,
    getDiscount: () => 15000,
  },
  BUNBO20: {
    restaurantIds: [2],
    minSubtotal: 70000,
    getDiscount: () => 20000,
  },
  GA30: {
    restaurantIds: [3],
    minSubtotal: 90000,
    getDiscount: () => 30000,
  },
};

class CustomerService {
  constructor(restaurantRepository, menuRepository, orderRepository, eventRepository) {
    this.restaurantRepository = restaurantRepository;
    this.menuRepository = menuRepository;
    this.orderRepository = orderRepository;
    this.eventRepository = eventRepository;
  }

  async getRestaurants() {
    return this.restaurantRepository.findOpenRestaurants();
  }

  async getRestaurantMenu(restaurantId) {
    return this.menuRepository.findAvailableByRestaurant(restaurantId);
  }

  resolveVoucher(restaurantId, voucherCode, subtotal, shippingFee) {
    if (!voucherCode) return { code: null, discount: 0 };
    const rule = voucherRules[voucherCode];
    if (!rule) return { code: null, discount: 0 };
    if (rule.restaurantIds && !rule.restaurantIds.includes(Number(restaurantId))) return { code: null, discount: 0 };
    if (rule.minSubtotal && subtotal < rule.minSubtotal) return { code: null, discount: 0 };
    const discount = Number(rule.getDiscount({ subtotal, shippingFee }) || 0);
    return { code: voucherCode, discount };
  }

  async createOrder(payload) {
    const { customer_id, restaurant_id, delivery_address, payment_method, items, voucher_code } = payload;
    if (!items || !items.length) throw new HttpError(400, 'Giỏ hàng rỗng');

    const restaurant = await this.restaurantRepository.findById(restaurant_id);
    if (!restaurant) throw new HttpError(404, 'Không tìm thấy nhà hàng');

    const subtotal = Order.calculateTotal(items);
    const shippingFee = Number(restaurant.delivery_fee || 0);
    const voucher = this.resolveVoucher(restaurant_id, voucher_code, subtotal, shippingFee);
    const total = Math.max(0, subtotal + shippingFee - voucher.discount);
    const payment_status = Order.initialPaymentStatus(payment_method);
    const status = 'WAITING_RESTAURANT_CONFIRM';
    const etaMin = Number(restaurant.eta_min || 20);
    const etaMax = Number(restaurant.eta_max || etaMin);
    const etaMinutes = Math.max(etaMin, Math.round((etaMin + etaMax) / 2));
    const estimatedDeliveryAt = new Date(Date.now() + etaMinutes * 60000).toISOString();

    const orderId = await this.orderRepository.create({
      customer_id,
      restaurant_id,
      delivery_address,
      payment_method,
      payment_status,
      status,
      shipping_fee: shippingFee,
      voucher_code: voucher.code,
      voucher_discount: voucher.discount,
      eta_minutes: etaMinutes,
      estimated_delivery_at: estimatedDeliveryAt,
      total_amount: total,
    });

    for (const item of items) {
      await this.orderRepository.addItem({
        order_id: orderId,
        menu_item_id: item.menu_item_id,
        quantity: item.quantity,
        price: item.price,
      });
    }

    const voucherNote = voucher.code ? ` Đã áp dụng voucher ${voucher.code}, giảm ${Number(voucher.discount).toLocaleString('vi-VN')} đ.` : '';
    await this.eventRepository.create({
      order_id: orderId,
      event_type: 'ORDER_CREATED',
      title: 'Đơn hàng đã được tạo',
      description: `Khách hàng vừa đặt đơn với ${items.length} món. ETA dự kiến ${etaMinutes} phút.${voucherNote}`,
      status_snapshot: status,
      actor_role: 'customer',
      actor_name: 'Khách hàng',
    });

    return { orderId, totalAmount: total, etaMinutes };
  }

  async getCustomerOrders(customerId) {
    return this.orderRepository.findByCustomer(customerId);
  }

  async getCustomerOrderDetail(customerId, orderId) {
    const detail = await this.orderRepository.findCustomerOrderDetail(customerId, orderId);
    if (!detail) throw new HttpError(404, 'Không tìm thấy đơn hàng');
    const events = await this.eventRepository.findByOrderId(orderId);
    return { ...detail, events };
  }
}

module.exports = CustomerService;
