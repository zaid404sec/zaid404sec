import { Capacitor } from '@capacitor/core';
import { Camera } from '@capacitor/camera';
import { TextRecognition, Script } from '@capacitor-mlkit/text-recognition';

// India vehicle registrations (standard state/RTO/series/number and Bharat series).
// OCR suggestions are candidates only; the operator must review before saving.
export function extractIndianVehicleNumbers(recognizedText, blocks = []) {
  const segments = [
    String(recognizedText || ''),
    ...(Array.isArray(blocks) ? blocks.map((block) => String(block?.text || '')) : []),
  ];
  const candidates = new Set();

  for (const segment of segments) {
    const compact = segment.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const patterns = [
      /[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{3,4}/g,
      /[0-9]{2}BH[0-9]{4}[A-Z]{1,2}/g,
    ];

    for (const pattern of patterns) {
      for (const match of compact.matchAll(pattern)) {
        const value = match[0];
        if (value.length >= 7 && value.length <= 11) candidates.add(value);
      }
    }
  }

  return [...candidates].sort((a, b) => a.localeCompare(b));
}

export async function scanIndianVehiclePlate() {
  if (Capacitor.getPlatform() !== 'android') {
    throw new Error('Number-plate scanning is available in the Android app. You can still enter the vehicle number manually on this device.');
  }

  // Camera photo is processed locally by ML Kit; no image is uploaded.
  const photo = await Camera.takePhoto({
    quality: 95,
    targetWidth: 1920,
    targetHeight: 1080,
    correctOrientation: true,
    saveToGallery: false,
  });

  if (!photo?.uri) throw new Error('The camera did not return a readable image. Please try again.');

  const result = await TextRecognition.processImage({
    path: photo.uri,
    script: Script.Latin,
  });

  const candidates = extractIndianVehicleNumbers(result?.text || '', result?.blocks || []);
  return {
    text: String(result?.text || ''),
    candidates,
    scannedAt: new Date().toISOString(),
  };
}

window.PrimeAutoCarePlateScanner = {
  scanIndianVehiclePlate,
  extractIndianVehicleNumbers,
};
