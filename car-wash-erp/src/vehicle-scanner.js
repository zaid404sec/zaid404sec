import { Capacitor } from '@capacitor/core';
import { Camera, CameraDirection, CameraResultType, CameraSource, MediaTypeSelection } from '@capacitor/camera';
import { Script, TextRecognition } from '@capacitor-mlkit/text-recognition';

import { extractRegistrationCandidates, describePlateCandidates } from './plate-utils.js';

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
  let currentApiError = '';

  // Primary path: Capacitor Camera 8.1+ returns MediaResult.uri on native Android.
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
    if (!imagePath) {
      const fields = image && typeof image === 'object' ? Object.keys(image).join(', ') : 'no image result';
      throw new Error('Camera returned no local URI. Result fields: '+fields);
    }
  } catch (error) {
    currentApiError = String(error?.message || error || 'Camera 8.1 API failed');
  }

  // Compatibility path: older Camera.getPhoto() returns Photo.path for Uri results.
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
      if (!imagePath) {
        const fields = image && typeof image === 'object' ? Object.keys(image).join(', ') : 'no image result';
        throw new Error('Legacy Camera returned no Photo.path. Result fields: '+fields);
      }
    } catch (error) {
      const legacyError = String(error?.message || error || 'Legacy Camera API failed');
      throw new Error('Unable to obtain a local vehicle photo for plate recognition. Current Camera API: '+currentApiError+'. Legacy Camera API: '+legacyError);
    }
  }

  const text = await readRecognizedText(imagePath);
  const candidates = extractRegistrationCandidates(text);
  return { text, candidates, candidateDetails: describePlateCandidates(candidates), staffConfirmationRequired: true };
}

window.PrimeAutoCareVehicleScanner = Object.freeze({ scan, extractRegistrationCandidates, describePlateCandidates });
