import { Link, useNavigate, Outlet } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../api/axios';
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  ClipboardCheck, 
  LogOut,
  Loader2,
  UserCircle,
  Building2,
  Network,
  UserCheck,
  BarChart3,
  Bell
} from 'lucide-react';

interface User {
  id: number;
  name: string;
  role: string;
  avatar: string | null;
  avatar_url: string | null;
}

const Layout = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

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

    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications/list');
        // Laravel Database Notifications mantiqi bo'yicha (paginated response)
        const nData = res.data.data?.data || [];
        const unread = nData.filter((n: any) => !n.read_at).length;
        setUnreadCount(unread);
      } catch (error) {
        console.error("Notifications fetch error:", error);
      }
    };

    fetchUser();
    fetchNotifications();
    
    // Boshqa sahifalardan (masalan, Notifications.tsx) yangilash xabari kelsa
    window.addEventListener('notifications-updated', fetchNotifications);
    
    // Har 2 minutda tekshirib turamiz
    const interval = setInterval(fetchNotifications, 120000);
    return () => {
      clearInterval(interval);
      window.removeEventListener('notifications-updated', fetchNotifications);
    };
  }, []);

  const getFullUrl = (path: string | null) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `http://localhost:8000${cleanPath}`;
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const menuItems = [
    { name: 'Tashkilotlar', icon: <Building2 size={20} />, path: '/organizations', roles: ['superadmin'] },
    { name: 'Umumiy Monitoring', icon: <BarChart3 size={20} />, path: '/superadmin-dashboard', roles: ['superadmin'] },
    { name: 'Monitoring', icon: <LayoutDashboard size={20} />, path: '/dashboard', roles: ['admin', 'supervisor', 'student', 'auditor'] },
    { name: 'Statistika', icon: <BarChart3 size={20} />, path: '/auditor-stats', roles: ['auditor'] },
    { name: 'Tuzilma', icon: <Network size={20} />, path: '/structure', roles: ['admin'] },
    { name: 'Xodimlar', icon: <UserCheck size={20} />, path: '/staff', roles: ['admin'] },
    { name: 'Topshiriqlar', icon: <ClipboardCheck size={20} />, path: '/tasks', roles: ['student'] },
    { name: 'Guruhlar', icon: <Users size={20} />, path: '/groups', roles: ['supervisor'] },
    { name: 'Talabalar', icon: <GraduationCap size={20} />, path: '/students', roles: ['supervisor'] },
    { name: 'Davomat', icon: <ClipboardCheck size={20} />, path: '/attendance', roles: ['student'] },
    { name: 'Profil', icon: <UserCircle size={20} />, path: '/profile', roles: ['admin', 'supervisor', 'student', 'superadmin', 'auditor'] },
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
    <div className="flex h-screen bg-gray-50 print:block print:h-auto print:bg-white">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 text-white flex flex-col print:hidden">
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
      <div className="flex-1 flex flex-col overflow-hidden print:overflow-visible">
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-8 border-b print:hidden">
          <div className="text-gray-800 font-black text-lg tracking-tight">
            {user?.name}
          </div>
          
          <div className="flex items-center gap-5">
            <Link to="/notifications" className="relative p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all active:scale-95">
              <Bell size={22} strokeWidth={2.5} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] font-black flex items-center justify-center rounded-full border-2 border-white shadow-sm ring-2 ring-red-100">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <Link to="/profile" className="flex items-center gap-3 group">
              <div className="text-right hidden md:block">
                <div className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md uppercase font-black tracking-widest inline-block">
                    {user?.role}
                </div>
              </div>
              <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold shadow-lg ring-4 ring-indigo-50 transition-all group-hover:scale-110 active:scale-95 overflow-hidden">
                {user?.avatar_url ? (
                  <img src={getFullUrl(user.avatar_url)} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  user?.name?.charAt(0) || 'U'
                )}
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8 print:p-0 print:overflow-visible">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
