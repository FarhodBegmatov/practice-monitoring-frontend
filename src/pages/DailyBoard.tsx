import { useState, useEffect } from 'react';
import api from '../api/axios';
import { 
  Users, 
  Clock, 
  CheckCircle2, 
  Search, 
  RefreshCw,
  TrendingUp,
  UserCheck,
  UserMinus,
  Briefcase,
  Paperclip,
  ExternalLink
} from 'lucide-react';

interface ActivityLogSummary {
  description: string;
  file_url: string | null;
  created_at: string;
}

interface DailyStats {
  id: number;
  name: string;
  check_in: string | null;
  check_out: string | null;
  status: 'present' | 'absent';
  task_status: 'completed' | 'pending';
  activity_logs: ActivityLogSummary[];
}

interface Group {
  id: number;
  name: string;
}

const DailyBoard = () => {
  const [data, setData] = useState<DailyStats[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const meRes = await api.get('/auth/me');
        const user = meRes.data.data;
        setCurrentUser(user);

        if (user.role.toLowerCase() === 'student') {
          setSelectedGroupId(user.group_id);
          setGroups([{ id: user.group_id, name: user.group?.name || 'Guruhim' }]);
        } else {
          const res = await api.get('/admin/groups');
          const gData = res.data?.data?.groups || res.data?.data || [];
          setGroups(gData);
          if (gData.length > 0) {
            setSelectedGroupId(gData[0].id);
          }
        }
      } catch (err) {
        console.error("Guruhlarni yuklashda xato:", err);
      }
    };
    fetchGroups();
  }, []);

  const fetchBoardData = async () => {
    if (!selectedGroupId) return;
    try {
      const res = await api.get(`/attendance/daily/${selectedGroupId}`);
      setData(res.data?.data || []);
    } catch (err) {
      console.error("Monitoring ma'lumotlarida xato:", err);
    }
  };

  useEffect(() => {
    fetchBoardData();
    let interval: any;
    if (autoRefresh) {
      interval = setInterval(fetchBoardData, 10000);
    }
    return () => clearInterval(interval);
  }, [selectedGroupId, autoRefresh]);

  const getFullUrl = (path: string | null) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `http://localhost:8000${cleanPath}`;
  };

  const filteredData = data.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase());
    if (currentUser?.role.toLowerCase() === 'student') {
      return student.id === currentUser.id && matchesSearch;
    }
    return matchesSearch;
  });

  const stats = {
    total: data.length,
    present: data.filter(s => s.status === 'present').length,
    completed: data.filter(s => s.task_status === 'completed').length
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-xl text-blue-600">
              <TrendingUp size={32} />
            </div>
            Kunlik Monitoring
          </h1>
          <p className="text-gray-500 mt-1 font-medium">Bugungi davomat va topshiriqlar holati</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <select 
            className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium min-w-[200px]"
            value={selectedGroupId || ''}
            onChange={(e) => setSelectedGroupId(Number(e.target.value))}
          >
            {groups.map(g => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>

          <button 
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all shadow-sm ${
              autoRefresh 
              ? 'bg-green-50 text-green-600' 
              : 'bg-gray-50 text-gray-500'
            }`}
          >
            <RefreshCw size={18} className={autoRefresh ? 'animate-spin' : ''} />
            {autoRefresh ? "Auto" : "Manual"}
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
            <Users size={28} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Jami Talabalar</p>
            <p className="text-2xl font-black text-gray-900">{stats.total}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
          <div className="w-14 h-14 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center shrink-0">
            <UserCheck size={28} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Kelganlar</p>
            <p className="text-2xl font-black text-gray-900">{stats.present}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
          <div className="w-14 h-14 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center shrink-0">
            <CheckCircle2 size={28} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Topshiriq Bitgan</p>
            <p className="text-2xl font-black text-gray-900">{stats.completed}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-gray-50/30">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Talabani qidirish..."
              className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-gray-400 text-xs font-bold uppercase tracking-widest border-b border-gray-50 bg-gray-50/10">
                <th className="px-8 py-5">Talaba</th>
                <th className="px-8 py-5">Keldi/Ketdi</th>
                <th className="px-8 py-5">Topshiriqlar</th>
                <th className="px-8 py-5 text-center">Xulosa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredData.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50/50 transition-colors group">
                  <td className="px-8 py-6 align-top">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center font-bold text-sm shadow-sm ring-2 ring-white">
                        {student.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-extrabold text-gray-900 leading-none mb-1">{student.name}</p>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">ID: #{student.id}</p>
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-8 py-6 align-top">
                    <div className="space-y-2">
                       {student.check_in && (
                         <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
                           <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                           <span>In: {student.check_in.substring(0, 5)}</span>
                         </div>
                       )}
                       {student.check_out && (
                         <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
                           <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                           <span>Out: {student.check_out.substring(0, 5)}</span>
                         </div>
                       )}
                       {!student.check_in && <span className="text-gray-300 text-xs font-medium">Kelmadi</span>}
                    </div>
                  </td>

                  <td className="px-8 py-6 align-top max-w-[400px]">
                    <div className="space-y-4">
                        {student.activity_logs.length > 0 ? (
                           student.activity_logs.map((log, idx) => (
                             <div key={idx} className="flex flex-col gap-1.5 group/log pb-3 border-b border-gray-50 last:border-0 last:pb-0">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{log.created_at}</span>
                                  {log.file_url && (
                                    <a 
                                      href={getFullUrl(log.file_url)} 
                                      target="_blank" 
                                      rel="noreferrer"
                                      className="text-indigo-600 hover:text-indigo-800 transition-colors"
                                      title="Faylni ko'rish"
                                    >
                                      <Paperclip size={14} />
                                    </a>
                                  )}
                                </div>
                                <p className="text-sm text-gray-700 font-medium leading-tight line-clamp-2">
                                  {log.description}
                                </p>
                             </div>
                           ))
                        ) : (
                          <div className="flex items-center gap-2 text-gray-300 text-sm font-medium italic">
                             <Briefcase size={16} />
                             Hali yo'q
                          </div>
                        )}
                    </div>
                  </td>

                  <td className="px-8 py-6 align-top text-center">
                    <div className="flex flex-col items-center gap-3">
                      {student.status === 'present' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-600 rounded-full text-[10px] font-black uppercase tracking-wider">
                          <CheckCircle2 size={12} />
                          O'tdi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 rounded-full text-[10px] font-black uppercase tracking-wider">
                          <UserMinus size={12} />
                          O'tmadi
                        </span>
                      )}
                      
                      {student.task_status === 'completed' && (
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-600 rounded text-[9px] font-black uppercase tracking-tighter">
                          Topshirdilar
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3 opacity-30">
                      <Users size={64} />
                      <p className="text-lg font-bold">Talabalar topilmadi</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DailyBoard;
