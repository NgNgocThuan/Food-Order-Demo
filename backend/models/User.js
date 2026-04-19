class User {
  constructor(data) {
    Object.assign(this, data);
  }

  isCustomer() { return this.role === 'customer'; }
  isRestaurantOwner() { return this.role === 'restaurantOwner'; }
  isDriver() { return this.role === 'driver'; }
}

module.exports = User;
