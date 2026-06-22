import React, { useEffect, useState, useContext } from 'react';
import { FiBox, FiCheckCircle, FiClock, FiActivity } from 'react-icons/fi';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import { orderService } from '../services/api.service';
import { AuthContext } from '../context/AuthContext';

const EndLevelDashboard = () => {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await orderService.getAll({ limit: 20 });
        setOrders(res.data || []);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const total = orders.length;
  const inProd = orders.filter((o) => o.orderStatus === 'IN_PRODUCTION').length;
  const completed = orders.filter((o) => o.orderStatus === 'DELIVERED').length;
  const pending = orders.filter((o) => o.orderStatus === 'CREATED').length;

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="page animate-fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-title-main">Hello, {user?.fullName?.split(' ')[0]} 👋</h2>
          <p className="page-subtitle">Your production tasks for today.</p>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <StatCard title="Assigned Orders" value={total} icon={<FiBox size={24} />} color="#4f46e5" />
        <StatCard title="In Production" value={inProd} icon={<FiActivity size={24} />} color="#8b5cf6" />
        <StatCard title="Completed" value={completed} icon={<FiCheckCircle size={24} />} color="#10b981" />
        <StatCard title="Pending" value={pending} icon={<FiClock size={24} />} color="#f59e0b" />
      </div>

      <div className="glass-card">
        <h3 className="card-title" style={{ marginBottom: '1.5rem' }}>My Assigned Orders</h3>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Product</th>
                <th>Qty</th>
                <th>Specs</th>
                <th>Status</th>
                <th>Delivery Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr><td colSpan={6} className="table-empty">No orders assigned yet</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o._id}>
                    <td className="order-number">{o.orderNumber}</td>
                    <td>{o.productType}</td>
                    <td>{o.quantity?.toLocaleString()}</td>
                    <td>
                      {o.boxSpecifications
                        ? `${o.boxSpecifications.length}×${o.boxSpecifications.width}×${o.boxSpecifications.height} | ${o.boxSpecifications.ply}-ply`
                        : '—'}
                    </td>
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

export default EndLevelDashboard;
