const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getUsers,
  updateUserRole,
  deleteUser,
  getAnalytics,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.get('/dashboard', protect, authorize('admin', 'mediator', 'government'), getDashboardStats);
router.get('/users', protect, authorize('admin', 'mediator'), getUsers);
router.put('/users/:id/role', protect, authorize('admin', 'mediator'), updateUserRole);
router.delete('/users/:id', protect, authorize('admin', 'mediator'), deleteUser);
router.get('/analytics', protect, authorize('admin', 'mediator', 'government'), getAnalytics);

module.exports = router;
