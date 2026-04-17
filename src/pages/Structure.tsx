import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { Network, Plus, ChevronRight, School, Loader2, Edit, Trash2, Users, PieChart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Structure = () => {
    const navigate = useNavigate();
    
    // Drill-down states
    const [level, setLevel] = useState<'faculties' | 'departments' | 'groups'>('faculties');
    const [selectedFaculty, setSelectedFaculty] = useState<any>(null);
    const [selectedDepartment, setSelectedDepartment] = useState<any>(null);

    // Data states
    const [faculties, setFaculties] = useState<any[]>([]);
    const [departments, setDepartments] = useState<any[]>([]);
    const [groups, setGroups] = useState<any[]>([]);
    
    const [loading, setLoading] = useState(true);
    const [newName, setNewName] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Modals
    const [modalConfig, setModalConfig] = useState<{
        open: boolean;
        mode: 'add' | 'edit';
        type: 'faculty' | 'department';
        itemId?: number;
        initialName?: string;
    }>({ open: false, mode: 'add', type: 'faculty' });

    useEffect(() => {
        if (level === 'faculties') {
            fetchFaculties();
        } else if (level === 'departments' && selectedFaculty) {
            // Re-use faculties data to get departments, or fetch /statistics
            fetchDepartments();
        } else if (level === 'groups' && selectedDepartment) {
            fetchGroups();
        }
    }, [level, selectedFaculty, selectedDepartment]);

    // FETCHING
    const fetchFaculties = async () => {
        setLoading(true);
        try {
            const res = await api.get('/org-admin/structure/faculties');
            setFaculties(res.data.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const fetchDepartments = async () => {
        // Find departments from the fetched faculties list to avoid extra API cost, 
        // but for editing safety, we could also just pick them from current faculties state.
        const fac = faculties.find(f => f.id === selectedFaculty?.id);
        if (fac) {
            setDepartments(fac.departments || []);
            setLoading(false);
        } else {
            fetchFaculties(); // refresh if lost
        }
    };

    const fetchGroups = async () => {
        setLoading(true);
        try {
            // Using statistics endpoint to easily get groups of a department
            const res = await api.get(`/org-admin/statistics/departments/${selectedDepartment.id}/groups`);
            setGroups(res.data.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    // CRUD ACTIONS
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (modalConfig.type === 'faculty') {
                if (modalConfig.mode === 'add') {
                    await api.post('/org-admin/structure/faculties', { name: newName });
                } else {
                    await api.put(`/org-admin/structure/faculties/${modalConfig.itemId}`, { name: newName });
                }
                await fetchFaculties();
            } else {
                if (modalConfig.mode === 'add') {
                    await api.post(`/org-admin/structure/faculties/${selectedFaculty.id}/departments`, { name: newName });
                } else {
                    await api.put(`/org-admin/structure/departments/${modalConfig.itemId}`, { name: newName });
                }
                // Refresh parent logic
                const res = await api.get('/org-admin/structure/faculties');
                setFaculties(res.data.data);
                const updatedFac = res.data.data.find((f: any) => f.id === selectedFaculty.id);
                if (updatedFac) setDepartments(updatedFac.departments || []);
            }
            handleCloseModal();
        } catch (error) {
            console.error(error);
            alert("Xatolik yuz berdi");
        }
    };

    const handleDelete = async (type: 'faculty' | 'department', id: number) => {
        if (!window.confirm("Haqiqatan ham o'chirmoqchimisiz?")) return;
        try {
            if (type === 'faculty') {
                await api.delete(`/org-admin/structure/faculties/${id}`);
                await fetchFaculties();
            } else {
                await api.delete(`/org-admin/structure/departments/${id}`);
                const res = await api.get('/org-admin/structure/faculties');
                setFaculties(res.data.data);
                const updatedFac = res.data.data.find((f: any) => f.id === selectedFaculty.id);
                if (updatedFac) setDepartments(updatedFac.departments || []);
            }
        } catch (error: any) {
            alert(error.response?.data?.message || "O'chirishda xatolik");
        }
    };

    const handleCloseModal = () => {
        setModalConfig({ open: false, mode: 'add', type: 'faculty' });
        setNewName('');
    };

    const openAddModal = (type: 'faculty' | 'department') => {
        setModalConfig({ open: true, mode: 'add', type });
        setNewName('');
    };

    const openEditModal = (type: 'faculty' | 'department', item: any) => {
        setModalConfig({ open: true, mode: 'edit', type, itemId: item.id });
        setNewName(item.name);
    };

    // FILTERING
    const getFilteredList = (list: any[]) => {
        if (!searchTerm) return list;
        return list.filter(item => item.name.toLowerCase().includes(searchTerm.toLowerCase()));
    };

    if (loading && level === 'faculties' && faculties.length === 0) 
        return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>;

    return (
        <div className="space-y-6 max-w-full mx-auto">
            {/* Header & Breadcrumbs */}
            <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3 bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                    <button 
                        onClick={() => { setLevel('faculties'); setSelectedFaculty(null); setSelectedDepartment(null); }}
                        className={`font-black flex items-center gap-2 ${level === 'faculties' ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-500'}`}
                    >
                        <Network size={20} /> Fakultetlar
                    </button>
                    
                    {selectedFaculty && (
                        <>
                            <ChevronRight size={18} className="text-gray-300" />
                            <button 
                                onClick={() => { setLevel('departments'); setSelectedDepartment(null); }}
                                className={`font-black ${level === 'departments' ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-500'}`}
                            >
                                {selectedFaculty.name}
                            </button>
                        </>
                    )}
                    
                    {selectedDepartment && (
                        <>
                            <ChevronRight size={18} className="text-gray-300" />
                            <span className="font-black text-indigo-600">
                                {selectedDepartment.name}
                            </span>
                        </>
                    )}
                </div>

                <div className="flex justify-between items-center">
                    <div className="relative flex-1 max-w-md">
                        <input 
                            type="text"
                            placeholder="Qidirish..."
                            className="w-full pl-10 pr-4 py-2.5 border rounded-xl outline-none focus:ring-4 focus:ring-indigo-100 bg-white transition-all font-medium text-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <div className="absolute left-3.5 top-3 text-gray-400">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                        </div>
                    </div>

                    {level === 'faculties' && (
                        <button onClick={() => openAddModal('faculty')} className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 hover:bg-indigo-700 font-bold text-sm">
                            <Plus size={18} /> Fakultet qo'shish
                        </button>
                    )}
                    {level === 'departments' && (
                        <button onClick={() => openAddModal('department')} className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 hover:bg-indigo-700 font-bold text-sm">
                            <Plus size={18} /> Kafedra qo'shish
                        </button>
                    )}
                </div>
            </div>

            {/* List Content */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden min-h-[400px]">
                {loading && level === 'groups' ? (
                     <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>
                ) : (
                    <>
                        {/* FACULTIES LEVEL */}
                        {level === 'faculties' && (
                            <div className="divide-y divide-gray-100">
                                {getFilteredList(faculties).map(fac => (
                                    <div key={fac.id} className="flex items-center justify-between p-5 hover:bg-indigo-50/30 transition-colors group cursor-pointer" onClick={() => { setSelectedFaculty(fac); setLevel('departments'); setSearchTerm(''); }}>
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center">
                                                <School size={24} />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-gray-800 text-lg group-hover:text-indigo-700 transition-colors">{fac.name}</h3>
                                                <p className="text-sm font-medium text-gray-400">{fac.departments?.length || 0} ta kafedra</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={(e) => { e.stopPropagation(); openEditModal('faculty', fac); }} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg">
                                                    <Edit size={18} />
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); handleDelete('faculty', fac.id); }} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                            <ChevronRight size={20} className="text-gray-300" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* DEPARTMENTS LEVEL */}
                        {level === 'departments' && (
                            <div className="divide-y divide-gray-100">
                                {getFilteredList(departments).map(dept => (
                                    <div key={dept.id} className="flex items-center justify-between p-5 hover:bg-indigo-50/30 transition-colors group cursor-pointer" onClick={() => { setSelectedDepartment(dept); setLevel('groups'); setSearchTerm(''); }}>
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                                                <div className="w-2 h-2 bg-blue-600 rounded-full" />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-gray-800 text-base group-hover:text-indigo-700 transition-colors">{dept.name}</h3>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={(e) => { e.stopPropagation(); openEditModal('department', dept); }} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg">
                                                    <Edit size={18} />
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); handleDelete('department', dept.id); }} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                            <ChevronRight size={20} className="text-gray-300" />
                                        </div>
                                    </div>
                                ))}
                                {departments.length === 0 && (
                                    <div className="p-12 text-center text-gray-400">Bu fakultetda hali kafedralar qo'shilmagan.</div>
                                )}
                            </div>
                        )}

                        {/* GROUPS LEVEL */}
                        {level === 'groups' && (
                            <div className="divide-y divide-gray-100">
                                {getFilteredList(groups).map((group: any) => (
                                    <div key={group.id} className="flex items-center justify-between p-5 hover:bg-indigo-50/50 transition-colors group cursor-pointer"
                                         onClick={() => navigate(`/dashboard?group=${group.id}`)}>
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center">
                                                <Users size={24} />
                                            </div>
                                            <div>
                                                <h3 className="font-black text-gray-900 text-lg group-hover:text-indigo-700 transition-colors">{group.name}</h3>
                                                <p className="text-xs font-bold text-gray-400">{group.students_count} ta talaba • {group.attendance_percentage}% davomat</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm font-bold text-indigo-600 bg-indigo-50 px-4 py-2 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                            <PieChart size={16} /> Statistika
                                        </div>
                                    </div>
                                ))}
                                {groups.length === 0 && !loading && (
                                    <div className="p-12 text-center text-gray-400">Bu kafedrada tizimga kiritilgan guruhlar yo'q.</div>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Modal */}
            {modalConfig.open && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl">
                        <h2 className="text-2xl font-black mb-6 text-gray-800">
                            {modalConfig.mode === 'add' ? "Yangi qo'shish" : "Tahrirlash"}
                        </h2>
                        <form onSubmit={handleSave} className="space-y-5">
                            <div>
                                <label className="block text-sm font-bold text-gray-500 uppercase tracking-widest mb-2">Nomi</label>
                                <input 
                                    type="text" required autoFocus
                                    className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 outline-none font-medium transition-all"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    placeholder={modalConfig.type === 'faculty' ? "Fakultet nomi" : "Kafedra nomi"}
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={handleCloseModal} className="flex-1 py-3 bg-gray-50 text-gray-500 rounded-2xl font-bold hover:bg-gray-100 transition-colors">
                                    Bekor qilish
                                </button>
                                <button type="submit" className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-black hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-600/30">
                                    Saqlash
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Structure;
