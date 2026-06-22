const express = require('express');
const router = express.Router();
const {
  getVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  updateVehicleStatus,
  getVehicleStats
} = require('../controllers/vehicleController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/stats', protect, authorize('SA'), getVehicleStats);

router.route('/')
  .get(protect, authorize('SA', 'ML'), getVehicles)
  .post(protect, authorize('SA', 'ML'), createVehicle);

router.route('/:id')
  .get(protect, authorize('SA', 'ML'), getVehicle)
  .put(protect, authorize('SA', 'ML'), updateVehicle)
  .delete(protect, authorize('SA'), deleteVehicle);

router.patch('/:id/status', protect, authorize('SA', 'ML', 'EL'), updateVehicleStatus);

module.exports = router;
