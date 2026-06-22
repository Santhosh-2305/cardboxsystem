import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { io } from 'socket.io-client';
import { notificationService } from '../services/api.service';
import { AuthContext } from './AuthContext';

export const NotificationContext = createContext();

const SOCKET_URL = import.meta.env.VITE_API_URL || 'https://cardbox-production-6a30.up.railway.app';

export const NotificationProvider = ({ children }) => {
  const { user, isAuthenticated } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [socket, setSocket] = useState(null);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await notificationService.getAll({ limit: 20 });
      setNotifications(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // silent
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Socket.IO connection
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const sock = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    setSocket(sock);

    sock.on('connect', () => {
      sock.emit('join_user_room', user._id);
    });

    sock.on('notification', (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    sock.on('new_order', () => {
      setUnreadCount((prev) => prev + 1);
    });

    sock.on('order_status_updated', () => {
      fetchNotifications();
    });

    return () => {
      sock.disconnect();
    };
  }, [isAuthenticated, user, fetchNotifications]);

  const markRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // silent
    }
  };

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // silent
    }
  };

  const deleteNotification = async (id) => {
    try {
      await notificationService.delete(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      const wasUnread = notifications.find((n) => n._id === id && !n.isRead);
      if (wasUnread) setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // silent
    }
  };

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, markRead, markAllRead, deleteNotification, fetchNotifications, socket }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
