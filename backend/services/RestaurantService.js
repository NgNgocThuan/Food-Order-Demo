const HttpError = require('../utils/HttpError');

function inferCategory(name = '') {
  const value = name.toLowerCase();
  if (value.includes('trà') || value.includes('pepsi') || value.includes('coca') || value.includes('nước')) return 'Đồ uống';
  if (value.includes('canh') || value.includes('chả')) return 'Ăn kèm';
  if (value.includes('bún') || value.includes('phở')) return 'Món nước';
  if (value.includes('burger') || value.includes('gà')) return 'Fast food';
  return 'Món chính';
}

function inferImage(name = '') {
  const value = name.toLowerCase();
  if (value.includes('cơm')) return '/mock/dish-comtam.svg';
  if (value.includes('trà đào')) return '/mock/dish-tra-dao.svg';
  if (value.includes('canh')) return '/mock/dish-canh.svg';
  if (value.includes('bún')) return '/mock/dish-bunbo.svg';
  if (value.includes('chả')) return '/mock/dish-cha-cua.svg';
  if (value.includes('trà tắc')) return '/mock/dish-tra-tac.svg';
  if (value.includes('gà')) return '/mock/dish-garan.svg';
  if (value.includes('burger')) return '/mock/dish-burger.svg';
  if (value.includes('pepsi')) return '/mock/dish-pepsi.svg';
  return '/mock/dish-default.svg';
}

class RestaurantService {
  constructor(restaurantRepository, orderRepository, userRepository, deliveryRepository, menuRepository, eventRepository) {
    this.restaurantRepository = restaurantRepository;
    this.orderRepository = orderRepository;
    this.userRepository = userRepository;
    this.deliveryRepository = deliveryRepository;
    this.menuRepository = menuRepository;
    this.eventRepository = eventRepository;
  }

  async getOrdersByOwner(ownerId) {
    return this.restaurantRepository.findOrdersByOwner(ownerId);
  }

  async getRestaurantProfile(ownerId) {
    const restaurant = await this.restaurantRepository.findByOwnerId(ownerId);
    if (!restaurant) throw new HttpError(404, 'Không tìm thấy nhà hàng');
    return restaurant;
  }

  async getOrderDetail(orderId) {
    const detail = await this.orderRepository.findRestaurantOrderDetail(orderId);
    if (!detail) throw new HttpError(404, 'Không tìm thấy đơn');
    const events = await this.eventRepository.findByOrderId(orderId);
    return { ...detail, events };
  }

  async acceptOrder(orderId) {
    await this.orderRepository.confirm(orderId);
    await this.eventRepository.create({
      order_id: orderId,
      event_type: 'RESTAURANT_ACCEPTED',
      title: 'Nhà hàng đã xác nhận đơn',
      description: 'Nhà hàng bắt đầu chuẩn bị món ăn.',
      status_snapshot: 'CONFIRMED_PREPARING',
      actor_role: 'restaurant',
      actor_name: 'Nhà hàng',
    });
  }

  async rejectOrder(orderId, reason) {
    if (!reason || !reason.trim()) throw new HttpError(400, 'Vui lòng nhập lý do từ chối');
    const cleanReason = reason.trim();
    await this.orderRepository.reject(orderId, cleanReason);
    await this.eventRepository.create({
      order_id: orderId,
      event_type: 'RESTAURANT_REJECTED',
      title: 'Nhà hàng từ chối đơn',
      description: `Lý do: ${cleanReason}`,
      status_snapshot: 'REJECTED',
      actor_role: 'restaurant',
      actor_name: 'Nhà hàng',
    });
    return cleanReason;
  }

  async markPrepared(orderId) {
    const driver = await this.userRepository.findNearestDriverExcept(null);
    if (!driver) throw new HttpError(404, 'Không có tài xế khả dụng');

    await this.orderRepository.assignDriver(orderId, driver.id);
    await this.deliveryRepository.create(orderId, driver.id);
    await this.eventRepository.create({
      order_id: orderId,
      event_type: 'ORDER_PREPARED',
      title: 'Nhà hàng đã chuẩn bị xong',
      description: `Đơn được gán cho tài xế ${driver.full_name}.`,
      status_snapshot: 'DRIVER_ASSIGNED_WAITING_RESPONSE',
      actor_role: 'restaurant',
      actor_name: 'Nhà hàng',
    });
    return driver;
  }

  async getRestaurantMenuByOwner(ownerId) {
    const restaurant = await this.restaurantRepository.findByOwnerId(ownerId);
    if (!restaurant) throw new HttpError(404, 'Không tìm thấy nhà hàng');
    return this.menuRepository.findByRestaurant(restaurant.id);
  }

  async addMenuItem(ownerId, payload) {
    const restaurant = await this.restaurantRepository.findByOwnerId(ownerId);
    if (!restaurant) throw new HttpError(404, 'Không tìm thấy nhà hàng');

    const { itemName, price, description, category, imageUrl, prepTimeMin } = payload;

    if (!itemName || !itemName.trim()) {
      throw new HttpError(400, 'Tên món ăn không được để trống');
    }

    if (!price || Number(price) <= 0) {
      throw new HttpError(400, 'Giá món ăn không hợp lệ');
    }

    return this.menuRepository.create({
      restaurantId: restaurant.id,
      itemName: itemName.trim(),
      price: Number(price),
      description: description?.trim() || '',
      category: category?.trim() || inferCategory(itemName),
      imageUrl: imageUrl?.trim() || inferImage(itemName),
      prepTimeMin: Number(prepTimeMin) > 0 ? Number(prepTimeMin) : 15,
      isAvailable: 1,
    });
  }

  async toggleMenuItem(ownerId, itemId) {
    const item = await this.menuRepository.toggleAvailabilityForOwner(ownerId, itemId);
    if (!item) throw new HttpError(404, 'Không tìm thấy món ăn');
    return item;
  }
}

module.exports = RestaurantService;
