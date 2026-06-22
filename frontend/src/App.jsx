import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import DashboardLayout from './layouts/DashboardLayout';
import AdminDashboard from './pages/AdminDashboard';
import MiddleLevelDashboard from './pages/MiddleLevelDashboard';
import EndLevelDashboard from './pages/EndLevelDashboard';
import Clients from './pages/Clients';
import Orders from './pages/Orders';
import Suppliers from './pages/Suppliers';
import Vehicles from './pages/Vehicles';
import Staff from './pages/Staff';

// Role-based dashboard
const RoleBasedDashboard = () => {
  const { user } = useContext(AuthContext);
  if (!user) return <Navigate to="/login" />;
  switch (user.role) {
    case 'SA': return <AdminDashboard />;
    case 'ML': return <MiddleLevelDashboard />;
    case 'EL': return <EndLevelDashboard />;
    default: return <Navigate to="/login" />;
  }
};

// Guard for role-based routes
const RoleGuard = ({ children, allowedRoles }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/" element={<DashboardLayout />}>
        <Route index element={<RoleBasedDashboard />} />

        <Route path="clients" element={
          <RoleGuard allowedRoles={['SA', 'ML']}><Clients /></RoleGuard>
        } />
        <Route path="orders" element={<Orders />} />
        <Route path="suppliers" element={
          <RoleGuard allowedRoles={['SA', 'ML']}><Suppliers /></RoleGuard>
        } />
        <Route path="vehicles" element={
          <RoleGuard allowedRoles={['SA', 'ML', 'EL']}><Vehicles /></RoleGuard>
        } />
        <Route path="staff" element={
          <RoleGuard allowedRoles={['SA']}><Staff /></RoleGuard>
        } />
        <Route path="team" element={
          <RoleGuard allowedRoles={['ML']}><Staff /></RoleGuard>
        } />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '0.75rem',
              fontSize: '0.875rem',
            },
            success: {
              iconTheme: { primary: '#10b981', secondary: '#fff' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#fff' },
            },
          }}
        />
      </Router>
    </AuthProvider>
  );
};

export default App;
