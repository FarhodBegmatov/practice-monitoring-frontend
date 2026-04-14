import { useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as faceapi from 'face-api.js';
import api from '../api/axios';
import { loadModels } from '../faceApi';
import { Camera, Loader2, CheckCircle2, AlertCircle, Users, RefreshCw } from 'lucide-react';

interface Student {
  id: number;
  name: string;
  face_descriptor: string | null;
  group?: { name: string };
}

const Attendance = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [isModelsLoaded, setIsModelsLoaded] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [faceMatcher, setFaceMatcher] = useState<faceapi.FaceMatcher | null>(null);
  const [status, setStatus] = useState<{ type: 'info' | 'success' | 'error', message: string }>({ 
    type: 'info', 
    message: 'Kameraga qarang...' 
  });
  const [lastCheckIn, setLastCheckIn] = useState<{ id: number, time: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [attendanceType, setAttendanceType] = useState<'arrival' | 'departure'>('arrival');

  // 1. Ma'lumotlarni va modellarni yuklash
  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        await loadModels();
        setIsModelsLoaded(true);
        // Avval foydalanuvchi rolini tekshiramiz (Haqiqiy login profilini olish)
        const meRes = await api.get('/auth/me');
        const meData = meRes.data.data;
        const userRole = meData.role.toLowerCase();

        let sWithFace: Student[] = [];

        if (userRole === 'student') {
            // Agar talaba bo'lsa, faqat o'zini ro'yxatga oladi
            if (meData.face_descriptor) {
                sWithFace = [meData];
                setStudents(sWithFace);
                
                const descriptor = new Float32Array(JSON.parse(meData.face_descriptor));
                const labeledDescriptors = [new faceapi.LabeledFaceDescriptors(meData.id.toString(), [descriptor])];
                setFaceMatcher(new faceapi.FaceMatcher(labeledDescriptors, 0.6));
            } else {
                setStatus({ 
                    type: 'error', 
                    message: "Yuzingiz saqlanmagan. Iltimos, administratorga murojaat qiling." 
                });
            }
        } else {
            // Admin yoki Supervisor uchun barcha talabalarni yuklash
            const res = await api.get('/admin/users?role=student');
            const sData = res.data?.data?.users || res.data?.data || [];
            
            sWithFace = sData.filter((s: Student) => s.face_descriptor);
            setStudents(sWithFace);

            if (sWithFace.length > 0) {
              const labeledDescriptors = sWithFace.map((s: Student) => {
                const descriptor = new Float32Array(JSON.parse(s.face_descriptor!));
                return new faceapi.LabeledFaceDescriptors(s.id.toString(), [descriptor]);
              });
              setFaceMatcher(new faceapi.FaceMatcher(labeledDescriptors, 0.6));
            }
        }

        startVideo();
      } catch (error: any) {
        console.error("Inizializatsiyada xato:", error);
        
        // Debug ma'lumotlarini konsolga ko'proq chiqarish
        if (error.response?.status === 403) {
            console.warn("403 Forbidden Tafsilotlari:", error.response.data);
            setStatus({ 
                type: 'error', 
                message: `Kirish huquqi yo'q: ${error.response.data?.message || 'Admin roli talab qilinadi'}` 
            });
        } else {
            setStatus({ type: 'error', message: "Ma'lumotlarni yuklashda xatolik." });
        }
      } finally {
        setLoading(false);
      }
    };

    init();

    return () => stopVideo();
  }, []);

  const startVideo = () => {
    navigator.mediaDevices.getUserMedia({ video: {} })
      .then(stream => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(err => {
        console.error("Kameraga kirishda xato:", err);
        setStatus({ type: 'error', message: "Kameraga ulanib bo'lmadi." });
      });
  };

  const stopVideo = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  // 2. Real-time recognition
  useEffect(() => {
    let interval: any;

    if (isModelsLoaded && videoRef.current && faceMatcher && !loading) {
      interval = setInterval(async () => {
        if (isProcessing) return;

        try {
          const detections = await faceapi.detectSingleFace(
            videoRef.current!,
            new faceapi.SsdMobilenetv1Options()
          ).withFaceLandmarks().withFaceDescriptor();

          if (detections) {
            const bestMatch = faceMatcher.findBestMatch(detections.descriptor);
            
            if (bestMatch.label !== 'unknown') {
              const studentId = parseInt(bestMatch.label);
              
              const now = Date.now();
              if (lastCheckIn?.id === studentId && (now - lastCheckIn.time) < 10000) {
                return;
              }

              handleAttendance(studentId);
            }
          }
        } catch (err) {
          console.error("Detection xatosi:", err);
        }
      }, 1000); 
    }

    return () => clearInterval(interval);
  }, [isModelsLoaded, faceMatcher, loading, isProcessing, lastCheckIn, attendanceType]);

  const handleAttendance = async (studentId: number) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    setIsProcessing(true);
    setStatus({ type: 'info', message: `${student.name} aniqlandi...` });

    try {
      await api.post('/attendance/face', { 
        student_id: studentId,
        type: attendanceType
      });
      
      const typeLabel = attendanceType === 'arrival' ? "Keldi" : "Ketdi";
      setStatus({ type: 'success', message: `${student.name} - ${typeLabel} qayd etildi!` });
      setLastCheckIn({ id: studentId, time: Date.now() });

      // Agar talaba bo'lsa, 2 soniyadan so'ng dashboardga yo'naltiramiz
      const meRes = await api.get('/auth/me');
      if (meRes.data.data.role.toLowerCase() === 'student') {
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      }

      setTimeout(() => {
        setStatus({ type: 'info', message: 'Kameraga qarang...' });
        setIsProcessing(false);
      }, 3000);

    } catch (error: any) {
      if (error.response?.status === 400) {
          // "Already checked" xatoligini info sifatida ko'rsatamiz (qizil emas)
          setStatus({ type: 'info', message: error.response.data?.message || "Allaqachon qayd etilgan" });
          setLastCheckIn({ id: studentId, time: Date.now() }); // Cooldown'ni yangilaymiz
      } else {
          const msg = error.response?.data?.message || "Xatolik yuz berdi";
          setStatus({ type: 'error', message: msg });
      }
      
      setTimeout(() => {
        setStatus({ type: 'info', message: 'Kameraga qarang...' });
        setIsProcessing(false);
      }, 3000);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh]">
        <Loader2 size={48} className="animate-spin text-blue-600 mb-4" />
        <p className="text-gray-500 font-medium text-lg">Tizim tayyorlanmoqda...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
            <div className="bg-indigo-100 p-2 rounded-xl text-indigo-600">
              <Camera size={32} />
            </div>
            Yuz orqali davomat
          </h1>
          <p className="text-gray-500 mt-1">Skaner orqali talabalarni ro'yxatdan o'tkazish</p>
        </div>

        <div className="flex bg-gray-100 p-1 rounded-2xl w-full md:w-auto">
          <button
            onClick={() => setAttendanceType('arrival')}
            className={`flex-1 md:flex-initial px-6 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
              attendanceType === 'arrival' 
              ? 'bg-white text-indigo-600 shadow-md scale-105' 
              : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${attendanceType === 'arrival' ? 'bg-indigo-600 animate-pulse' : 'bg-gray-400'}`}></div>
            Keldim
          </button>
          <button
            onClick={() => setAttendanceType('departure')}
            className={`flex-1 md:flex-initial px-6 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
              attendanceType === 'departure' 
              ? 'bg-white text-orange-600 shadow-md scale-105' 
              : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${attendanceType === 'departure' ? 'bg-orange-600 animate-pulse' : 'bg-gray-400'}`}></div>
            Ketdim
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 flex flex-col items-center space-y-6">
          <div className="relative w-full max-w-xs aspect-square bg-black rounded-[2.5rem] overflow-hidden shadow-2xl border-10 border-white ring-1 ring-gray-200">
            <video
              ref={videoRef}
              autoPlay
              muted
              className="w-full h-full object-cover"
              style={{ transform: 'scaleX(-1)' }}
            />
            
            <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
              <div className="w-48 h-48 border-4 border-indigo-400/30 rounded-full animate-[pulse_2s_infinite] flex items-center justify-center">
                <div className="w-40 h-40 border-2 border-white/20 rounded-full"></div>
              </div>
              <div className="mt-4 px-4 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] text-white font-bold uppercase tracking-widest">
                Face ID Scanner
              </div>
            </div>

            <div className={`absolute bottom-6 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-2xl backdrop-blur-md shadow-lg flex items-center gap-2.5 transition-colors w-[85%] justify-center ${
              status.type === 'success' ? 'bg-green-500/90 text-white' : 
              status.type === 'error' ? 'bg-red-500/90 text-white' : 
              'bg-black/60 text-white'
            }`}>
              {status.type === 'success' ? <CheckCircle2 size={20} /> : 
               status.type === 'error' ? <AlertCircle size={20} /> : 
               <Loader2 size={20} className="animate-spin text-white/50" />}
              <span className="font-bold text-sm tracking-wide truncate">{status.message}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-xl font-medium text-sm">
              <Users size={16} />
              <span>{students.length} ta yuz saqlangan</span>
            </div>
            <button 
              onClick={() => {
                stopVideo();
                startVideo();
              }}
              className="flex items-center gap-2 text-gray-500 hover:text-indigo-600 font-medium transition-colors text-sm"
            >
              <RefreshCw size={16} />
              Kamerani qayta yoqish
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 h-full">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <div className="w-2 h-6 bg-indigo-500 rounded-full"></div>
              Yo'riqnoma
            </h3>
            <ul className="space-y-6 text-sm text-gray-600">
              <li className="flex gap-4">
                <div className="w-6 h-6 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center shrink-0 text-xs font-bold shadow-sm">1</div>
                <div>
                  <p className="font-bold text-gray-900 mb-0.5">Turini tanlang</p>
                  <p className="opacity-70">Kelish yoki ketish tugmasini bosing</p>
                </div>
              </li>
              <li className="flex gap-4">
                <div className="w-6 h-6 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center shrink-0 text-xs font-bold shadow-sm">2</div>
                <div>
                  <p className="font-bold text-gray-900 mb-0.5">Kameraga qarang</p>
                  <p className="opacity-70">Yuzingiz doira markazida bo'lsin</p>
                </div>
              </li>
              <li className="flex gap-4">
                <div className="w-6 h-6 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center shrink-0 text-xs font-bold shadow-sm">3</div>
                <div>
                  <p className="font-bold text-gray-900 mb-0.5">Tasdiqni kuting</p>
                  <p className="opacity-70">Yashil rang yonganda davomat qayd etiladi</p>
                </div>
              </li>
            </ul>
            
            <div className="mt-10 bg-indigo-600 p-6 rounded-4xl shadow-xl text-white relative overflow-hidden group">
              <div className="absolute -right-4 -top-4 w-20 h-20 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
              <h3 className="font-bold mb-2 flex items-center gap-2">
                <AlertCircle size={18} /> Eslatma
              </h3>
              <p className="text-indigo-100 text-[11px] leading-relaxed opacity-90">
                Agar yuzingizni tizim tanimasa, "Talabalar" bo'limida qayta skanerlashdan o'ting.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Attendance;
