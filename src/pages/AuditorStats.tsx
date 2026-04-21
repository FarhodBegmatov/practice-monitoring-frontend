import { useState, useEffect } from 'react';
import api from '../api/axios';
import { 
    Users, School, Network, GraduationCap, Loader2, 
    ChevronRight, PieChart, Activity, Download, Printer
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AuditorStats = () => {
    const navigate = useNavigate();

    // OVERVIEW STATE
    const [overviewStats, setOverviewStats] = useState<any>(null);
    const [overviewLoading, setOverviewLoading] = useState(true);

    // STAFF STATE
    const [staffList, setStaffList] = useState<any[]>([]);
    const [staffLoading, setStaffLoading] = useState(false);
    const [staffSearch, setStaffSearch] = useState('');
    const [staffFilterRole, setStaffFilterRole] = useState('');
    
    // STAFF GROUPS MODAL
    const [showStaffModal, setShowStaffModal] = useState(false);
    const [staffGroups, setStaffGroups] = useState<any[]>([]);
    const [staffGroupsLoading, setStaffGroupsLoading] = useState(false);
    const [selectedStaffName, setSelectedStaffName] = useState('');

    const handleDownload = () => {
        const token = localStorage.getItem('token');
        if (!token) {
            alert("Token topilmadi. Iltimos tizimga qayta kiring.");
            return;
        }
        const date = new Date().toISOString().split('T')[0];
        const baseUrl = 'http://localhost:8000/api/v1';
        // Auditor summary exporti (groupId=0 butun tashkilot uchun)
        const url = `${baseUrl}/attendance/daily/0/export?token=${encodeURIComponent(token)}&type=summary&date=${date}`;
        window.location.href = url;
    };

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setOverviewLoading(true);
        setStaffLoading(true);
        try {
            const [overviewRes, staffRes] = await Promise.all([
                api.get('/org-admin/statistics/overview'),
                api.get('/org-admin/users')
            ]);
            
            setOverviewStats(overviewRes.data.data);
            
            const userData = staffRes.data?.data?.users || staffRes.data?.data || [];
            const filtered = Array.isArray(userData) ? userData.filter((u: any) => 
                ['supervisor', 'officer'].includes(u.role)
            ) : [];
            setStaffList(filtered);
        } catch (error) { 
            console.error(error); 
        } finally { 
            setOverviewLoading(false); 
            setStaffLoading(false);
        }
    };

    const handleViewStaffGroups = async (member: any) => {
        setSelectedStaffName(member.name);
        setShowStaffModal(true);
        setStaffGroupsLoading(true);
        try {
            const res = await api.get(`/org-admin/statistics/users/${member.id}/groups`);
            setStaffGroups(res.data.data || []);
        } catch (error) { console.error(error); } 
        finally { setStaffGroupsLoading(false); }
    };

    const filteredStaff = staffList.filter(m => {
        const matchesSearch = m.name.toLowerCase().includes(staffSearch.toLowerCase()) || 
                              m.email.toLowerCase().includes(staffSearch.toLowerCase());
        const matchesRole = staffFilterRole === '' || m.role === staffFilterRole;
        return matchesSearch && matchesRole;
    });

    const supervisors = staffList.filter(s => s.role === 'supervisor').length;
    const officers = staffList.filter(s => s.role === 'officer').length;

    return (
        <div className="space-y-10 max-w-full mx-auto pb-20">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
                        <div className="bg-indigo-100 p-2 rounded-2xl text-indigo-600">
                            <Activity size={32} />
                        </div>
                        Tashkilot Auditi va Monitoring
                    </h1>
                    <p className="text-gray-500 font-medium">Barcha fakultetlar, kafedralar va xodimlar faoliyati statistikasi</p>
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

            {/* OVERVIEW CARDS */}
            <div className="space-y-6">
                <h2 className="text-sm font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Umumiy ko'rsatkichlar</h2>
                {overviewLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
                        {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="bg-gray-100 h-32 rounded-3xl"></div>)}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
                        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col gap-3">
                            <div className="bg-blue-50 text-blue-600 w-12 h-12 rounded-2xl flex items-center justify-center"><School size={24} /></div>
                            <div><p className="text-xs font-bold text-gray-400 tracking-wider uppercase">Fakultetlar</p><p className="text-xl font-black text-gray-900">{overviewStats?.faculties_count || 0} ta</p></div>
                        </div>
                        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col gap-3">
                            <div className="bg-indigo-50 text-indigo-600 w-12 h-12 rounded-2xl flex items-center justify-center"><Network size={24} /></div>
                            <div><p className="text-xs font-bold text-gray-400 tracking-wider uppercase">Kafedralar</p><p className="text-xl font-black text-gray-900">{overviewStats?.departments_count || 0} ta</p></div>
                        </div>
                        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col gap-3">
                            <div className="bg-purple-50 text-purple-600 w-12 h-12 rounded-2xl flex items-center justify-center"><GraduationCap size={24} /></div>
                            <div><p className="text-xs font-bold text-gray-400 tracking-wider uppercase">Talabalar</p><p className="text-xl font-black text-gray-900">{overviewStats?.students_count || 0} nafar</p></div>
                        </div>
                        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col gap-3">
                            <div className="bg-blue-50 text-blue-600 w-12 h-12 rounded-2xl flex items-center justify-center"><Users size={24} /></div>
                            <div><p className="text-xs font-bold text-gray-400 tracking-wider uppercase">Supervisorlar</p><p className="text-xl font-black text-gray-900">{supervisors} nafar</p></div>
                        </div>
                        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col gap-3">
                            <div className="bg-orange-50 text-orange-600 w-12 h-12 rounded-2xl flex items-center justify-center"><Users size={24} /></div>
                            <div><p className="text-xs font-bold text-gray-400 tracking-wider uppercase">Mas'ullar</p><p className="text-xl font-black text-gray-900">{officers} nafar</p></div>
                        </div>
                        <div className="bg-linear-to-br from-indigo-600 to-blue-700 rounded-3xl p-6 shadow-xl flex flex-col gap-3 text-white shadow-blue-500/20">
                            <div className="bg-white/20 w-12 h-12 rounded-2xl flex items-center justify-center"><PieChart size={24} /></div>
                            <div><p className="text-xs font-bold text-indigo-50 tracking-wider uppercase">Davomat</p><p className="text-xl font-black">{overviewStats?.attendance_percentage || 0}%</p></div>
                        </div>
                    </div>
                )}
            </div>

            {/* STAFF SECTION */}
            <div className="space-y-6">
                <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
                    <h2 className="text-sm font-bold text-gray-400 uppercase tracking-[0.2em] ml-1">Xodimlar faoliyati statistikasi</h2>
                    <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                        <div className="relative">
                            <input 
                                type="text" 
                                placeholder="Xodim qidirish..." 
                                className="pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium w-full sm:w-64 transition-all" 
                                value={staffSearch} 
                                onChange={e => setStaffSearch(e.target.value)} 
                            />
                            <svg className="absolute left-3 top-3 text-gray-400" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                        </div>
                        <select className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold text-gray-600 transition-all cursor-pointer" value={staffFilterRole} onChange={e => setStaffFilterRole(e.target.value)}>
                            <option value="">Barcha rollar</option>
                            <option value="supervisor">Amaliyot rahbari</option>
                            <option value="officer">Mas'ul shaxs</option>
                        </select>
                    </div>
                </div>

                <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
                    {staffLoading ? (
                        <div className="flex justify-center p-20"><Loader2 className="animate-spin text-indigo-600" size={48} /></div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50/50 border-b border-gray-100">
                                        <th className="px-8 py-5 font-bold text-gray-400 uppercase text-[10px] tracking-[0.15em]">Xodim ma'lumotlari</th>
                                        <th className="px-8 py-5 font-bold text-gray-400 uppercase text-[10px] tracking-[0.15em]">Roli va Lavozimi</th>
                                        <th className="px-8 py-5 font-bold text-gray-400 uppercase text-[10px] tracking-[0.15em] text-right">Guruhlar</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {filteredStaff.map((member) => (
                                        <tr key={member.id} className="hover:bg-gray-50/50 transition-colors group">
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-lg shadow-xs group-hover:scale-110 transition-transform">
                                                        {member.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <div className="font-extrabold text-gray-900 group-hover:text-indigo-600 transition-colors">{member.name}</div>
                                                        <div className="text-xs font-medium text-gray-400 mt-0.5">{member.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest inline-block ${member.role === 'supervisor' ? 'bg-blue-50 text-blue-600 ring-1 ring-blue-100' : 'bg-orange-50 text-orange-600 ring-1 ring-orange-100'}`}>
                                                    {member.role === 'supervisor' ? 'Amaliyot Rahbari' : 'Mas\'ul Shaxs'}
                                                </span>
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                {member.role === 'supervisor' ? (
                                                    <button 
                                                        onClick={() => handleViewStaffGroups(member)} 
                                                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-xl transition-all font-bold text-xs shadow-xs"
                                                    >
                                                        <Users size={16} /> 
                                                        Ko'rish
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-gray-400 font-bold italic">Biriktirilmagan</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {filteredStaff.length === 0 && (
                                        <tr>
                                            <td colSpan={3} className="px-8 py-20 text-center">
                                                <div className="flex flex-col items-center justify-center opacity-30">
                                                    <Users size={48} className="mb-2" />
                                                    <p className="text-lg font-bold uppercase tracking-widest">Ma'lumot topilmadi</p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* STAFF GROUPS MODAL */}
            {showStaffModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
                        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <div>
                                <h2 className="text-2xl font-black text-gray-900 mb-1">{selectedStaffName}</h2>
                                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Biriktirilgan guruhlar</p>
                            </div>
                            <button 
                                onClick={() => setShowStaffModal(false)} 
                                className="w-12 h-12 flex items-center justify-center bg-white text-gray-400 hover:text-gray-900 rounded-2xl shadow-sm border border-gray-200 transition-all active:scale-90"
                            >
                                <ChevronRight className="rotate-90 sm:rotate-0" size={24} />
                            </button>
                        </div>
                        
                        <div className="p-8 overflow-y-auto custom-scrollbar">
                            {staffGroupsLoading ? (
                                <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>
                            ) : (
                                <div className="space-y-4">
                                    {staffGroups.map((group: any) => (
                                        <div key={group.id} className="flex items-center justify-between p-6 rounded-3xl border border-gray-100 hover:border-indigo-100 hover:bg-indigo-50/30 transition-all group cursor-pointer" onClick={() => navigate(`/dashboard?group=${group.id}`)}>
                                            <div className="flex items-center gap-5">
                                                <div className="w-14 h-14 bg-white shadow-sm ring-1 ring-gray-100 text-indigo-600 rounded-2xl flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all"><Users size={28} /></div>
                                                <div>
                                                    <h3 className="font-black text-gray-900 text-xl group-hover:text-indigo-700 transition-colors uppercase leading-none mb-1.5">{group.name}</h3>
                                                    <p className="text-[11px] font-bold text-gray-400 tracking-wider uppercase">{group.students_count} ta talaba biriktirilgan</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-8">
                                                <div className="text-right hidden sm:block">
                                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Davomat %</div>
                                                    <div className={`font-black text-xl ${group.attendance_percentage >= 80 ? 'text-green-500' : group.attendance_percentage >= 50 ? 'text-orange-500' : 'text-red-500'}`}>{group.attendance_percentage}%</div>
                                                </div>
                                                <div className="flex items-center gap-2 text-xs font-black text-indigo-600 bg-white ring-1 ring-indigo-100 px-5 py-3 rounded-xl group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600 transition-all shadow-xs uppercase tracking-widest">
                                                    Statistika
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {staffGroups.length === 0 && (
                                        <div className="text-center p-16 bg-gray-50/50 rounded-4xl border border-dashed border-gray-200 text-gray-400">
                                            <Users size={64} className="mx-auto mb-4 opacity-20" />
                                            <p className="text-lg font-bold uppercase tracking-widest opacity-50">Guruhlar biriktirilmagan</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AuditorStats;
