import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './components/Layout';
import Groups from './pages/Groups';
import Students from './pages/Students';
import Attendance from './pages/Attendance';
import DailyBoard from './pages/DailyBoard';
import Tasks from './pages/Tasks';
import Profile from './pages/Profile';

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
        </Route>


        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;