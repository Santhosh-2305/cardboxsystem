import React, { useContext, useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiBell, FiSearch, FiCheck, FiTrash2 } from 'react-icons/fi';
import { AuthContext } from '../context/AuthContext';
import { NotificationContext } from '../context/NotificationContext';

const pageTitles = {
  '/': 'Dashboard',
  '/clients': 'Client Management',
  '/orders': 'Order Management',
  '/suppliers': 'Supplier Management',
  '/vehicles': 'Vehicle & Logistics',
  '/staff': 'Staff Management',
  '/team': 'Team Management',
};

const Topbar = () => {
  const { user } = useContext(AuthContext);
  const { notifications, unreadCount, markRead, markAllRead, deleteNotification } = useContext(NotificationContext);
  const location = useLocation();
  const [showNotif, setShowNotif] = useState(false);
  const [search, setSearch] = useState('');
  const notifRef = useRef(null);

  const title = pageTitles[location.pathname] || 'CardBox ERP';

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotif(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const typeIcons = {
    ORDER: '📦', CLIENT: '👤', SUPPLIER: '🏭', DELIVERY: '🚛',
    USER: '👥', LOGIN: '🔐', SYSTEM: '⚙️'
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div>
          <h1 className="topbar-title">{title}</h1>
          <p className="topbar-subtitle">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="topbar-right">
        <div className="search-box">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="notif-wrapper" ref={notifRef}>
          <button className="notif-btn" onClick={() => setShowNotif(!showNotif)}>
            <FiBell size={20} />
            {unreadCount > 0 && (
              <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
            )}
          </button>

          {showNotif && (
            <div className="notif-dropdown">
              <div className="notif-header">
                <h4>Notifications</h4>
                {unreadCount > 0 && (
                  <button className="notif-mark-all" onClick={markAllRead}>
                    Mark all read
                  </button>
                )}
              </div>
              <div className="notif-list">
                {notifications.length === 0 ? (
                  <p className="notif-empty">No notifications</p>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <div key={n._id} className={`notif-item ${!n.isRead ? 'unread' : ''}`}>
                      <span className="notif-icon">{typeIcons[n.type] || '🔔'}</span>
                      <div className="notif-content">
                        <p className="notif-title">{n.title}</p>
                        <p className="notif-message">{n.message}</p>
                        <span className="notif-time">
                          {new Date(n.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="notif-actions">
                        {!n.isRead && (
                          <button onClick={() => markRead(n._id)} title="Mark read">
                            <FiCheck size={14} />
                          </button>
                        )}
                        <button onClick={() => deleteNotification(n._id)} title="Delete">
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="topbar-user">
          <div className="topbar-avatar">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="topbar-user-info">
            <span className="topbar-user-name">{user?.fullName}</span>
            <span className="topbar-user-email">{user?.email}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
