import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { X, MapPin, User, Building2, Radio, Loader2 } from 'lucide-react';
import api from '../../api/axios';

// Leaflet default ikonka muammosini tuzatish
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const GroupFormModal = ({ isOpen, onClose, onSuccess }: Props) => {
  const [formData, setFormData] = useState({
    name: '',
    supervisor_id: '',
    lat: 41.2995,
    lng: 69.2401,
    radius: 100
  });

  const [supervisors, setSupervisors] = useState([]);
  const [errors, setErrors] = useState<any>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingSup, setIsLoadingSup] = useState(false);

  // Mas'ul xodimlarni yuklash
  useEffect(() => {
    if (isOpen) {
      setIsLoadingSup(true);
      api.get('/users?role=supervisor')
        .then(res => setSupervisors(res.data.data || res.data))
        .catch(err => console.error("Supervisorlarni yuklashda xato:", err))
        .finally(() => setIsLoadingSup(false));
      
      // Modal ochilganda xatolarni tozalash
      setErrors({});
    }
  }, [isOpen]);

  // Xaritada bosilganda koordinatalarni yangilash komponenti
  const LocationPicker = () => {
    useMapEvents({
      click(e) {
        setFormData(prev => ({ ...prev, lat: e.latlng.lat, lng: e.latlng.lng }));
        if (errors.lat || errors.lng) {
            setErrors({ ...errors, lat: null, lng: null });
        }
      },
    });
    return <Marker position={[formData.lat, formData.lng]} />;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await api.post('/admin/groups', formData);
      onSuccess();
      onClose();
    } catch (error: any) {
      if (error.response?.status === 422) {
        setErrors(error.response.data.errors);
      } else {
        alert(error.response?.data?.message || "Kutilmagan xatolik yuz berdi");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-1000 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col animate-in zoom-in duration-200">
        
        {/* Header */}
        <div className="p-5 border-b flex justify-between items-center bg-gray-50/50">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Amaliyot hududini sozlash</h2>
            <p className="text-sm text-gray-500 text-pretty">Guruh nomi, mas'ul va GPS koordinatalarini kiriting</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-400 hover:text-gray-600">
            <X size={20}/>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row h-full overflow-hidden">
          
          {/* Chap tomon: Formalar */}
          <div className="w-full md:w-5/12 p-6 space-y-5 overflow-y-auto border-r border-gray-100">
            
            {/* Guruh nomi */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-1.5">
                <Building2 size={16} className="text-blue-600"/> Amaliyot obyekti (Guruh nomi)
              </label>
              <input 
                required
                value={formData.name}
                className={`w-full p-3 border rounded-xl outline-none transition-all focus:ring-4 ${errors.name ? 'border-red-500 focus:ring-red-100' : 'border-gray-200 focus:ring-blue-100 focus:border-blue-500'}`}
                placeholder="Masalan: IT Park Namangan"
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1 font-medium">{errors.name[0]}</p>}
            </div>

            {/* Supervisor */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-1.5">
                <User size={16} className="text-blue-600"/> Mas'ul xodim (Supervisor)
              </label>
              <div className="relative">
                <select 
                  required
                  value={formData.supervisor_id}
                  disabled={isLoadingSup}
                  className={`w-full p-3 border rounded-xl appearance-none outline-none transition-all focus:ring-4 ${errors.supervisor_id ? 'border-red-500 focus:ring-red-100' : 'border-gray-200 focus:ring-blue-100 focus:border-blue-500'}`}
                  onChange={e => setFormData({...formData, supervisor_id: e.target.value})}
                >
                  <option value="">{isLoadingSup ? 'Yuklanmoqda...' : 'Xodimni tanlang'}</option>
                  {supervisors.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                {isLoadingSup && <Loader2 className="absolute right-3 top-3.5 animate-spin text-gray-400" size={18}/>}
              </div>
              {errors.supervisor_id && <p className="text-red-500 text-xs mt-1 font-medium">{errors.supervisor_id[0]}</p>}
            </div>

            {/* Radius */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <Radio size={16} className="text-blue-600"/> Radius (chegara)
                </label>
                <span className="text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded text-sm">{formData.radius} metr</span>
              </div>
              <input 
                type="range" min="10" max="1000" step="10"
                value={formData.radius}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 mt-2"
                onChange={e => setFormData({...formData, radius: parseInt(e.target.value)})}
              />
              <p className="text-[10px] text-gray-400 mt-2 italic">* Talaba ushbu radius ichida bo'lgandagina davomat hisoblanadi.</p>
            </div>

            {/* Koordinatalar (Visual Faqat) */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="block text-[10px] uppercase text-gray-400 font-bold">Latitude</span>
                <span className="text-sm font-mono text-slate-700">{formData.lat.toFixed(6)}</span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <span className="block text-[10px] uppercase text-gray-400 font-bold">Longitude</span>
                <span className="text-sm font-mono text-slate-700">{formData.lng.toFixed(6)}</span>
              </div>
            </div>
          </div>

          {/* O'ng tomon: Xarita */}
          <div className="w-full md:w-7/12 h-[350px] md:h-auto relative">
            <div className="absolute top-4 left-4 z-1001 bg-white/95 backdrop-blur px-3 py-2 rounded-lg shadow-xl border border-blue-100 text-[11px] font-bold text-blue-800 flex items-center gap-2">
              <MapPin size={14} className="text-red-500 animate-bounce"/> 
              Xaritani bosing: Amaliyot markazini belgilash
            </div>
            
            <MapContainer 
              center={[formData.lat, formData.lng]} 
              zoom={14} 
              style={{ height: '100%', width: '100%' }}
              className="z-10"
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <LocationPicker />
              <Circle 
                center={[formData.lat, formData.lng]} 
                radius={formData.radius} 
                pathOptions={{ color: '#2563eb', fillColor: '#3b82f6', fillOpacity: 0.15, weight: 2 }} 
              />
            </MapContainer>
          </div>
        </form>

        {/* Footer */}
        <div className="p-5 border-t bg-gray-50 flex justify-end gap-3">
          <button 
            type="button" 
            disabled={isSubmitting}
            onClick={onClose} 
            className="px-6 py-2.5 font-semibold text-gray-600 hover:bg-gray-200 rounded-xl transition-all disabled:opacity-50"
          >
            Bekor qilish
          </button>
          <button 
            onClick={handleSubmit} 
            disabled={isSubmitting}
            className="px-10 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-200 transition-all flex items-center gap-2 disabled:bg-blue-400"
          >
            {isSubmitting && <Loader2 size={18} className="animate-spin" />}
            {isSubmitting ? 'Saqlanmoqda...' : 'Saqlash'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default GroupFormModal;