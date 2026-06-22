const Order = require('../models/Order');
const Client = require('../models/Client');
const Notification = require('../models/Notification');

// Auto-generate order number
const generateOrderNumber = async () => {
  const count = await Order.countDocuments();
  const year = new Date().getFullYear();
  return `ORD-${year}-${String(count + 1).padStart(5, '0')}`;
};

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private
exports.getOrders = async (req, res) => {
  try {
    const { search, status, clientId, page = 1, limit = 10 } = req.query;

    let query = {};
    // EL only sees their assigned orders
    if (req.user.role === 'EL') {
      query.assignedEmployee = req.user._id;
    }
    // ML sees orders for their assigned clients
    if (req.user.role === 'ML') {
      const myClients = await Client.find({ assignedTo: req.user._id }).select('_id');
      const clientIds = myClients.map(c => c._id);
      query.client = { $in: clientIds };
    }
    if (status) query.orderStatus = status;
    if (clientId) query.client = clientId;
    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { productType: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('client', 'companyName clientCode')
      .populate('assignedEmployee', 'fullName employeeId')
      .populate('assignedVehicle', 'vehicleNumber driverName currentStatus')
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: orders.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: orders
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
exports.getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('client', 'companyName contactPerson email phone clientCode')
      .populate('assignedEmployee', 'fullName employeeId email')
      .populate('assignedVehicle', 'vehicleNumber driverName driverContact currentStatus deliveryStatus')
      .populate('createdBy', 'fullName');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create order
// @route   POST /api/orders
// @access  Private (SA, ML)
exports.createOrder = async (req, res) => {
  try {
    if (!req.body.orderNumber) {
      req.body.orderNumber = await generateOrderNumber();
    }
    req.body.createdBy = req.user._id;

    // Auto-calculate total amount
    if (req.body.quantity && req.body.unitPrice) {
      req.body.totalAmount = req.body.quantity * req.body.unitPrice;
    }

    const order = await Order.create(req.body);

    // Create notification
    await Notification.create({
      title: 'New Order Created',
      message: `Order ${order.orderNumber} has been created`,
      type: 'ORDER',
      link: `/orders/${order._id}`,
      createdBy: req.user._id
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('new_order', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status: order.orderStatus
      });
    }

    const populated = await Order.findById(order._id)
      .populate('client', 'companyName clientCode')
      .populate('assignedEmployee', 'fullName');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Order number already exists' });
    }
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update order
// @route   PUT /api/orders/:id
// @access  Private (SA, ML)
exports.updateOrder = async (req, res) => {
  try {
    // Recalculate total if price/qty changes
    if (req.body.quantity && req.body.unitPrice) {
      req.body.totalAmount = req.body.quantity * req.body.unitPrice;
    }

    const order = await Order.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    })
      .populate('client', 'companyName clientCode')
      .populate('assignedEmployee', 'fullName');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update order status
// @route   PATCH /api/orders/:id/status
// @access  Private (SA, ML, EL)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;

    // EL can only update to IN_PRODUCTION or READY_FOR_DISPATCH
    if (req.user.role === 'EL') {
      const allowedStatuses = ['IN_PRODUCTION', 'READY_FOR_DISPATCH'];
      if (!allowedStatuses.includes(orderStatus)) {
        return res.status(403).json({
          success: false,
          message: 'End Level users can only set status to IN_PRODUCTION or READY_FOR_DISPATCH'
        });
      }
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus },
      { new: true, runValidators: true }
    )
      .populate('client', 'companyName')
      .populate('assignedEmployee', 'fullName');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Create notification
    await Notification.create({
      title: 'Order Status Updated',
      message: `Order ${order.orderNumber} status changed to ${orderStatus}`,
      type: 'ORDER',
      link: `/orders/${order._id}`,
      createdBy: req.user._id
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('order_status_updated', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status: order.orderStatus
      });
    }

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete order
// @route   DELETE /api/orders/:id
// @access  Private (SA only)
exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (['DISPATCHED', 'DELIVERED'].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete dispatched or delivered orders'
      });
    }

    await Order.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Get order statistics
// @route   GET /api/orders/stats
// @access  Private (SA, ML)
exports.getOrderStats = async (req, res) => {
  try {
    let matchQuery = {};
    if (req.user.role === 'ML') {
      const myClients = await Client.find({ assignedTo: req.user._id }).select('_id');
      matchQuery.client = { $in: myClients.map(c => c._id) };
    }

    const total = await Order.countDocuments(matchQuery);
    const byStatus = await Order.aggregate([
      { $match: matchQuery },
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } }
    ]);

    const revenue = await Order.aggregate([
      { $match: { ...matchQuery, orderStatus: { $ne: 'CANCELLED' } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    const monthlyRevenue = await Order.aggregate([
      {
        $match: {
          ...matchQuery,
          orderStatus: { $ne: 'CANCELLED' },
          createdAt: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 6)) }
        }
      },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const pending = await Order.countDocuments({ ...matchQuery, orderStatus: 'CREATED' });
    const inProduction = await Order.countDocuments({ ...matchQuery, orderStatus: 'IN_PRODUCTION' });
    const delivered = await Order.countDocuments({ ...matchQuery, orderStatus: 'DELIVERED' });

    res.status(200).json({
      success: true,
      data: {
        total,
        pending,
        inProduction,
        delivered,
        byStatus,
        totalRevenue: revenue[0]?.total || 0,
        monthlyRevenue
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get dashboard summary (SA only)
// @route   GET /api/orders/dashboard
// @access  Private (SA)
exports.getDashboardSummary = async (req, res) => {
  try {
    const User = require('../models/User');
    const Supplier = require('../models/Supplier');

    const [totalClients, totalOrders, totalSuppliers, totalStaff,
      pendingOrders, activeDeliveries, revenueData, recentOrders] = await Promise.all([
      Client.countDocuments({ status: 'ACTIVE' }),
      Order.countDocuments(),
      Supplier.countDocuments({ status: 'ACTIVE' }),
      User.countDocuments({ role: { $in: ['ML', 'EL'] }, status: 'ACTIVE' }),
      Order.countDocuments({ orderStatus: 'CREATED' }),
      Order.countDocuments({ orderStatus: { $in: ['DISPATCHED', 'IN_PRODUCTION'] } }),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'CANCELLED' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Order.find().populate('client', 'companyName').sort({ createdAt: -1 }).limit(5)
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalClients,
        totalOrders,
        totalSuppliers,
        totalStaff,
        pendingOrders,
        activeDeliveries,
        totalRevenue: revenueData[0]?.total || 0,
        recentOrders
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
