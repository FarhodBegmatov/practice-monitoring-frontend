import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Plus, Edit, Trash2, X, Loader2, MapPin } from 'lucide-react';

// 1. Interfeysni yangilash
interface Group {
  id: number;
  name: string;
  supervisor: { id: number; name: string };
  location: { latitude: number; longitude: number; radius: number };
}

const Groups = () => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null); // Tahrirlash uchun ID

  const [formData, setFormData] = useState({
    name: '',
    supervisor_id: '',
    lat: 41.2995,
    lng: 69.2401,
    radius: 100
  });

  const [valErrors, setValErrors] = useState<any>({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const groupsRes = await api.get('/admin/groups');
      const gData = groupsRes.data?.data?.groups || groupsRes.data?.data || [];
      setGroups(Array.isArray(gData) ? gData : []);

      const usersRes = await api.get('/admin/users?role=supervisor');
      const sData = usersRes.data?.data?.users || [];
      setSupervisors(sData);
    } catch (error) {
      console.error("Yuklashda xatolik:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // 2. Tahrirlash tugmasi bosilganda formani to'ldirish
  const handleEdit = (group: Group) => {
    setSelectedId(group.id);
    setFormData({
      name: group.name,
      supervisor_id: group.supervisor?.id.toString() || '',
      lat: group.location?.latitude || 41.2995,
      lng: group.location?.longitude || 69.2401,
      radius: group.location?.radius || 100
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedId(null);
    setFormData({ name: '', supervisor_id: '', lat: 41.2995, lng: 69.2401, radius: 100 });
    setValErrors({});
  };

  // 3. Saqlash yoki Yangilash (POST yoki PUT)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValErrors({});
    setIsSubmitting(true);

    try {
      if (selectedId) {
        // Tahrirlash (PUT)
        await api.put(`/admin/groups/${selectedId}`, formData);
      } else {
        // Yangi yaratish (POST)
        await api.post('/admin/groups', formData);
      }
      closeModal();
      fetchData();
    } catch (error: any) {
      if (error.response?.status === 422) {
        setValErrors(error.response.data.errors);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4. O'chirish funksiyasi
  const handleDelete = async (id: number) => {
    if (!window.confirm("Haqiqatdan ham bu guruhni o'chirib tashlamoqchimisiz? Bu amal qaytarilmaydi.")) return;

    try {
      await api.delete(`/admin/groups/${id}`);
      fetchData(); // Ro'yxatni yangilash
    } catch (error) {
      console.error("O'chirishda xatolik:", error);
      alert("O'chirishda xatolik yuz berdi");
    }
  };  

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Guruhlar</h1>
        <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2">
          <Plus size={20} /> <span>Yangi guruh</span>
        </button>
      </div>

      <div className="bg-white rounded-xl shadow border overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase">Guruh nomi</th>
              <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase text-center">Joylashuv</th>
              <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase text-right">Amallar</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={3} className="py-20 text-center"><Loader2 className="animate-spin inline text-blue-600" /></td></tr>
            ) : groups.length > 0 ? (
              groups.map((group) => (
                <tr key={group.id} className="border-b hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-800">{group.name}</div>
                    <div className="text-xs text-gray-400">Mas'ul: {group.supervisor?.name}</div>
                  </td>
                  {/* Joylashuv ustunini chiroyliroq qilish */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-center justify-center text-sm text-gray-600">
                      <span className="flex items-center">
                        <MapPin size={14} className="mr-1 text-red-400" />
                        {group.location?.latitude?.toFixed(4)}, {group.location?.longitude?.toFixed(4)}
                      </span>
                      <span className="text-xs text-blue-500 font-medium">Radius: {group.location?.radius}m</span>
                    </div>
                  </td>
                    <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={() => handleEdit(group)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                      <Edit size={18} />
                    </button>
                    <button onClick={() => handleDelete(group.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 size={18} />
                    </button>
                    </td>
                </tr>
              ))
            ) : (
              // "Ma'lumot mavjud emas" holati
              <tr>
                <td colSpan={3} className="py-20 text-center">
                  <div className="flex flex-col items-center text-gray-400">
                    <div className="bg-gray-50 p-4 rounded-full mb-4"><MapPin size={40} /></div>
                    <p className="text-lg font-medium">Ma'lumot mavjud emas</p>
                    <p className="text-sm">Hozircha hech qanday guruh yaratilmagan.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal o'zgarishsiz qoladi, faqat sarlavha selectedId ga qarab o'zgaradi */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl relative">
            <button onClick={closeModal} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
               <X size={20} />
            </button>
            <h2 className="text-xl font-bold mb-4">{selectedId ? 'Guruhni tahrirlash' : 'Yangi guruh qo\'shish'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Guruh nomi</label>
                <input 
                  required
                  className={`w-full p-2 border rounded mt-1 ${valErrors.name ? 'border-red-500' : 'border-gray-300'}`}
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                />
                {valErrors.name && <p className="text-red-500 text-xs mt-1">{valErrors.name[0]}</p>}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Mas'ul (Supervisor)</label>
                <select 
                  required
                  className={`w-full p-2 border rounded mt-1 ${valErrors.supervisor_id ? 'border-red-500' : 'border-gray-300'}`}
                  value={formData.supervisor_id}
                  onChange={e => setFormData({...formData, supervisor_id: e.target.value})}
                >
                  <option value="">Tanlang...</option>
                  {Array.isArray(supervisors) && supervisors.map(s => (
                    <option key={s.id} value={s.id}>{s.name} (ID: {s.id})</option>
                  ))}
                </select>
                {valErrors.supervisor_id && <p className="text-red-500 text-xs mt-1">{valErrors.supervisor_id[0]}</p>}
              </div>
              <div className="flex space-x-2 pt-2">
                <button type="button" onClick={closeModal} className="flex-1 py-2 bg-gray-100 rounded-lg font-medium">Bekor qilish</button>
                <button type="submit" className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium shadow-lg shadow-blue-200">
                  {isSubmitting ? <Loader2 className="animate-spin mx-auto" size={20} /> : (selectedId ? 'Yangilash' : 'Saqlash')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Groups;