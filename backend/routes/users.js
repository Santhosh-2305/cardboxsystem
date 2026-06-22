const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  toggleUserStatus,
  deleteUser,
  resetPassword,
  getUserStats
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/stats', protect, authorize('SA'), getUserStats);

router.route('/')
  .get(protect, authorize('SA', 'ML'), getUsers)
  .post(protect, authorize('SA', 'ML'), createUser);

router.route('/:id')
  .get(protect, authorize('SA', 'ML'), getUser)
  .put(protect, authorize('SA', 'ML'), updateUser)
  .delete(protect, authorize('SA'), deleteUser);

router.patch('/:id/status', protect, authorize('SA', 'ML'), toggleUserStatus);
router.patch('/:id/reset-password', protect, authorize('SA'), resetPassword);

module.exports = router;
