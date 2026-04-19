const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { driverController } = require('../config/container');

const router = express.Router();

router.get('/orders/:driverId', asyncHandler(driverController.getOrders));
router.get('/orders/:driverId/:orderId/detail', asyncHandler(driverController.getOrderDetail));
router.put('/orders/:orderId/accept', asyncHandler(driverController.acceptOrder));
router.put('/orders/:orderId/reject', asyncHandler(driverController.rejectOrder));
router.put('/orders/:orderId/start', asyncHandler(driverController.startDelivery));
router.put('/orders/:orderId/delivered', asyncHandler(driverController.markDelivered));

module.exports = router;