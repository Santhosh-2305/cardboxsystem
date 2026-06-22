import React, { useEffect, useState, useContext } from 'react';
import { FiBriefcase, FiBox, FiTruck, FiUsers, FiClock } from 'react-icons/fi';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import { orderService, clientService, userService } from '../services/api.service';
import { AuthContext } from '../context/AuthContext';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [clients, setClients] = useState([]);
  const [team, setTeam] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [ordRes, cliRes, teamRes, statRes] = await Promise.all([
          orderService.getAll({ limit: 5 }),
          clientService.getAll({ limit: 100 }),
          userService.getAll({ limit: 100 }),
          orderService.getStats()
        ]);
        setOrders(ordRes.data || []);
        setClients(cliRes.data || []);
        setTeam(teamRes.data || []);
        setStats(statRes.data);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const pendingOrders = orders.filter((o) => o.orderStatus === 'CREATED').length;
  const activeOrders = orders.filter((o) => ['APPROVED', 'IN_PRODUCTION'].includes(o.orderStatus)).length;
  const dispatches = orders.filter((o) => o.orderStatus === 'READY_FOR_DISPATCH').length;

  const statusData = stats?.byStatus?.map((s) => ({
    name: s._id.replace(/_/g, ' '),
    count: s.count
  })) || [];

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="page animate-fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-title-main">Hello, {user?.fullName?.split(' ')[0]} 👋</h2>
          <p className="page-subtitle">Your operational overview for today.</p>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <StatCard title="Assigned Clients" value={clients.length} icon={<FiBriefcase size={24} />} color="#4f46e5" />
        <StatCard title="Active Orders" value={activeOrders} icon={<FiBox size={24} />} color="#10b981" />
        <StatCard title="Pending Dispatch" value={dispatches} icon={<FiTruck size={24} />} color="#f59e0b" />
        <StatCard title="Team Members" value={team.length} icon={<FiUsers size={24} />} color="#6366f1" />
        <StatCard title="Pending Approval" value={pendingOrders} icon={<FiClock size={24} />} color="#ef4444" />
      </div>

      <div className="charts-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="glass-card chart-card">
          <h3 className="card-title">Orders by Status</h3>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
                <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty">No data yet</div>
          )}
        </div>

        <div className="glass-card">
          <h3 className="card-title">My Clients</h3>
          {clients.length === 0 ? (
            <p className="empty-state">No clients assigned yet.</p>
          ) : (
            <div className="simple-list">
              {clients.slice(0, 5).map((c) => (
                <div key={c._id} className="simple-list-item">
                  <div className="list-avatar">{c.companyName?.charAt(0)}</div>
                  <div className="list-info">
                    <span className="list-name">{c.companyName}</span>
                    <span className="list-sub">{c.city}, {c.state}</span>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="glass-card">
        <div className="card-header">
          <h3 className="card-title">Recent Orders</h3>
          <a href="/orders" className="card-link">View all →</a>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Client</th>
                <th>Product</th>
                <th>Qty</th>
                <th>Status</th>
                <th>Delivery</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr><td colSpan={6} className="table-empty">No orders found</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o._id}>
                    <td className="order-number">{o.orderNumber}</td>
                    <td>{o.client?.companyName || '—'}</td>
                    <td>{o.productType}</td>
                    <td>{o.quantity?.toLocaleString()}</td>
                    <td><StatusBadge status={o.orderStatus} /></td>
                    <td>{o.deliveryDate ? new Date(o.deliveryDate).toLocaleDateString('en-IN') : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
