import { Link, useNavigate, Outlet } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  ClipboardCheck, 
  LogOut
} from 'lucide-react';

const Layout = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const menuItems = [
    { name: 'Statistika', icon: <LayoutDashboard size={20} />, path: '/dashboard' },
    { name: 'Guruhlar', icon: <Users size={20} />, path: '/groups' },
    { name: 'Talabalar', icon: <GraduationCap size={20} />, path: '/students' },
    { name: 'Davomat', icon: <ClipboardCheck size={20} />, path: '/attendance' },
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 text-xl font-bold border-b border-slate-800">
          Practice System
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-slate-800 transition-colors"
            >
              {item.icon}
              <span>{item.name}</span>
            </Link>
          ))}
        </nav>

        <button 
          onClick={handleLogout}
          className="p-4 border-t border-slate-800 flex items-center space-x-3 hover:bg-red-900/30 text-red-400 transition-colors"
        >
          <LogOut size={20} />
          <span>Chiqish</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-8">
          <div className="text-gray-600 font-medium">Xush kelibsiz, Admin!</div>
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
            A
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8">
          <Outlet /> {/* Ichki sahifalar shu yerda almashadi */}
        </main>
      </div>
    </div>
  );
};

export default Layout;