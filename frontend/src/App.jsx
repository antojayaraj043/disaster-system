import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import CitizenDashboard from './pages/CitizenDashboard';
import RescueDashboard from './pages/RescueDashboard';
import AdminDashboard from './pages/AdminDashboard';
import MediatorDashboard from './pages/MediatorDashboard';
import GovernmentDashboard from './pages/GovernmentDashboard';
import NewReport from './pages/NewReport';
import ReportDetails from './pages/ReportDetails';
import ReportsList from './pages/ReportsList';
import MapPage from './pages/MapPage';
import Notifications from './pages/Notifications';
import UserManagement from './pages/UserManagement';
import TeamManagement from './pages/TeamManagement';
import { useAuth } from './context/AuthContext';
import './App.css';

function DashboardRouter() {
  const { user } = useAuth();

  // Two hero roles for the demo: End User (citizen) vs Mediator (mediator/admin).
  switch (user?.role) {
    case 'citizen':
      return <CitizenDashboard />;
    case 'mediator':
    case 'admin':
      return <MediatorDashboard />;
    case 'rescue':
      return <RescueDashboard />;
    case 'government':
      return <GovernmentDashboard />;
    default:
      return <CitizenDashboard />;
  }
}

function App() {
  return (
    <AuthProvider>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
      />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardRouter />
            </ProtectedRoute>
          }
        />
        {/* Explicit mediator live-queue route (admin alias included) */}
        <Route
          path="/mediator"
          element={
            <ProtectedRoute roles={['mediator', 'admin']}>
              <MediatorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report/new"
          element={
            <ProtectedRoute roles={['citizen', 'mediator', 'admin']}>
              <NewReport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report/:id"
          element={
            <ProtectedRoute>
              <ReportDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <ReportsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/map"
          element={
            <ProtectedRoute>
              <MapPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute roles={['admin', 'mediator']}>
              <UserManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/teams"
          element={
            <ProtectedRoute roles={['admin', 'mediator']}>
              <TeamManagement />
            </ProtectedRoute>
          }
        />
        {/* Legacy admin analytics kept for depth */}
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute roles={['admin', 'mediator', 'government']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
  );
}

export default App;
