import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { 
  User, 
  Mail, 
  Lock, 
  Shield, 
  Save, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  Camera,
  GraduationCap,
  Building,
  TrendingUp,
  Award,
  Calendar,
  Eye,
  EyeOff
} from 'lucide-react';

interface UserData {
  id: number;
  name: string;
  email: string;
  role: string;
  avatar: string | null;
  avatar_url: string | null;
  organization?: { name: string };
  group?: { name: string };
}

interface Stats {
  total_days: number;
  present_days: number;
  attendance_percentage: number;
  total_tasks: number;
}

const Profile = () => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserData | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  
  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const meRes = await api.get('/auth/me');
      const userData = meRes.data.data;
      setUser(userData);
      setName(userData.name);
      setEmail(userData.email);

      if (userData.role.toLowerCase() === 'student') {
        const statsRes = await api.get('/profile/statistics');
        setStats(statsRes.data.data);
      }
    } catch (err) {
      console.error("Ma'lumotlarni yuklashda xato:", err);
    } finally {
      setLoading(false);
    }
  };

  const getFullUrl = (path: string | null) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `http://localhost:8000${cleanPath}`;
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setUploadingImage(true);
    setStatus({ type: null, message: '' });

    try {
      await api.post('/profile/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setStatus({ type: 'success', message: "Profil rasmi muvaffaqiyatli yangilandi!" });
      fetchData();
    } catch (err: any) {
      setStatus({ type: 'error', message: err.response?.data?.message || "Rasm yuklashda xatolik yuz berdi" });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingProfile(true);
    setStatus({ type: null, message: '' });
    try {
      await api.put('/profile', { name, email });
      setStatus({ type: 'success', message: "Profil ma'lumotlari yangilandi!" });
      // Update local storage or context if needed, but here just refresh
      fetchData();
    } catch (err: any) {
      setStatus({ type: 'error', message: err.response?.data?.message || "Xatolik yuz berdi" });
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: "Yangi parollar mos kelmadi!" });
      return;
    }
    setUpdatingPassword(true);
    setStatus({ type: null, message: '' });
    try {
      await api.put('/profile/password', {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword
      });
      setStatus({ type: 'success', message: "Parol muvaffaqiyatli o'zgartirildi!" });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setStatus({ type: 'error', message: err.response?.data?.message || "Xatolik yuz berdi" });
    } finally {
      setUpdatingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh]">
        <Loader2 size={48} className="animate-spin text-indigo-600 mb-4" />
        <p className="text-gray-500 font-medium tracking-wide">Profil yuklanmoqda...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      {/* Header Profile Card */}
      <div className="relative h-64 bg-linear-to-r from-indigo-600 to-purple-600 rounded-[2.5rem] shadow-2xl overflow-hidden group">
        <div className="absolute inset-0 bg-white/5 backdrop-blur-3xl"></div>
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-white/10 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-1000"></div>
        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-indigo-900/20 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-1000"></div>
        
        <div className="absolute inset-0 flex flex-col md:flex-row items-center px-12 gap-8">
           <div className="relative">
              <div className="w-32 h-32 md:w-40 md:h-40 bg-white rounded-4xl shadow-2xl flex items-center justify-center text-indigo-600 text-5xl md:text-6xl font-black border-4 border-white/20 ring-4 ring-indigo-500/30 overflow-hidden">
                {user?.avatar_url ? (
                  <img src={getFullUrl(user.avatar_url)} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  user?.name.charAt(0)
                )}
                {uploadingImage && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white">
                    <Loader2 size={32} className="animate-spin" />
                  </div>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                className="hidden" 
                accept="image/*"
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                className="absolute -bottom-2 -right-2 bg-white p-3 rounded-2xl shadow-xl text-indigo-600 hover:scale-110 active:scale-95 transition-all disabled:opacity-50"
              >
                <Camera size={20} />
              </button>
           </div>
           
           <div className="text-center md:text-left text-white space-y-2">
              <h1 className="text-3xl md:text-4xl font-black tracking-tight">{user?.name}</h1>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-indigo-100/80 font-bold uppercase tracking-widest text-xs">
                 <span className="flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full border border-white/10 backdrop-blur-sm">
                   <Shield size={14} /> {user?.role}
                 </span>
                 {user?.organization && (
                   <span className="flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full border border-white/10 backdrop-blur-sm">
                     <Building size={14} /> {user?.organization.name}
                   </span>
                 )}
                 {user?.group && (
                   <span className="flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full border border-white/10 backdrop-blur-sm">
                     <GraduationCap size={14} /> {user?.group.name}
                   </span>
                 )}
              </div>
           </div>
        </div>
      </div>

      {/* Stats Section (Students Only) */}
      {user?.role.toLowerCase() === 'student' && stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
           {[
             { label: "Jami kunlar", value: stats.total_days, icon: <Calendar className="text-blue-600" />, bg: "bg-blue-50" },
             { label: "Kelgan kunlar", value: stats.present_days, icon: <CheckCircle2 className="text-green-600" />, bg: "bg-green-50" },
             { label: "Davomat %", value: stats.attendance_percentage + '%', icon: <TrendingUp className="text-orange-600" />, bg: "bg-orange-50" },
             { label: "Topshiriqlar", value: stats.total_tasks, icon: <Award className="text-purple-600" />, bg: "bg-purple-50" }
           ].map((stat, i) => (
             <div key={i} className="bg-white p-6 rounded-4xl shadow-sm border border-gray-100 flex items-center gap-4 animate-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: `${i * 100}ms` }}>
                <div className={`w-12 h-12 ${stat.bg} rounded-2xl flex items-center justify-center`}>
                  {stat.icon}
                </div>
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{stat.label}</p>
                  <p className="text-xl font-black text-gray-900">{stat.value}</p>
                </div>
             </div>
           ))}
        </div>
      )}

      {/* Forms Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Profile Info Form */}
        <div className="bg-white p-10 rounded-4xl shadow-xl shadow-gray-200/50 border border-gray-100 space-y-8">
           <h3 className="text-2xl font-black text-gray-900 flex items-center gap-3">
             <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
               <User size={24} />
             </div>
             Shaxsiy ma'lumotlar
           </h3>
           
           <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div className="space-y-2">
                 <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">F.I.SH</label>
                 <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors" size={20} />
                    <input 
                      type="text" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-12 pr-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-100 outline-none transition-all font-bold text-gray-700" 
                      placeholder="Ism sharifingiz"
                    />
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Email manzil</label>
                 <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors" size={20} />
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-12 pr-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-100 outline-none transition-all font-bold text-gray-700" 
                      placeholder="Email manzilingiz"
                    />
                 </div>
              </div>

              <button 
                type="submit"
                disabled={updatingProfile}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-lg hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50"
              >
                {updatingProfile ? <Loader2 className="animate-spin" size={24} /> : <Save size={24} />}
                Saqlash
              </button>
           </form>
        </div>

        {/* Security / Password Form */}
        <div className="bg-white p-10 rounded-[3rem] shadow-xl shadow-gray-200/50 border border-gray-100 space-y-8">
           <h3 className="text-2xl font-black text-gray-900 flex items-center gap-3">
             <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
               <Lock size={24} />
             </div>
             Xavfsizlik
           </h3>
           
           <form onSubmit={handleUpdatePassword} className="space-y-6">
              <div className="space-y-2">
                 <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Hozirgi parol</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-red-500 transition-colors" size={20} />
                    <input 
                      type={showCurrentPassword ? "text" : "password"} 
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full pl-12 pr-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-red-50 outline-none transition-all font-bold text-gray-700" 
                      placeholder="********"
                    />
                    <button
                      type="button"
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      {showCurrentPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
              </div>

              <div className="space-y-2">
                 <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Yangi parol</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-red-500 transition-colors" size={20} />
                    <input 
                      type={showNewPassword ? "text" : "password"} 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-12 pr-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-red-50 outline-none transition-all font-bold text-gray-700" 
                      placeholder="********"
                    />
                    <button
                      type="button"
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
              </div>

              <div className="space-y-2">
                 <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Yangi parolni tasdiqlash</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-red-500 transition-colors" size={20} />
                    <input 
                      type={showConfirmPassword ? "text" : "password"} 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-12 pr-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-red-50 outline-none transition-all font-bold text-gray-700" 
                      placeholder="********"
                    />
                    <button
                      type="button"
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
              </div>

              <button 
                type="submit"
                disabled={updatingPassword}
                className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-lg hover:bg-black shadow-xl shadow-gray-200 transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50"
              >
                {updatingPassword ? <Loader2 className="animate-spin" size={24} /> : <Shield size={24} />}
                Parolni o'zgartirish
              </button>
           </form>
        </div>
      </div>

      {status.type && (
        <div className={`fixed bottom-8 right-8 z-50 p-6 rounded-3xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-right-10 duration-500 max-w-md ${
          status.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {status.type === 'success' ? <CheckCircle2 size={32} /> : <AlertCircle size={32} />}
          <div>
            <p className="font-black text-lg">{status.type === 'success' ? "Muvaffaqiyatli!" : "Xatolik!"}</p>
            <p className="font-bold opacity-90">{status.message}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
