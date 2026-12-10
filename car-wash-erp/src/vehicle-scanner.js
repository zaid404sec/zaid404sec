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
    if (/^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}$/.test(plate) ||
        /^\d{2}BH\d{4}[A-Z]{0,2}$/.test(plate)) candidates.add(plate);
  };

  // ML Kit may return the registration across two or more visual lines, for
  // example "GJ 05" on line one and "AV-8-6-6-0" on line two. Keep the raw
  // line boundaries for diagnostics, but also join alphanumeric plate text.
  const lines = source.split(/[\r\n]+/).map(line => line.replace(/[^A-Z0-9]/g, '')).filter(Boolean);
  const compact = source.replace(/[^A-Z0-9]/g, '');
  const variants = new Set([compact]);

  // Combine neighbouring OCR lines: registration plates are often printed
  // on two rows, while nearby HSRP/IND text may be recognised separately.
  for (let i = 0; i < lines.length; i++) {
    let joined = '';
    for (let j = i; j < Math.min(lines.length, i + 4); j++) {
      joined += lines[j];
      if (joined.length >= 7 && joined.length <= 14) variants.add(joined);
    }
  }

  // OCR occasionally confuses glyphs that look alike. Apply substitutions
  // only to numeric slots of a candidate, never to the whole OCR document.
  for (const candidateText of variants) {
    const standard = /([A-Z]{2})([0-9OQD]{1,2})([A-Z0-9]{1,7})/g;
    let match;
    while ((match = standard.exec(candidateText)) !== null) {
      const state = match[1];
      const district = match[2].replace(/[OQD]/g, ch => ({O:'0',Q:'0',D:'0'}[ch]));
      const tail = match[3];
      // Try each legal series/serial boundary. This deliberately preserves
      // both interpretations when OCR reads a numeric 8 as B (e.g. AVB660):
      // AV + 8660 and AVB + 660 are both retained for staff confirmation.
      for (let seriesLength = 0; seriesLength <= 3; seriesLength++) {
        const series = tail.slice(0, seriesLength);
        const serialRaw = tail.slice(seriesLength);
        if (!/^[A-Z]*$/.test(series) || serialRaw.length < 1 || serialRaw.length > 4 ||
            !/^[0-9OQDILSZB]+$/.test(serialRaw)) continue;
        const serial = serialRaw.replace(/[OQDILSZB]/g, ch => ({O:'0',Q:'0',D:'0',I:'1',L:'1',S:'5',Z:'2',B:'8'}[ch]));
        addCandidate(state + district + series + serial);
      }
    }
    const bharat = /([0-9OQD]{2})BH([0-9OQDILSZB]{4})([A-Z]{0,2})/g;
    while ((match = bharat.exec(candidateText)) !== null) {
      const year = match[1].replace(/[OQD]/g, '0');
      const serial = match[2].replace(/[OQDILSZB]/g, ch => ({O:'0',Q:'0',D:'0',I:'1',L:'1',S:'5',Z:'2',B:'8'}[ch]));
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
