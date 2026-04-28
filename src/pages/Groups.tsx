import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Plus, Edit, Trash2, X, Loader2, MapPin, Hash, Target, Calendar } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet marker icon
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// 1. Interfeysni yangilash
interface Group {
  id: number;
  name: string;
  supervisor: { id: number; name: string };
  location: { latitude: number; longitude: number; radius: number };
  total_days: number;
  faculty_id: number;
  department_id: number;
  students_count?: number;
  attendance_percentage?: number;
  start_date?: string;
  end_date?: string;
  start_time?: string;
  end_time?: string;
}

const LocationPicker = ({ lat, lng, onPick }: { lat: number, lng: number, onPick: (lat: number, lng: number) => void }) => {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });

  return <Marker position={[lat, lng]} />;
};

const Groups = () => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null); // Tahrirlash uchun ID
  const [searchTerm, setSearchTerm] = useState('');
  const [faculties, setFaculties] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: '',
    faculty_id: '',
    department_id: '',
    supervisor_id: '',
    lat: 41.2995,
    lng: 69.2401,
    radius: 100,
    total_days: 30,
    start_date: '',
    end_date: '',
    start_time: '09:00',
    end_time: '18:00'
  });

  const [valErrors, setValErrors] = useState<any>({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const [groupsRes, usersRes, structureRes, meRes] = await Promise.all([
        api.get('/admin/groups'),
        api.get('/admin/users?role=supervisor').catch(() => ({ data: { data: [] } })),
        api.get('/admin/structure/faculties'),
        api.get('/auth/me')
      ]);

      const responseData = groupsRes.data?.data;
      const gData = Array.isArray(responseData) 
        ? responseData 
        : (responseData?.data || responseData?.groups || []);
      setGroups(gData);

      const sData = usersRes.data?.data?.data || usersRes.data?.data || [];
      setSupervisors(Array.isArray(sData) ? sData : []);

      setFaculties(structureRes.data?.data || []);
      setCurrentUser(meRes.data?.data);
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
      faculty_id: group.faculty_id?.toString() || '',
      department_id: group.department_id?.toString() || '',
      supervisor_id: group.supervisor?.id.toString() || '',
      lat: group.location?.latitude || 41.2995,
      lng: group.location?.longitude || 69.2401,
      radius: group.location?.radius || 100,
      total_days: group.total_days || 30,
      start_date: group.start_date || '',
      end_date: group.end_date || '',
      start_time: group.start_time || '09:00',
      end_time: group.end_time || '18:00'
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedId(null);
    setFormData({ 
      name: '', faculty_id: '', department_id: '', supervisor_id: '', 
      lat: 41.2995, lng: 69.2401, radius: 100, total_days: 30,
      start_date: '', end_date: '', start_time: '09:00', end_time: '18:00'
    });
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

  const filteredGroups = groups.filter(group => {
    return group.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Guruhlar</h1>
        <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2">
          <Plus size={20} /> <span>Yangi guruh</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <input 
            type="text"
            placeholder="Guruh nomi bo'yicha qidirish..."
            className="w-full pl-10 pr-4 py-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <div className="absolute left-3 top-3.5 text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow border overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase">Guruh nomi</th>
              <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase text-center">Joylashuv</th>
              <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase text-center">Muddati</th>
              <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase text-center">Davomiyligi</th>
              <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase text-center">Talabalar / Davomat</th>
              <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase text-right">Amallar</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="py-20 text-center"><Loader2 className="animate-spin inline text-blue-600" /></td></tr>
            ) : filteredGroups.length > 0 ? (
              filteredGroups.map((group) => (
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
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-center justify-center text-xs text-gray-600">
                      <div className="flex items-center gap-1">
                        <Calendar size={12} className="text-blue-500" />
                        <span>{group.start_date || 'Noma\'lum'}</span>
                      </div>
                      <div className="w-px h-2 bg-gray-300 my-0.5"></div>
                      <div className="flex items-center gap-1">
                        <Calendar size={12} className="text-red-400" />
                        <span>{group.end_date || 'Noma\'lum'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-center">
                      <span className="text-sm font-bold text-indigo-600 bg-indigo-50 py-1 px-3 rounded-lg border border-indigo-100 shadow-sm">
                        {group.total_days} kun
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-center justify-center">
                       <span className="text-sm font-extrabold text-gray-800">{group.students_count ?? 0} ta</span>
                       <span className={`text-xs font-bold mt-1 ${
                          (group.attendance_percentage ?? 0) >= 80 ? 'text-green-500' :
                          (group.attendance_percentage ?? 0) >= 50 ? 'text-orange-500' :
                          'text-red-500'
                       }`}>{group.attendance_percentage ?? 0}%</span>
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
                <td colSpan={5} className="py-20 text-center">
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
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-md">
          <div className="bg-white p-8 rounded-[3rem] w-full max-w-lg shadow-2xl relative animate-in zoom-in-95 duration-300">
            <button onClick={closeModal} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
               <X size={20} />
            </button>
            <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                <MapPin size={24} />
              </div>
              {selectedId ? 'Guruhni tahrirlash' : 'Yangi guruh qo\'shish'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Guruh nomi</label>
                  <input 
                    required
                    className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.name ? 'border-red-500' : 'border-gray-200'}`}
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    placeholder="Masalan: Web Design 2026"
                  />
                  {valErrors.name && <p className="text-red-500 text-xs mt-1 font-bold">{valErrors.name[0]}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Fakultet</label>
                    <select 
                      required
                      className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.faculty_id ? 'border-red-500' : 'border-gray-200'}`}
                      value={formData.faculty_id}
                      onChange={e => setFormData({...formData, faculty_id: e.target.value, department_id: ''})}
                    >
                      <option value="">Tanlang...</option>
                      {faculties.map(f => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                    {valErrors.faculty_id && <p className="text-red-500 text-xs mt-1 font-bold">{valErrors.faculty_id[0]}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Kafedra</label>
                    <select 
                      required
                      className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.department_id ? 'border-red-500' : 'border-gray-200'}`}
                      value={formData.department_id}
                      onChange={e => setFormData({...formData, department_id: e.target.value})}
                      disabled={!formData.faculty_id}
                    >
                      <option value="">Tanlang...</option>
                      {faculties.find(f => f.id.toString() === formData.faculty_id)?.departments.map((d: any) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                    {valErrors.department_id && <p className="text-red-500 text-xs mt-1 font-bold">{valErrors.department_id[0]}</p>}
                  </div>
                </div>

                {currentUser?.role === 'admin' && (
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Mas'ul (Supervisor)</label>
                    <select 
                      required
                      className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.supervisor_id ? 'border-red-500' : 'border-gray-200'}`}
                      value={formData.supervisor_id}
                      onChange={e => setFormData({...formData, supervisor_id: e.target.value})}
                    >
                      <option value="">Tanlang...</option>
                      {Array.isArray(supervisors) && supervisors.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                    {valErrors.supervisor_id && <p className="text-red-500 text-xs mt-1 font-bold">{valErrors.supervisor_id[0]}</p>}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1 flex items-center gap-1.5">
                    <Hash size={12} /> Kenglik (Lat)
                  </label>
                  <input 
                    type="number"
                    step="any"
                    required
                    className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.lat ? 'border-red-500' : 'border-gray-200'}`}
                    value={formData.lat}
                    onChange={e => setFormData({...formData, lat: parseFloat(e.target.value)})}
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1 flex items-center gap-1.5">
                    <Hash size={12} /> Uzunlik (Lng)
                  </label>
                  <input 
                    type="number"
                    step="any"
                    required
                    className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.lng ? 'border-red-500' : 'border-gray-200'}`}
                    value={formData.lng}
                    onChange={e => setFormData({...formData, lng: parseFloat(e.target.value)})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1 flex items-center gap-1.5">
                    <Target size={12} /> Radius (metrda)
                  </label>
                  <input 
                    type="number"
                    required
                    className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.radius ? 'border-red-500' : 'border-gray-200'}`}
                    value={formData.radius}
                    onChange={e => setFormData({...formData, radius: parseInt(e.target.value)})}
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1 flex items-center gap-1.5">
                    <Target size={12} /> Amaliyot (kun)
                  </label>
                  <input 
                    type="number"
                    required
                    className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.total_days ? 'border-red-500' : 'border-gray-200'}`}
                    value={formData.total_days}
                    onChange={e => setFormData({...formData, total_days: parseInt(e.target.value)})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1 flex items-center gap-1.5">
                    <Calendar size={12} /> Boshlanish sanasi
                  </label>
                  <input 
                    type="date"
                    required
                    className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.start_date ? 'border-red-500' : 'border-gray-200'}`}
                    value={formData.start_date}
                    onChange={e => setFormData({...formData, start_date: e.target.value})}
                  />
                  {valErrors.start_date && <p className="text-red-500 text-xs mt-1 font-bold">{valErrors.start_date[0]}</p>}
                </div>
                <div>
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1 flex items-center gap-1.5">
                    <Calendar size={12} /> Tugash sanasi
                  </label>
                  <input 
                    type="date"
                    required
                    className={`w-full p-3 bg-gray-50 border rounded-2xl focus:ring-4 focus:ring-blue-100 outline-none transition-all ${valErrors.end_date ? 'border-red-500' : 'border-gray-200'}`}
                    value={formData.end_date}
                    onChange={e => setFormData({...formData, end_date: e.target.value})}
                  />
                  {valErrors.end_date && <p className="text-red-500 text-xs mt-1 font-bold">{valErrors.end_date[0]}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Xaritadan tanlang</label>
                <div className="h-[250px] rounded-3xl overflow-hidden border-4 border-gray-50 shadow-inner z-10">
                  <MapContainer 
                    center={[formData.lat, formData.lng]} 
                    zoom={13} 
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution='&copy; OpenStreetMap'
                    />
                    <LocationPicker 
                      lat={formData.lat} 
                      lng={formData.lng} 
                      onPick={(lat, lng) => setFormData(prev => ({ ...prev, lat, lng }))} 
                    />
                  </MapContainer>
                </div>
                <p className="text-[10px] text-gray-400 text-center uppercase font-bold tracking-tighter italic">Xaritani bosing va marker o'zgaradi</p>
              </div>

              <div className="flex space-x-2 pt-4">
                <button type="button" onClick={closeModal} className="flex-1 py-4 bg-gray-100 rounded-3xl font-black text-gray-600 hover:bg-gray-200 transition-colors">Bekor qilish</button>
                <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-3xl font-black shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95">
                  {isSubmitting ? <Loader2 className="animate-spin mx-auto" size={24} /> : (selectedId ? 'Yangilash' : 'Saqlash')}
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