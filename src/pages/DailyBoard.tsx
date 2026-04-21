import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { 
  Users, 
  CheckCircle2, 
  Search, 
  RefreshCw,
  TrendingUp,
  UserCheck,
  UserMinus,
  Briefcase,
  Printer,
  Download,
  Share2,
  School,
  Network,
  ChevronRight,
  Loader2,
  Phone,
  Mail,
  X,
  User as UserIcon,
  Check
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

interface DailyStatus {
  date: string;
  status: 'present' | 'absent';
  task_status: 'completed' | 'pending';
}

interface OverallStudentStat {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  avatar_url?: string;
  present_count: number;
  absent_count: number;
  task_count: number;
  daily_statuses: DailyStatus[];
}

interface OverallStats {
  overview: {
    total_required_days: number;
    days_passed: number;
    start_date: string;
    dates: string[];
    total_group_presents: number;
    total_group_tasks: number;
  };
  students: OverallStudentStat[];
}

interface Group {
  id: number;
  name: string;
}

const DailyBoard = () => {
  const [data, setData] = useState<DailyStats[]>([]);
  const [overall, setOverall] = useState<OverallStats | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [activeTab, setActiveTab] = useState<'daily' | 'overall'>('daily');
  const [orgStats, setOrgStats] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>('');
  const [drillLevel, setDrillLevel] = useState<'faculties' | 'departments' | 'groups'>('faculties');
  const [drillData, setDrillData] = useState<any[]>([]);
  const [drillBreadcrumbs, setDrillBreadcrumbs] = useState<any[]>([
    { level: 'faculties', id: null, name: 'Fakultetlar' }
  ]);
  const [drillLoading, setDrillLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<OverallStudentStat | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const queryGroup = searchParams.get('group');
  const isPrivileged = ['admin', 'auditor'].includes(userRole);
  const isStandardView = !isPrivileged || !!queryGroup;
  const isAdminView = isPrivileged && !queryGroup;

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const meRes = await api.get('/auth/me');
        const user = meRes.data.data;
        setUserRole(user.role.toLowerCase());
        
        if (['admin', 'auditor'].includes(user.role.toLowerCase())) {
          try {
            const orgRes = await api.get('/org-admin/statistics/overview');
            setOrgStats(orgRes.data.data);
          } catch (e) { console.error(e); }
        }

        if (user.role.toLowerCase() === 'student') {
          setSelectedGroupId(user.group_id);
          setGroups([{ id: user.group_id, name: user.group?.name || 'Guruhim' }]);
        } else {
          const res = await api.get('/admin/groups');
          // Standard Laravel ResourceCollection wrap in 'data'
          // Standard app custom wrap in 'groups' or just 'data'
          const responseData = res.data?.data;
          const gData = Array.isArray(responseData) 
            ? responseData 
            : (responseData?.data || responseData?.groups || []);
          
          setGroups(gData);
          
          if (queryGroup) {
            setSelectedGroupId(Number(queryGroup));
          } else if (gData.length > 0) {
            setSelectedGroupId(gData[0].id);
          }
        }
      } catch (err) {
        console.error("Guruhlarni yuklashda xato:", err);
      }
    };
    fetchGroups();
  }, []);

  const fetchDrillData = async () => {
    if (!['admin', 'auditor'].includes(userRole)) return;
    setDrillLoading(true);
    try {
      let url = '';
      const current = drillBreadcrumbs[drillBreadcrumbs.length - 1];
      if (drillLevel === 'faculties') {
        url = '/org-admin/statistics/faculties';
      } else if (drillLevel === 'departments' && current.id) {
        url = `/org-admin/statistics/faculties/${current.id}/departments`;
      } else if (drillLevel === 'groups' && current.id) {
        url = `/org-admin/statistics/departments/${current.id}/groups`;
      }

      if (url) {
        const res = await api.get(url);
        setDrillData(res.data.data);
      }
    } catch (e) { console.error(e); }
    finally { setDrillLoading(false); }
  };

  useEffect(() => {
    if (['admin', 'auditor'].includes(userRole)) {
      fetchDrillData();
    }
  }, [userRole, drillLevel, drillBreadcrumbs]);

  const handleDrillDown = (item: any, nextLevel: 'faculties' | 'departments' | 'groups') => {
    setDrillBreadcrumbs([...drillBreadcrumbs, { level: nextLevel, id: item.id, name: item.name }]);
    setDrillLevel(nextLevel);
  };

  const handleBreadcrumbClick = (index: number) => {
    const newBC = drillBreadcrumbs.slice(0, index + 1);
    setDrillBreadcrumbs(newBC);
    setDrillLevel(newBC[index].level);
  };

  const fetchBoardData = async () => {
    if (!selectedGroupId) return;
    try {
      const res = await api.get(`/attendance/daily/${selectedGroupId}`);
      const payload = res.data?.data;
      if (payload && payload.daily_records) {
        setData(payload.daily_records || []);
        setOverall(payload.overall_stats || null);
      } else {
        // Fallback qandaydir xatolik qilib eski format kelsa
        setData(Array.isArray(payload) ? payload : []);
        setOverall(null);
      }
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

  // const getFullUrl = (path: string | null) => {
  //   if (!path) return '';
  //   if (path.startsWith('http')) return path;
  //   const cleanPath = path.startsWith('/') ? path : `/${path}`;
  //   return `http://localhost:8000${cleanPath}`;
  // };

  const filteredData = data.filter(student => {
    return student.name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const filteredOverallData = overall?.students?.filter(student => {
    return student.name.toLowerCase().includes(searchQuery.toLowerCase());
  }) || [];

  const stats = {
    total: data.length,
    present: data.filter(s => s.status === 'present').length,
    completed: data.filter(s => s.task_status === 'completed').length
  };

  // const handlePrint = () => {
  //   window.print();
  // };

  const handleDownload = () => {
    if (!selectedGroupId) return;
    const token = localStorage.getItem('token');
    if (!token) {
      alert("Token topilmadi. Iltimos tizimga qayta kiring.");
      return;
    }
    const date = new Date().toISOString().split('T')[0];
    const baseUrl = api.defaults.baseURL?.replace('/api/v1', '') || 'http://localhost:8000';
    const url = `${baseUrl}/api/v1/attendance/daily/${selectedGroupId}/export?token=${encodeURIComponent(token)}&type=${activeTab}&date=${date}`;
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', '');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSummaryDownload = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert("Token topilmadi. Iltimos tizimga qayta kiring.");
      return;
    }
    const exportId = queryGroup ? Number(queryGroup) : 0;
    const date = new Date().toISOString().split('T')[0];
    const baseUrl = api.defaults.baseURL?.replace('/api/v1', '') || 'http://localhost:8000';
    const url = `${baseUrl}/api/v1/attendance/daily/${exportId}/export?token=${encodeURIComponent(token)}&type=summary&date=${date}`;
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', '');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = async () => {
    let text = `📊 Guruh Statistikasi (${activeTab === 'daily' ? 'Bugungi' : 'Umumiy'})\nSana: ${new Date().toLocaleDateString()}\n\n`;

    if (activeTab === 'daily') {
      filteredData.forEach((s, i) => {
        text += `${i + 1}. ${s.name} - ${s.status === 'present' ? 'Kelgan' : 'Kelmadi'} | ${s.task_status === 'completed' ? 'Topshirgan' : 'Kutilmoqda'}\n`;
      });
    } else {
      filteredOverallData.forEach((s, i) => {
        const required = overall?.overview.total_required_days || 1;
        const percentage = Math.round((s.present_count / required) * 100);
        text += `${i + 1}. ${s.name} - Davomat: ${Math.min(percentage, 100)}% | Topshiriqlar: ${s.task_count} ta\n`;
      });
    }
    
    // Windows brauzerlarida Share menyusi bo'm-bo'sh chiqishi ehtimolini oldini olish uchun
    // birinchi o'rinda Clipboard ga saqlaymiz.
    try {
      await navigator.clipboard.writeText(text);
      if (navigator.share && /mobile|android|iphone|ipad/i.test(navigator.userAgent)) {
        await navigator.share({
          title: 'Guruh Statistikasi',
          text: text,
        });
      } else {
        alert("Jadval ma'lumotlari xotiraga nusxalandi! Telegram yoki boshqa ilovaga borip (Paste/Вставить) qilib tashlashingiz mumkin.");
      }
    } catch (err) {
      console.log("Clipboard or Share error:", err);
      alert("Jadval ma'lumotlari xotiraga nusxalandi! Telegramga yuboring.");
    }
  };

  const StudentDetailModal = ({ student, onClose }: { student: OverallStudentStat, onClose: () => void }) => {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
        <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-300">
          <div className="relative h-32 bg-linear-to-r from-blue-600 to-indigo-700">
            <button 
              onClick={onClose}
              className="absolute top-4 right-4 p-2 bg-white/20 hover:bg-white/30 text-white rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>
          
          <div className="px-8 pb-8 -mt-12">
            <div className="flex items-end gap-6 mb-8">
              <div className="w-24 h-24 bg-white p-1 rounded-3xl shadow-lg ring-4 ring-white">
                {student.avatar_url ? (
                  <img src={student.avatar_url} alt={student.name} className="w-full h-full object-cover rounded-2xl" />
                ) : (
                  <div className="w-full h-full bg-indigo-50 text-indigo-600 flex items-center justify-center rounded-2xl">
                    <UserIcon size={40} />
                  </div>
                )}
              </div>
              <div className="mb-2">
                <h2 className="text-2xl font-black text-gray-900 leading-tight">{student.name}</h2>
                <p className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">ID: #{student.id}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="w-10 h-10 bg-white text-blue-600 rounded-xl flex items-center justify-center shadow-sm">
                  <Phone size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Telefon</p>
                  <p className="font-bold text-gray-900">{student.phone || 'Kiritilmagan'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="w-10 h-10 bg-white text-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Email</p>
                  <p className="font-bold text-gray-900 truncate max-w-[150px]">{student.email || 'Kiritilmagan'}</p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-gray-900 uppercase tracking-widest text-xs flex items-center gap-2">
                  <TrendingUp size={16} className="text-blue-600" />
                  Statistika
                </h3>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-green-50 p-4 rounded-2xl border border-green-100 text-center">
                  <p className="text-2xl font-black text-green-700">{student.present_count}</p>
                  <p className="text-[10px] font-bold text-green-600 uppercase tracking-tighter">Kelgan</p>
                </div>
                <div className="bg-red-50 p-4 rounded-2xl border border-red-100 text-center">
                  <p className="text-2xl font-black text-red-700">{student.absent_count}</p>
                  <p className="text-[10px] font-bold text-red-600 uppercase tracking-tighter">Kelmadi</p>
                </div>
                <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100 text-center">
                  <p className="text-2xl font-black text-indigo-700">{student.task_count}</p>
                  <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-tighter">Topshiriq</p>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Oxirgi 7 kunlik faoliyat</p>
                <div className="flex gap-2">
                  {student.daily_statuses.slice(-7).map((status, i) => (
                    <div key={i} className="flex-1 group relative">
                      <div className={`h-12 w-full rounded-xl flex items-center justify-center transition-transform hover:scale-105 ${
                        status.status === 'present' 
                        ? (status.task_status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600') 
                        : 'bg-gray-100 text-gray-300'
                      }`}>
                        {status.status === 'present' ? (status.task_status === 'completed' ? <Check size={20} /> : <UserCheck size={20} />) : <UserMinus size={20} />}
                      </div>
                      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[9px] font-black text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        {status.date.split('-').slice(1).join('/')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 print:mb-0">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-xl text-blue-600">
              <TrendingUp size={32} />
            </div>
            Kunlik Monitoring
          </h1>
          <p className="text-gray-500 mt-1 font-medium print:hidden">Bugungi davomat va topshiriqlar holati</p>
          <p className="text-gray-800 mt-1 font-bold hidden print:block border-b pb-2 w-full">Guruh nomi: {groups.find(g => g.id === selectedGroupId)?.name} | Sana: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto print:hidden">
          {isPrivileged && queryGroup && (
            <button 
              onClick={() => {
                setSearchParams({});
              }}
              className="px-4 py-2 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-xl font-bold transition-all"
            >
              ← Orqaga
            </button>
          )}
          {!['student', 'auditor'].includes(userRole) && (
            <select 
              className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium min-w-[200px]"
              value={selectedGroupId || ''}
              onChange={(e) => {
                const id = Number(e.target.value);
                setSelectedGroupId(id);
                if (isPrivileged) {
                  setSearchParams({ group: id.toString() });
                }
              }}
            >
              {groups.map(g => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          )}

          <button 
            onClick={() => {
              if (isPrivileged) fetchDrillData();
              else setAutoRefresh(!autoRefresh);
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all shadow-sm ${
              autoRefresh 
              ? 'bg-green-50 text-green-600' 
              : 'bg-gray-50 text-gray-500'
            }`}
          >
            <RefreshCw size={18} className={(autoRefresh || drillLoading) ? 'animate-spin' : ''} />
            {isPrivileged ? "Yangilash" : (autoRefresh ? "Auto" : "Manual")}
          </button>
        </div>
      </div>

      {/* Privileged Summary Cards */}
      {isPrivileged && orgStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-in slide-in-from-top-4 duration-700">
           <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
              <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
                <School size={28} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Fakultetlar</p>
                <p className="text-2xl font-black text-gray-900">{orgStats.faculties_count} ta</p>
              </div>
           </div>
           <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
              <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
                <Network size={28} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Kafedralar</p>
                <p className="text-2xl font-black text-gray-900">{orgStats.departments_count} ta</p>
              </div>
           </div>
           <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
                <Users size={28} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Jami Talabalar</p>
                <p className="text-2xl font-black text-gray-900">{orgStats.students_count} nafar</p>
              </div>
           </div>
           <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
              <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center shrink-0">
                <TrendingUp size={28} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">O'rtacha Davomat</p>
                <p className="text-2xl font-black text-gray-900">{orgStats.attendance_percentage}%</p>
              </div>
           </div>
        </div>
      )}

      {/* Umumiy Statistika */}
      {isStandardView && overall && (
        <div className="mb-8 print:hidden">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 ml-1">Umumiy Statistika (Amaliyot davomida)</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-linear-to-br from-indigo-500 to-blue-600 p-5 rounded-3xl shadow text-white flex flex-col justify-between">
              <span className="text-indigo-100 text-sm font-medium uppercase tracking-wider mb-2">Amaliyot Davomiyligi</span>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-black">{overall.overview.total_required_days}</span>
                <span className="mb-1 opacity-80 font-bold">kun</span>
              </div>
            </div>
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between">
              <span className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-2">O'tgan Kunlar</span>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-black text-gray-800">{overall.overview.days_passed}</span>
                <span className="mb-1 text-gray-400 font-bold">kun</span>
              </div>
            </div>
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between">
              <span className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-2">Qatnashish (Jami)</span>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-black text-gray-800">{overall.overview.total_group_presents}</span>
                <span className="mb-1 text-gray-400 font-bold">marta</span>
              </div>
            </div>
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between">
              <span className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-2">Topshiriqlar</span>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-black text-gray-800">{overall.overview.total_group_tasks}</span>
                <span className="mb-1 text-gray-400 font-bold">ta</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Kunlik Stats Cards */}
      {isStandardView && (
        <div className="mb-8 print:hidden">
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 ml-1">Bugungi Holat</h2>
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
      </div>
      )}

      {/* Hierarchical Board for Admin */}
      {isAdminView && (
        <div className="space-y-6">
          <nav className="flex items-center gap-2 text-sm font-medium text-gray-500 bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
            {drillBreadcrumbs.map((bc, i) => (
              <div key={i} className="flex items-center gap-2">
                {i > 0 && <ChevronRight size={14} />}
                <button 
                  onClick={() => handleBreadcrumbClick(i)}
                  className={`hover:text-blue-600 transition-colors ${i === drillBreadcrumbs.length - 1 ? 'text-blue-600 font-bold' : ''}`}
                >
                  {bc.name}
                </button>
              </div>
            ))}
          </nav>

          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
             <div className="p-6 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-3">
                   {drillLevel === 'faculties' ? <School className="text-blue-600" /> : <Network className="text-indigo-600" />}
                   {drillLevel === 'faculties' ? 'Fakultetlar Kesimida' : drillLevel === 'departments' ? 'Kafedralar Kesimida' : 'Guruhlar Kesimida'}
                </h2>
                 <div className="flex items-center gap-3">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">{drillData.length} ta element</div>
                    <div className="w-px h-4 bg-gray-200 mx-1"></div>
                    <div className="flex items-center gap-1 bg-white border border-gray-100 p-1 rounded-xl">
                      <button onClick={() => window.print()} className="p-2 text-gray-400 hover:text-blue-600 transition-colors" title="Chop etish">
                        <Printer size={18}/>
                      </button>
                      <div className="w-px h-4 bg-gray-100 mx-1"></div>
                      <button onClick={handleSummaryDownload} className="p-2 text-gray-400 hover:text-green-600 transition-colors" title="Excelga saqlash">
                        <Download size={18}/>
                      </button>
                    </div>
                 </div>
              </div>

             <div className="overflow-x-auto">
               {drillLoading ? (
                 <div className="flex justify-center p-20">
                   <Loader2 className="animate-spin text-blue-600" size={48} />
                 </div>
               ) : (
                 <table className="w-full text-left">
                    <thead>
                       <tr className="text-gray-400 text-xs font-bold uppercase tracking-widest border-b border-gray-50 bg-gray-50/10">
                          <th className="px-8 py-5">Nomi</th>
                          <th className="px-8 py-5 text-center">Talabalar</th>
                          <th className="px-8 py-5 text-center">Bugungi Davomat</th>
                          <th className="px-8 py-5 text-center">Foiz %</th>
                          <th className="px-8 py-5 text-right whitespace-nowrap">Harakat</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 border-b">
                       {drillData.map((item) => (
                         <tr 
                           key={item.id} 
                           className="hover:bg-gray-50/50 transition-colors group cursor-pointer"
                           onClick={() => {
                             if (drillLevel === 'faculties') handleDrillDown(item, 'departments');
                             else if (drillLevel === 'departments') handleDrillDown(item, 'groups');
                             else if (drillLevel === 'groups') {
                               setSearchParams({ group: item.id.toString() });
                               setSelectedGroupId(item.id);
                             }
                           }}
                         >
                           <td className="px-8 py-6">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-bold text-sm shadow-xs transition-transform group-hover:scale-110">
                                   {drillLevel === 'faculties' ? 'F' : drillLevel === 'departments' ? 'K' : 'G'}
                                </div>
                                <div>
                                   <p className="font-extrabold text-gray-900 leading-none mb-1">{item.name}</p>
                                   <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">
                                     {drillLevel === 'faculties' ? `${item.departments_count} ta kafedra` : drillLevel === 'departments' ? `${item.groups_count} ta guruh` : 'Guruh ma\'lumotlari'}
                                   </p>
                                </div>
                              </div>
                           </td>
                           <td className="px-8 py-6 text-center font-bold text-gray-700">
                              {item.students_count}
                           </td>
                           <td className="px-8 py-6 text-center">
                              <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-black">
                                 <UserCheck size={14} />
                                 {item.present_today}
                              </span>
                           </td>
                           <td className="px-8 py-6">
                              <div className="flex flex-col items-center gap-1.5">
                                 <div className="w-full max-w-[100px] bg-gray-100 rounded-full h-1.5">
                                    <div 
                                      className={`h-1.5 rounded-full ${item.attendance_percentage >= 80 ? 'bg-green-500' : item.attendance_percentage >= 50 ? 'bg-yellow-400' : 'bg-red-500'}`} 
                                      style={{ width: `${item.attendance_percentage}%` }}
                                    ></div>
                                 </div>
                                 <span className="text-[11px] font-black text-gray-500">{item.attendance_percentage}%</span>
                              </div>
                           </td>
                           <td className="px-8 py-6 text-right">
                              {drillLevel !== 'groups' && (
                                <div className="inline-flex p-2 rounded-lg bg-gray-50 text-gray-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                   <ChevronRight size={18} />
                                </div>
                              )}
                           </td>
                         </tr>
                       ))}
                       {drillData.length === 0 && (
                         <tr>
                            <td colSpan={5} className="px-8 py-20 text-center">
                               <div className="flex flex-col items-center justify-center space-y-3 opacity-30">
                                  {drillLevel === 'faculties' ? <School size={48} /> : <Network size={48} />}
                                  <p className="text-lg font-bold">Ma'lumotlar topilmadi</p>
                               </div>
                            </td>
                         </tr>
                       )}
                    </tbody>
                 </table>
               )}
             </div>
          </div>
        </div>
      )}

      {/* Existing Student Tables (Only for non-admin) */}
      {isStandardView && (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden print:border-none print:shadow-none print:rounded-none">
          <div className="p-6 border-b border-gray-50 flex flex-col md:flex-row gap-4 md:items-center justify-between bg-gray-50/30 print:hidden">
            <div className="flex items-center bg-gray-100 p-1 rounded-xl w-max">
              <button
                onClick={() => setActiveTab('daily')}
                className={`px-6 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === 'daily' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}
              >
                Bugungi monitoring
              </button>
              <button
                onClick={() => setActiveTab('overall')}
                className={`px-6 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === 'overall' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}
              >
                Umumiy jadval
              </button>
            </div>
            
            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative w-full max-sm:max-w-none md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Talaba qidirish..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              
              <div className="flex items-center gap-1 bg-white border border-gray-200 p-1 rounded-xl">
                <button onClick={() => window.print()} className="p-2 text-gray-400 hover:text-blue-600 transition-colors" title="Chop etish"><Printer size={20}/></button>
                <div className="w-px h-5 bg-gray-200 mx-1"></div>
                <button onClick={handleDownload} className="p-2 text-gray-400 hover:text-green-600 transition-colors" title="Excelga saqlash"><Download size={20}/></button>
                <div className="w-px h-5 bg-gray-200 mx-1"></div>
                <button onClick={handleShare} className="p-2 text-gray-400 hover:text-purple-600 transition-colors" title="Ulashish"><Share2 size={20}/></button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto print:overflow-visible">
            {activeTab === 'daily' ? (
              <table className="w-full text-left border-collapse print:w-full print:border print:border-gray-300">
                <thead>
                  <tr className="text-gray-400 text-xs font-bold uppercase tracking-widest border-b border-gray-50 bg-gray-50/10 print:text-black print:bg-white print:border-gray-300">
                    <th className="px-8 py-5 print:p-2 print:border">Talaba</th>
                    <th className="px-6 py-5 text-center print:p-2 print:border">Keldi vaqti</th>
                    <th className="px-6 py-5 text-center print:p-2 print:border">Ketdi vaqti</th>
                    <th className="px-8 py-5 print:p-2 print:border">Topshiriqlar</th>
                    <th className="px-8 py-5 text-center print:p-2 print:border">Holat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 print:divide-y-0">
                  {filteredData.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50/50 transition-colors group print:border-b print:border-gray-300">
                      <td className="px-8 py-6 print:p-2 print:border">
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
                      <td className="px-6 py-6 text-center print:p-2 print:border">
                        <span className="text-xs font-black text-green-600">{student.check_in || '--:--'}</span>
                      </td>
                      <td className="px-6 py-6 text-center print:p-2 print:border">
                        <span className="text-xs font-black text-orange-500">{student.check_out || '--:--'}</span>
                      </td>
                      <td className="px-8 py-6 align-top max-w-[400px] print:p-2 print:border print:max-w-none">
                        <div className="space-y-3">
                          {student.activity_logs.length > 0 ? (
                            student.activity_logs.map((log, idx) => (
                              <div key={idx} className="flex flex-col gap-1 pb-2 border-b border-gray-50 last:border-0 last:pb-0">
                                <p className="text-sm text-gray-700 font-medium leading-tight">{log.description}</p>
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{log.created_at}</span>
                              </div>
                            ))
                          ) : <span className="text-gray-300 italic text-sm">Hali yo'q</span>}
                        </div>
                      </td>
                      <td className="px-8 py-6 text-center print:p-2 print:border">
                         {student.status === 'present' && student.task_status === 'completed' ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-[10px] font-black uppercase tracking-wider border border-green-100">
                              <CheckCircle2 size={12} /> Bajarildi
                            </span>
                          ) : student.status === 'present' ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-50 text-yellow-700 rounded-full text-[10px] font-black uppercase tracking-wider border border-yellow-100">
                              <UserCheck size={12} /> Keldi
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 rounded-full text-[10px] font-black uppercase tracking-wider border border-red-100">
                              <UserMinus size={12} /> Kelmadi
                            </span>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead className="sticky top-0 z-10 bg-white">
                    <tr className="text-gray-400 text-[10px] font-bold uppercase tracking-widest border-b border-gray-50 bg-gray-50/10">
                      <th className="px-8 py-5 sticky left-0 bg-white z-20 min-w-[200px] border-r border-gray-50/50 shadow-[2px_0_5px_rgba(0,0,0,0.02)]">Talaba / Tel</th>
                      <th className="px-4 py-5 text-center min-w-[100px]">Jami Davomat</th>
                      {overall?.overview.dates.map(date => (
                        <th key={date} className="px-2 py-5 text-center min-w-[45px]">
                          <div className="flex flex-col items-center">
                            <span className="text-[9px] opacity-60 font-medium">{date.split('-')[1]}</span>
                            <span className="text-xs font-black text-gray-600">{date.split('-')[2]}</span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredOverallData.map((student) => {
                      const required = overall?.overview.total_required_days || 1;
                      const percentage = Math.round((student.present_count / required) * 100);
                      
                      return (
                        <tr key={student.id} className="hover:bg-gray-50/50 transition-colors group">
                          <td className="px-8 py-4 sticky left-0 bg-white/95 backdrop-blur-md group-hover:bg-blue-50/50 transition-colors z-10 border-r border-gray-50/50 shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
                            <div 
                              className="flex items-center gap-3 cursor-pointer group/name"
                              onClick={() => setSelectedStudent(student)}
                            >
                              <div className="w-9 h-9 bg-linear-to-br from-indigo-50 to-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-bold text-sm shadow-xs transition-transform group-hover/name:scale-110">
                                {student.name.charAt(0)}
                              </div>
                              <div>
                                <p className="font-extrabold text-gray-900 leading-none mb-1 group-hover/name:text-blue-600 transition-colors">{student.name}</p>
                                <p className="text-[10px] text-gray-400 font-bold flex items-center gap-1">
                                  <Phone size={10} /> {student.phone || '-- --- -- --'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-center">
                             <div className="inline-flex flex-col items-center">
                               <span className="text-xs font-black text-indigo-600">{student.present_count} / {overall?.overview.total_required_days}</span>
                               <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">{percentage}%</span>
                             </div>
                          </td>
                          {student.daily_statuses.map((day, idx) => (
                            <td key={idx} className="px-1 py-4 text-center">
                              <div className="flex items-center justify-center">
                                {day.status === 'present' ? (
                                  day.task_status === 'completed' ? (
                                    <div className="w-7 h-7 bg-green-50 text-green-600 rounded-lg flex items-center justify-center shadow-xs border border-green-100" title={`${day.date}: Keldi va Topshiriq bajarildi`}>
                                      <Check size={14} strokeWidth={4} />
                                    </div>
                                  ) : (
                                    <div className="w-7 h-7 bg-yellow-50 text-yellow-600 rounded-lg flex items-center justify-center shadow-xs border border-yellow-100" title={`${day.date}: Keldi, lekin topshiriq yo'q`}>
                                      <UserCheck size={14} strokeWidth={4} />
                                    </div>
                                  )
                                ) : (
                                  <div className="w-7 h-7 bg-red-50/30 text-red-200 rounded-lg flex items-center justify-center border border-dashed border-red-100" title={`${day.date}: Kelmadi`}>
                                    <X size={14} />
                                  </div>
                                )}
                              </div>
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {((activeTab === 'daily' && filteredData.length === 0) || (activeTab === 'overall' && filteredOverallData.length === 0)) && (
              <div className="flex flex-col items-center justify-center p-20 opacity-30">
                <Briefcase size={64} className="mb-4" />
                <p className="text-xl font-black">Ma'lumotlar topilmadi</p>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedStudent && (
        <StudentDetailModal 
          student={selectedStudent} 
          onClose={() => setSelectedStudent(null)} 
        />
      )}
    </div>
  );
};

export default DailyBoard;
