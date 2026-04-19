const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { customerController } = require('../config/container');

const router = express.Router();

router.get('/restaurants', asyncHandler(customerController.getRestaurants));
router.get('/restaurants/:id/menu', asyncHandler(customerController.getRestaurantMenu));
router.post('/orders', asyncHandler(customerController.createOrder));
router.get('/orders/:customerId', asyncHandler(customerController.getOrders));
router.get('/orders/:customerId/:orderId/detail', asyncHandler(customerController.getOrderDetail));

module.exports = router;
