import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { Network, Plus, ChevronRight, School, Home, Loader2 } from 'lucide-react';

const Structure = () => {
    const [faculties, setFaculties] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showFacultyModal, setShowFacultyModal] = useState(false);
    const [showDeptModal, setShowDeptModal] = useState<{show: boolean, facultyId: number | null}>({show: false, facultyId: null});
    const [newName, setNewName] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchStructure();
    }, []);

    const fetchStructure = async () => {
        try {
            const res = await api.get('/org-admin/structure/faculties');
            setFaculties(res.data.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddFaculty = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/org-admin/structure/faculties', { name: newName });
            setNewName('');
            setShowFacultyModal(false);
            fetchStructure();
        } catch (error) {
            console.error(error);
        }
    };

    const handleAddDept = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!showDeptModal.facultyId) return;
        try {
            await api.post(`/org-admin/structure/faculties/${showDeptModal.facultyId}/departments`, { name: newName });
            setNewName('');
            setShowDeptModal({ show: false, facultyId: null });
            fetchStructure();
        } catch (error) {
            console.error(error);
        }
    };

    const filteredFaculties = faculties.filter(faculty => {
        const facultyMatches = faculty.name.toLowerCase().includes(searchTerm.toLowerCase());
        const departmentMatches = faculty.departments?.some((dept: any) => 
            dept.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
        return facultyMatches || departmentMatches;
    });

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <Network className="text-indigo-600" />
                    Tashkiliy Tuzilma
                </h1>
                <button 
                    onClick={() => setShowFacultyModal(true)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-all font-bold"
                >
                    <Plus size={20} />
                    Fakultet qo'shish
                </button>
            </div>

            <div className="relative mb-6">
                <input 
                    type="text"
                    placeholder="Fakultet yoki kafedra nomi bo'yicha qidirish..."
                    className="w-full pl-10 pr-4 py-3 border rounded-2xl outline-none focus:ring-4 focus:ring-indigo-100 bg-white transition-all font-medium"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                <div className="absolute left-3.5 top-3.5 text-gray-400">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {filteredFaculties.map((faculty) => (
                    <div key={faculty.id} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100 flex flex-col">
                        <div className="p-6 bg-indigo-50/50 flex justify-between items-center border-b border-indigo-100/50">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-indigo-600 text-white rounded-xl">
                                    <School size={20} />
                                </div>
                                <h3 className="font-black text-gray-800 tracking-tight">{faculty.name}</h3>
                            </div>
                            <button 
                                onClick={() => setShowDeptModal({ show: true, facultyId: faculty.id })}
                                className="text-indigo-600 text-xs font-bold uppercase tracking-widest bg-white px-3 py-1.5 rounded-lg shadow-sm hover:shadow-md transition-all border border-indigo-100"
                            >
                                + Kafedra
                            </button>
                        </div>
                        
                        <div className="p-4 space-y-2 flex-1">
                            {faculty.departments?.length > 0 ? (
                                faculty.departments.map((dept: any) => (
                                    <div key={dept.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors group">
                                        <div className="flex items-center gap-3">
                                            <div className="w-1.5 h-1.5 bg-indigo-300 rounded-full group-hover:scale-150 transition-transform"></div>
                                            <span className="text-gray-600 font-medium">{dept.name}</span>
                                        </div>
                                        <ChevronRight size={16} className="text-gray-300 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8 text-gray-400 italic text-sm">
                                    Kafedralar mavjud emas
                                </div>
                            )}
                        </div>
                    </div>
                ))}

                {filteredFaculties.length === 0 && (
                    <div className="col-span-full bg-white rounded-3xl p-12 text-center border-2 border-dashed border-gray-200">
                        <Home size={48} className="mx-auto text-gray-200 mb-4" />
                        <p className="text-gray-500 font-medium">Hech qanday ma'lumot topilmadi</p>
                    </div>
                )}
            </div>

            {(showFacultyModal || showDeptModal.show) && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl">
                        <h2 className="text-xl font-bold mb-6">
                            {showFacultyModal ? "Fakultet qo'shish" : "Kafedra qo'shish"}
                        </h2>
                        <form onSubmit={showFacultyModal ? handleAddFaculty : handleAddDept} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nomi</label>
                                <input 
                                    type="text" required autoFocus
                                    className="w-full border rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button 
                                    type="button" 
                                    onClick={() => { setShowFacultyModal(false); setShowDeptModal({show: false, facultyId: null}); setNewName(''); }} 
                                    className="flex-1 py-2 text-gray-500 font-bold"
                                >
                                    Bekor qilish
                                </button>
                                <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">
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
