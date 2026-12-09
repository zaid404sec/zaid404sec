import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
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
  // Capacitor Camera exposes getPhoto(), not takePhoto(). Prompt allows a
  // customer/vehicle image to be selected from the camera or photo library.
  const photo = await Camera.getPhoto({
    quality: 92,
    source: CameraSource.Prompt,
    resultType: CameraResultType.Uri,
    correctOrientation: true,
    saveToGallery: false,
    promptLabelHeader: 'Vehicle number plate',
    promptLabelPhoto: 'Choose from gallery',
    promptLabelPicture: 'Take photo',
  });
  const imagePath = String(photo?.path || '').trim();
  if (!imagePath) throw new Error('The image was selected but Android did not provide a local file path for text reading. Please choose Take photo or select the original image again.');
  const result = await TextRecognition.processImage({
    path: imagePath,
    script: Script.Latin,
  });
  const text = String(result?.text || '');
  return { text, candidates: extractRegistrationCandidates(text) };
}

window.PrimeAutoCareVehicleScanner = Object.freeze({ scan, extractRegistrationCandidates });
