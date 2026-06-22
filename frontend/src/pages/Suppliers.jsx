import React, { useEffect, useState, useContext } from 'react';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiEye, FiFilter } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import StatusBadge from '../components/ui/StatusBadge';
import { supplierService, userService } from '../services/api.service';
import { AuthContext } from '../context/AuthContext';

const INITIAL_FORM = {
  merchantName: '', contactPerson: '', email: '', mobileNumber: '',
  address: '', materialType: '', vehicleType: 'truck',
  vehicleNumber: '', driverName: '', payloadDetails: '',
  status: 'ACTIVE', managedBy: ''
};

const VEHICLE_TYPES = ['truck', 'van', 'lorry', 'other'];
const MATERIAL_TYPES = ['Kraft Paper', 'Corrugated Board', 'Fluting Medium', 'Liner Board', 'Duplex', 'Other'];

const SupplierForm = ({ data, onChange, mlUsers }) => (
  <div className="form-grid">
    <div className="form-group">
      <label>Merchant Name *</label>
      <input className="form-input" value={data.merchantName} onChange={e => onChange('merchantName', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Contact Person *</label>
      <input className="form-input" value={data.contactPerson} onChange={e => onChange('contactPerson', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Email</label>
      <input className="form-input" type="email" value={data.email} onChange={e => onChange('email', e.target.value)} />
    </div>
    <div className="form-group">
      <label>Mobile Number *</label>
      <input className="form-input" value={data.mobileNumber} onChange={e => onChange('mobileNumber', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Material Type</label>
      <select className="form-input" value={data.materialType} onChange={e => onChange('materialType', e.target.value)}>
        <option value="">— Select Material —</option>
        {MATERIAL_TYPES.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
    </div>
    <div className="form-group">
      <label>Vehicle Type *</label>
      <select className="form-input" value={data.vehicleType} onChange={e => onChange('vehicleType', e.target.value)} required>
        {VEHICLE_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
      </select>
    </div>
    <div className="form-group">
      <label>Vehicle Number *</label>
      <input className="form-input" value={data.vehicleNumber} onChange={e => onChange('vehicleNumber', e.target.value)} required placeholder="TN01AB1234" />
    </div>
    <div className="form-group">
      <label>Driver Name *</label>
      <input className="form-input" value={data.driverName} onChange={e => onChange('driverName', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Payload Details</label>
      <input className="form-input" value={data.payloadDetails} onChange={e => onChange('payloadDetails', e.target.value)} placeholder="e.g. 10 tons" />
    </div>
    {mlUsers && mlUsers.length > 0 && (
      <div className="form-group">
        <label>Managed By (ML Staff)</label>
        <select className="form-input" value={data.managedBy} onChange={e => onChange('managedBy', e.target.value)}>
          <option value="">— Assign Staff —</option>
          {mlUsers.map(u => <option key={u._id} value={u._id}>{u.fullName}</option>)}
        </select>
      </div>
    )}
    <div className="form-group form-full">
      <label>Address</label>
      <textarea className="form-input" rows={2} value={data.address} onChange={e => onChange('address', e.target.value)} />
    </div>
    <div className="form-group">
      <label>Status</label>
      <select className="form-input" value={data.status} onChange={e => onChange('status', e.target.value)}>
        <option value="ACTIVE">Active</option>
        <option value="INACTIVE">Inactive</option>
      </select>
    </div>
  </div>
);

const Suppliers = () => {
  const { user } = useContext(AuthContext);
  const [suppliers, setSuppliers] = useState([]);
  const [mlUsers, setMlUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editSupplier, setEditSupplier] = useState(null);
  const [viewSupplier, setViewSupplier] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const LIMIT = 10;
  const isSA = user?.role === 'SA';

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const res = await supplierService.getAll({ search, status: statusFilter, page, limit: LIMIT });
      setSuppliers(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.pages || 1);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSuppliers(); }, [search, statusFilter, page]);

  useEffect(() => {
    if (isSA) {
      userService.getAll({ limit: 100 }).then(r => setMlUsers((r.data || []).filter(u => u.role === 'ML'))).catch(() => {});
    }
  }, [isSA]);

  const handleFormChange = (field, value) => setFormData(p => ({ ...p, [field]: value }));

  const openCreate = () => {
    setEditSupplier(null);
    setFormData(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditSupplier(s);
    setFormData({
      merchantName: s.merchantName || '',
      contactPerson: s.contactPerson || '',
      email: s.email || '',
      mobileNumber: s.mobileNumber || '',
      address: s.address || '',
      materialType: s.materialType || '',
      vehicleType: s.vehicleType || 'truck',
      vehicleNumber: s.vehicleNumber || '',
      driverName: s.driverName || '',
      payloadDetails: s.payloadDetails || '',
      status: s.status || 'ACTIVE',
      managedBy: s.managedBy?._id || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...formData };
    if (!payload.managedBy) delete payload.managedBy;
    try {
      if (editSupplier) {
        await supplierService.update(editSupplier._id, payload);
        toast.success('Supplier updated');
      } else {
        await supplierService.create(payload);
        toast.success('Supplier created');
      }
      setModalOpen(false);
      fetchSuppliers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await supplierService.delete(deleteId);
      toast.success('Supplier deleted');
      fetchSuppliers();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    { key: 'supplierCode', label: 'Code', width: '110px' },
    { key: 'merchantName', label: 'Supplier', render: (v, row) => (
      <div>
        <div className="table-primary-text">{v}</div>
        <div className="table-secondary-text">{row.contactPerson}</div>
      </div>
    )},
    { key: 'mobileNumber', label: 'Mobile' },
    { key: 'materialType', label: 'Material', render: v => v || '—' },
    { key: 'vehicleNumber', label: 'Vehicle', render: (v, row) => (
      <div>
        <div className="table-primary-text">{v}</div>
        <div className="table-secondary-text capitalize">{row.vehicleType}</div>
      </div>
    )},
    { key: 'managedBy', label: 'Managed By', render: v => v?.fullName || '—' },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
    {
      key: 'actions', label: 'Actions', width: '120px',
      render: (_, row) => (
        <div className="action-btns">
          <button className="action-btn view" onClick={() => setViewSupplier(row)} title="View"><FiEye /></button>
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
          <h2 className="page-title-main">Supplier Management</h2>
          <p className="page-subtitle">{total} total suppliers</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><FiPlus /> Add Supplier</button>
      </div>

      <div className="glass-card filter-bar">
        <div className="search-field">
          <FiSearch className="search-icon-sm" />
          <input type="text" placeholder="Search suppliers..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} className="filter-input" />
        </div>
        <div className="filter-group">
          <FiFilter />
          <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      <div className="glass-card">
        <Table columns={columns} data={suppliers} loading={loading} emptyMessage="No suppliers found." />
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}
        title={editSupplier ? `Edit Supplier — ${editSupplier.merchantName}` : 'Add New Supplier'} size="lg">
        <form onSubmit={handleSave}>
          <SupplierForm data={formData} onChange={handleFormChange} mlUsers={isSA ? mlUsers : null} />
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editSupplier ? 'Update Supplier' : 'Create Supplier'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!viewSupplier} onClose={() => setViewSupplier(null)} title="Supplier Details" size="md">
        {viewSupplier && (
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Supplier Code</span><span className="detail-value">{viewSupplier.supplierCode}</span></div>
            <div className="detail-item"><span className="detail-label">Merchant Name</span><span className="detail-value">{viewSupplier.merchantName}</span></div>
            <div className="detail-item"><span className="detail-label">Contact Person</span><span className="detail-value">{viewSupplier.contactPerson}</span></div>
            <div className="detail-item"><span className="detail-label">Mobile</span><span className="detail-value">{viewSupplier.mobileNumber}</span></div>
            <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{viewSupplier.email || '—'}</span></div>
            <div className="detail-item"><span className="detail-label">Material Type</span><span className="detail-value">{viewSupplier.materialType || '—'}</span></div>
            <div className="detail-item"><span className="detail-label">Vehicle</span><span className="detail-value">{viewSupplier.vehicleNumber} ({viewSupplier.vehicleType})</span></div>
            <div className="detail-item"><span className="detail-label">Driver</span><span className="detail-value">{viewSupplier.driverName}</span></div>
            <div className="detail-item"><span className="detail-label">Payload</span><span className="detail-value">{viewSupplier.payloadDetails || '—'}</span></div>
            <div className="detail-item form-full"><span className="detail-label">Address</span><span className="detail-value">{viewSupplier.address || '—'}</span></div>
            <div className="detail-item"><span className="detail-label">Managed By</span><span className="detail-value">{viewSupplier.managedBy?.fullName || '—'}</span></div>
            <div className="detail-item"><span className="detail-label">Status</span><StatusBadge status={viewSupplier.status} /></div>
          </div>
        )}
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete}
        title="Delete Supplier" message="Delete this supplier? This cannot be undone." confirmText="Delete" danger />
    </div>
  );
};

export default Suppliers;
