const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { restaurantController } = require('../config/container');

const router = express.Router();

router.get('/orders/by-owner/:ownerId', asyncHandler(restaurantController.getOrdersByOwner));
router.get('/profile/by-owner/:ownerId', asyncHandler(restaurantController.getProfileByOwner));
router.get('/orders/:orderId/detail', asyncHandler(restaurantController.getOrderDetail));
router.put('/orders/:orderId/accept', asyncHandler(restaurantController.acceptOrder));
router.put('/orders/:orderId/reject', asyncHandler(restaurantController.rejectOrder));
router.put('/orders/:orderId/prepared', asyncHandler(restaurantController.markPrepared));

router.get('/menu/by-owner/:ownerId', asyncHandler(restaurantController.getMenuByOwner));
router.post('/menu/by-owner/:ownerId', asyncHandler(restaurantController.addMenuItem));
router.put('/menu/by-owner/:ownerId/:itemId/toggle', asyncHandler(restaurantController.toggleMenuItem));

module.exports = router;