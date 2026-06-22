const express = require('express');
const router = express.Router();
const {
  getSuppliers,
  getSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierStats
} = require('../controllers/supplierController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/stats', protect, authorize('SA'), getSupplierStats);

router.route('/')
  .get(protect, authorize('SA', 'ML'), getSuppliers)
  .post(protect, authorize('SA', 'ML'), createSupplier);

router.route('/:id')
  .get(protect, authorize('SA', 'ML'), getSupplier)
  .put(protect, authorize('SA', 'ML'), updateSupplier)
  .delete(protect, authorize('SA'), deleteSupplier);

module.exports = router;
