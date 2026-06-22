const User = require('../models/User');
const bcrypt = require('bcrypt');

// Generate unique employee ID
const generateEmployeeId = async (role) => {
  const prefix = role === 'SA' ? 'SA' : role === 'ML' ? 'ML' : 'EL';
  const count = await User.countDocuments({ role });
  return `${prefix}-${String(count + 1).padStart(4, '0')}`;
};

// @desc    Get all users (SA sees all, ML sees EL only)
// @route   GET /api/users
// @access  Private (SA, ML)
exports.getUsers = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'ML') {
      query = { role: 'EL', createdBy: req.user._id };
    }
    const users = await User.find(query).populate('createdBy', 'fullName').sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: users.length, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private (SA, ML)
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('createdBy', 'fullName');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create user (SA creates ML/EL, ML creates EL only)
// @route   POST /api/users
// @access  Private (SA, ML)
exports.createUser = async (req, res) => {
  try {
    const { role } = req.body;

    // ML can only create EL users
    if (req.user.role === 'ML' && role !== 'EL') {
      return res.status(403).json({ success: false, message: 'Middle Level users can only create End Level users' });
    }

    // SA cannot create another SA
    if (req.user.role === 'SA' && role === 'SA') {
      return res.status(403).json({ success: false, message: 'Cannot create another Super Admin' });
    }

    // Auto-generate employee ID if not provided
    if (!req.body.employeeId) {
      req.body.employeeId = await generateEmployeeId(role);
    }

    req.body.createdBy = req.user._id;
    const user = await User.create(req.body);

    // Emit socket notification
    const io = req.app.get('io');
    if (io) {
      io.emit('user_created', { userId: user._id, fullName: user.fullName, role: user.role });
    }

    // Remove password from response
    const userObj = user.toObject();
    delete userObj.password;

    res.status(201).json({ success: true, data: userObj });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({ success: false, message: `${field} already exists` });
    }
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private (SA, ML)
exports.updateUser = async (req, res) => {
  try {
    // Don't allow password update through this route
    delete req.body.password;

    // ML can only update EL users they created
    if (req.user.role === 'ML') {
      const targetUser = await User.findById(req.params.id);
      if (!targetUser || targetUser.role !== 'EL' || String(targetUser.createdBy) !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this user' });
      }
    }

    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Toggle user status (activate/deactivate)
// @route   PATCH /api/users/:id/status
// @access  Private (SA, ML)
exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // ML can only manage EL users
    if (req.user.role === 'ML' && user.role !== 'EL') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    user.status = user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    await user.save({ validateBeforeSave: false });

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private (SA only)
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'SA') {
      return res.status(400).json({ success: false, message: 'Cannot delete Super Admin' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Reset user password
// @route   PATCH /api/users/:id/reset-password
// @access  Private (SA only)
exports.resetPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(newPassword, salt);

    await User.findByIdAndUpdate(req.params.id, { password: hashed });

    res.status(200).json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Get dashboard stats for SA
// @route   GET /api/users/stats
// @access  Private (SA)
exports.getUserStats = async (req, res) => {
  try {
    const totalML = await User.countDocuments({ role: 'ML', status: 'ACTIVE' });
    const totalEL = await User.countDocuments({ role: 'EL', status: 'ACTIVE' });
    const disabledUsers = await User.countDocuments({ status: 'DISABLED' });

    res.status(200).json({
      success: true,
      data: { totalML, totalEL, disabledUsers, total: totalML + totalEL }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
