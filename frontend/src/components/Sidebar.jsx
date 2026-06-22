import React, { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FiHome, FiUsers, FiBox, FiTruck, FiBriefcase,
  FiLogOut, FiMenu, FiX, FiPackage, FiTool, FiGrid
} from 'react-icons/fi';
import { AuthContext } from '../context/AuthContext';

const navItems = {
  SA: [
    { path: '/', icon: <FiGrid />, label: 'Dashboard' },
    { path: '/clients', icon: <FiBriefcase />, label: 'Clients' },
    { path: '/orders', icon: <FiBox />, label: 'Orders' },
    { path: '/suppliers', icon: <FiPackage />, label: 'Suppliers' },
    { path: '/vehicles', icon: <FiTruck />, label: 'Vehicles' },
    { path: '/staff', icon: <FiUsers />, label: 'Staff Management' },
  ],
  ML: [
    { path: '/', icon: <FiGrid />, label: 'Dashboard' },
    { path: '/clients', icon: <FiBriefcase />, label: 'My Clients' },
    { path: '/orders', icon: <FiBox />, label: 'Orders' },
    { path: '/suppliers', icon: <FiPackage />, label: 'Suppliers' },
    { path: '/team', icon: <FiUsers />, label: 'My Team' },
  ],
  EL: [
    { path: '/', icon: <FiGrid />, label: 'Dashboard' },
    { path: '/orders', icon: <FiBox />, label: 'My Orders' },
    { path: '/vehicles', icon: <FiTruck />, label: 'Vehicles' },
  ],
};

const Sidebar = ({ collapsed, setCollapsed }) => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  const items = navItems[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLabels = { SA: 'Super Admin', ML: 'ML Staff', EL: 'EL Staff' };

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="brand">
          <div className="brand-logo">CB</div>
          {!collapsed && (
            <div className="brand-text">
              <h2>CardBox</h2>
              <span>Management</span>
            </div>
          )}
        </div>
        <button className="sidebar-toggle" onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <FiMenu size={20} /> : <FiX size={20} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {items.map((item) => {
          const isActive = location.pathname === item.path ||
            (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${isActive ? 'active' : ''}`}
              title={collapsed ? item.label : ''}
            >
              <span className="nav-icon">{item.icon}</span>
              {!collapsed && <span className="nav-label">{item.label}</span>}
              {isActive && !collapsed && <span className="nav-indicator" />}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info-sidebar">
          <div className="user-avatar">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          {!collapsed && (
            <div className="user-details">
              <span className="user-name">{user?.fullName}</span>
              <span className="user-role-badge">{roleLabels[user?.role]}</span>
            </div>
          )}
        </div>
        <button className="logout-btn" onClick={handleLogout} title="Logout">
          <FiLogOut size={18} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
