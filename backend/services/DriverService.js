const HttpError = require('../utils/HttpError');

class DriverService {
  constructor(orderRepository, deliveryRepository, userRepository, eventRepository) {
    this.orderRepository = orderRepository;
    this.deliveryRepository = deliveryRepository;
    this.userRepository = userRepository;
    this.eventRepository = eventRepository;
  }

  async getDriverOrders(driverId) {
    return this.orderRepository.findDriverOrders(driverId);
  }

  async getDriverOrderDetail(driverId, orderId) {
    const detail = await this.orderRepository.findDriverOrderDetail(driverId, orderId);
    if (!detail) throw new HttpError(404, 'Không tìm thấy đơn hàng');
    return detail;
  }

  async acceptOrder(orderId) {
    const order = await this.orderRepository.findAssignedDriver(orderId);
    await this.orderRepository.markDriverAccepted(orderId);
    await this.deliveryRepository.updateStatus(orderId, 'DRIVER_ACCEPTED');
    await this.eventRepository.create({
      order_id: orderId,
      event_type: 'DRIVER_ACCEPTED',
      title: 'Tài xế đã nhận đơn',
      description: order?.driver_name ? `${order.driver_name} sẽ đến lấy hàng và giao cho khách.` : 'Tài xế đã xác nhận nhận đơn.',
      status_snapshot: 'DRIVER_ACCEPTED',
      actor_role: 'driver',
      actor_name: order?.driver_name || 'Tài xế',
    });
  }

  async rejectOrder(orderId) {
    const order = await this.orderRepository.findAssignedDriver(orderId);
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');

    const nextDriver = await this.userRepository.findNearestDriverExcept(order.assigned_driver_id);
    if (nextDriver) {
      await this.orderRepository.markDriverRejectedAndReassign(orderId, nextDriver.id);
      await this.deliveryRepository.updateDriver(orderId, nextDriver.id, 'WAITING_DRIVER_RESPONSE');
      await this.eventRepository.create({
        order_id: orderId,
        event_type: 'DRIVER_REASSIGNED',
        title: 'Tài xế từ chối, hệ thống đang gán lại',
        description: `Đơn được chuyển sang tài xế ${nextDriver.full_name}.`,
        status_snapshot: 'DRIVER_ASSIGNED_WAITING_RESPONSE',
        actor_role: 'system',
        actor_name: 'Hệ thống',
      });
      return { reassigned: true };
    }

    await this.orderRepository.markDriverRejectedNoReplacement(orderId);
    await this.deliveryRepository.updateStatus(orderId, 'DRIVER_REJECTED');
    await this.eventRepository.create({
      order_id: orderId,
      event_type: 'DRIVER_REJECTED',
      title: 'Tài xế đã từ chối đơn',
      description: 'Hiện chưa tìm được tài xế thay thế gần quán.',
      status_snapshot: 'DRIVER_REJECTED_REASSIGNING',
      actor_role: 'driver',
      actor_name: order.driver_name || 'Tài xế',
    });
    return { reassigned: false };
  }

  async startDelivery(orderId) {
    await this.orderRepository.markDelivering(orderId);
    await this.deliveryRepository.updateStatus(orderId, 'DELIVERING');
    const order = await this.orderRepository.findAssignedDriver(orderId);
    await this.eventRepository.create({
      order_id: orderId,
      event_type: 'DELIVERY_STARTED',
      title: 'Tài xế bắt đầu giao hàng',
      description: 'Đơn đang trên đường đến địa chỉ của khách.',
      status_snapshot: 'DELIVERING',
      actor_role: 'driver',
      actor_name: order?.driver_name || 'Tài xế',
    });
  }

  async markDelivered(orderId) {
    await this.orderRepository.markDelivered(orderId);
    await this.deliveryRepository.updateStatus(orderId, 'DELIVERED');
    const order = await this.orderRepository.findAssignedDriver(orderId);
    await this.eventRepository.create({
      order_id: orderId,
      event_type: 'DELIVERED',
      title: 'Đơn hàng đã giao thành công',
      description: 'Khách hàng đã nhận món.',
      status_snapshot: 'DELIVERED',
      actor_role: 'driver',
      actor_name: order?.driver_name || 'Tài xế',
    });
  }
}

module.exports = DriverService;
