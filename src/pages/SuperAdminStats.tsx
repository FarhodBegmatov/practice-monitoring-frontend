import { useState, useEffect } from 'react';
import api from '../api/axios';
import { 
  Building2, 
  School, 
  Network, 
  Users, 
  ArrowLeft, 
  Loader2, 
  ChevronRight,
  TrendingUp,
  UserCheck,
  Download,
  Printer
} from 'lucide-react';

type Level = 'organizations' | 'faculties' | 'departments' | 'groups';

interface Breadcrumb {
  level: Level;
  id: number | null;
  name: string;
}

const SuperAdminStats = () => {
    const [level, setLevel] = useState<Level>('organizations');
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([
        { level: 'organizations', id: null, name: 'Tashkilotlar' }
    ]);

    const handleDownload = () => {
        const token = localStorage.getItem('token');
        if (!token) {
            alert("Token topilmadi. Iltimos tizimga qayta kiring.");
            return;
        }
        
        const date = new Date().toISOString().split('T')[0];
        const baseUrl = 'http://localhost:8000/api/v1';
        
        // Superadmin uchun export:
        // Agar level organizations bo'lsa, xozircha gData[0] yoki h.k.ni ishlatish mumkin emas, 
        // shuning uchun groupId=0 va type=summary ni butun tizim uchun ishlatamiz (backendda o'zgartirdik)
        
        let url = '';
        if (level === 'organizations') {
            // Butun tizim tashkilotlari (Hozircha DailyBoardController g.id=0 ni o'z org'iga cheklagan, 
            // lekin Superadmin uchun buni API stats bilan bog'lash kerak bo'ladi)
            url = `${baseUrl}/attendance/daily/0/export?token=${encodeURIComponent(token)}&type=summary&date=${date}`;
        } else {
            // Tanlangan tashkilot/fakultet/kafedra uchun
            const org = breadcrumbs.find(b => b.level === 'organizations');
            const targetId = breadcrumbs[breadcrumbs.length - 1].id || 0;
            const orgParam = org?.id ? `&organization_id=${org.id}` : '';
            url = `${baseUrl}/attendance/daily/${targetId}/export?token=${encodeURIComponent(token)}&type=summary&date=${date}${orgParam}`;
        }

        window.location.href = url;
    };

    useEffect(() => {
        fetchData();
    }, [level, breadcrumbs]);

    const fetchData = async () => {
        setLoading(true);
        try {
            let url = '';
            const currentItem = breadcrumbs[breadcrumbs.length - 1];
            
            if (level === 'organizations') {
                url = '/super-admin/statistics/overview';
            } else if (level === 'faculties' && currentItem.id) {
                url = `/super-admin/statistics/organizations/${currentItem.id}/faculties`;
            } else if (level === 'departments' && currentItem.id) {
                url = `/super-admin/statistics/faculties/${currentItem.id}/departments`;
            } else if (level === 'groups' && currentItem.id) {
                url = `/super-admin/statistics/departments/${currentItem.id}/groups`;
            }

            if (url) {
                const res = await api.get(url);
                setData(res.data.data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleNavigateDown = (item: any, nextLevel: Level) => {
        setBreadcrumbs([...breadcrumbs, { level: nextLevel, id: item.id, name: item.name }]);
        setLevel(nextLevel);
    };

    const handleBreadcrumbClick = (index: number) => {
        const newBreadcrumbs = breadcrumbs.slice(0, index + 1);
        setBreadcrumbs(newBreadcrumbs);
        setLevel(newBreadcrumbs[index].level);
    };

    const handleBack = () => {
        if (breadcrumbs.length > 1) {
            handleBreadcrumbClick(breadcrumbs.length - 2);
        }
    };

    const getIcon = (lvl: Level) => {
        switch (lvl) {
            case 'organizations': return <Building2 size={24} />;
            case 'faculties': return <School size={24} />;
            case 'departments': return <Network size={24} />;
            case 'groups': return <Users size={24} />;
        }
    };

    const getTitle = () => {
        switch (level) {
            case 'organizations': return 'Oliy Ta\'lim Muassasalari';
            case 'faculties': return 'Fakultetlar Kesimida';
            case 'departments': return 'Kafedralar Kesimida';
            case 'groups': return 'Guruhlar Kesimida';
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                   <div className="flex items-center gap-2 mb-2">
                        {breadcrumbs.length > 1 && (
                            <button onClick={handleBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
                                <ArrowLeft size={20} />
                            </button>
                        )}
                        <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
                            <div className="bg-indigo-100 p-2 rounded-xl text-indigo-600">
                                {getIcon(level)}
                            </div>
                            {getTitle()}
                        </h1>
                   </div>
                   
                   <nav className="flex items-center gap-2 text-sm font-medium text-gray-500 ml-12">
                        {breadcrumbs.map((bc, i) => (
                            <div key={i} className="flex items-center gap-2">
                                {i > 0 && <ChevronRight size={14} />}
                                <button 
                                    onClick={() => handleBreadcrumbClick(i)}
                                    className={`hover:text-indigo-600 transition-colors ${i === breadcrumbs.length - 1 ? 'text-indigo-600 font-bold' : ''}`}
                                >
                                    {bc.name}
                                </button>
                            </div>
                        ))}
                   </nav>
                </div>

                <div className="flex items-center gap-2 bg-white border border-gray-100 p-2 rounded-2xl shadow-sm">
                    <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all font-bold">
                        <Printer size={20} />
                        <span>Chop etish</span>
                    </button>
                    <div className="w-px h-6 bg-gray-100 mx-1"></div>
                    <button onClick={handleDownload} className="flex items-center gap-2 px-4 py-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-xl transition-all font-bold">
                        <Download size={20} />
                        <span>Excelga saqlash</span>
                    </button>
                </div>
            </div>

            {/* Overall Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
                    <div className="w-14 h-14 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center shrink-0">
                        {getIcon(level)}
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">
                            {level === 'organizations' ? 'Jami Muassasalar' : level === 'faculties' ? 'Kafedralar' : 'Guruhlar'}
                        </p>
                        <p className="text-2xl font-black text-gray-900">
                             {data.length} ta
                        </p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
                    <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
                        <Users size={28} />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Jami Talabalar</p>
                        <p className="text-2xl font-black text-gray-900">
                            {data.reduce((acc, curr) => acc + (curr.students_count || 0), 0)}
                        </p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
                    <div className="w-14 h-14 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center shrink-0">
                        <UserCheck size={28} />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Bugun Kelganlar</p>
                        <p className="text-2xl font-black text-gray-900">
                            {data.reduce((acc, curr) => acc + (curr.present_today || 0), 0)}
                        </p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5">
                    <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
                        <TrendingUp size={28} />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">O'rtacha Davomat</p>
                        <p className="text-2xl font-black text-gray-900">
                            {data.length > 0 
                                ? Math.round(data.reduce((acc, curr) => acc + (curr.attendance_percentage || 0), 0) / data.length)
                                : 0}%
                        </p>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-50 bg-gray-50/30">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold text-gray-800">Ma'lumotlar jadvali</h2>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    {loading ? (
                        <div className="flex justify-center p-20">
                            <Loader2 className="animate-spin text-indigo-600" size={48} />
                        </div>
                    ) : (
                        <table className="w-full text-left">
                           <thead>
                                <tr className="text-gray-400 text-xs font-bold uppercase tracking-widest border-b border-gray-50 bg-gray-50/10">
                                    <th className="px-8 py-5">Nomi</th>
                                    <th className="px-8 py-5 text-center">Talabalar</th>
                                    <th className="px-8 py-5 text-center">Kelganlar (Bugun)</th>
                                    <th className="px-8 py-5 text-center">Davomat %</th>
                                    <th className="px-8 py-5 text-right font-medium"></th>
                                </tr>
                           </thead>
                           <tbody className="divide-y divide-gray-50 border-b">
                                {data.map((item) => (
                                    <tr 
                                        key={item.id} 
                                        className="hover:bg-gray-50/50 transition-colors group cursor-pointer"
                                        onClick={() => {
                                            if (level === 'organizations') handleNavigateDown(item, 'faculties');
                                            else if (level === 'faculties') handleNavigateDown(item, 'departments');
                                            else if (level === 'departments') handleNavigateDown(item, 'groups');
                                        }}
                                    >
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold text-sm shadow-xs transition-transform group-hover:scale-110">
                                                    {getIcon(level)}
                                                </div>
                                                <div>
                                                    <p className="font-extrabold text-gray-900 leading-none mb-1">{item.name}</p>
                                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">
                                                        {level === 'organizations' ? item.address : level === 'faculties' ? `${item.departments_count} ta kafedra` : level === 'departments' ? `${item.groups_count} ta guruh` : 'Guruh'}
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
                                            {level !== 'groups' && (
                                                <div className="inline-flex p-2 rounded-lg bg-gray-50 text-gray-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                                    <ChevronRight size={18} />
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {data.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center justify-center space-y-3 opacity-30">
                                                {getIcon(level)}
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
    );
};

export default SuperAdminStats;
