import { Capacitor } from '@capacitor/core';
import { Camera, CameraDirection, CameraResultType, CameraSource, MediaTypeSelection } from '@capacitor/camera';
import { Script, TextRecognition } from '@capacitor-mlkit/text-recognition';

function normalizePlate(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function extractRegistrationCandidates(text) {
  const source = String(text || '').toUpperCase();
  const candidates = new Set();
  const addCandidate = value => {
    const plate = normalizePlate(value);
    if (/^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{1,4}$/.test(plate) ||
        /^[0-9]{2}BH[0-9]{4}[A-Z]{0,2}$/.test(plate)) candidates.add(plate);
  };
  const lines = source.split(/[\r\n]+/).map(line => line.trim()).filter(Boolean);
  const variants = new Set([source.replace(/[\r\n]+/g, ' ')]);
  for (let i = 0; i < lines.length; i++) {
    for (let j = i; j < Math.min(lines.length, i + 4); j++) {
      variants.add(lines.slice(i, j + 1).join(' '));
    }
  }

  for (const candidateText of variants) {
    const standard = /(?:^|[^A-Z0-9])([A-Z]{2})[\s-]*([0-9OQD]{1,2})[\s-]*([A-Z]{0,3})[\s-]*([0-9OQDILSZB](?:[\s-]*[0-9OQDILSZB]){0,3})(?=$|[^A-Z0-9])/g;
    let match;
    while ((match = standard.exec(candidateText)) !== null) {
      const state = match[1];
      const district = match[2].replace(/[OQD]/g, ch => ({O:'0',Q:'0',D:'0'}[ch]));
      const series = match[3];
      const serialRaw = match[4].replace(/[^A-Z0-9]/g, '');
      const serial = serialRaw.replace(/[OQDILSZB]/g, ch => ({O:'0',Q:'0',D:'0',I:'1',L:'1',S:'5',Z:'2',B:'8'}[ch]));
      addCandidate(state + district + series + serial);
      // A final B/S/Z/I can be misread as a series letter when it is actually
      // the first digit of the lower-row serial (e.g. AVB660 => AV8660).
      if (series && /[BSZI]$/.test(series)) {
        const shiftedSeries = series.slice(0, -1);
        const shiftedSerial = series.slice(-1) + serialRaw;
        const mapped = shiftedSerial.replace(/[OQDILSZB]/g, ch => ({O:'0',Q:'0',D:'0',I:'1',L:'1',S:'5',Z:'2',B:'8'}[ch]));
        addCandidate(state + district + shiftedSeries + mapped);
      }
    }
    const bharat = /(?:^|[^A-Z0-9])([0-9OQD]{2})[ -]*BH[ -]*([0-9OQDILSZB](?:[ -]*[0-9OQDILSZB]){3})[ -]*([A-Z]{0,2})(?=$|[^A-Z0-9])/g;
    while ((match = bharat.exec(candidateText)) !== null) {
      const year = match[1].replace(/[OQD]/g, '0');
      const serial = match[2].replace(/[^A-Z0-9]/g, '').replace(/[OQDILSZB]/g, ch => ({O:'0',Q:'0',D:'0',I:'1',L:'1',S:'5',Z:'2',B:'8'}[ch]));
      addCandidate(year + 'BH' + serial + match[3]);
    }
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
  return { text, candidates: extractRegistrationCandidates(text) };
}

window.PrimeAutoCareVehicleScanner = Object.freeze({ scan, extractRegistrationCandidates });
