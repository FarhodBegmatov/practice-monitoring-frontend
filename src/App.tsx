import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './components/Layout';
import Groups from './pages/Groups';
import Students from './pages/Students';
import Attendance from './pages/Attendance';
import DailyBoard from './pages/DailyBoard';
import Tasks from './pages/Tasks';
import Profile from './pages/Profile';
import Organizations from './pages/Organizations';
import Structure from './pages/Structure';
import AuditorStats from './pages/AuditorStats';
import Staff from './pages/Staff';
import SuperAdminStats from './pages/SuperAdminStats';

function App() {
  return (
    <Router>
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
        </Route>


        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;