import { Capacitor } from '@capacitor/core';
import { Camera, CameraDirection } from '@capacitor/camera';
import { Script, TextRecognition } from '@capacitor-mlkit/text-recognition';

function normalizePlate(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function extractRegistrationCandidates(text) {
  const source = String(text || '').toUpperCase();
  const candidates = new Set();
  const standard = /(?:^|[^A-Z0-9])([A-Z]{2})\s*(\d{1,2})\s*([A-Z]{1,3})\s*(\d{1,4})(?=$|[^A-Z0-9])/g;
  const bharat = /(?:^|[^A-Z0-9])(\d{2})\s*BH\s*(\d{4})\s*([A-Z]{1,2})?(?=$|[^A-Z0-9])/g;
  let match;
  while ((match = standard.exec(source)) !== null) {
    const value = normalizePlate(match.slice(1).join(''));
    if (/^[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{1,4}$/.test(value)) candidates.add(value);
  }
  while ((match = bharat.exec(source)) !== null) {
    const value = normalizePlate(match[1] + 'BH' + match[2] + (match[3] || ''));
    if (/^\d{2}BH\d{4}[A-Z]{0,2}$/.test(value)) candidates.add(value);
  }
  return [...candidates];
}

async function scan() {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('Automatic plate reading is available in the Android app. On Windows or the website, enter the registration manually.');
  }
  const photo = await Camera.takePhoto({
    quality: 92,
    cameraDirection: CameraDirection.Rear,
    correctOrientation: true,
    saveToGallery: false,
  });
  if (!photo?.uri) throw new Error('The camera did not return a readable image. Please try again.');
  const result = await TextRecognition.processImage({
    path: photo.uri,
    script: Script.Latin,
  });
  const text = String(result?.text || '');
  return { text, candidates: extractRegistrationCandidates(text) };
}

window.PrimeAutoCareVehicleScanner = Object.freeze({ scan, extractRegistrationCandidates });
