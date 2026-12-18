import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { usePreLoginStore } from './store/preLoginStore';
import { TabLayout, ServerWakeBanner } from './components/Layout';
import { DialogHost } from './components/Dialog';
import WelcomePage from './pages/Welcome';
import LoginPage from './pages/Login';
import ForgotPasswordPage from './pages/ForgotPassword';
import RegisterPage from './pages/Register';
import HomePage from './pages/Home';
import SubjectPage from './pages/Subject';
import LecturePage from './pages/Lecture';
import ReportsPage from './pages/Reports';
import ProfilePage from './pages/Profile';
import SettingsPage from './pages/Settings';
import LeaveRequestsPage from './pages/LeaveRequests';

// Signed-in screens; first-time visitors see /welcome, returning guests go to /login
function RequireAuth() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasSeenIntro = usePreLoginStore((s) => s.hasSeenIntro);
  if (isAuthenticated) return <Outlet />;
  return <Navigate to={hasSeenIntro ? '/login' : '/welcome'} replace />;
}

function GuestOnly() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? <Navigate to="/" replace /> : <Outlet />;
}

export default function App() {
  return (
    <>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        {/* For anyone who forgot their password and cannot sign in */}
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<TabLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/subject/:id" element={<SubjectPage />} />
            <Route path="/lecture/:id" element={<LecturePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/leave-requests" element={<LeaveRequestsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ServerWakeBanner />
      <DialogHost />
    </>
  );
}
