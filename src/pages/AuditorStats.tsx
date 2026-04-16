import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { BarChart3, Users, School, Network, GraduationCap, Loader2 } from 'lucide-react';

const AuditorStats = () => {
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const res = await api.get('/auditor/dashboard');
            setStats(res.data.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>;

    const cards = [
        { title: 'Fakultetlar', value: stats?.overview.faculties_count, icon: <School />, color: 'bg-blue-500' },
        { title: 'Kafedralar', value: stats?.overview.departments_count, icon: <Network />, color: 'bg-indigo-500' },
        { title: 'Guruhlar', value: stats?.overview.groups_count, icon: <Users />, color: 'bg-purple-500' },
        { title: 'Talabalar', value: stats?.overview.students_count, icon: <GraduationCap />, color: 'bg-emerald-500' },
    ];

    return (
        <div className="space-y-8">
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <BarChart3 className="text-indigo-600" />
                Umumiy Statistika
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {cards.map((card, i) => (
                    <div key={i} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-5">
                        <div className={`${card.color} p-4 rounded-2xl text-white`}>
                            {React.cloneElement(card.icon as React.ReactElement, { size: 28 })}
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">{card.title}</p>
                            <p className="text-2xl font-black text-gray-900">{card.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
                <h2 className="text-xl font-bold mb-6">Fakultetlar kesimida</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b">
                                <th className="pb-4 font-bold text-gray-400 uppercase text-[10px] tracking-widest">Fakultet Nomi</th>
                                <th className="pb-4 font-bold text-gray-400 uppercase text-[10px] tracking-widest">Kafedralar</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {stats?.faculties.map((f: any) => (
                                <tr key={f.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="py-4 font-bold text-gray-800">{f.name}</td>
                                    <td className="py-4 text-gray-600 font-medium">{f.departments_count} ta</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AuditorStats;
