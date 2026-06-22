import React, { useEffect, useState, useContext } from 'react';
import {
  FiBriefcase, FiBox, FiPackage, FiUsers, FiDollarSign,
  FiClock, FiTruck, FiActivity
} from 'react-icons/fi';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import { orderService } from '../services/api.service';
import { AuthContext } from '../context/AuthContext';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const STATUS_COLORS = {
  CREATED: '#60a5fa', APPROVED: '#34d399', IN_PRODUCTION: '#a78bfa',
  READY_FOR_DISPATCH: '#fb923c', DISPATCHED: '#93c5fd', DELIVERED: '#10b981', CANCELLED: '#f87171'
};

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const [summary, setSummary] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [sumRes, statRes] = await Promise.all([
          orderService.getDashboard(),
          orderService.getStats()
        ]);
        setSummary(sumRes.data);
        setStats(statRes.data);
      } catch {
        // silent fail with placeholder data
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const chartData = stats?.monthlyRevenue?.map((m) => ({
    name: MONTHS[m._id.month - 1],
    revenue: m.revenue,
    orders: m.count
  })) || [];

  const pieData = stats?.byStatus?.map((s) => ({
    name: s._id,
    value: s.count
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
          <h2 className="page-title-main">Welcome back, {user?.fullName?.split(' ')[0]} 👋</h2>
          <p className="page-subtitle">Here's what's happening with your business today.</p>
        </div>
        <div className="live-indicator">
          <span className="pulse-dot"></span>
          Live System
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <StatCard
          title="Total Clients"
          value={summary?.totalClients?.toLocaleString() || '—'}
          icon={<FiBriefcase size={24} />}
          color="#4f46e5"
          subtitle="Active clients"
        />
        <StatCard
          title="Total Orders"
          value={summary?.totalOrders?.toLocaleString() || '—'}
          icon={<FiBox size={24} />}
          color="#10b981"
          subtitle="All time"
        />
        <StatCard
          title="Suppliers"
          value={summary?.totalSuppliers?.toLocaleString() || '—'}
          icon={<FiPackage size={24} />}
          color="#f59e0b"
          subtitle="Active suppliers"
        />
        <StatCard
          title="Total Staff"
          value={summary?.totalStaff?.toLocaleString() || '—'}
          icon={<FiUsers size={24} />}
          color="#6366f1"
          subtitle="ML + EL staff"
        />
        <StatCard
          title="Revenue"
          value={summary?.totalRevenue ? `₹${(summary.totalRevenue / 100000).toFixed(1)}L` : '—'}
          icon={<FiDollarSign size={24} />}
          color="#10b981"
          subtitle="Total revenue"
        />
        <StatCard
          title="Pending Orders"
          value={summary?.pendingOrders?.toLocaleString() || '—'}
          icon={<FiClock size={24} />}
          color="#f59e0b"
          subtitle="Awaiting approval"
        />
        <StatCard
          title="Active Deliveries"
          value={summary?.activeDeliveries?.toLocaleString() || '—'}
          icon={<FiTruck size={24} />}
          color="#3b82f6"
          subtitle="In transit"
        />
        <StatCard
          title="In Production"
          value={stats?.inProduction?.toLocaleString() || '—'}
          icon={<FiActivity size={24} />}
          color="#8b5cf6"
          subtitle="Being manufactured"
        />
      </div>

      {/* Charts Row */}
      <div className="charts-grid">
        <div className="glass-card chart-card">
          <h3 className="card-title">Revenue & Orders Trend</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 12 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  labelStyle={{ color: '#f8fafc' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#4f46e5" fill="url(#colorRevenue)" name="Revenue (₹)" />
                <Area type="monotone" dataKey="orders" stroke="#10b981" fill="url(#colorOrders)" name="Orders" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty">No data yet</div>
          )}
        </div>

        <div className="glass-card chart-card">
          <h3 className="card-title">Order Status Distribution</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value">
                  {pieData.map((entry, i) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#64748b'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                />
                <Legend
                  formatter={(value) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty">No data yet</div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="glass-card">
        <div className="card-header">
          <h3 className="card-title">Recent Orders</h3>
          <a href="/orders" className="card-link">View all →</a>
        </div>
        {summary?.recentOrders?.length > 0 ? (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Client</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {summary.recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="order-number">{order.orderNumber}</td>
                    <td>{order.client?.companyName || '—'}</td>
                    <td>{order.productType}</td>
                    <td>{order.quantity?.toLocaleString()}</td>
                    <td>₹{order.totalAmount?.toLocaleString()}</td>
                    <td><StatusBadge status={order.orderStatus} /></td>
                    <td>{new Date(order.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-state">No orders yet. Create your first order.</p>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
