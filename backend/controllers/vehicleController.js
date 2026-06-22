const Vehicle = require('../models/Vehicle');

// @desc    Get all vehicles
// @route   GET /api/vehicles
// @access  Private (SA, ML)
exports.getVehicles = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;

    let query = {};
    if (status) query.currentStatus = status;
    if (search) {
      query.$or = [
        { vehicleNumber: { $regex: search, $options: 'i' } },
        { driverName: { $regex: search, $options: 'i' } },
        { merchantName: { $regex: search, $options: 'i' } },
        { vehicleType: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Vehicle.countDocuments(query);
    const vehicles = await Vehicle.find(query)
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: vehicles.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: vehicles
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single vehicle
// @route   GET /api/vehicles/:id
// @access  Private
exports.getVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id).populate('createdBy', 'fullName');
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }
    res.status(200).json({ success: true, data: vehicle });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create vehicle
// @route   POST /api/vehicles
// @access  Private (SA, ML)
exports.createVehicle = async (req, res) => {
  try {
    req.body.createdBy = req.user._id;
    const vehicle = await Vehicle.create(req.body);

    // Emit socket
    const io = req.app.get('io');
    if (io) {
      io.emit('vehicle_added', { vehicleId: vehicle._id, vehicleNumber: vehicle.vehicleNumber });
    }

    res.status(201).json({ success: true, data: vehicle });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Vehicle number already exists' });
    }
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update vehicle
// @route   PUT /api/vehicles/:id
// @access  Private (SA, ML)
exports.updateVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    // Emit delivery update
    const io = req.app.get('io');
    if (io) {
      io.emit('delivery_assigned', { vehicleId: vehicle._id, status: vehicle.currentStatus });
    }

    res.status(200).json({ success: true, data: vehicle });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete vehicle
// @route   DELETE /api/vehicles/:id
// @access  Private (SA only)
exports.deleteVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findByIdAndDelete(req.params.id);

    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update vehicle delivery status
// @route   PATCH /api/vehicles/:id/status
// @access  Private
exports.updateVehicleStatus = async (req, res) => {
  try {
    const { currentStatus, deliveryStatus } = req.body;
    const update = {};
    if (currentStatus) update.currentStatus = currentStatus;
    if (deliveryStatus) update.deliveryStatus = deliveryStatus;

    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, update, { new: true });

    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    res.status(200).json({ success: true, data: vehicle });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Get vehicle stats
// @route   GET /api/vehicles/stats
// @access  Private (SA)
exports.getVehicleStats = async (req, res) => {
  try {
    const total = await Vehicle.countDocuments();
    const available = await Vehicle.countDocuments({ currentStatus: 'AVAILABLE' });
    const onDelivery = await Vehicle.countDocuments({ currentStatus: 'ON_DELIVERY' });
    const maintenance = await Vehicle.countDocuments({ currentStatus: 'MAINTENANCE' });

    res.status(200).json({
      success: true,
      data: { total, available, onDelivery, maintenance }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
