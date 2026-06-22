const API_URL = import.meta.env.VITE_API_URL || 'https://cardbox-production-6a30.up.railway.app';

export const API_CONFIG = {
  BASE_URL: API_URL,
  ENDPOINTS: {
    AUTH: {
      LOGIN: `${API_URL}/api/auth/login`,
      ME: `${API_URL}/api/auth/me`,
    },
    CLIENTS: {
      GET_ALL: `${API_URL}/api/clients`,
      GET_ONE: (id) => `${API_URL}/api/clients/${id}`,
      GET_ORDERS: (id) => `${API_URL}/api/clients/${id}/orders`,
      CREATE: `${API_URL}/api/clients`,
      UPDATE: (id) => `${API_URL}/api/clients/${id}`,
      DELETE: (id) => `${API_URL}/api/clients/${id}`,
      STATS: `${API_URL}/api/clients/stats`,
    },
    ORDERS: {
      GET_ALL: `${API_URL}/api/orders`,
      GET_ONE: (id) => `${API_URL}/api/orders/${id}`,
      CREATE: `${API_URL}/api/orders`,
      UPDATE: (id) => `${API_URL}/api/orders/${id}`,
      UPDATE_STATUS: (id) => `${API_URL}/api/orders/${id}/status`,
      DELETE: (id) => `${API_URL}/api/orders/${id}`,
      STATS: `${API_URL}/api/orders/stats`,
      DASHBOARD: `${API_URL}/api/orders/dashboard`,
    },
    SUPPLIERS: {
      GET_ALL: `${API_URL}/api/suppliers`,
      GET_ONE: (id) => `${API_URL}/api/suppliers/${id}`,
      CREATE: `${API_URL}/api/suppliers`,
      UPDATE: (id) => `${API_URL}/api/suppliers/${id}`,
      DELETE: (id) => `${API_URL}/api/suppliers/${id}`,
      STATS: `${API_URL}/api/suppliers/stats`,
    },
    VEHICLES: {
      GET_ALL: `${API_URL}/api/vehicles`,
      GET_ONE: (id) => `${API_URL}/api/vehicles/${id}`,
      CREATE: `${API_URL}/api/vehicles`,
      UPDATE: (id) => `${API_URL}/api/vehicles/${id}`,
      UPDATE_STATUS: (id) => `${API_URL}/api/vehicles/${id}/status`,
      DELETE: (id) => `${API_URL}/api/vehicles/${id}`,
      STATS: `${API_URL}/api/vehicles/stats`,
    },
    USERS: {
      GET_ALL: `${API_URL}/api/users`,
      GET_ONE: (id) => `${API_URL}/api/users/${id}`,
      CREATE: `${API_URL}/api/users`,
      UPDATE: (id) => `${API_URL}/api/users/${id}`,
      TOGGLE_STATUS: (id) => `${API_URL}/api/users/${id}/status`,
      RESET_PASSWORD: (id) => `${API_URL}/api/users/${id}/reset-password`,
      DELETE: (id) => `${API_URL}/api/users/${id}`,
      STATS: `${API_URL}/api/users/stats`,
    },
    NOTIFICATIONS: {
      GET_ALL: `${API_URL}/api/notifications`,
      MARK_READ: (id) => `${API_URL}/api/notifications/${id}/read`,
      MARK_ALL_READ: `${API_URL}/api/notifications/read-all`,
      DELETE: (id) => `${API_URL}/api/notifications/${id}`,
    },
  },
};

export const getAuthHeaders = () => {
  const token = localStorage.getItem('cardbox_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

export const handleApiError = (error) => {
  if (error.response) {
    const status = error.response.status;
    const data = error.response.data;
    if (status === 401) {
      localStorage.removeItem('cardbox_token');
      localStorage.removeItem('cardbox_user');
      window.location.href = '/login';
      return 'Session expired. Please login again.';
    }
    if (status === 403) return data?.message || 'Access denied.';
    if (status === 404) return 'Resource not found.';
    if (status === 400) return data?.message || 'Bad request.';
    if (status === 500) return 'Server error. Please try again.';
    return data?.message || 'An error occurred.';
  }
  if (error.request) return 'No response from server. Check your connection.';
  return error.message || 'An unexpected error occurred.';
};

export default API_CONFIG;
