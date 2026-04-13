import * as faceapi from 'face-api.js';

export const loadModels = async () => {
  // 1. Yo'lni aniqlashtiramiz
  const MODEL_URL = '/models'; 
  
  try {
    console.log("Modellar yuklanishi boshlandi...");

    // 2. Manifest fayllari haqiqatda borligini tekshirish (Debug)
    const manifests = [
      `${MODEL_URL}/ssd_mobilenetv1_model-weights_manifest.json`,
      `${MODEL_URL}/face_landmark_68_model-weights_manifest.json`,
      `${MODEL_URL}/face_recognition_model-weights_manifest.json`
    ];

    for (const url of manifests) {
      const res = await fetch(url);
      const contentType = res.headers.get('content-type');
      if (!res.ok || (contentType && contentType.includes('text/html'))) {
        throw new Error(`Manifest topilmadi yoki xato (HTML qaytdi): ${url}`);
      }
    }

    // 3. Yuklash (Asosiy qism)
    await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);

    console.log("Barcha modellar muvaffaqiyatli yuklandi!");
  } catch (error: any) {
    console.error("Modellarni yuklashda texnik xato yuz berdi:", error);
    throw error;
  }
};