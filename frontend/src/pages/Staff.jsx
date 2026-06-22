import React, { useEffect, useState, useContext } from 'react';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiEye, FiFilter, FiToggleLeft, FiToggleRight, FiKey } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import StatusBadge from '../components/ui/StatusBadge';
import { userService } from '../services/api.service';
import { AuthContext } from '../context/AuthContext';

const INITIAL_FORM = {
  fullName: '', username: '', email: '', mobileNumber: '',
  password: '', role: 'ML', status: 'ACTIVE'
};

const StaffForm = ({ data, onChange, isEdit, currentUserRole }) => (
  <div className="form-grid">
    <div className="form-group">
      <label>Full Name *</label>
      <input className="form-input" value={data.fullName} onChange={e => onChange('fullName', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Username *</label>
      <input className="form-input" value={data.username} onChange={e => onChange('username', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Email *</label>
      <input className="form-input" type="email" value={data.email} onChange={e => onChange('email', e.target.value)} required />
    </div>
    <div className="form-group">
      <label>Mobile Number *</label>
      <input className="form-input" value={data.mobileNumber} onChange={e => onChange('mobileNumber', e.target.value)} required />
    </div>
    {!isEdit && (
      <div className="form-group">
        <label>Password *</label>
        <input className="form-input" type="password" value={data.password} onChange={e => onChange('password', e.target.value)} required minLength={6} placeholder="Min. 6 characters" />
      </div>
    )}
    <div className="form-group">
      <label>Role *</label>
      <select className="form-input" value={data.role} onChange={e => onChange('role', e.target.value)} disabled={currentUserRole === 'ML'}>
        {currentUserRole === 'SA' && <option value="ML">Middle Level (ML)</option>}
        <option value="EL">End Level (EL)</option>
      </select>
    </div>
    <div className="form-group">
      <label>Status</label>
      <select className="form-input" value={data.status} onChange={e => onChange('status', e.target.value)}>
        <option value="ACTIVE">Active</option>
        <option value="DISABLED">Disabled</option>
      </select>
    </div>
  </div>
);

const Staff = () => {
  const { user } = useContext(AuthContext);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editStaff, setEditStaff] = useState(null);
  const [viewStaff, setViewStaff] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [passwordModal, setPasswordModal] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const LIMIT = 10;
  const isSA = user?.role === 'SA';

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      const res = await userService.getAll(params);
      setStaff(res.data || []);
      setTotal(res.total || res.count || 0);
      setTotalPages(res.pages || 1);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStaff(); }, [search, roleFilter, page]);

  const openCreate = () => {
    setEditStaff(null);
    setFormData({ ...INITIAL_FORM, role: user?.role === 'ML' ? 'EL' : 'ML' });
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditStaff(s);
    setFormData({
      fullName: s.fullName || '', username: s.username || '',
      email: s.email || '', mobileNumber: s.mobileNumber || '',
      password: '', role: s.role || 'EL', status: s.status || 'ACTIVE'
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...formData };
    if (editStaff) delete payload.password;
    try {
      if (editStaff) {
        await userService.update(editStaff._id, payload);
        toast.success('Staff updated');
      } else {
        await userService.create(payload);
        toast.success('Staff created');
      }
      setModalOpen(false);
      fetchStaff();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      await userService.toggleStatus(id);
      toast.success('Status updated');
      fetchStaff();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    try {
      await userService.delete(deleteId);
      toast.success('Staff deleted');
      fetchStaff();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    try {
      await userService.resetPassword(passwordModal._id, newPassword);
      toast.success('Password reset successfully');
      setPasswordModal(null);
      setNewPassword('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const roleLabels = { SA: 'Super Admin', ML: 'ML Staff', EL: 'EL Staff' };

  const columns = [
    { key: 'employeeId', label: 'Employee ID', render: v => <span className="order-number">{v}</span> },
    { key: 'fullName', label: 'Name', render: (v, row) => (
      <div>
        <div className="table-primary-text">{v}</div>
        <div className="table-secondary-text">@{row.username}</div>
      </div>
    )},
    { key: 'email', label: 'Email' },
    { key: 'mobileNumber', label: 'Mobile' },
    { key: 'role', label: 'Role', render: v => <StatusBadge status={v} /> },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
    { key: 'lastLogin', label: 'Last Login', render: v => v ? new Date(v).toLocaleDateString('en-IN') : 'Never' },
    {
      key: 'actions', label: 'Actions', width: '160px',
      render: (_, row) => (
        <div className="action-btns">
          <button className="action-btn view" onClick={() => setViewStaff(row)} title="View"><FiEye /></button>
          <button className="action-btn edit" onClick={() => openEdit(row)} title="Edit"><FiEdit2 /></button>
          <button
            className={`action-btn ${row.status === 'ACTIVE' ? 'warning' : 'success'}`}
            onClick={() => handleToggleStatus(row._id)}
            title={row.status === 'ACTIVE' ? 'Disable' : 'Enable'}
          >
            {row.status === 'ACTIVE' ? <FiToggleLeft /> : <FiToggleRight />}
          </button>
          {isSA && (
            <>
              <button className="action-btn view" onClick={() => { setPasswordModal(row); setNewPassword(''); }} title="Reset Password"><FiKey /></button>
              <button className="action-btn delete" onClick={() => setDeleteId(row._id)} title="Delete"><FiTrash2 /></button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="page animate-fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-title-main">{isSA ? 'Staff Management' : 'My Team'}</h2>
          <p className="page-subtitle">{total} total members</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><FiPlus /> Add Staff</button>
      </div>

      <div className="glass-card filter-bar">
        <div className="search-field">
          <FiSearch className="search-icon-sm" />
          <input type="text" placeholder="Search staff..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} className="filter-input" />
        </div>
        {isSA && (
          <div className="filter-group">
            <FiFilter />
            <select className="filter-select" value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1); }}>
              <option value="">All Roles</option>
              <option value="ML">ML Staff</option>
              <option value="EL">EL Staff</option>
            </select>
          </div>
        )}
      </div>

      <div className="glass-card">
        <Table columns={columns} data={staff} loading={loading} emptyMessage="No staff found." />
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
      </div>

      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}
        title={editStaff ? `Edit Staff — ${editStaff.fullName}` : 'Add New Staff'} size="md">
        <form onSubmit={handleSave}>
          <StaffForm data={formData} onChange={(f, v) => setFormData(p => ({ ...p, [f]: v }))}
            isEdit={!!editStaff} currentUserRole={user?.role} />
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editStaff ? 'Update Staff' : 'Create Staff'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={!!viewStaff} onClose={() => setViewStaff(null)} title="Staff Details" size="md">
        {viewStaff && (
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Employee ID</span><span className="detail-value order-number">{viewStaff.employeeId}</span></div>
            <div className="detail-item"><span className="detail-label">Full Name</span><span className="detail-value">{viewStaff.fullName}</span></div>
            <div className="detail-item"><span className="detail-label">Username</span><span className="detail-value">@{viewStaff.username}</span></div>
            <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{viewStaff.email}</span></div>
            <div className="detail-item"><span className="detail-label">Mobile</span><span className="detail-value">{viewStaff.mobileNumber}</span></div>
            <div className="detail-item"><span className="detail-label">Role</span><StatusBadge status={viewStaff.role} /></div>
            <div className="detail-item"><span className="detail-label">Status</span><StatusBadge status={viewStaff.status} /></div>
            <div className="detail-item"><span className="detail-label">Last Login</span><span className="detail-value">{viewStaff.lastLogin ? new Date(viewStaff.lastLogin).toLocaleString('en-IN') : 'Never'}</span></div>
            <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{new Date(viewStaff.createdAt).toLocaleDateString('en-IN')}</span></div>
          </div>
        )}
      </Modal>

      {/* Reset Password Modal */}
      <Modal isOpen={!!passwordModal} onClose={() => setPasswordModal(null)} title="Reset Password" size="sm">
        <div className="status-modal">
          <p className="status-modal-label">Reset password for: <strong>{passwordModal?.fullName}</strong></p>
          <div className="form-group">
            <label>New Password</label>
            <input className="form-input" type="password" value={newPassword}
              onChange={e => setNewPassword(e.target.value)} placeholder="Min. 6 characters" minLength={6} />
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setPasswordModal(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleResetPassword}>Reset Password</button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete}
        title="Delete Staff" message="Delete this staff member? This cannot be undone." confirmText="Delete" danger />
    </div>
  );
};

export default Staff;
