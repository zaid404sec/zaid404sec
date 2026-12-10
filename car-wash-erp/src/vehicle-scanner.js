import { Capacitor } from '@capacitor/core';
import { Camera, CameraDirection, CameraResultType, CameraSource, MediaTypeSelection } from '@capacitor/camera';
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

function normalizeNativeImageUri(image) {
  const candidates = [image?.uri, image?.path];
  for (const value of candidates) {
    const raw = String(value || '').trim();
    if (!raw) continue;
    if (/^(file:|content:)/i.test(raw)) return raw;
    // Some Android camera providers return an absolute app-local path instead of a URI.
    if (raw.startsWith('/')) return 'file://' + raw;
  }

  // Capacitor webPath is a WebView URL. Only unwrap the local-file bridge URL;
  // never pass an arbitrary remote HTTP URL to ML Kit.
  const webPath = String(image?.webPath || '').trim();
  if (webPath) {
    try {
      const parsed = new URL(webPath);
      if ((parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
          /^https?:$/.test(parsed.protocol)) {
        const marker = '/_capacitor_file_/';
        const markerIndex = parsed.pathname.indexOf(marker);
        if (markerIndex >= 0) {
          const localPath = decodeURIComponent(parsed.pathname.slice(markerIndex + marker.length));
          if (localPath.startsWith('/')) return 'file://' + localPath;
        }
      }
    } catch (_) {
      // A malformed preview URL is ignored; the explicit URI/path checks below decide.
    }
  }
  return '';
}

async function readRecognizedText(imagePath) {
  const result = await TextRecognition.processImage({
    path: imagePath,
    script: Script.Latin,
  });
  return String(result?.text || '');
}

async function scan() {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('Automatic plate reading is available in the Android app. On Windows or the website, enter the registration manually.');
  }

  const useCamera = window.confirm('Take a new vehicle photo? Press OK for camera, or Cancel to choose an image from your gallery.');
  let image;
  let imagePath = '';
  let primaryError = '';

  // Use the current Capacitor 8.1+ MediaResult API first.
  // Native MediaResult.uri is the full file URI required by ML Kit.
  try {
    if (useCamera) {
      image = await Camera.takePhoto({
        quality: 94,
        cameraDirection: CameraDirection.Rear,
        saveToGallery: false,
        includeMetadata: true,
      });
    } else {
      const selection = await Camera.chooseFromGallery({
        quality: 94,
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: false,
        includeMetadata: true,
      });
      image = selection?.results?.[0];
      if (!image) throw new Error('No vehicle photograph was selected.');
    }
    imagePath = normalizeNativeImageUri(image);
  } catch (error) {
    primaryError = String(error?.message || error || 'Capacitor Camera 8.1 API failed');
  }

  // Compatibility fallback for Android camera providers where only the
  // deprecated Photo.path result is returned. This is a fallback, not the
  // primary API, and its path is normalized using the same URI checks.
  if (!imagePath) {
    try {
      image = await Camera.getPhoto({
        quality: 94,
        source: useCamera ? CameraSource.Camera : CameraSource.Photos,
        resultType: CameraResultType.Uri,
        direction: CameraDirection.Rear,
        saveToGallery: false,
        correctOrientation: true,
      });
      imagePath = normalizeNativeImageUri(image);
    } catch (error) {
      const secondary = String(error?.message || error || 'Legacy Camera API failed');
      throw new Error('Both Android camera APIs failed. Current Camera API: '+primaryError+'. Legacy Camera API: '+secondary);
    }
  }

  if (!imagePath) {
    try {
      if (useCamera) {
        image = await Camera.takePhoto({
          quality: 94,
          cameraDirection: CameraDirection.Rear,
          saveToGallery: false,
          includeMetadata: true,
        });
      } else {
        const selection = await Camera.chooseFromGallery({
          quality: 94,
          mediaType: 0,
          allowMultipleSelection: false,
        });
        image = selection?.results?.[0];
      }
      imagePath = normalizeNativeImageUri(image);
    } catch (error) {
      const secondary = String(error?.message || error || 'New camera API failed');
      throw new Error('The camera/gallery could not provide a local image for plate recognition. '+(primaryError?'Legacy camera: '+primaryError+'. ':'')+'New camera: '+secondary);
    }
  }

  if (!imagePath) {
    const keys = image && typeof image === 'object' ? Object.keys(image).join(', ') : 'no image result';
    throw new Error('The camera returned an image without a usable local file URI. Returned fields: '+keys+'. Retake the photo or choose the original image from the gallery.');
  }

  const text = await readRecognizedText(imagePath);
  return { text, candidates: extractRegistrationCandidates(text) };
}

window.PrimeAutoCareVehicleScanner = Object.freeze({ scan, extractRegistrationCandidates });
