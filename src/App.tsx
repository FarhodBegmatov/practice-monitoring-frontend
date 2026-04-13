import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.tsx';
import Layout from './components/Layout.tsx';
import Groups from './pages/Groups.tsx';
import Students from './pages/Students.tsx';

function App() {
  return (
    <Router>
      <Routes>
        {/* Ochiq sahifa */}
        <Route path="/login" element={<Login />} />
        
        {/* Himoyalangan sahifalar (Layout ichida) */}
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<div className="text-2xl font-semibold">Statistika sahifasi yaqin orada...</div>} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/students" element={<Students />} />
          <Route path="/attendance" element={<div className="text-2xl font-semibold">Davomatni tekshirish</div>} />
        </Route>


        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;