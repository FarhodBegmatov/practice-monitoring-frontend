import { useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as faceapi from 'face-api.js';
import api from '../api/axios';
import { loadModels } from '../faceApi';
import { Camera, Loader2, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

interface Student {
  id: number;
  name: string;
  face_descriptor: string | null;
  group?: { 
    id: number; 
    name: string;
    lat: number | null;
    lng: number | null;
    radius: number | null;
  };
}

const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; // Earth radius in meters
  const m1 = lat1 * Math.PI / 180;
  const m2 = lat2 * Math.PI / 180;
  const dm = (lat2 - lat1) * Math.PI / 180;
  const dl = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(dm / 2) * Math.sin(dm / 2) +
            Math.cos(m1) * Math.cos(m2) *
            Math.sin(dl / 2) * Math.sin(dl / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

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
  const [isCameraStarted, setIsCameraStarted] = useState(false);
  const [hasSubmittedTask, setHasSubmittedTask] = useState(false);
  const [departureBlocked, setDepartureBlocked] = useState(false);
  const [headTurnDetected, setHeadTurnDetected] = useState(false);
  const [currentMatchedId, setCurrentMatchedId] = useState<number | null>(null);
  const [livenessState, setLivenessState] = useState<'idle' | 'center' | 'challenge' | 'success'>('idle');
  const [userRole, setUserRole] = useState<string>('');
  const [hasCheckedIn, setHasCheckedIn] = useState(false);
  const [hasCheckedOut, setHasCheckedOut] = useState(false);
  
  // Refs for detection logic (fixes stale closure in setInterval)
  const livenessStateRef = useRef<'idle' | 'center' | 'challenge' | 'success'>('idle');
  const stableFramesRef = useRef(0);
  const challengeActionRef = useRef<'left' | 'right' | null>(null);
  const currentMatchedIdRef = useRef<number | null>(null);
  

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
        const role = meData.role.toLowerCase();
        setUserRole(role);

        let sWithFace: Student[] = [];

        const parseDescriptor = (desc: any) => {
            if (typeof desc === 'string') {
                try {
                    return JSON.parse(desc);
                } catch (e) {
                    console.error("Critical: Face descriptor parse error. Raw data:", desc);
                    return [];
                }
            }
            return desc;
        };

        if (role === 'student') {
            // Agar talaba bo'lsa, faqat o'zini ro'yxatga oladi
            if (meData.face_descriptor) {
                sWithFace = [meData];
                setStudents(sWithFace);
                
                const descriptor = new Float32Array(parseDescriptor(meData.face_descriptor));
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
            const res = await api.get('/org-admin/users?role=student');
            const sData = res.data?.data?.users || res.data?.data || [];
            
            sWithFace = sData.filter((s: Student) => s.face_descriptor);
            setStudents(sWithFace);

            if (sWithFace.length > 0) {
              const labeledDescriptors = sWithFace.map((s: Student) => {
                const descriptor = new Float32Array(parseDescriptor(s.face_descriptor));
                return new faceapi.LabeledFaceDescriptors(s.id.toString(), [descriptor]);
              });
              setFaceMatcher(new faceapi.FaceMatcher(labeledDescriptors, 0.6));
            }
        }

        // Davomat va topshiriq holatini tekshirish
        try {
          const [todayRes, logRes] = await Promise.all([
            api.get('/attendance/today'),
            api.get('/attendance/today-log')
          ]);

          const att = todayRes.data.data;
          if (att) {
            setHasCheckedIn(!!att.check_in);
            setHasCheckedOut(!!att.check_out);
            
            // Agar allaqachon kelgan bo'lsa, avtomatik "Ketdim"ga o'tkazish
            if (att.check_in && !att.check_out) {
              setAttendanceType('departure');
            }
          }

          const logs = logRes.data.data || [];
          setHasSubmittedTask(logs.length > 0);
        } catch (e) {
          console.error("Statuslarni tekshirishda xato:", e);
        }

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
          setIsCameraStarted(true);
        }
      })
      .catch(err => {
        console.error("Kameraga kirishda xato:", err);
        setStatus({ type: 'error', message: "Kameraga ulanib bo'lmadi." });
        setIsCameraStarted(false);
      });
  };

  const stopVideo = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraStarted(false);
  };

  const calculateHeadYaw = (landmarks: faceapi.FaceLandmarks68) => {
    const pos = landmarks.positions;
    // Jaw outline points: 0 (left edge), 16 (right edge). Nose tip: 30.
    const dLeft = pos[30].x - pos[0].x;
    const dRight = pos[16].x - pos[30].x;
    return dLeft / dRight; 
  };

  // 2. Real-time recognition
  useEffect(() => {
    let interval: any;

    if (isModelsLoaded && videoRef.current && faceMatcher && !loading && isCameraStarted) {
      interval = setInterval(async () => {
        if (isProcessing) return;

        try {
          const detections = await faceapi.detectSingleFace(
            videoRef.current!,
            new faceapi.SsdMobilenetv1Options()
          ).withFaceLandmarks().withFaceDescriptor();

          if (detections) {
            const landmarks = detections.landmarks;
            const yaw = calculateHeadYaw(landmarks);

            const bestMatch = faceMatcher.findBestMatch(detections.descriptor);
            
            if (bestMatch.label !== 'unknown') {
              const studentId = parseInt(bestMatch.label);
              
              const now = Date.now();
              if (lastCheckIn?.id === studentId && (now - lastCheckIn.time) < 10000) {
                return;
              }

              // 1. Matched Face Logic (Using Refs)
              if (currentMatchedIdRef.current !== studentId) {
                currentMatchedIdRef.current = studentId;
                setCurrentMatchedId(studentId);
                
                livenessStateRef.current = 'center';
                setLivenessState('center');
                
                stableFramesRef.current = 0;
                
                setHeadTurnDetected(false);
                setStatus({ type: 'info', message: `${students.find(s => s.id === studentId)?.name} aniqlandi. Kameraga tik qarab turing...` });
                return;
              }
              
              // 2. Liveness State Machine (Using Refs)
              if (livenessStateRef.current === 'center') {
                // Check for center stability (yaw approx 1.0)
                if (yaw > 0.85 && yaw < 1.15) {
                  stableFramesRef.current += 1;
                  
                  if (stableFramesRef.current >= 6) { // ~500-600ms
                    const randomAction = Math.random() > 0.5 ? 'left' : 'right';
                    challengeActionRef.current = randomAction;
                    
                    livenessStateRef.current = 'challenge';
                    setLivenessState('challenge');
                    
                    setStatus({ 
                        type: 'info', 
                        message: `Endi boshingizni ${randomAction === 'left' ? 'CHAPGA' : 'O\'NGGA'} buring!` 
                    });
                  }
                } else {
                  stableFramesRef.current = 0;
                  setStatus({ type: 'info', message: "Kameraga tik qarab turing..." });
                }
              } else if (livenessStateRef.current === 'challenge') {
                const action = challengeActionRef.current;
                const isFulfilled = (action === 'left' && yaw > 1.8) || 
                                   (action === 'right' && yaw < 0.55);
                
                if (isFulfilled) {
                  livenessStateRef.current = 'success';
                  setLivenessState('success');
                  
                  setHeadTurnDetected(true);
                  if (!isProcessing) {
                    handleAttendance(studentId);
                  }
                }
              }
            } else {
              currentMatchedIdRef.current = null;
              setCurrentMatchedId(null);
              
              livenessStateRef.current = 'idle';
              setLivenessState('idle');
              
              stableFramesRef.current = 0;
              
              setHeadTurnDetected(false);
            }
          } else {
            currentMatchedIdRef.current = null;
            setCurrentMatchedId(null);
            
            livenessStateRef.current = 'idle';
            setLivenessState('idle');
            
            stableFramesRef.current = 0;
          }
        } catch (err) {
          console.error("Detection xatosi:", err);
        }
      }, 80); // Even faster interval (80ms = 12.5fps)
    }

    return () => clearInterval(interval);
  }, [isModelsLoaded, faceMatcher, loading, isProcessing, lastCheckIn, attendanceType, isCameraStarted, currentMatchedId]);

  const handleAttendance = async (studentId: number) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    // "Ketdi" uchun topshiriq yuklanganligini tekshirish
    if (attendanceType === 'departure' && !hasSubmittedTask) {
      setStatus({ type: 'error', message: "Ketishdan oldin kamida bitta topshiriq yuklang!" });
      setTimeout(() => setStatus({ type: 'info', message: 'Kameraga qarang...' }), 3000);
      return;
    }

    setIsProcessing(true);
    setStatus({ type: 'info', message: `${student.name} aniqlandi...` });

    // Geolocation tekshiruvi
    const performAttendance = async () => {
      try {
        if (student.group?.lat && student.group?.lng) {
          setStatus({ type: 'info', message: 'Joylashuv tekshirilmoqda...' });
          
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 5000,
              maximumAge: 0
            });
          });

          const distance = getDistance(
            position.coords.latitude,
            position.coords.longitude,
            Number(student.group.lat),
            Number(student.group.lng)
          );

          // Masofa 500 metrdan ortiq bo'lsa (yoki guruh radiusi, qaysi biri katta bo'lsa)
          const allowedRadius = Math.max(500, student.group.radius || 100);
          
          if (distance > allowedRadius) {
            setStatus({ 
              type: 'error', 
              message: "Siz belgilangan joyga yetib kelmadingiz" 
            });
            setIsProcessing(false);
            return;
          }
        }

        await api.post('/attendance/face', { 
          student_id: studentId,
          type: attendanceType
        });
        
        // State'larni yangilash (darhol disable bo'lishi uchun)
        if (attendanceType === 'arrival') {
          setHasCheckedIn(true);
          setAttendanceType('departure'); // Avtomatik keyingi bosqichga o'tish
          
          // Agar topshiriq yo'q bo'lsa, kamerani o'chirish (bloklash uchun)
          if (!hasSubmittedTask) {
            stopVideo();
          }
        } else {
          setHasCheckedOut(true);
          stopVideo();
        }

        const typeLabel = attendanceType === 'arrival' ? "Keldim" : "Ketdim";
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
            setLivenessState('idle');
            livenessStateRef.current = 'idle';
            challengeActionRef.current = null;
            stableFramesRef.current = 0;
            currentMatchedIdRef.current = null;
          }, 3000);

      } catch (error: any) {
        let msg = "Xatolik yuz berdi";
        
        if (error.code === 1) { // Geolocation position error
          msg = "Joylashuvni aniqlashga ruxsat berilmadi";
        } else if (error.code === 2 || error.code === 3) {
          msg = "Joylashuvni aniqlab bo'lmadi";
        } else if (error.response?.status === 400) {
          msg = error.response.data?.message || "Allaqachon qayd etilgan";
          setStatus({ type: 'info', message: msg });
          setLastCheckIn({ id: studentId, time: Date.now() });
          setTimeout(() => {
            setStatus({ type: 'info', message: 'Kameraga qarang...' });
            setIsProcessing(false);
            setLivenessState('idle');
            livenessStateRef.current = 'idle';
            challengeActionRef.current = null;
            stableFramesRef.current = 0;
            currentMatchedIdRef.current = null;
          }, 3000);
          return;
        } else {
          msg = error.response?.data?.message || msg;
        }

        setStatus({ type: 'error', message: msg });
        
          setTimeout(() => {
            setStatus({ type: 'info', message: 'Kameraga qarang...' });
            setIsProcessing(false);
            setLivenessState('idle');
            livenessStateRef.current = 'idle';
            challengeActionRef.current = null;
            stableFramesRef.current = 0;
            currentMatchedIdRef.current = null;
          }, 3000);
        }
      };

      performAttendance();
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

        <div className="flex flex-col items-end gap-2">
          <div className="flex bg-gray-100 p-1 rounded-2xl w-full md:w-auto">
            <button
              onClick={() => { 
                if (userRole === 'student' && hasCheckedIn) return;
                setAttendanceType('arrival'); 
                setDepartureBlocked(false); 
              }}
              disabled={userRole === 'student' && hasCheckedIn}
              className={`flex-1 md:flex-initial px-6 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                attendanceType === 'arrival' 
                ? 'bg-white text-indigo-600 shadow-md scale-105' 
                : userRole === 'student' && hasCheckedIn
                ? 'text-gray-300 cursor-not-allowed opacity-60'
                : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${attendanceType === 'arrival' ? 'bg-indigo-600 animate-pulse' : 'bg-gray-400'}`}></div>
              Keldim {userRole === 'student' && hasCheckedIn && '✓'}
            </button>
            <button
              onClick={() => {
                if (userRole === 'student' && hasCheckedOut) return;
                if (!hasSubmittedTask) {
                  setDepartureBlocked(true);
                  return;
                }
                setDepartureBlocked(false);
                setAttendanceType('departure');
              }}
              disabled={userRole === 'student' && hasCheckedOut}
              className={`flex-1 md:flex-initial px-6 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                attendanceType === 'departure' 
                ? 'bg-white text-orange-600 shadow-md scale-105' 
                : (userRole === 'student' && hasCheckedOut) || !hasSubmittedTask
                ? 'text-gray-300 cursor-not-allowed opacity-60'
                : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${attendanceType === 'departure' ? 'bg-orange-600 animate-pulse' : 'bg-gray-400'}`}></div>
              Ketdim {userRole === 'student' && hasCheckedOut && '✓'}
            </button>
          </div>
          {departureBlocked && (
            <p className="text-xs text-red-500 font-bold animate-in fade-in slide-in-from-top-1">
              ⚠️ Ketishdan oldin topshiriq yuklang!
            </p>
          )}
          {!hasSubmittedTask && (
            <p className="text-[10px] text-gray-400 font-medium">
              «Ketdim» — topshiriq yuklanganidan keyin faollashadi
            </p>
          )}
        </div>
      </div>

      {userRole === 'student' && hasCheckedIn && !hasCheckedOut && !hasSubmittedTask && (
        <div className="mb-6 animate-in slide-in-from-top-4 duration-500">
          <div className="bg-orange-50 border-2 border-orange-100 p-4 rounded-2xl flex items-center gap-4 shadow-sm">
            <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center shrink-0">
              <AlertCircle size={28} />
            </div>
            <div>
              <p className="font-bold text-orange-900 leading-tight">Topshiriq yuklanishi kutilmoqda!</p>
              <p className="text-sm text-orange-700 opacity-80 mt-1">
                Davomatdan o'tdingiz. Ketishdan oldin kamida bitta topshiriq yuklash shart.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 flex flex-col items-center space-y-6">
          <div className="relative w-full max-w-xs aspect-square bg-black rounded-[2.5rem] overflow-hidden shadow-2xl border-10 border-white ring-1 ring-gray-200">
            <video
              ref={videoRef}
              autoPlay
              muted
              className={`w-full h-full object-cover ${!isCameraStarted ? 'hidden' : ''}`}
              style={{ transform: 'scaleX(-1)' }}
            />

            {!isCameraStarted && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 group">
                {userRole === 'student' && hasCheckedIn && !hasCheckedOut && !hasSubmittedTask ? (
                  <div className="flex flex-col items-center justify-center p-8 text-center animate-in zoom-in duration-300">
                    <div className="w-20 h-20 bg-orange-500/20 text-orange-500 rounded-full flex items-center justify-center mb-6 border border-orange-500/30">
                      <AlertCircle size={32} />
                    </div>
                    <p className="text-white font-bold text-lg mb-2 leading-tight">Kamera bloklangan</p>
                    <p className="text-gray-400 text-xs leading-relaxed max-w-[200px]">
                      Ketishdan oldin topshiriq yuklashingiz shart!
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mb-6 border border-white/20 group-hover:scale-110 transition-transform">
                      <Camera size={40} className="text-white/40" />
                    </div>
                    <button
                      onClick={startVideo}
                      className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-xl transition-all active:scale-95 flex items-center gap-2"
                    >
                      <Camera size={20} />
                      Kamerani yoqish
                    </button>
                    <p className="mt-4 text-white/40 text-xs font-medium uppercase tracking-widest">Tayyor bo'lsangiz bosing</p>
                  </>
                )}
              </div>
            )}
            
            <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
              <div className="w-48 h-48 border-4 border-indigo-400/30 rounded-full animate-[pulse_2s_infinite] flex items-center justify-center">
                <div className="w-40 h-40 border-2 border-white/20 rounded-full"></div>
              </div>
              <div className="flex flex-col items-center gap-2 mt-4">
                <div className="px-4 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] text-white font-bold uppercase tracking-widest">
                  {currentMatchedId ? 'Liveness Check' : 'Face ID Scanner'}
                </div>
                {currentMatchedId && (
                  <div className="flex gap-2">
                    {/* Phase 1: Match */}
                    <div className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${currentMatchedId ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.6)]' : 'bg-white/20'}`}></div>
                    {/* Phase 2: Center/Stable */}
                    <div className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${livenessState === 'center' ? 'bg-blue-400 animate-pulse' : (livenessState === 'challenge' || livenessState === 'success') ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.6)]' : 'bg-white/20'}`}></div>
                    {/* Phase 3: Challenge */}
                    <div className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${livenessState === 'challenge' ? 'bg-orange-400 animate-pulse' : livenessState === 'success' ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.6)]' : 'bg-white/20'}`}></div>
                  </div>
                )}
              </div>
            </div>

            <div className={`absolute bottom-6 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-2xl backdrop-blur-md shadow-lg flex items-center gap-2.5 transition-all duration-300 w-[90%] justify-center ${
              status.type === 'success' ? 'bg-green-500/90 text-white' : 
              status.type === 'error' ? 'bg-red-500/90 text-white' : 
              livenessState === 'challenge' ? 'bg-orange-500/90 text-white scale-105 shadow-orange-500/50' :
              livenessState === 'center' ? 'bg-indigo-600/90 text-white scale-105 shadow-indigo-500/50' :
              currentMatchedId ? 'bg-indigo-600/90 text-white' :
              'bg-black/60 text-white'
            }`}>
              {status.type === 'success' ? <CheckCircle2 size={20} /> : 
               status.type === 'error' ? <AlertCircle size={20} /> : 
               currentMatchedId && !headTurnDetected ? <RefreshCw size={18} className="animate-spin" /> :
               <Loader2 size={20} className="animate-spin text-white/10" />}
              <span className="font-bold text-sm tracking-wide text-center leading-tight whitespace-normal">{status.message}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            {isCameraStarted && !(userRole === 'student' && hasCheckedIn && !hasCheckedOut && !hasSubmittedTask) && (
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => {
                    stopVideo();
                    startVideo();
                  }}
                  className="flex items-center gap-2 text-gray-500 hover:text-indigo-600 font-medium transition-colors text-sm"
                >
                  <RefreshCw size={16} />
                  Qayta yoqish
                </button>
                <button 
                  onClick={stopVideo}
                  className="flex items-center gap-2 text-red-500 hover:text-red-600 font-medium transition-colors text-sm"
                >
                  <AlertCircle size={16} />
                  Kamerani o'chirish
                </button>
              </div>
            )}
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
