import React, { useEffect, useState, useContext } from 'react';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiEye, FiFilter } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import StatusBadge from '../components/ui/StatusBadge';
import { clientService, userService } from '../services/api.service';
import { AuthContext } from '../context/AuthContext';

const INITIAL_FORM = {
  companyName: '', contactPerson: '', email: '', phone: '',
  gstNumber: '', address: '', city: '', state: '', country: 'India',
  status: 'ACTIVE', assignedTo: ''
};

const ClientForm = ({ data, onChange, mlUsers }) => (
  <div className="form-grid">
    <div className="form-group">
      <label>Company Name *</label>
      <input className="form-input" value={data.companyName} onChange={e => onChange('companyName', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Contact Person *</label>
      <input className="form-input" value={data.contactPerson} onChange={e => onChange('contactPerson', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Email *</label>
      <input className="form-input" type="email" value={data.email} onChange={e => onChange('email', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Phone *</label>
      <input className="form-input" value={data.phone} onChange={e => onChange('phone', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>GST Number</label>
      <input className="form-input" value={data.gstNumber} onChange={e => onChange('gstNumber', e.target.value)} />
    </div>
    <div className="form-group">
      <label>City *</label>
      <input className="form-input" value={data.city} onChange={e => onChange('city', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>State *</label>
      <input className="form-input" value={data.state} onChange={e => onChange('state', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Country</label>
      <input className="form-input" value={data.country} onChange={e => onChange('country', e.target.value)} />
    </div>
    <div className="form-group form-full">
      <label>Address *</label>
      <textarea className="form-input" rows={2} value={data.address} onChange={e => onChange('address', e.target.value)} required />
    </div>
    {mlUsers && mlUsers.length > 0 && (
      <div className="form-group">
        <label>Assign to (ML Staff)</label>
        <select className="form-input" value={data.assignedTo} onChange={e => onChange('assignedTo', e.target.value)}>
          <option value="">— Select Staff —</option>
          {mlUsers.map(u => <option key={u._id} value={u._id}>{u.fullName}</option>)}
        </select>
      </div>
    )}
    <div className="form-group">
      <label>Status</label>
      <select className="form-input" value={data.status} onChange={e => onChange('status', e.target.value)}>
        <option value="ACTIVE">Active</option>
        <option value="INACTIVE">Inactive</option>
      </select>
    </div>
  </div>
);

const Clients = () => {
  const { user } = useContext(AuthContext);
  const [clients, setClients] = useState([]);
  const [mlUsers, setMlUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const [viewClient, setViewClient] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const LIMIT = 10;
  const isSA = user?.role === 'SA';

  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await clientService.getAll({ search, status: statusFilter, page, limit: LIMIT });
      setClients(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.pages || 1);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [search, statusFilter, page]);

  useEffect(() => {
    if (isSA) {
      userService.getAll({ role: 'ML' }).then(res => setMlUsers(res.data || [])).catch(() => {});
    }
  }, [isSA]);

  const handleFormChange = (field, value) => setFormData(p => ({ ...p, [field]: value }));

  const openCreate = () => {
    setEditClient(null);
    setFormData(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (client) => {
    setEditClient(client);
    setFormData({
      companyName: client.companyName || '',
      contactPerson: client.contactPerson || '',
      email: client.email || '',
      phone: client.phone || '',
      gstNumber: client.gstNumber || '',
      address: client.address || '',
      city: client.city || '',
      state: client.state || '',
      country: client.country || 'India',
      status: client.status || 'ACTIVE',
      assignedTo: client.assignedTo?._id || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editClient) {
        await clientService.update(editClient._id, formData);
        toast.success('Client updated successfully');
      } else {
        await clientService.create(formData);
        toast.success('Client created successfully');
      }
      setModalOpen(false);
      fetchClients();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await clientService.delete(deleteId);
      toast.success('Client deleted');
      fetchClients();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    { key: 'clientCode', label: 'Code', width: '110px' },
    { key: 'companyName', label: 'Company', render: (v, row) => (
      <div>
        <div className="table-primary-text">{v}</div>
        <div className="table-secondary-text">{row.contactPerson}</div>
      </div>
    )},
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'city', label: 'City', render: (v, row) => `${v}, ${row.state}` },
    { key: 'assignedTo', label: 'Assigned To', render: (v) => v?.fullName || '—' },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} /> },
    {
      key: 'actions', label: 'Actions', width: '120px',
      render: (_, row) => (
        <div className="action-btns">
          <button className="action-btn view" onClick={() => setViewClient(row)} title="View"><FiEye /></button>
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
          <h2 className="page-title-main">Client Management</h2>
          <p className="page-subtitle">{total} total clients</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <FiPlus /> Add Client
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card filter-bar">
        <div className="search-field">
          <FiSearch className="search-icon-sm" />
          <input
            type="text"
            placeholder="Search by company, code, contact..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <FiFilter />
          <select className="filter-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      <div className="glass-card">
        <Table columns={columns} data={clients} loading={loading} emptyMessage="No clients found. Add your first client." />
        <Pagination
          currentPage={page} totalPages={totalPages}
          onPageChange={setPage} total={total} limit={LIMIT}
        />
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editClient ? `Edit Client — ${editClient.companyName}` : 'Add New Client'}
        size="lg"
      >
        <form onSubmit={handleSave}>
          <ClientForm data={formData} onChange={handleFormChange} mlUsers={isSA ? mlUsers : null} />
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editClient ? 'Update Client' : 'Create Client'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={!!viewClient} onClose={() => setViewClient(null)} title="Client Details" size="md">
        {viewClient && (
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Client Code</span><span className="detail-value">{viewClient.clientCode}</span></div>
            <div className="detail-item"><span className="detail-label">Company Name</span><span className="detail-value">{viewClient.companyName}</span></div>
            <div className="detail-item"><span className="detail-label">Contact Person</span><span className="detail-value">{viewClient.contactPerson}</span></div>
            <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{viewClient.email}</span></div>
            <div className="detail-item"><span className="detail-label">Phone</span><span className="detail-value">{viewClient.phone}</span></div>
            <div className="detail-item"><span className="detail-label">GST Number</span><span className="detail-value">{viewClient.gstNumber || '—'}</span></div>
            <div className="detail-item"><span className="detail-label">City</span><span className="detail-value">{viewClient.city}</span></div>
            <div className="detail-item"><span className="detail-label">State</span><span className="detail-value">{viewClient.state}</span></div>
            <div className="detail-item"><span className="detail-label">Country</span><span className="detail-value">{viewClient.country}</span></div>
            <div className="detail-item form-full"><span className="detail-label">Address</span><span className="detail-value">{viewClient.address}</span></div>
            <div className="detail-item"><span className="detail-label">Assigned To</span><span className="detail-value">{viewClient.assignedTo?.fullName || '—'}</span></div>
            <div className="detail-item"><span className="detail-label">Status</span><StatusBadge status={viewClient.status} /></div>
            <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{new Date(viewClient.createdAt).toLocaleDateString('en-IN')}</span></div>
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Client"
        message="Are you sure you want to delete this client? This action cannot be undone."
        confirmText="Delete"
        danger
      />
    </div>
  );
};

export default Clients;
