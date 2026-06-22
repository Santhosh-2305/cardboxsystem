const Supplier = require('../models/Supplier');

// Auto-generate supplier code
const generateSupplierCode = async () => {
  const count = await Supplier.countDocuments();
  return `SUP-${String(count + 1).padStart(4, '0')}`;
};

// @desc    Get all suppliers
// @route   GET /api/suppliers
// @access  Private (SA, ML)
exports.getSuppliers = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;

    let query = {};
    if (req.user.role === 'ML') {
      query.managedBy = req.user._id;
    }
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { merchantName: { $regex: search, $options: 'i' } },
        { supplierCode: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } },
        { materialType: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Supplier.countDocuments(query);
    const suppliers = await Supplier.find(query)
      .populate('managedBy', 'fullName email')
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: suppliers.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: suppliers
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single supplier
// @route   GET /api/suppliers/:id
// @access  Private
exports.getSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id)
      .populate('managedBy', 'fullName email')
      .populate('createdBy', 'fullName');

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }
    res.status(200).json({ success: true, data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create supplier
// @route   POST /api/suppliers
// @access  Private (SA, ML)
exports.createSupplier = async (req, res) => {
  try {
    if (!req.body.supplierCode) {
      req.body.supplierCode = await generateSupplierCode();
    }
    req.body.createdBy = req.user._id;

    const supplier = await Supplier.create(req.body);

    // Emit socket notification
    const io = req.app.get('io');
    if (io) {
      io.emit('supplier_added', { supplierId: supplier._id, merchantName: supplier.merchantName });
    }

    res.status(201).json({ success: true, data: supplier });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Supplier code already exists' });
    }
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update supplier
// @route   PUT /api/suppliers/:id
// @access  Private (SA, ML)
exports.updateSupplier = async (req, res) => {
  try {
    let supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    // ML can only update their managed suppliers
    if (req.user.role === 'ML' && String(supplier.managedBy) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this supplier' });
    }

    supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({ success: true, data: supplier });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete supplier
// @route   DELETE /api/suppliers/:id
// @access  Private (SA only)
exports.deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Get supplier stats
// @route   GET /api/suppliers/stats
// @access  Private (SA)
exports.getSupplierStats = async (req, res) => {
  try {
    const total = await Supplier.countDocuments();
    const active = await Supplier.countDocuments({ status: 'ACTIVE' });
    const inactive = await Supplier.countDocuments({ status: 'INACTIVE' });
    const byMaterial = await Supplier.aggregate([
      { $group: { _id: '$materialType', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.status(200).json({ success: true, data: { total, active, inactive, byMaterial } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
