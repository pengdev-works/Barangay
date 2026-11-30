import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ToastProvider } from './components/Toast';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { Layout } from './components/Layout';
import { LoadingScreen } from './components/LoadingScreen';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { BarangaysPage } from './pages/BarangaysPage';
import { OfficialsPage } from './pages/OfficialsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ResidentsPage } from './pages/ResidentsPage';
import { HouseholdsPage } from './pages/HouseholdsPage';
import { RequestsPage } from './pages/RequestsPage';
import { DocumentTypesPage } from './pages/DocumentTypesPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { BlotterPage } from './pages/BlotterPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ReportsPage } from './pages/ReportsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return <LoadingScreen message="Accessing La Paz BMIS..." />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            <Route element={<ProtectedRoute allowedRoles={['MUNICIPAL_ADMIN']} />}>
              <Route path="/barangays" element={<BarangaysPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN']} />}>
              <Route path="/officials" element={<OfficialsPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['BARANGAY_CAPTAIN', 'BARANGAY_STAFF']} />}>
              <Route path="/residents" element={<ResidentsPage />} />
              <Route path="/households" element={<HouseholdsPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT']} />}>
              <Route path="/requests" element={<RequestsPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['BARANGAY_CAPTAIN', 'BARANGAY_STAFF']} />}>
              <Route path="/document-types" element={<DocumentTypesPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT']} />}>
              <Route path="/complaints" element={<ComplaintsPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['BARANGAY_CAPTAIN', 'BARANGAY_STAFF']} />}>
              <Route path="/blotter" element={<BlotterPage />} />
            </Route>
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route element={<ProtectedRoute allowedRoles={['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF']} />}>
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/audit-logs" element={<AuditLogsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
