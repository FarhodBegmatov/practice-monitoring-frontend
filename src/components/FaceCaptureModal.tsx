import React, { useRef, useEffect, useState } from 'react';
import * as faceapi from 'face-api.js';
import { Camera, X, Check, Loader2, AlertCircle } from 'lucide-react';
import { loadModels } from '../faceApi';

interface FaceCaptureModalProps {
  onClose: () => void;
  onCapture: (descriptor: string) => void;
}

const FaceCaptureModal: React.FC<FaceCaptureModalProps> = ({ onClose, onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isModelsLoading, setIsModelsLoading] = useState(true);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'scanning' | 'detected' | 'captured'>('scanning');

  useEffect(() => {
    const initModels = async () => {
      try {
        await loadModels();
        setIsModelsLoading(false);
        startVideo();
      } catch (err: any) {
        console.error("Modellarni yuklashda xato:", err);
        if (err.message && err.message.includes('shape')) {
          setError("Face-API model fayllari buzilgan yoki versiya mos kelmadi. TinyFaceDetector modellarini o'rnatish tavsiya etiladi.");
        } else {
          setError("Face-API modellarini yuklab bo'lmadi: " + err.message);
        }
      }
    };

    initModels();

    return () => {
      stopVideo();
    };
  }, []);

  const startVideo = () => {
    setError(null);
    navigator.mediaDevices.getUserMedia({ video: {} })
      .then(stream => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setIsCameraReady(true);
        }
      })
      .catch(err => {
        console.error("Kameraga kirishda xato:", err);
        if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setError("Kamera qurilmasi topilmadi. Iltimos, kamera mavjudligini tekshiring.");
        } else if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setError("Kameraga ruxsat berilmagan. Brauzer sozlamalaridan ruxsat bering.");
        } else {
          setError("Kameraga ulanishda xatolik yuz berdi: " + err.message);
        }
      });
  };

  const stopVideo = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleCapture = async () => {
    if (!videoRef.current || !isCameraReady) return;

    setStatus('scanning');
    try {
      const detection = await faceapi.detectSingleFace(
        videoRef.current, 
        new faceapi.SsdMobilenetv1Options()
      ).withFaceLandmarks().withFaceDescriptor();

      if (detection) {
        const descriptorArray = Array.from(detection.descriptor);
        const descriptorString = JSON.stringify(descriptorArray);
        onCapture(descriptorString);
        setStatus('captured');
        setTimeout(() => onClose(), 1000);
      } else {
        setError("Yuz aniqlanmadi. Iltimos, kameraga qarab turing.");
      }
    } catch (err) {
      console.error("Capture xatosi:", err);
      setError("Yuzni skanerlashda xatolik yuz berdi.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-100 p-4 backdrop-blur-md">
      <div className="bg-white rounded-2xl overflow-hidden w-full max-w-lg shadow-2xl">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Camera size={20} className="text-blue-600" />
            Yuzni skanerlash
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>

        <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
          {error ? (
            <div className="text-center p-6 text-white">
              <AlertCircle size={48} className="mx-auto mb-4 text-red-500" />
              <p className="font-medium">{error}</p>
              <button 
                onClick={startVideo}
                className="mt-4 px-4 py-2 bg-blue-600 rounded-lg text-sm"
              >
                Qayta urinish
              </button>
            </div>
          ) : isModelsLoading ? (
            <div className="text-center text-white">
              <Loader2 size={40} className="animate-spin mx-auto mb-2 text-blue-500" />
              <p>Modellar yuklanmoqda...</p>
            </div>
          ) : (
            <>
              <video 
                ref={videoRef} 
                autoPlay 
                muted 
                className="w-full h-full object-cover mirror"
                style={{ transform: 'scaleX(-1)' }}
              />
              <div className="absolute inset-0 border-2 border-dashed border-blue-400/50 pointer-events-none rounded-full m-8 opacity-50"></div>
              
              {status === 'captured' && (
                <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center backdrop-blur-[2px]">
                  <div className="bg-white p-4 rounded-full text-green-600 shadow-xl">
                    <Check size={48} strokeWidth={3} />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-6 bg-gray-50">
          <p className="text-sm text-gray-500 mb-6 text-center italic">
            Yuzingizni kadr markazida tuting va yaxshi yoritilgan joyda bo'ling.
          </p>
          
          <div className="flex gap-3">
            <button 
              onClick={onClose}
              className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-100 transition-all active:scale-95"
            >
              Bekor qilish
            </button>
            <button 
              onClick={handleCapture}
              disabled={isModelsLoading || !isCameraReady || status === 'captured'}
              className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2 active:scale-95"
            >
              {status === 'scanning' ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
              <span>{status === 'captured' ? "Skanerlandi" : "Skanerlash"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FaceCaptureModal;
