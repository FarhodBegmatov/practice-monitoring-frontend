import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Plus, Edit, Trash2, X, Loader2, User, Phone, GraduationCap, Eye, EyeOff, Camera, BarChart2 } from 'lucide-react';
import FaceCaptureModal from '../components/FaceCaptureModal';
import StudentStatsModal from '../components/StudentStatsModal';

interface Student {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: string;
  group?: { id: number; name: string };
}

interface Group {
  id: number;
  name: string;
}

const Students = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '', // Yangi talaba uchun parol shart
    group_id: '',
    role: 'student', // Avtomatik student roli yuboriladi
    face_descriptor: ''
  });

  const [valErrors, setValErrors] = useState<any>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGroup, setFilterGroup] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
  const [selectedStudentForStats, setSelectedStudentForStats] = useState<Student | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const [studentRes, groupRes] = await Promise.all([
        api.get('/admin/users?role=student'),
        api.get('/admin/groups'),
      ]);

      const sData = studentRes.data?.data?.users || studentRes.data?.data?.data || studentRes.data?.data || [];
      setStudents(Array.isArray(sData) ? sData : []);

      const responseData = groupRes.data?.data;
      const gData = Array.isArray(responseData) 
        ? responseData 
        : (responseData?.data || responseData?.groups || []);
      setGroups(gData);
    } catch (error) {
      console.error("Ma'lumot yuklashda xato:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedId(null);
    setFormData({ name: '', email: '', phone: '', password: '', group_id: '', role: 'student', face_descriptor: '' });
    setValErrors({});
    setShowPassword(false);
  };

  const handleAdd = () => {
    setSelectedId(null);
    setFormData({ 
      name: '', email: '', phone: '', password: '', 
      group_id: '', role: 'student', face_descriptor: '' 
    });
    setValErrors({});
    setIsModalOpen(true);
  };

  const handleEdit = (student: Student) => {
    setSelectedId(student.id);
    setFormData({
      name: student.name,
      email: student.email,
      phone: student.phone || '',
      password: '',
      group_id: student.group?.id.toString() || '',
      role: 'student',
      face_descriptor: '' // Tahrirlashda yangi yuz skanerlash majburiy emas
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValErrors({});
    setIsSubmitting(true);

    try {
      if (selectedId) {
        await api.put(`/admin/users/${selectedId}`, formData);
      } else {
        await api.post('/admin/users', formData);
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

  const deleteStudent = async (id: number) => {
    if (!window.confirm("Talabani o'chirib tashlamoqchimisiz?")) return;
    try {
      await api.delete(`/admin/users/${id}`);
      fetchData();
    } catch (error) {
      alert("O'chirishda xatolik yuz berdi.");
    }
  };

  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         s.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGroup = filterGroup === '' || s.group?.id.toString() === filterGroup;
    return matchesSearch && matchesGroup;
  });

  return (
    <div className="p-6 max-w-full mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-xl text-blue-600">
              <GraduationCap size={32} />
            </div>
            Talabalar
          </h1>
          <p className="text-gray-500 mt-1">Barcha talabalar ro'yxati va ularni boshqarish</p>
        </div>
        <button 
          onClick={handleAdd} 
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-blue-200 active:scale-95 font-semibold"
        >
          <Plus size={20} /> <span>Yangi talaba</span>
        </button>
      </div>

      {/* Qidiruv va Filtrlar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="md:col-span-2 relative">
          <input 
            type="text"
            placeholder="Ism yoki email bo'yicha qidirish..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <div className="absolute left-3 top-3.5 text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>
        </div>
        <div>
          <select 
            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none cursor-pointer"
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
          >
            <option value="">Barcha guruhlar</option>
            {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
      </div>

      {/* Jadval qismi */}
      <div className="bg-white rounded-xl shadow border overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b text-gray-500 uppercase text-xs font-bold">
            <tr>
              <th className="px-6 py-4">F.I.SH va Guruh</th>
              <th className="px-6 py-4">Kontakt</th>
              <th className="px-6 py-4 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={3} className="py-20 text-center"><Loader2 className="animate-spin inline text-blue-600" /></td></tr>
            ) : filteredStudents.length > 0 ? (
              filteredStudents.map((student) => (
                <tr 
                  key={student.id} 
                  className="hover:bg-blue-50/50 transition-colors group cursor-pointer"
                  onClick={() => setSelectedStudentForStats(student)}
                >
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">{student.name}</div>
                    <div className="text-xs text-blue-600 font-medium">
                      {student.group?.name || 'Guruh biriktirilmagan'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center text-sm text-gray-600 mb-1">
                      <User size={14} className="mr-2 text-gray-400" /> {student.email}
                    </div>
                    {student.phone && (
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone size={14} className="mr-2 text-gray-400" /> {student.phone}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setSelectedStudentForStats(student); }} 
                      className="p-2 text-indigo-500 hover:bg-indigo-50 rounded-lg group-hover:opacity-100 opacity-60 transition-all mr-2"
                      title="Statistika"
                    >
                      <BarChart2 size={18} />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleEdit(student); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                      <Edit size={18} />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); deleteStudent(student.id); }} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={3} className="py-20 text-center text-gray-400">Hali talabalar qo'shilmagan.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal - Yangi talaba / Tahrirlash */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">{selectedId ? 'Talabani tahrirlash' : 'Yangi talaba qo\'shish'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
              {/* Ismi */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">F.I.SH <span className="text-red-500">*</span></label>
                <input 
                  type="text" required
                  className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${valErrors.name ? 'border-red-500' : 'border-gray-300'}`}
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
                {valErrors.name && <p className="text-red-500 text-xs mt-1">{valErrors.name[0]}</p>}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email (Login uchun) <span className="text-red-500">*</span></label>
                <input 
                  type="email" required
                  className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 ${valErrors.email ? 'border-red-500' : 'border-gray-300'}`}
                  value={formData.email}
                  autoComplete="none"
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
                {valErrors.email && <p className="text-red-500 text-xs mt-1">{valErrors.email[0]}</p>}
              </div>

              {/* Telefon */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Telefon raqami <span className="text-red-500">*</span></label>
                <input 
                  type="tel" required
                  placeholder="+998901234567"
                  className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 ${valErrors.phone ? 'border-red-500' : 'border-gray-300'}`}
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
                {valErrors.phone && <p className="text-red-500 text-xs mt-1">{valErrors.phone[0]}</p>}
              </div>

              {/* Guruh Tanlash */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Guruhni tanlang <span className="text-red-500">*</span></label>
                <select 
                  required
                  className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 ${valErrors.group_id ? 'border-red-500' : 'border-gray-300'}`}
                  value={formData.group_id}
                  onChange={(e) => setFormData({...formData, group_id: e.target.value})}
                >
                  <option value="">Guruhni tanlang...</option>
                  {groups.map(g => <option key={g.id} value={g.id.toString()}>{g.name}</option>)}
                </select>
                {valErrors.group_id && <p className="text-red-500 text-xs mt-1">{valErrors.group_id[0]}</p>}
              </div>

              {/* Parol (Faqat yangi talaba uchun majburiy) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Parol {selectedId ? '(O\'zgartirish shart emas)' : <span className="text-red-500">*</span>}
                </label>
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"}
                    required={!selectedId}
                    className={`w-full p-2 pr-10 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 ${valErrors.password ? 'border-red-500' : 'border-gray-300'}`}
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
                {valErrors.password && <p className="text-red-500 text-xs mt-1">{valErrors.password[0]}</p>}
              </div>

              {/* Yuz ro'yxatga olish */}
              <div className="pt-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Yuz ma'lumotlari (Biometriya)</label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsFaceModalOpen(true)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${formData.face_descriptor ? 'bg-green-50 border-green-200 text-green-700' : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'}`}
                  >
                    <Camera size={18} />
                    {formData.face_descriptor ? 'Yangi yuz skanerlash' : 'Yuzni skanerlash'}
                  </button>
                  {formData.face_descriptor && (
                    <div className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      Skanerlandi
                    </div>
                  )}
                </div>
                {valErrors.face_descriptor && <p className="text-red-500 text-xs mt-1">{valErrors.face_descriptor[0]}</p>}
              </div>

              <div className="flex space-x-2 pt-4">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200"
                >
                  Bekor qilish
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 shadow-lg shadow-blue-200 flex justify-center items-center"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : (selectedId ? 'Yangilash' : 'Saqlash')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isFaceModalOpen && (
        <FaceCaptureModal 
          onClose={() => setIsFaceModalOpen(false)}
          onCapture={(descriptor) => setFormData({ ...formData, face_descriptor: descriptor })}
        />
      )}

      {/* Statistika Modal (Drawer) */}
      {selectedStudentForStats && (
        <StudentStatsModal 
          student={selectedStudentForStats} 
          onClose={() => setSelectedStudentForStats(null)} 
        />
      )}
    </div>
  );
};

export default Students;