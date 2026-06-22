const express = require('express');
const {
  getClients,
  getClient,
  getClientOrders,
  createClient,
  updateClient,
  deleteClient,
  getClientStats
} = require('../controllers/clientController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/stats', protect, authorize('SA'), getClientStats);

router.route('/')
  .get(protect, authorize('SA', 'ML'), getClients)
  .post(protect, authorize('SA', 'ML'), createClient);

router.route('/:id')
  .get(protect, authorize('SA', 'ML'), getClient)
  .put(protect, authorize('SA', 'ML'), updateClient)
  .delete(protect, authorize('SA'), deleteClient);

router.get('/:id/orders', protect, authorize('SA', 'ML'), getClientOrders);

module.exports = router;
