const UserRepository = require('../repositories/UserRepository');
const RestaurantRepository = require('../repositories/RestaurantRepository');
const MenuRepository = require('../repositories/MenuRepository');
const OrderRepository = require('../repositories/OrderRepository');
const DeliveryRepository = require('../repositories/DeliveryRepository');
const EventRepository = require('../repositories/EventRepository');

const AuthService = require('../services/AuthService');
const CustomerService = require('../services/CustomerService');
const RestaurantService = require('../services/RestaurantService');
const DriverService = require('../services/DriverService');

const AuthController = require('../controllers/AuthController');
const CustomerController = require('../controllers/CustomerController');
const RestaurantController = require('../controllers/RestaurantController');
const DriverController = require('../controllers/DriverController');

const userRepository = new UserRepository();
const restaurantRepository = new RestaurantRepository();
const menuRepository = new MenuRepository();
const orderRepository = new OrderRepository();
const deliveryRepository = new DeliveryRepository();
const eventRepository = new EventRepository();

const authService = new AuthService(userRepository);
const customerService = new CustomerService(restaurantRepository, menuRepository, orderRepository, eventRepository);
const restaurantService = new RestaurantService(
  restaurantRepository,
  orderRepository,
  userRepository,
  deliveryRepository,
  menuRepository,
  eventRepository
);
const driverService = new DriverService(orderRepository, deliveryRepository, userRepository, eventRepository);

module.exports = {
  authController: new AuthController(authService),
  customerController: new CustomerController(customerService),
  restaurantController: new RestaurantController(restaurantService),
  driverController: new DriverController(driverService),
};
