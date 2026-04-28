import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

const Login = lazy(() => import('./pages/Login'));
const Layout = lazy(() => import('./components/Layout'));
const Groups = lazy(() => import('./pages/Groups'));
const Students = lazy(() => import('./pages/Students'));
const Attendance = lazy(() => import('./pages/Attendance'));
const DailyBoard = lazy(() => import('./pages/DailyBoard'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Profile = lazy(() => import('./pages/Profile'));
const Organizations = lazy(() => import('./pages/Organizations'));
const Structure = lazy(() => import('./pages/Structure'));
const AuditorStats = lazy(() => import('./pages/AuditorStats'));
const Staff = lazy(() => import('./pages/Staff'));
const SuperAdminStats = lazy(() => import('./pages/SuperAdminStats'));
const Notifications = lazy(() => import('./pages/Notifications'));

// Loading component
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
  </div>
);

function App() {
  return (
    <Router>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Ochiq sahifa */}
          <Route path="/login" element={<Login />} />
          
          {/* Himoyalangan sahifalar (Layout ichida) */}
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<DailyBoard />} />
            <Route path="/groups" element={<Groups />} />
            <Route path="/students" element={<Students />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/profile" element={<Profile />} />
            
            {/* New RBAC Routes */}
            <Route path="/organizations" element={<Organizations />} />
            <Route path="/superadmin-dashboard" element={<SuperAdminStats />} />
            <Route path="/structure" element={<Structure />} />
            <Route path="/auditor-stats" element={<AuditorStats />} />
            <Route path="/staff" element={<Staff />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>


          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;