import React, { useEffect, useState, useContext } from 'react';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiEye, FiFilter, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import StatusBadge from '../components/ui/StatusBadge';
import { orderService, clientService, userService, vehicleService } from '../services/api.service';
import { AuthContext } from '../context/AuthContext';

const ORDER_STATUSES = ['CREATED', 'APPROVED', 'IN_PRODUCTION', 'READY_FOR_DISPATCH', 'DISPATCHED', 'DELIVERED', 'CANCELLED'];

const INITIAL_FORM = {
  client: '', productType: '', quantity: '', unitPrice: '',
  'boxSpecifications.length': '', 'boxSpecifications.width': '',
  'boxSpecifications.height': '', 'boxSpecifications.ply': '',
  'boxSpecifications.material': '',
  deliveryDate: '', assignedEmployee: '', assignedVehicle: ''
};

const OrderForm = ({ data, onChange, clients, elUsers, vehicles }) => (
  <div className="form-grid">
    <div className="form-group">
      <label>Client *</label>
      <select className="form-input" value={data.client} onChange={e => onChange('client', e.target.value)} required>
        <option value="">— Select Client —</option>
        {clients.map(c => <option key={c._id} value={c._id}>{c.companyName}</option>)}
      </select>
    </div>
    <div className="form-group">
      <label>Product Type *</label>
      <input className="form-input" value={data.productType} onChange={e => onChange('productType', e.target.value)} placeholder="e.g. 5-Ply Corrugated Box" required />
    </div>
    <div className="form-group">
      <label>Quantity *</label>
      <input className="form-input" type="number" min="1" value={data.quantity} onChange={e => onChange('quantity', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Unit Price (₹) *</label>
      <input className="form-input" type="number" min="0" step="0.01" value={data.unitPrice} onChange={e => onChange('unitPrice', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Length (cm)</label>
      <input className="form-input" type="number" value={data['boxSpecifications.length']} onChange={e => onChange('boxSpecifications.length', e.target.value)} />
    </div>
    <div className="form-group">
      <label>Width (cm)</label>
      <input className="form-input" type="number" value={data['boxSpecifications.width']} onChange={e => onChange('boxSpecifications.width', e.target.value)} />
    </div>
    <div className="form-group">
      <label>Height (cm)</label>
      <input className="form-input" type="number" value={data['boxSpecifications.height']} onChange={e => onChange('boxSpecifications.height', e.target.value)} />
    </div>
    <div className="form-group">
      <label>Ply</label>
      <select className="form-input" value={data['boxSpecifications.ply']} onChange={e => onChange('boxSpecifications.ply', e.target.value)}>
        <option value="">— Select Ply —</option>
        <option value="3">3-Ply</option>
        <option value="5">5-Ply</option>
        <option value="7">7-Ply</option>
      </select>
    </div>
    <div className="form-group">
      <label>Material</label>
      <input className="form-input" value={data['boxSpecifications.material']} onChange={e => onChange('boxSpecifications.material', e.target.value)} placeholder="Kraft, Duplex, etc." />
    </div>
    <div className="form-group">
      <label>Delivery Date *</label>
      <input className="form-input" type="date" value={data.deliveryDate} onChange={e => onChange('deliveryDate', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Assign Employee (EL)</label>
      <select className="form-input" value={data.assignedEmployee} onChange={e => onChange('assignedEmployee', e.target.value)}>
        <option value="">— Select Employee —</option>
        {elUsers.map(u => <option key={u._id} value={u._id}>{u.fullName}</option>)}
      </select>
    </div>
    <div className="form-group">
      <label>Assign Vehicle</label>
      <select className="form-input" value={data.assignedVehicle} onChange={e => onChange('assignedVehicle', e.target.value)}>
        <option value="">— Select Vehicle —</option>
        {vehicles.map(v => <option key={v._id} value={v._id}>{v.vehicleNumber} — {v.driverName}</option>)}
      </select>
    </div>
    {data.quantity && data.unitPrice && (
      <div className="form-group form-full">
        <div className="total-preview">
          Total Amount: <strong>₹{(parseFloat(data.quantity || 0) * parseFloat(data.unitPrice || 0)).toLocaleString('en-IN')}</strong>
        </div>
      </div>
    )}
  </div>
);

const Orders = () => {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [clients, setClients] = useState([]);
  const [elUsers, setElUsers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [statusModalOrder, setStatusModalOrder] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [viewOrder, setViewOrder] = useState(null);
  const [editOrder, setEditOrder] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const LIMIT = 10;
  const isSA = user?.role === 'SA';
  const isEL = user?.role === 'EL';

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await orderService.getAll({ search, status: statusFilter, page, limit: LIMIT });
      setOrders(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.pages || 1);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, [search, statusFilter, page]);

  useEffect(() => {
    if (!isEL) {
      clientService.getAll({ limit: 100 }).then(r => setClients(r.data || [])).catch(() => {});
      userService.getAll({ limit: 100 }).then(r => setElUsers((r.data || []).filter(u => u.role === 'EL'))).catch(() => {});
      vehicleService.getAll({ limit: 100 }).then(r => setVehicles((r.data || []).filter(v => v.currentStatus === 'AVAILABLE'))).catch(() => {});
    }
  }, [isEL]);

  const flattenForm = (data) => {
    const out = {};
    Object.entries(data).forEach(([k, v]) => {
      if (k.startsWith('boxSpecifications.')) {
        const field = k.split('.')[1];
        if (!out.boxSpecifications) out.boxSpecifications = {};
        if (v !== '') out.boxSpecifications[field] = field === 'ply' ? parseInt(v) : isNaN(v) ? v : parseFloat(v);
      } else if (v !== '') {
        out[k] = v;
      }
    });
    if (out.quantity) out.quantity = parseInt(out.quantity);
    if (out.unitPrice) out.unitPrice = parseFloat(out.unitPrice);
    if (out.assignedEmployee === '') delete out.assignedEmployee;
    if (out.assignedVehicle === '') delete out.assignedVehicle;
    return out;
  };

  const openCreate = () => {
    setEditOrder(null);
    setFormData(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (order) => {
    setEditOrder(order);
    setFormData({
      client: order.client?._id || '',
      productType: order.productType || '',
      quantity: order.quantity || '',
      unitPrice: order.unitPrice || '',
      'boxSpecifications.length': order.boxSpecifications?.length || '',
      'boxSpecifications.width': order.boxSpecifications?.width || '',
      'boxSpecifications.height': order.boxSpecifications?.height || '',
      'boxSpecifications.ply': order.boxSpecifications?.ply || '',
      'boxSpecifications.material': order.boxSpecifications?.material || '',
      deliveryDate: order.deliveryDate ? order.deliveryDate.split('T')[0] : '',
      assignedEmployee: order.assignedEmployee?._id || '',
      assignedVehicle: order.assignedVehicle?._id || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = flattenForm(formData);
      if (editOrder) {
        await orderService.update(editOrder._id, payload);
        toast.success('Order updated');
      } else {
        await orderService.create(payload);
        toast.success('Order created');
      }
      setModalOpen(false);
      fetchOrders();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!newStatus) return;
    try {
      await orderService.updateStatus(statusModalOrder._id, newStatus);
      toast.success('Status updated');
      setStatusModalOrder(null);
      fetchOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    try {
      await orderService.delete(deleteId);
      toast.success('Order deleted');
      fetchOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const allowedStatuses = isEL
    ? ['IN_PRODUCTION', 'READY_FOR_DISPATCH']
    : ORDER_STATUSES;

  const columns = [
    { key: 'orderNumber', label: 'Order #', render: v => <span className="order-number">{v}</span> },
    { key: 'client', label: 'Client', render: v => v?.companyName || '—' },
    { key: 'productType', label: 'Product' },
    { key: 'quantity', label: 'Qty', render: v => v?.toLocaleString() },
    { key: 'totalAmount', label: 'Amount', render: v => `₹${v?.toLocaleString()}` },
    { key: 'orderStatus', label: 'Status', render: v => <StatusBadge status={v} /> },
    { key: 'deliveryDate', label: 'Delivery', render: v => v ? new Date(v).toLocaleDateString('en-IN') : '—' },
    {
      key: 'actions', label: 'Actions', width: '140px',
      render: (_, row) => (
        <div className="action-btns">
          <button className="action-btn view" onClick={() => setViewOrder(row)} title="View"><FiEye /></button>
          <button className="action-btn edit" onClick={() => { setStatusModalOrder(row); setNewStatus(row.orderStatus); }} title="Update Status">
            <FiRefreshCw />
          </button>
          {!isEL && (
            <button className="action-btn edit" onClick={() => openEdit(row)} title="Edit"><FiEdit2 /></button>
          )}
          {isSA && (
            <button className="action-btn delete" onClick={() => setDeleteId(row._id)} title="Delete"><FiTrash2 /></button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="page animate-fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-title-main">Order Management</h2>
          <p className="page-subtitle">{total} total orders</p>
        </div>
        {!isEL && (
          <button className="btn btn-primary" onClick={openCreate}>
            <FiPlus /> Create Order
          </button>
        )}
      </div>

      <div className="glass-card filter-bar">
        <div className="search-field">
          <FiSearch className="search-icon-sm" />
          <input
            type="text"
            placeholder="Search by order #, product..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <FiFilter />
          <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            {ORDER_STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>

      <div className="glass-card">
        <Table columns={columns} data={orders} loading={loading} emptyMessage="No orders found." />
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
      </div>

      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}
        title={editOrder ? `Edit Order — ${editOrder.orderNumber}` : 'Create New Order'} size="xl">
        <form onSubmit={handleSave}>
          <OrderForm data={formData} onChange={(f, v) => setFormData(p => ({ ...p, [f]: v }))}
            clients={clients} elUsers={elUsers} vehicles={vehicles} />
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editOrder ? 'Update Order' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Status Update Modal */}
      <Modal isOpen={!!statusModalOrder} onClose={() => setStatusModalOrder(null)} title="Update Order Status" size="sm">
        <div className="status-modal">
          <p className="status-modal-label">Order: <strong>{statusModalOrder?.orderNumber}</strong></p>
          <div className="form-group">
            <label>New Status</label>
            <select className="form-input" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
              {allowedStatuses.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setStatusModalOrder(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleStatusUpdate}>Update Status</button>
          </div>
        </div>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={!!viewOrder} onClose={() => setViewOrder(null)} title="Order Details" size="md">
        {viewOrder && (
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Order #</span><span className="detail-value order-number">{viewOrder.orderNumber}</span></div>
            <div className="detail-item"><span className="detail-label">Client</span><span className="detail-value">{viewOrder.client?.companyName}</span></div>
            <div className="detail-item"><span className="detail-label">Product Type</span><span className="detail-value">{viewOrder.productType}</span></div>
            <div className="detail-item"><span className="detail-label">Quantity</span><span className="detail-value">{viewOrder.quantity?.toLocaleString()}</span></div>
            <div className="detail-item"><span className="detail-label">Unit Price</span><span className="detail-value">₹{viewOrder.unitPrice?.toLocaleString()}</span></div>
            <div className="detail-item"><span className="detail-label">Total Amount</span><span className="detail-value total-amount">₹{viewOrder.totalAmount?.toLocaleString()}</span></div>
            {viewOrder.boxSpecifications && (
              <div className="detail-item form-full">
                <span className="detail-label">Box Specifications</span>
                <span className="detail-value">
                  {viewOrder.boxSpecifications.length}×{viewOrder.boxSpecifications.width}×{viewOrder.boxSpecifications.height} cm |{' '}
                  {viewOrder.boxSpecifications.ply}-Ply | {viewOrder.boxSpecifications.material}
                </span>
              </div>
            )}
            <div className="detail-item"><span className="detail-label">Status</span><StatusBadge status={viewOrder.orderStatus} /></div>
            <div className="detail-item"><span className="detail-label">Delivery Date</span><span className="detail-value">{viewOrder.deliveryDate ? new Date(viewOrder.deliveryDate).toLocaleDateString('en-IN') : '—'}</span></div>
            <div className="detail-item"><span className="detail-label">Assigned To</span><span className="detail-value">{viewOrder.assignedEmployee?.fullName || '—'}</span></div>
            <div className="detail-item"><span className="detail-label">Vehicle</span><span className="detail-value">{viewOrder.assignedVehicle?.vehicleNumber || '—'}</span></div>
            <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{new Date(viewOrder.createdAt).toLocaleDateString('en-IN')}</span></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Order"
        message="Are you sure you want to delete this order? This action cannot be undone."
        confirmText="Delete"
        danger
      />
    </div>
  );
};

export default Orders;
