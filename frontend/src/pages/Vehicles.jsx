import React, { useEffect, useState, useContext } from 'react';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiEye, FiFilter, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import StatusBadge from '../components/ui/StatusBadge';
import { vehicleService } from '../services/api.service';
import { AuthContext } from '../context/AuthContext';

const INITIAL_FORM = {
  vehicleType: '', vehicleNumber: '', driverName: '', driverContact: '',
  driverEmail: '', merchantName: '', payloadCapacity: '',
  currentStatus: 'AVAILABLE', deliveryStatus: 'IDLE'
};

const VehicleForm = ({ data, onChange }) => (
  <div className="form-grid">
    <div className="form-group">
      <label>Vehicle Type *</label>
      <input className="form-input" value={data.vehicleType} onChange={e => onChange('vehicleType', e.target.value)} placeholder="Truck, Van, Lorry..." required />
    </div>
    <div className="form-group">
      <label>Vehicle Number *</label>
      <input className="form-input" value={data.vehicleNumber} onChange={e => onChange('vehicleNumber', e.target.value)} placeholder="TN01AB1234" required />
    </div>
    <div className="form-group">
      <label>Driver Name *</label>
      <input className="form-input" value={data.driverName} onChange={e => onChange('driverName', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Driver Contact *</label>
      <input className="form-input" value={data.driverContact} onChange={e => onChange('driverContact', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Driver Email</label>
      <input className="form-input" type="email" value={data.driverEmail} onChange={e => onChange('driverEmail', e.target.value)} />
    </div>
    <div className="form-group">
      <label>Merchant Name *</label>
      <input className="form-input" value={data.merchantName} onChange={e => onChange('merchantName', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Payload Capacity (kg) *</label>
      <input className="form-input" type="number" value={data.payloadCapacity} onChange={e => onChange('payloadCapacity', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Current Status</label>
      <select className="form-input" value={data.currentStatus} onChange={e => onChange('currentStatus', e.target.value)}>
        <option value="AVAILABLE">Available</option>
        <option value="ON_DELIVERY">On Delivery</option>
        <option value="MAINTENANCE">Maintenance</option>
      </select>
    </div>
    <div className="form-group">
      <label>Delivery Status</label>
      <select className="form-input" value={data.deliveryStatus} onChange={e => onChange('deliveryStatus', e.target.value)}>
        <option value="IDLE">Idle</option>
        <option value="IN_TRANSIT">In Transit</option>
        <option value="DELIVERED">Delivered</option>
      </select>
    </div>
  </div>
);

const Vehicles = () => {
  const { user } = useContext(AuthContext);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editVehicle, setEditVehicle] = useState(null);
  const [viewVehicle, setViewVehicle] = useState(null);
  const [statusModal, setStatusModal] = useState(null);
  const [statusForm, setStatusForm] = useState({ currentStatus: '', deliveryStatus: '' });
  const [deleteId, setDeleteId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const LIMIT = 10;
  const isSA = user?.role === 'SA';

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const res = await vehicleService.getAll({ search, status: statusFilter, page, limit: LIMIT });
      setVehicles(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.pages || 1);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVehicles(); }, [search, statusFilter, page]);

  const openCreate = () => { setEditVehicle(null); setFormData(INITIAL_FORM); setModalOpen(true); };
  const openEdit = (v) => {
    setEditVehicle(v);
    setFormData({
      vehicleType: v.vehicleType || '', vehicleNumber: v.vehicleNumber || '',
      driverName: v.driverName || '', driverContact: v.driverContact || '',
      driverEmail: v.driverEmail || '', merchantName: v.merchantName || '',
      payloadCapacity: v.payloadCapacity || '', currentStatus: v.currentStatus || 'AVAILABLE',
      deliveryStatus: v.deliveryStatus || 'IDLE'
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...formData, payloadCapacity: parseFloat(formData.payloadCapacity) };
    try {
      if (editVehicle) {
        await vehicleService.update(editVehicle._id, payload);
        toast.success('Vehicle updated');
      } else {
        await vehicleService.create(payload);
        toast.success('Vehicle added');
      }
      setModalOpen(false);
      fetchVehicles();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async () => {
    try {
      await vehicleService.updateStatus(statusModal._id, statusForm);
      toast.success('Status updated');
      setStatusModal(null);
      fetchVehicles();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    try {
      await vehicleService.delete(deleteId);
      toast.success('Vehicle deleted');
      fetchVehicles();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    { key: 'vehicleNumber', label: 'Vehicle #', render: v => <span className="order-number">{v}</span> },
    { key: 'vehicleType', label: 'Type', render: v => <span className="capitalize">{v}</span> },
    { key: 'driverName', label: 'Driver', render: (v, row) => (
      <div>
        <div className="table-primary-text">{v}</div>
        <div className="table-secondary-text">{row.driverContact}</div>
      </div>
    )},
    { key: 'merchantName', label: 'Merchant' },
    { key: 'payloadCapacity', label: 'Capacity', render: v => `${v?.toLocaleString()} kg` },
    { key: 'currentStatus', label: 'Status', render: v => <StatusBadge status={v} /> },
    { key: 'deliveryStatus', label: 'Delivery', render: v => <StatusBadge status={v} /> },
    {
      key: 'actions', label: 'Actions', width: '140px',
      render: (_, row) => (
        <div className="action-btns">
          <button className="action-btn view" onClick={() => setViewVehicle(row)} title="View"><FiEye /></button>
          <button className="action-btn edit" onClick={() => { setStatusModal(row); setStatusForm({ currentStatus: row.currentStatus, deliveryStatus: row.deliveryStatus }); }} title="Update Status">
            <FiRefreshCw />
          </button>
          <button className="action-btn edit" onClick={() => openEdit(row)} title="Edit"><FiEdit2 /></button>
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
          <h2 className="page-title-main">Vehicle & Logistics</h2>
          <p className="page-subtitle">{total} total vehicles</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><FiPlus /> Add Vehicle</button>
      </div>

      <div className="glass-card filter-bar">
        <div className="search-field">
          <FiSearch className="search-icon-sm" />
          <input type="text" placeholder="Search vehicles..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} className="filter-input" />
        </div>
        <div className="filter-group">
          <FiFilter />
          <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option value="AVAILABLE">Available</option>
            <option value="ON_DELIVERY">On Delivery</option>
            <option value="MAINTENANCE">Maintenance</option>
          </select>
        </div>
      </div>

      <div className="glass-card">
        <Table columns={columns} data={vehicles} loading={loading} emptyMessage="No vehicles found." />
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}
        title={editVehicle ? `Edit Vehicle — ${editVehicle.vehicleNumber}` : 'Add New Vehicle'} size="lg">
        <form onSubmit={handleSave}>
          <VehicleForm data={formData} onChange={(f, v) => setFormData(p => ({ ...p, [f]: v }))} />
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editVehicle ? 'Update Vehicle' : 'Add Vehicle'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!statusModal} onClose={() => setStatusModal(null)} title="Update Vehicle Status" size="sm">
        <div className="status-modal">
          <p className="status-modal-label">Vehicle: <strong>{statusModal?.vehicleNumber}</strong></p>
          <div className="form-group">
            <label>Current Status</label>
            <select className="form-input" value={statusForm.currentStatus} onChange={e => setStatusForm(p => ({ ...p, currentStatus: e.target.value }))}>
              <option value="AVAILABLE">Available</option>
              <option value="ON_DELIVERY">On Delivery</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
          </div>
          <div className="form-group">
            <label>Delivery Status</label>
            <select className="form-input" value={statusForm.deliveryStatus} onChange={e => setStatusForm(p => ({ ...p, deliveryStatus: e.target.value }))}>
              <option value="IDLE">Idle</option>
              <option value="IN_TRANSIT">In Transit</option>
              <option value="DELIVERED">Delivered</option>
            </select>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setStatusModal(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleStatusUpdate}>Update</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!viewVehicle} onClose={() => setViewVehicle(null)} title="Vehicle Details" size="md">
        {viewVehicle && (
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Vehicle #</span><span className="detail-value order-number">{viewVehicle.vehicleNumber}</span></div>
            <div className="detail-item"><span className="detail-label">Type</span><span className="detail-value capitalize">{viewVehicle.vehicleType}</span></div>
            <div className="detail-item"><span className="detail-label">Driver Name</span><span className="detail-value">{viewVehicle.driverName}</span></div>
            <div className="detail-item"><span className="detail-label">Driver Contact</span><span className="detail-value">{viewVehicle.driverContact}</span></div>
            <div className="detail-item"><span className="detail-label">Driver Email</span><span className="detail-value">{viewVehicle.driverEmail || '—'}</span></div>
            <div className="detail-item"><span className="detail-label">Merchant</span><span className="detail-value">{viewVehicle.merchantName}</span></div>
            <div className="detail-item"><span className="detail-label">Payload Capacity</span><span className="detail-value">{viewVehicle.payloadCapacity?.toLocaleString()} kg</span></div>
            <div className="detail-item"><span className="detail-label">Status</span><StatusBadge status={viewVehicle.currentStatus} /></div>
            <div className="detail-item"><span className="detail-label">Delivery Status</span><StatusBadge status={viewVehicle.deliveryStatus} /></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete}
        title="Delete Vehicle" message="Delete this vehicle? This cannot be undone." confirmText="Delete" danger />
    </div>
  );
};

export default Vehicles;
