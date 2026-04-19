class Order {
  constructor(data) {
    Object.assign(this, data);
  }

  static calculateTotal(items = []) {
    return items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
  }

  static initialPaymentStatus(paymentMethod) {
    return paymentMethod === 'BANK' ? 'PAID' : 'COD_PENDING';
  }
}

module.exports = Order;
