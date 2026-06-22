import React from 'react';

const statusColors = {
  // Order statuses
  CREATED: { bg: '#1e40af22', color: '#60a5fa', label: 'Created' },
  APPROVED: { bg: '#065f4622', color: '#34d399', label: 'Approved' },
  IN_PRODUCTION: { bg: '#7c3aed22', color: '#a78bfa', label: 'In Production' },
  READY_FOR_DISPATCH: { bg: '#d9770622', color: '#fb923c', label: 'Ready' },
  DISPATCHED: { bg: '#1d4ed822', color: '#93c5fd', label: 'Dispatched' },
  DELIVERED: { bg: '#05966922', color: '#34d399', label: 'Delivered' },
  CANCELLED: { bg: '#99192122', color: '#f87171', label: 'Cancelled' },
  // General
  ACTIVE: { bg: '#05966922', color: '#34d399', label: 'Active' },
  INACTIVE: { bg: '#99192122', color: '#f87171', label: 'Inactive' },
  DISABLED: { bg: '#99192122', color: '#f87171', label: 'Disabled' },
  // Vehicle
  AVAILABLE: { bg: '#05966922', color: '#34d399', label: 'Available' },
  ON_DELIVERY: { bg: '#1d4ed822', color: '#93c5fd', label: 'On Delivery' },
  MAINTENANCE: { bg: '#d9770622', color: '#fb923c', label: 'Maintenance' },
  IDLE: { bg: '#1e293b', color: '#94a3b8', label: 'Idle' },
  IN_TRANSIT: { bg: '#1d4ed822', color: '#93c5fd', label: 'In Transit' },
  // Roles
  SA: { bg: '#7c3aed22', color: '#c4b5fd', label: 'Super Admin' },
  ML: { bg: '#1e40af22', color: '#93c5fd', label: 'ML Staff' },
  EL: { bg: '#05966922', color: '#6ee7b7', label: 'EL Staff' },
};

const StatusBadge = ({ status }) => {
  const config = statusColors[status] || { bg: '#1e293b', color: '#94a3b8', label: status };
  return (
    <span
      className="status-badge-pill"
      style={{ background: config.bg, color: config.color }}
    >
      {config.label}
    </span>
  );
};

export default StatusBadge;
