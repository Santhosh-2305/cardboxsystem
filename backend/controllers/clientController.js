const Client = require('../models/Client');
const Order = require('../models/Order');
const Notification = require('../models/Notification');

// Auto-generate client code
const generateClientCode = async () => {
  const count = await Client.countDocuments();
  return `CLI-${String(count + 1).padStart(4, '0')}`;
};

// @desc    Get all clients
// @route   GET /api/clients
// @access  Private (SA, ML)
exports.getClients = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;

    let query = {};
    // ML users only see their assigned clients
    if (req.user.role === 'ML') {
      query.assignedTo = req.user._id;
    }
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { clientCode: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Client.countDocuments(query);
    const clients = await Client.find(query)
      .populate('assignedTo', 'fullName email')
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: clients.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: clients
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single client
// @route   GET /api/clients/:id
// @access  Private
exports.getClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id)
      .populate('assignedTo', 'fullName email')
      .populate('createdBy', 'fullName');

    if (!client) {
      return res.status(404).json({ success: false, message: 'Client not found' });
    }
    res.status(200).json({ success: true, data: client });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get client order history
// @route   GET /api/clients/:id/orders
// @access  Private
exports.getClientOrders = async (req, res) => {
  try {
    const orders = await Order.find({ client: req.params.id })
      .populate('assignedEmployee', 'fullName')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create client
// @route   POST /api/clients
// @access  Private (SA, ML)
exports.createClient = async (req, res) => {
  try {
    if (!req.body.clientCode) {
      req.body.clientCode = await generateClientCode();
    }
    req.body.createdBy = req.user._id;

    const client = await Client.create(req.body);

    // Create notification
    await Notification.create({
      title: 'New Client Added',
      message: `Client ${client.companyName} has been added to the system`,
      type: 'CLIENT',
      createdBy: req.user._id
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('client_created', { clientId: client._id, companyName: client.companyName });
    }

    res.status(201).json({ success: true, data: client });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Client code or email already exists' });
    }
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update client
// @route   PUT /api/clients/:id
// @access  Private (SA, ML)
exports.updateClient = async (req, res) => {
  try {
    let client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({ success: false, message: 'Client not found' });
    }

    // ML can only update their assigned clients
    if (req.user.role === 'ML' && String(client.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this client' });
    }

    client = await Client.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('assignedTo', 'fullName email');

    res.status(200).json({ success: true, data: client });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete client
// @route   DELETE /api/clients/:id
// @access  Private (SA only)
exports.deleteClient = async (req, res) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);

    if (!client) {
      return res.status(404).json({ success: false, message: 'Client not found' });
    }

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Get client statistics
// @route   GET /api/clients/stats
// @access  Private (SA)
exports.getClientStats = async (req, res) => {
  try {
    const total = await Client.countDocuments();
    const active = await Client.countDocuments({ status: 'ACTIVE' });
    const inactive = await Client.countDocuments({ status: 'INACTIVE' });
    const byCity = await Client.aggregate([
      { $group: { _id: '$city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);
    const newThisMonth = await Client.countDocuments({
      createdAt: { $gte: new Date(new Date().setDate(1)) }
    });

    res.status(200).json({
      success: true,
      data: { total, active, inactive, byCity, newThisMonth }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
