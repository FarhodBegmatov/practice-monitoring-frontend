import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { 
  FileText, 
  Image as ImageIcon, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Calendar,
  Send,
  ExternalLink,
  Plus,
  Edit2,
  X,
  FileCode,
  FileArchive,
  File as FileIcon,
  Trash2
} from 'lucide-react';

interface Attendance {
  id: number;
  status: string;
}

interface ActivityLog {
  id: number;
  description: string;
  file_url: string | null;
  created_at: string;
}

interface FileWithPreview {
  file: File;
  preview: string | null;
  id: string;
}

const Tasks = () => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [attendance, setAttendance] = useState<Attendance | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  
  // Form states
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingPreview, setEditingPreview] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [status, setStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const attRes = await api.get('/attendance/today');
      setAttendance(attRes.data.data);

      const logRes = await api.get('/attendance/today-log');
      setLogs(logRes.data.data || []);
      
      if (logRes.data.data.length === 0) {
        setShowForm(true);
      }
    } catch (err) {
      console.error("Ma'lumotlarni yuklashda xato:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    const newFiles: FileWithPreview[] = [];
    Array.from(selectedFiles).forEach((f) => {
      const id = `${f.name}-${Date.now()}-${Math.random()}`;
      if (f.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFiles(prev => prev.map(fp => fp.id === id ? { ...fp, preview: reader.result as string } : fp));
        };
        reader.readAsDataURL(f);
        newFiles.push({ file: f, preview: null, id });
      } else {
        newFiles.push({ file: f, preview: null, id });
      }
    });

    setFiles(prev => [...prev, ...newFiles]);
    // Reset input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleEdit = (log: ActivityLog) => {
    setEditingId(log.id);
    setDescription(log.description);
    setEditingPreview(log.file_url ? `http://localhost:8000${log.file_url}` : null);
    setFiles([]);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditingId(null);
    setDescription('');
    setFiles([]);
    setEditingPreview(null);
    setShowForm(false);
    setStatus({ type: null, message: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendance) {
      setStatus({ type: 'error', message: "Avval davomatdan o'tishingiz kerak!" });
      return;
    }

    if (!description) {
      setStatus({ type: 'error', message: "Tavsif majburiy!" });
      return;
    }

    setSubmitting(true);
    const formData = new FormData();
    formData.append('attendance_id', attendance.id.toString());
    formData.append('description', description);

    if (files.length > 0) {
      files.forEach(fp => {
        formData.append('files[]', fp.file);
      });
    }

    try {
      if (editingId) {
        await api.post(`/attendance/logs/${editingId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setStatus({ type: 'success', message: "Topshiriq yangilandi!" });
      } else {
        if (files.length === 0) {
           setStatus({ type: 'error', message: "Kamida bitta fayl yoki rasm yuklang!" });
           setSubmitting(false);
           return;
        }
        await api.post('/attendance/logs', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setStatus({ type: 'success', message: "Yangi topshiriq qo'shildi!" });
      }
      
      setTimeout(() => {
        resetForm();
        fetchStatus();
      }, 1500);
    } catch (err: any) {
      setStatus({ type: 'error', message: err.response?.data?.message || "Xatolik yuz berdi" });
      setSubmitting(false);
    }
  };

  const getFileIcon = (fileName: string | null, size = 32) => {
    if (!fileName) return <FileIcon size={size} />;
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext || '')) return <ImageIcon size={size} />;
    if (['pdf', 'doc', 'docx'].includes(ext || '')) return <FileText size={size} />;
    if (['zip', 'rar', '7z'].includes(ext || '')) return <FileArchive size={size} />;
    return <FileCode size={size} />;
  };

  const isImage = (url: string | null) => {
    if (!url) return false;
    const ext = url.split('.').pop()?.toLowerCase();
    return ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext || '');
  };

  const getFullUrl = (path: string | null) => {
    if (!path) return '';
    if (path.startsWith('http') || path.startsWith('data:')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `http://localhost:8000${cleanPath}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh]">
        <Loader2 size={48} className="animate-spin text-indigo-600 mb-4" />
        <p className="text-gray-500 font-medium">Sahifa tayyorlanmoqda...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-gray-900 flex items-center gap-4">
            <div className="bg-orange-100 p-3 rounded-2xl text-orange-600 shadow-sm">
              <FileText size={40} />
            </div>
            Topshiriqlar
          </h1>
          <p className="text-gray-500 mt-2 flex items-center gap-2 font-medium">
            <Calendar size={18} />
            {new Date().toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          {attendance ? (
            <div className="px-5 py-2.5 bg-green-50 text-green-600 rounded-2xl flex items-center gap-2.5 font-bold border border-green-100 shadow-sm">
              <CheckCircle2 size={20} />
              Davomat: Keldi
            </div>
          ) : (
            <div className="px-5 py-2.5 bg-red-50 text-red-600 rounded-2xl flex items-center gap-2.5 font-bold border border-red-100 shadow-sm animate-pulse">
              <AlertCircle size={20} />
              Davomat qilinmagan!
            </div>
          )}

          {!showForm && attendance && (
            <button 
              onClick={() => setShowForm(true)}
              className="bg-indigo-600 text-white px-6 py-2.5 rounded-2xl font-black flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
            >
              <Plus size={20} /> Yangi qo'shish
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-12">
          {showForm && (
            <div className="bg-white p-10 rounded-[3rem] shadow-2xl shadow-indigo-500/10 border border-gray-100 mb-12 relative overflow-hidden animate-in zoom-in-95 duration-300">
               <button 
                 onClick={resetForm}
                 className="absolute top-8 right-8 p-2 text-gray-400 hover:bg-gray-100 rounded-xl transition-colors"
               >
                 <X size={24} />
               </button>

               <h2 className="text-2xl font-black text-gray-900 mb-8 flex items-center gap-3">
                 {editingId ? <Edit2 className="text-indigo-600" /> : <Plus className="text-green-600" />}
                 {editingId ? "Topshiriqni tahrirlash" : "Yangi topshiriq qo'shish"}
               </h2>

               <form onSubmit={handleSubmit} className="space-y-8">
                {/* Description */}
                <div className="space-y-4">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Bajarilgan ish tavsifi</label>
                  <textarea 
                    className="w-full p-6 bg-gray-50 border border-gray-100 rounded-3xl focus:bg-white focus:ring-4 focus:ring-indigo-100 outline-none transition-all resize-none min-h-[140px] text-gray-700 font-medium"
                    placeholder="Nima ish qildingiz?"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={!attendance}
                  />
                </div>

                {/* File Upload Zone */}
                <div className="space-y-4">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                    Fayl yoki Rasmlar {editingId && "(O'zgartirmaslik uchun bo'sh qoldiring)"}
                    {files.length > 0 && <span className="ml-2 text-indigo-500">({files.length} ta tanlangan)</span>}
                  </label>

                  {/* Drop zone */}
                  <div
                    className={`relative border-2 border-dashed rounded-3xl transition-all duration-300 ${
                      files.length > 0 ? 'border-indigo-400 bg-indigo-50/30' : 'border-gray-200 hover:border-indigo-400 bg-gray-50 hover:bg-white'
                    }`}
                  >
                    <input 
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      id="task-file"
                      multiple
                      disabled={!attendance}
                    />
                    <label
                      htmlFor="task-file"
                      className="flex flex-col items-center justify-center p-8 cursor-pointer"
                    >
                      <div className={`w-16 h-16 rounded-2xl shadow-sm flex items-center justify-center mb-3 transition-colors ${files.length > 0 ? 'bg-indigo-100 text-indigo-500' : 'bg-white text-gray-400 group-hover:text-indigo-500'}`}>
                        <Upload size={32} />
                      </div>
                      <p className="text-sm font-bold text-gray-500">
                        {files.length > 0 ? "Yana fayl qo'shish uchun bosing" : "Fayllarni tanlang (bir nechta bo'lishi mumkin)"}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Rasm, PDF, ZIP va boshqa fayllar</p>
                    </label>
                  </div>

                  {/* File Previews Grid */}
                  {files.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {files.map((fp) => (
                        <div key={fp.id} className="relative group/file rounded-2xl overflow-hidden border border-gray-100 bg-gray-50 shadow-sm">
                          {fp.preview ? (
                            <img src={fp.preview} alt={fp.file.name} className="w-full h-24 object-cover" />
                          ) : (
                            <div className="w-full h-24 flex flex-col items-center justify-center text-gray-400 gap-1">
                              {getFileIcon(fp.file.name, 24)}
                              <span className="text-[10px] text-gray-400 text-center px-1 truncate w-full">
                                {fp.file.name}
                              </span>
                            </div>
                          )}
                          {/* Overlay with name & remove */}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/file:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
                            <p className="text-white text-[10px] font-bold text-center leading-tight line-clamp-2">{fp.file.name}</p>
                            <button
                              type="button"
                              onClick={() => removeFile(fp.id)}
                              className="bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-lg transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          {/* Image badge */}
                          {fp.preview && (
                            <div className="absolute top-1.5 left-1.5 bg-white/80 backdrop-blur-sm rounded-lg px-1.5 py-0.5">
                              <ImageIcon size={10} className="text-indigo-500" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Editing: show existing file preview */}
                  {editingId && editingPreview && files.length === 0 && (
                    <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-2xl border border-amber-100">
                      {isImage(editingPreview) ? (
                        <img src={getFullUrl(editingPreview)} alt="existing" className="w-12 h-12 object-cover rounded-xl" />
                      ) : (
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-gray-400">
                          {getFileIcon(editingPreview, 20)}
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-bold text-amber-700">Joriy fayl</p>
                        <p className="text-xs text-amber-600">Yangi fayl tanlamasangiz, bu fayl saqlanadi</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-4">
                   <button 
                    type="submit"
                    disabled={submitting || !attendance}
                    className={`flex-1 py-5 rounded-4xl font-black text-lg transition-all flex items-center justify-center gap-3 shadow-xl ${
                      submitting || !attendance
                      ? 'bg-gray-100 text-gray-400' 
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200'
                    }`}
                  >
                    {submitting ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
                    {editingId ? "Yangilash" : "Saqlash"}
                  </button>
                </div>
              </form>

              {status.type && (
                <div className={`mt-6 p-5 rounded-3xl flex items-center gap-3 animate-in slide-in-from-top-2 ${
                  status.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                }`}>
                  {status.type === 'success' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
                  <p className="font-bold">{status.message}</p>
                </div>
              )}
            </div>
          )}

          <div className="space-y-6">
            <h3 className="text-xl font-black text-gray-900 border-l-4 border-orange-500 pl-4">Bugungi topshiriqlar ro'yxati ({logs.length})</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {logs.map((item) => (
                <div key={item.id} className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col gap-6 hover:shadow-xl hover:shadow-indigo-500/5 transition-all">
                   <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                         <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400">
                            {getFileIcon(item.file_url, 20)}
                         </div>
                         <p className="text-xs text-gray-400 font-bold">{new Date(item.created_at).toLocaleTimeString('uz-UZ')}</p>
                      </div>
                      <button 
                        onClick={() => handleEdit(item)}
                        className="p-2 text-indigo-400 hover:bg-indigo-50 rounded-xl transition-colors"
                      >
                        <Edit2 size={18} />
                      </button>
                   </div>
                   
                   <p className="text-gray-700 font-medium leading-relaxed italic line-clamp-3">"{item.description}"</p>

                   {item.file_url && (
                     <div className="relative rounded-2xl overflow-hidden group/img">
                        {isImage(item.file_url) ? (
                           <img src={getFullUrl(item.file_url)} className="w-full h-32 object-cover rounded-2xl" alt="Preview" />
                        ) : (
                           <div className="w-full h-32 bg-gray-50 flex items-center justify-center rounded-2xl border border-gray-100">
                             <FileIcon className="text-gray-300" size={32} />
                           </div>
                        )}
                        <a 
                          href={getFullUrl(item.file_url)} 
                          target="_blank" 
                          rel="noreferrer"
                          className="absolute inset-0 bg-indigo-900/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-2"
                        >
                          <ExternalLink size={14} /> Ko'rish
                        </a>
                     </div>
                   )}
                </div>
              ))}

              {logs.length === 0 && !showForm && (
                <div className="col-span-full py-20 bg-gray-50/50 rounded-[3rem] border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 gap-4">
                  <FileText size={48} className="opacity-20" />
                  <p className="font-bold">Topshiriqlar hali yo'q</p>
                  <button 
                    onClick={() => setShowForm(true)}
                    className="text-indigo-600 font-bold hover:underline"
                  >
                    Birinchisini qo'shing
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tasks;
