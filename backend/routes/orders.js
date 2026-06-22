const express = require('express');
const {
  getOrders,
  getOrder,
  createOrder,
  updateOrder,
  updateOrderStatus,
  deleteOrder,
  getOrderStats,
  getDashboardSummary
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/stats', protect, authorize('SA', 'ML'), getOrderStats);
router.get('/dashboard', protect, authorize('SA'), getDashboardSummary);

router.route('/')
  .get(protect, getOrders)
  .post(protect, authorize('SA', 'ML'), createOrder);

router.route('/:id')
  .get(protect, getOrder)
  .put(protect, authorize('SA', 'ML'), updateOrder)
  .delete(protect, authorize('SA'), deleteOrder);

router.patch('/:id/status', protect, authorize('SA', 'ML', 'EL'), updateOrderStatus);

module.exports = router;
