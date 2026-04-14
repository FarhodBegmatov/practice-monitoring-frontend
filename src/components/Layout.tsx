import { Link, useNavigate, Outlet } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../api/axios';
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  ClipboardCheck, 
  LogOut,
  Loader2
} from 'lucide-react';

interface User {
  id: number;
  name: string;
  role: string;
}

const Layout = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await api.get('/auth/me');
        setUser(res.data.data);
      } catch (error) {
        console.error("User info fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const menuItems = [
    { name: 'Monitoring', icon: <LayoutDashboard size={20} />, path: '/dashboard', roles: ['admin', 'supervisor', 'student'] },
    { name: 'Topshiriqlar', icon: <ClipboardCheck size={20} />, path: '/tasks', roles: ['student'] },
    { name: 'Guruhlar', icon: <Users size={20} />, path: '/groups', roles: ['admin', 'supervisor'] },
    { name: 'Talabalar', icon: <GraduationCap size={20} />, path: '/students', roles: ['admin', 'supervisor'] },
    { name: 'Davomat', icon: <ClipboardCheck size={20} />, path: '/attendance', roles: ['admin', 'supervisor', 'student'] },
  ];

  const filteredMenu = menuItems.filter(item => 
    !item.roles || (user && item.roles.includes(user.role.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <Loader2 className="animate-spin text-blue-600" size={40} />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 text-xl font-bold border-b border-slate-800">
          Practice System
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {filteredMenu.map((item) => (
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
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-8 border-b">
          <div className="text-gray-600 font-medium">
            Xush kelibsiz, {user?.name || 'Foydalanuvchi'}! 
            <span className="ml-2 text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-md uppercase">
                {user?.role}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold border border-blue-200">
            {user?.name?.charAt(0) || 'U'}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
