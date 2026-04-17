import { useState, useEffect } from 'react';
import api from '../api/axios';
import { 
    Users, School, Network, GraduationCap, Loader2, 
    ChevronRight, PieChart, Activity
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AuditorStats = () => {
    const navigate = useNavigate();

    // TABS
    const [activeTab, setActiveTab] = useState<'overview' | 'structure' | 'staff'>('overview');

    // OVERVIEW STATE
    const [overviewStats, setOverviewStats] = useState<any>(null);
    const [overviewLoading, setOverviewLoading] = useState(true);

    // STRUCTURE STATE
    const [structLevel, setStructLevel] = useState<'faculties' | 'departments' | 'groups'>('faculties');
    const [structSelectedFac, setStructSelectedFac] = useState<any>(null);
    const [structSelectedDept, setStructSelectedDept] = useState<any>(null);
    const [structData, setStructData] = useState<any[]>([]);
    const [structLoading, setStructLoading] = useState(false);
    const [structSearch, setStructSearch] = useState('');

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

    useEffect(() => {
        if (activeTab === 'overview' && !overviewStats) {
            fetchOverview();
        } else if (activeTab === 'structure') {
            fetchStructureData();
        } else if (activeTab === 'staff' && staffList.length === 0) {
            fetchStaff();
        }
    }, [activeTab, structLevel, structSelectedFac, structSelectedDept]);

    // ================= OVERVIEW =================
    const fetchOverview = async () => {
        setOverviewLoading(true);
        try {
            const res = await api.get('/org-admin/statistics/overview');
            setOverviewStats(res.data.data);
        } catch (error) { console.error(error); } 
        finally { setOverviewLoading(false); }
    };

    // ================= STRUCTURE =================
    const fetchStructureData = async () => {
        setStructLoading(true);
        try {
            if (structLevel === 'faculties') {
                const res = await api.get('/org-admin/statistics/faculties');
                setStructData(res.data.data);
            } else if (structLevel === 'departments' && structSelectedFac) {
                const res = await api.get(`/org-admin/statistics/faculties/${structSelectedFac.id}/departments`);
                setStructData(res.data.data);
            } else if (structLevel === 'groups' && structSelectedDept) {
                const res = await api.get(`/org-admin/statistics/departments/${structSelectedDept.id}/groups`);
                setStructData(res.data.data);
            }
        } catch (error) { console.error(error); }
        finally { setStructLoading(false); }
    };

    const handleStructClick = (item: any) => {
        if (structLevel === 'faculties') {
            setStructSelectedFac(item);
            setStructLevel('departments');
            setStructSearch('');
        } else if (structLevel === 'departments') {
            setStructSelectedDept(item);
            setStructLevel('groups');
            setStructSearch('');
        } else if (structLevel === 'groups') {
            navigate(`/dashboard?group=${item.id}`);
        }
    };

    const filteredStructData = structData.filter(d => d.name?.toLowerCase().includes(structSearch.toLowerCase()));

    // ================= STAFF =================
    const fetchStaff = async () => {
        setStaffLoading(true);
        try {
            const res = await api.get('/org-admin/users');
            const userData = res.data?.data?.users || res.data?.data || [];
            const filtered = Array.isArray(userData) ? userData.filter((u: any) => 
                ['supervisor', 'officer'].includes(u.role)
            ) : [];
            setStaffList(filtered);
        } catch (error) { console.error(error); }
        finally { setStaffLoading(false); }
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

    // ================= RENDERERS =================
    return (
        <div className="space-y-6 max-w-full mx-auto">
            {/* Page Header & Tabs */}
            <div className="flex flex-col gap-6">
                <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <Activity className="text-indigo-600" />
                    Tashkilot Auditi va Statistikasi
                </h1>
                
                <div className="flex gap-2 border-b border-gray-200">
                    <button 
                        className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === 'overview' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        Umumiy monitoring
                    </button>
                    <button 
                        className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === 'structure' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                        onClick={() => { setActiveTab('structure'); setStructLevel('faculties'); }}
                    >
                        Tuzilma kesimida
                    </button>
                    <button 
                        className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === 'staff' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                        onClick={() => setActiveTab('staff')}
                    >
                        Xodimlar faoliyati
                    </button>
                </div>
            </div>

            {/* Content Based on Tab */}
            <div className="mt-4">
                
                {/* 1. OVERVIEW TAB */}
                {activeTab === 'overview' && (
                    overviewLoading ? (
                        <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-5">
                                <div className="bg-blue-50 text-blue-600 p-4 rounded-2xl"><School size={28} /></div>
                                <div><p className="text-sm font-bold text-gray-400 tracking-wider uppercase">Fakultetlar</p><p className="text-2xl font-black text-gray-900">{overviewStats?.faculties_count || 0}</p></div>
                            </div>
                            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-5">
                                <div className="bg-indigo-50 text-indigo-600 p-4 rounded-2xl"><Network size={28} /></div>
                                <div><p className="text-sm font-bold text-gray-400 tracking-wider uppercase">Kafedralar</p><p className="text-2xl font-black text-gray-900">{overviewStats?.departments_count || 0}</p></div>
                            </div>
                            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-5">
                                <div className="bg-purple-50 text-purple-600 p-4 rounded-2xl"><GraduationCap size={28} /></div>
                                <div><p className="text-sm font-bold text-gray-400 tracking-wider uppercase">Talabalar</p><p className="text-2xl font-black text-gray-900">{overviewStats?.students_count || 0}</p></div>
                            </div>
                            <div className="bg-linear-to-r from-emerald-500 to-teal-500 rounded-3xl p-6 shadow-sm flex items-center gap-5 text-white shadow-emerald-500/20">
                                <div className="bg-white/20 p-4 rounded-2xl"><PieChart size={28} /></div>
                                <div><p className="text-sm font-bold text-emerald-50 tracking-wider uppercase">Bugungi Davomat</p><p className="text-2xl font-black">{overviewStats?.attendance_percentage || 0}%</p></div>
                            </div>
                        </div>
                    )
                )}

                {/* 2. STRUCTURE TAB */}
                {activeTab === 'structure' && (
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-4 justify-between bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                            <div className="flex items-center gap-3">
                                <button onClick={() => { setStructLevel('faculties'); setStructSelectedFac(null); setStructSelectedDept(null); }} className={`font-black flex items-center gap-2 ${structLevel === 'faculties' ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-500'}`}>
                                    <Network size={20} /> Fakultetlar
                                </button>
                                {structSelectedFac && (
                                    <><ChevronRight size={18} className="text-gray-300" /><button onClick={() => { setStructLevel('departments'); setStructSelectedDept(null); }} className={`font-black ${structLevel === 'departments' ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-500'}`}>{structSelectedFac.name}</button></>
                                )}
                                {structSelectedDept && (
                                    <><ChevronRight size={18} className="text-gray-300" /><span className="font-black text-indigo-600">{structSelectedDept.name}</span></>
                                )}
                            </div>
                            
                            <input type="text" placeholder="Qidirish..." className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium w-full sm:w-64" value={structSearch} onChange={e => setStructSearch(e.target.value)} />
                        </div>

                        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 min-h-[300px]">
                            {structLoading ? (
                                <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {filteredStructData.map((item: any) => (
                                        <div key={item.id} onClick={() => handleStructClick(item)} className="cursor-pointer p-5 hover:bg-gray-50 transition-colors flex items-center justify-between group">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${structLevel === 'faculties' ? 'bg-blue-50 text-blue-600' : structLevel === 'departments' ? 'bg-indigo-50 text-indigo-600' : 'bg-green-50 text-green-600'}`}>
                                                    {structLevel === 'faculties' ? <School size={24} /> : structLevel === 'departments' ? <Network size={24} /> : <Users size={24} />}
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-gray-800 text-lg group-hover:text-indigo-600 transition-colors">{item.name}</h3>
                                                    <p className="text-xs font-bold text-gray-400 mt-1">
                                                        {structLevel === 'faculties' && `${item.departments_count} ta kafedra • ${item.students_count} ta talaba`}
                                                        {structLevel === 'departments' && `${item.groups_count} ta guruh • ${item.students_count} ta talaba`}
                                                        {structLevel === 'groups' && `${item.students_count} ta talaba • Bugun kelgan: ${item.present_today}`}
                                                    </p>
                                                </div>
                                            </div>
                                            
                                            <div className="flex items-center gap-6">
                                                <div className="text-right hidden sm:block">
                                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Davomat</div>
                                                    <div className={`font-black ${item.attendance_percentage >= 80 ? 'text-green-500' : item.attendance_percentage >= 50 ? 'text-orange-500' : 'text-red-500'}`}>{item.attendance_percentage || 0}%</div>
                                                </div>
                                                {structLevel === 'groups' ? (
                                                    <span className="flex items-center gap-2 text-sm font-bold text-indigo-600 bg-indigo-50 px-4 py-2 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all"><PieChart size={16}/> Statistika</span>
                                                ) : <ChevronRight size={20} className="text-gray-300" />}
                                            </div>
                                        </div>
                                    ))}
                                    {filteredStructData.length === 0 && <div className="p-10 text-center text-gray-400">Ma'lumot topilmadi</div>}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 3. STAFF TAB */}
                {activeTab === 'staff' && (
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-4">
                            <input type="text" placeholder="Ism yoki email bo'yicha qidirish..." className="flex-1 px-4 py-3 bg-white border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium shadow-sm" value={staffSearch} onChange={e => setStaffSearch(e.target.value)} />
                            <select className="px-4 py-3 bg-white border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium shadow-sm sm:w-64" value={staffFilterRole} onChange={e => setStaffFilterRole(e.target.value)}>
                                <option value="">Barcha xodimlar</option>
                                <option value="supervisor">Amaliyot rahbari</option>
                                <option value="officer">Mas'ul shaxs</option>
                            </select>
                        </div>

                        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 min-h-[300px] overflow-hidden">
                            {staffLoading ? (
                                <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>
                            ) : (
                                <table className="w-full text-left">
                                    <thead className="bg-gray-50/50 border-b border-gray-100">
                                        <tr>
                                            <th className="px-6 py-4 font-bold text-gray-400 uppercase text-[10px] tracking-widest">Xodim</th>
                                            <th className="px-6 py-4 font-bold text-gray-400 uppercase text-[10px] tracking-widest">Roli</th>
                                            <th className="px-6 py-4 font-bold text-gray-400 uppercase text-[10px] tracking-widest text-right">Harakat</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {filteredStaff.map((member) => (
                                            <tr key={member.id} className="hover:bg-gray-50/30">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">{member.name.charAt(0)}</div>
                                                        <div><div className="font-bold text-gray-900">{member.name}</div><div className="text-xs text-gray-500">{member.email}</div></div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${member.role === 'supervisor' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                                                        {member.role === 'supervisor' ? 'Amaliyot Rahbari' : 'Mas\'ul Shaxs'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    {member.role === 'supervisor' ? (
                                                        <button onClick={() => handleViewStaffGroups(member)} className="text-indigo-600 hover:text-white hover:bg-indigo-600 bg-indigo-50 px-4 py-2 rounded-xl transition-all font-bold text-xs inline-flex items-center gap-1"><Users size={16} /> Guruhlari</button>
                                                    ) : (
                                                        <span className="text-xs text-gray-400 font-bold">Guruh biriktirilmagan</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                        {filteredStaff.length === 0 && <tr><td colSpan={3} className="px-6 py-12 text-center text-gray-400 font-medium bg-gray-50/30">Hech qanday ma'lumot topilmadi</td></tr>}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* STAFF GROUPS MODAL */}
            {showStaffModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-3xl">
                            <div>
                                <h2 className="text-xl font-bold text-gray-800">{selectedStaffName}ning guruhlari</h2>
                            </div>
                            <button onClick={() => setShowStaffModal(false)} className="text-gray-400 hover:text-gray-600 font-bold bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-200">Yopish</button>
                        </div>
                        
                        <div className="p-6 overflow-y-auto">
                            {staffGroupsLoading ? (
                                <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>
                            ) : (
                                <div className="space-y-4">
                                    {staffGroups.map((group: any) => (
                                        <div key={group.id} className="flex items-center justify-between p-5 rounded-2xl border border-gray-100 hover:border-indigo-100 hover:bg-indigo-50/30 transition-all group cursor-pointer" onClick={() => navigate(`/dashboard?group=${group.id}`)}>
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center"><Users size={24} /></div>
                                                <div><h3 className="font-black text-gray-900 text-lg group-hover:text-indigo-700 transition-colors uppercase">{group.name}</h3><p className="text-xs font-bold text-gray-500 mt-1">{group.students_count} ta talaba</p></div>
                                            </div>
                                            <div className="flex items-center gap-6">
                                                <div className="text-right">
                                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Davomat</div>
                                                    <div className={`font-black text-lg ${group.attendance_percentage >= 80 ? 'text-green-500' : group.attendance_percentage >= 50 ? 'text-orange-500' : 'text-red-500'}`}>{group.attendance_percentage}%</div>
                                                </div>
                                                <div className="flex items-center gap-2 text-sm font-bold text-indigo-600 bg-indigo-50 px-4 py-2 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all"><PieChart size={16} /> Statistika</div>
                                            </div>
                                        </div>
                                    ))}
                                    {staffGroups.length === 0 && (
                                        <div className="text-center p-12 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200"><Users size={48} className="mx-auto text-gray-300 mb-4" /><p className="text-gray-500 font-medium">Ushbu rahbariga qaratilgan guruhlar tizimda mavjud emas.</p></div>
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
