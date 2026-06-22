import axios from '../config/axios.config';
import { handleApiError } from '../config/api.config';

// ─── Generic CRUD helper ──────────────────────────────────────────────────────
const request = async (method, url, data = null, params = null) => {
  try {
    const config = { params };
    const response = data
      ? await axios[method](url, data, config)
      : await axios[method](url, config);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authService = {
  login: (email, password) => request('post', '/api/auth/login', { email, password }),
  getMe: () => request('get', '/api/auth/me'),
};

// ─── Clients ──────────────────────────────────────────────────────────────────
export const clientService = {
  getAll: (params) => request('get', '/api/clients', null, params),
  getOne: (id) => request('get', `/api/clients/${id}`),
  getOrders: (id) => request('get', `/api/clients/${id}/orders`),
  create: (data) => request('post', '/api/clients', data),
  update: (id, data) => request('put', `/api/clients/${id}`, data),
  delete: (id) => request('delete', `/api/clients/${id}`),
  getStats: () => request('get', '/api/clients/stats'),
};

// ─── Orders ───────────────────────────────────────────────────────────────────
export const orderService = {
  getAll: (params) => request('get', '/api/orders', null, params),
  getOne: (id) => request('get', `/api/orders/${id}`),
  create: (data) => request('post', '/api/orders', data),
  update: (id, data) => request('put', `/api/orders/${id}`, data),
  updateStatus: (id, orderStatus) => request('patch', `/api/orders/${id}/status`, { orderStatus }),
  delete: (id) => request('delete', `/api/orders/${id}`),
  getStats: () => request('get', '/api/orders/stats'),
  getDashboard: () => request('get', '/api/orders/dashboard'),
};

// ─── Suppliers ────────────────────────────────────────────────────────────────
export const supplierService = {
  getAll: (params) => request('get', '/api/suppliers', null, params),
  getOne: (id) => request('get', `/api/suppliers/${id}`),
  create: (data) => request('post', '/api/suppliers', data),
  update: (id, data) => request('put', `/api/suppliers/${id}`, data),
  delete: (id) => request('delete', `/api/suppliers/${id}`),
  getStats: () => request('get', '/api/suppliers/stats'),
};

// ─── Vehicles ─────────────────────────────────────────────────────────────────
export const vehicleService = {
  getAll: (params) => request('get', '/api/vehicles', null, params),
  getOne: (id) => request('get', `/api/vehicles/${id}`),
  create: (data) => request('post', '/api/vehicles', data),
  update: (id, data) => request('put', `/api/vehicles/${id}`, data),
  updateStatus: (id, data) => request('patch', `/api/vehicles/${id}/status`, data),
  delete: (id) => request('delete', `/api/vehicles/${id}`),
  getStats: () => request('get', '/api/vehicles/stats'),
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const userService = {
  getAll: (params) => request('get', '/api/users', null, params),
  getOne: (id) => request('get', `/api/users/${id}`),
  create: (data) => request('post', '/api/users', data),
  update: (id, data) => request('put', `/api/users/${id}`, data),
  toggleStatus: (id) => request('patch', `/api/users/${id}/status`),
  resetPassword: (id, newPassword) => request('patch', `/api/users/${id}/reset-password`, { newPassword }),
  delete: (id) => request('delete', `/api/users/${id}`),
  getStats: () => request('get', '/api/users/stats'),
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const notificationService = {
  getAll: (params) => request('get', '/api/notifications', null, params),
  markRead: (id) => request('patch', `/api/notifications/${id}/read`),
  markAllRead: () => request('patch', '/api/notifications/read-all'),
  delete: (id) => request('delete', `/api/notifications/${id}`),
};
