import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { Building2, Plus, Trash2, MapPin, Users, Loader2, Eye, EyeOff, Edit } from 'lucide-react';

const Organizations = () => {
    const [orgs, setOrgs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [newOrg, setNewOrg] = useState({ 
        name: '', 
        address: '', 
        admin_name: '', 
        admin_email: '', 
        admin_password: '' 
    });
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        fetchOrgs();
    }, []);

    const fetchOrgs = async () => {
        try {
            const res = await api.get('/super-admin/organizations');
            setOrgs(res.data.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (org: any) => {
        setSelectedId(org.id);
        setNewOrg({
            name: org.name,
            address: org.address,
            admin_name: '', // Bular yangilashda shart emas
            admin_email: '',
            admin_password: ''
        });
        setShowModal(true);
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (selectedId) {
                await api.put(`/super-admin/organizations/${selectedId}`, {
                    name: newOrg.name,
                    address: newOrg.address
                });
            } else {
                await api.post('/super-admin/organizations', newOrg);
            }
            setShowModal(false);
            setSelectedId(null);
            setShowPassword(false);
            setNewOrg({ name: '', address: '', admin_name: '', admin_email: '', admin_password: '' });
            fetchOrgs();
        } catch (error) {
            console.error(error);
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm("Haqiqatdan ham ushbu muassasani o'chirib tashlamoqchimisiz? Barcha foydalanuvchilar va ma'lumotlar ham o'chib ketadi!")) return;
        try {
            await api.delete(`/super-admin/organizations/${id}`);
            fetchOrgs();
        } catch (error) {
            console.error(error);
            alert("O'chirishda xatolik yuz berdi.");
        }
    };

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <Building2 className="text-indigo-600" />
                    Oliy Ta'lim Muassasalari
                </h1>
                <button 
                    onClick={() => setShowModal(true)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-all font-bold"
                >
                    <Plus size={20} />
                    Yangi qo'shish
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {orgs.map((org) => (
                    <div key={org.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all">
                        <div className="flex justify-between items-start mb-4">
                            <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600">
                                <Building2 size={24} />
                            </div>
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => handleEdit(org)}
                                    className="text-blue-400 hover:text-blue-600 p-2 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                    <Edit size={18} />
                                </button>
                                <button 
                                    onClick={() => handleDelete(org.id)}
                                    className="text-red-400 hover:text-red-600 p-2 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                        <h3 className="text-lg font-bold text-gray-800 mb-2">{org.name}</h3>
                        <div className="space-y-2 text-sm text-gray-500">
                            <div className="flex items-center gap-2">
                                <MapPin size={14} />
                                {org.address}
                            </div>
                            <div className="flex items-center gap-2">
                                <Users size={14} />
                                {org.users_count} xodimlar • {org.groups_count} guruhlar
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
                        <h2 className="text-xl font-bold mb-6">
                            {selectedId ? 'Muassasa ma\'lumotlarini o\'zgartirish' : 'Yangi muassasa qo\'shish'}
                        </h2>
                        <form onSubmit={handleCreate} className="space-y-4" autoComplete="off">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nomi</label>
                                <input 
                                    type="text" required
                                    className="w-full border rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                                    value={newOrg.name}
                                    onChange={(e) => setNewOrg({...newOrg, name: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Manzili</label>
                                <input 
                                    type="text" required
                                    className="w-full border rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                                    value={newOrg.address}
                                    onChange={(e) => setNewOrg({...newOrg, address: e.target.value})}
                                />
                            </div>
                            {!selectedId && (
                                <div className="pt-4 border-t">
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Admin ma'lumotlari</p>
                                    <div className="space-y-3">
                                        <input 
                                            type="text" placeholder="Admin ismi" required
                                            className="w-full border rounded-xl px-4 py-2"
                                            value={newOrg.admin_name}
                                            onChange={(e) => setNewOrg({...newOrg, admin_name: e.target.value})}
                                        />
                                        <input 
                                            type="email" placeholder="Email" required
                                            className="w-full border rounded-xl px-4 py-2"
                                            value={newOrg.admin_email}
                                            autoComplete="none"
                                            onChange={(e) => setNewOrg({...newOrg, admin_email: e.target.value})}
                                        />
                                        <div className="relative">
                                            <input 
                                                type={showPassword ? "text" : "password"}
                                                placeholder="Parol" required
                                                className="w-full border rounded-xl px-4 py-2 pr-10"
                                                value={newOrg.admin_password}
                                                autoComplete="new-password"
                                                onChange={(e) => setNewOrg({...newOrg, admin_password: e.target.value})}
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
                                </div>
                            )}
                            <div className="flex gap-3 pt-6">
                                <button type="button" onClick={() => { setShowModal(false); setSelectedId(null); setShowPassword(false); setNewOrg({ name: '', address: '', admin_name: '', admin_email: '', admin_password: '' }); }} className="flex-1 py-2 text-gray-500 font-bold">Bekor qilish</button>
                                <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">
                                    {selectedId ? 'Yangilash' : 'Saqlash'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Organizations;
