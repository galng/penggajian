import React, { ReactNode } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { usePermission } from './hooks/usePermission';
import { ToastProvider } from './components/Toast';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import MainLayout from './layouts/MainLayout';
import SalaryPage from './pages/SalaryPage';
import EmployeePage from './pages/EmployeePage';
import PPH21Page from './pages/PPH21Page';

import BpjsPage from './pages/BpjsPage';
import OvertimePage from './pages/OvertimePage';
import ProductivityPage from './pages/ProductivityPage';
import IncentivePage from './pages/IncentivePage';
import PaySlipPage from './pages/PaySlipPage';
import LoanPage from './pages/LoanPage';
import MorePage from './pages/MorePage';
import GradeGajiPage from './pages/GradeGajiPage';
import ThrPage from './pages/ThrPage';
import DashboardPage from './pages/DashboardPage';
import PinSetupPage from './pages/PinSetupPage';
import AuditLogPage from './pages/AuditLogPage';
import ProfilePage from './pages/ProfilePage';
import TwoFactorSetupPage from './pages/TwoFactorSetupPage';
import SecuritySessionsPage from './pages/SecuritySessionsPage';

const ROUTE_ROLES: Record<string, string[]> = {
  '/gaji': ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis', 'kepala_divisi', 'kepala_cabang', 'supervisor', 'accounting', 'finance', 'auditor_internal', 'spi'],
  '/pph21': ['super_administrator', 'direktur_utama', 'accounting', 'finance', 'auditor_internal', 'spi'],
  '/thr': ['super_administrator', 'direktur_utama', 'accounting', 'finance', 'auditor_internal', 'spi'],
  '/bpjs': ['super_administrator', 'direktur_utama', 'direktur_operasional', 'accounting', 'finance', 'auditor_internal', 'spi'],
  '/produktivitas': ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis', 'kepala_divisi'],
  '/lembur': ['super_administrator', 'direktur_utama', 'direktur_operasional', 'kepala_divisi', 'supervisor'],
  '/insentif': ['super_administrator', 'direktur_utama', 'direktur_bisnis', 'finance'],
  '/pinjaman': ['super_administrator', 'direktur_utama', 'direktur_operasional', 'kepala_cabang', 'accounting', 'finance'],
  '/pegawai': ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis', 'kepala_divisi', 'kepala_cabang', 'kepala_kantor_kas', 'supervisor', 'hrd', 'sdi', 'auditor_internal', 'spi', 'it_administrator'],
  '/grade-gaji': ['super_administrator', 'direktur_utama', 'hrd', 'sdi'],
  '/audit-log': ['super_administrator', 'auditor_internal', 'spi', 'it_administrator'],
  '/lainnya': ['super_administrator', 'it_administrator'],
  '/pin-setup': ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis', 'kepala_divisi', 'kepala_cabang'],
  '/2fa-setup': [],
  '/sesi': [],
  '/dashboard': [],
  '/slip-gaji': [],
  '/profil': [],
};

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { token, loading } = useAuth();
  if (loading) return <div className="loading-wrap"><div className="spinner" /><p>Memuat...</p></div>;
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function RoleRoute({ children, allowedRoles }: { children: ReactNode; allowedRoles: string[] }) {
  const { user } = useAuth();
  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role || '')) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function AppRoutes() {
  const { token, loading } = useAuth();
  if (loading) return <div className="loading-wrap"><div className="spinner" /><p>Memuat...</p></div>;

  return (
    <Routes>
      <Route path="/" element={token ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
      <Route path="/login" element={token ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/gaji" element={<RoleRoute allowedRoles={ROUTE_ROLES['/gaji']}><SalaryPage /></RoleRoute>} />
        <Route path="/pegawai" element={<RoleRoute allowedRoles={ROUTE_ROLES['/pegawai']}><EmployeePage /></RoleRoute>} />
        <Route path="/grade-gaji" element={<RoleRoute allowedRoles={ROUTE_ROLES['/grade-gaji']}><GradeGajiPage /></RoleRoute>} />
        <Route path="/pph21" element={<RoleRoute allowedRoles={ROUTE_ROLES['/pph21']}><PPH21Page /></RoleRoute>} />
        <Route path="/thr" element={<RoleRoute allowedRoles={ROUTE_ROLES['/thr']}><ThrPage /></RoleRoute>} />

        <Route path="/bpjs" element={<RoleRoute allowedRoles={ROUTE_ROLES['/bpjs']}><BpjsPage /></RoleRoute>} />
        <Route path="/produktivitas" element={<RoleRoute allowedRoles={ROUTE_ROLES['/produktivitas']}><ProductivityPage /></RoleRoute>} />
        <Route path="/lembur" element={<RoleRoute allowedRoles={ROUTE_ROLES['/lembur']}><OvertimePage /></RoleRoute>} />
        <Route path="/insentif" element={<RoleRoute allowedRoles={ROUTE_ROLES['/insentif']}><IncentivePage /></RoleRoute>} />
        <Route path="/slip-gaji" element={<PaySlipPage />} />
        <Route path="/pinjaman" element={<RoleRoute allowedRoles={ROUTE_ROLES['/pinjaman']}><LoanPage /></RoleRoute>} />
        <Route path="/lainnya" element={<RoleRoute allowedRoles={ROUTE_ROLES['/lainnya']}><MorePage /></RoleRoute>} />
        <Route path="/pin-setup" element={<RoleRoute allowedRoles={ROUTE_ROLES['/pin-setup']}><PinSetupPage /></RoleRoute>} />
        <Route path="/2fa-setup" element={<TwoFactorSetupPage />} />
        <Route path="/sesi" element={<SecuritySessionsPage />} />
        <Route path="/audit-log" element={<RoleRoute allowedRoles={ROUTE_ROLES['/audit-log']}><AuditLogPage /></RoleRoute>} />
        <Route path="/profil" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </AuthProvider>
  );
}
