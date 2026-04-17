import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { UserCheck, Plus, Trash2, Mail, Phone, Loader2, Edit, Eye, EyeOff, Users, PieChart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Staff = () => {
    const [staff, setStaff] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'supervisor'
    });
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterRole, setFilterRole] = useState('');
    
    // Guruhlar ro'yxati (Modal)
    const [showGroupsModal, setShowGroupsModal] = useState(false);
    const [selectedStaffGroups, setSelectedStaffGroups] = useState<any[]>([]);
    const [groupsLoading, setGroupsLoading] = useState(false);
    const [selectedStaffName, setSelectedStaffName] = useState('');
    
    const navigate = useNavigate();

    useEffect(() => {
        fetchStaff();
    }, []);

    const fetchStaff = async () => {
        try {
            const res = await api.get('/org-admin/users');
            const userData = res.data?.data?.users || res.data?.data || [];
            
            // Filter to show only relevant staff roles
            const filtered = Array.isArray(userData) ? userData.filter((u: any) => 
                ['supervisor', 'officer', 'auditor'].includes(u.role)
            ) : [];
            setStaff(filtered);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (member: any) => {
        setSelectedId(member.id);
        setFormData({
            name: member.name,
            email: member.email,
            phone: member.phone || '',
            password: '', // Parolni bo'sh qoldiramiz (o'zgartirish shart emas)
            role: member.role
        });
        setShowModal(true);
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (selectedId) {
                await api.put(`/org-admin/users/${selectedId}`, formData);
            } else {
                await api.post('/org-admin/users', formData);
            }
            setShowModal(false);
            setSelectedId(null);
            setShowPassword(false);
            setFormData({ name: '', email: '', phone: '', password: '', role: 'supervisor' });
            fetchStaff();
        } catch (error) {
            console.error(error);
        }
    };

    const handleViewGroups = async (member: any) => {
        setSelectedStaffName(member.name);
        setShowGroupsModal(true);
        setGroupsLoading(true);
        try {
            const res = await api.get(`/org-admin/statistics/users/${member.id}/groups`);
            setSelectedStaffGroups(res.data.data || []);
        } catch (error) {
            console.error(error);
        } finally {
            setGroupsLoading(false);
        }
    };

    const filteredStaff = staff.filter(member => {
        const matchesSearch = member.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                             member.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = filterRole === '' || member.role === filterRole;
        return matchesSearch && matchesRole;
    });

    const handleDelete = async (id: number) => {
        if (!window.confirm("Haqiqatdan ham ushbu xodimni o'chirmoqchimisiz?")) return;
        try {
            await api.delete(`/org-admin/users/${id}`);
            fetchStaff();
        } catch (error) {
            console.error(error);
        }
    };

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <UserCheck className="text-indigo-600" />
                    Xodimlar boshqaruvi
                </h1>
                <button 
                    onClick={() => setShowModal(true)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-all font-bold"
                >
                    <Plus size={20} />
                    Xodim qo'shish
                </button>
            </div>

            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1 relative">
                    <input 
                        type="text"
                        placeholder="Foydalanuvchi ismi yoki email bo'yicha qidirish..."
                        className="w-full pl-10 pr-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <div className="absolute left-3 top-2.5 text-gray-400">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                    </div>
                </div>
                <div className="w-full md:w-64">
                    <select 
                        className="w-full px-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-white cursor-pointer"
                        value={filterRole}
                        onChange={(e) => setFilterRole(e.target.value)}
                    >
                        <option value="">Barcha rollar</option>
                        <option value="supervisor">Amaliyot Rahbari</option>
                        <option value="officer">Mas'ul Shaxs</option>
                        <option value="auditor">Auditor</option>
                    </select>
                </div>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="px-6 py-4 font-bold text-gray-400 uppercase text-[10px] tracking-widest">Foydalanuvchi</th>
                            <th className="px-6 py-4 font-bold text-gray-400 uppercase text-[10px] tracking-widest">Roli</th>
                            <th className="px-6 py-4 font-bold text-gray-400 uppercase text-[10px] tracking-widest">Kontakt</th>
                            <th className="px-6 py-4 font-bold text-gray-400 uppercase text-[10px] tracking-widest text-right">Amallar</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {filteredStaff.map((member) => (
                            <tr key={member.id} className="hover:bg-gray-50/50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                                            {member.name.charAt(0)}
                                        </div>
                                        <div className="font-bold text-gray-900">{member.name}</div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                        member.role === 'supervisor' ? 'bg-blue-50 text-blue-600' : 
                                        member.role === 'auditor' ? 'bg-purple-50 text-purple-600' :
                                        'bg-orange-50 text-orange-600'
                                    }`}>
                                        {member.role === 'supervisor' ? 'Amaliyot Rahbari' : 
                                         member.role === 'auditor' ? 'Auditor' : 'Mas\'ul Shaxs'}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-xs space-y-1">
                                        <div className="flex items-center gap-2 text-gray-500"><Mail size={12} /> {member.email}</div>
                                        <div className="flex items-center gap-2 text-gray-500"><Phone size={12} /> {member.phone}</div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right space-x-2">
                                    {member.role === 'supervisor' && (
                                        <button 
                                            onClick={() => handleViewGroups(member)}
                                            className="text-green-500 hover:text-green-600 p-2 hover:bg-green-50 rounded-lg transition-colors font-bold text-xs inline-flex items-center gap-1"
                                            title="Guruhlar"
                                        >
                                            <Users size={16} /> Guruhlar
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => handleEdit(member)}
                                        className="text-blue-400 hover:text-blue-600 p-2 hover:bg-blue-50 rounded-lg transition-colors"
                                    >
                                        <Edit size={18} />
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(member.id)}
                                        className="text-red-400 hover:text-red-600 p-2 hover:bg-red-50 rounded-lg transition-colors"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredStaff.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-6 py-20 text-center text-gray-400 font-medium bg-gray-50/30">
                                    Hech qanday ma'lumot topilmadi
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
                        <h2 className="text-xl font-bold mb-6 text-gray-800">
                            {selectedId ? 'Xodim ma\'lumotlarini o\'zgartirish' : 'Yangi xodim qo\'shish'}
                        </h2>
                        <form onSubmit={handleCreate} className="space-y-4" autoComplete="off">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">F.I.SH</label>
                                <input 
                                    type="text" required
                                    className="w-full border rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                    <input 
                                        type="email" required
                                        className="w-full border rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                                        value={formData.email}
                                        autoComplete="none"
                                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
                                    <input 
                                        type="text"
                                        className="w-full border rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Roli</label>
                                <select 
                                    className="w-full border rounded-xl px-4 py-2 bg-white"
                                    value={formData.role}
                                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                                >
                                    <option value="supervisor">Amaliyot Rahbari (Supervisor)</option>
                                    <option value="officer">Mas'ul Shaxs (Officer)</option>
                                    <option value="auditor">Auditor (Monitoring)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Parol {selectedId && '(Faqat o\'zgartirmoqchi bo\'lsangiz yozing)'}
                                </label>
                                <div className="relative">
                                    <input 
                                        type={showPassword ? "text" : "password"}
                                        required={!selectedId}
                                        className="w-full border rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-indigo-500 pr-10"
                                        value={formData.password}
                                        autoComplete="new-password"
                                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    />
                                    <button
                                        type="button"
                                        className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>
                            <div className="flex gap-3 pt-6">
                                <button type="button" onClick={() => { setShowModal(false); setSelectedId(null); setShowPassword(false); setFormData({name: '', email: '', phone: '', password: '', role: 'supervisor'}); }} className="flex-1 py-2 text-gray-500 font-bold">Bekor qilish</button>
                                <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all">
                                    {selectedId ? 'Yangilash' : 'Saqlash'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showGroupsModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-3xl">
                            <div>
                                <h2 className="text-xl font-bold text-gray-800">
                                    {selectedStaffName}ning guruhlari
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">Ushbu amaliyot rahbariga biriktirilgan guruhlar</p>
                            </div>
                            <button onClick={() => setShowGroupsModal(false)} className="text-gray-400 hover:text-gray-600 font-bold bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-200">
                                Yopish
                            </button>
                        </div>
                        
                        <div className="p-6 overflow-y-auto">
                            {groupsLoading ? (
                                <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>
                            ) : (
                                <div className="space-y-4">
                                    {selectedStaffGroups.map((group: any) => (
                                        <div key={group.id} 
                                             className="flex items-center justify-between p-5 rounded-2xl border border-gray-100 hover:border-indigo-100 hover:bg-indigo-50/30 transition-all group cursor-pointer"
                                             onClick={() => navigate(`/dashboard?group=${group.id}`)}>
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                                                    <Users size={24} />
                                                </div>
                                                <div>
                                                    <h3 className="font-black text-gray-900 text-lg group-hover:text-indigo-700 transition-colors uppercase">{group.name}</h3>
                                                    <p className="text-xs font-bold text-gray-500 mt-1">
                                                        {group.students_count} ta talaba
                                                    </p>
                                                </div>
                                            </div>
                                            
                                            <div className="flex items-center gap-6">
                                                <div className="text-right">
                                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Davomat</div>
                                                    <div className={`font-black text-lg ${
                                                        group.attendance_percentage >= 80 ? 'text-green-500' :
                                                        group.attendance_percentage >= 50 ? 'text-orange-500' :
                                                        'text-red-500'
                                                    }`}>
                                                        {group.attendance_percentage}%
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 text-sm font-bold text-indigo-600 bg-indigo-50 px-4 py-2 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                                    <PieChart size={16} /> Statistika
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {selectedStaffGroups.length === 0 && (
                                        <div className="text-center p-12 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                                            <Users size={48} className="mx-auto text-gray-300 mb-4" />
                                            <p className="text-gray-500 font-medium">Ushbu rahbariga qaratilgan guruhlar tizimda mavjud emas.</p>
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

export default Staff;
