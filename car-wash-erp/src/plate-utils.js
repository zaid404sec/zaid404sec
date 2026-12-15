const normalizePlate = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const digitMap = { O:'0', Q:'0', D:'0', I:'1', L:'1', S:'5', Z:'2', B:'8' };
const mapConfusables = value => String(value || '').replace(/[OQDILSZB]/g, ch => digitMap[ch] || ch);

export function classifyPlateCandidate(value) {
  const plate = normalizePlate(value);
  if (plate.length >= 5 && (/^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{1,4}$/.test(plate) ||
      /^[0-9]{2}BH[0-9]{4}[A-Z]{0,2}$/.test(plate))) {
    return { plate, jurisdiction: 'India', patternScore: 0.91, format: 'Indian registration pattern' };
  }
  // UAE/Dubai plates commonly combine a one-to-three letter category/code
  // with a numeric plate. Other emirates and plate categories vary.
  if (/^(?:[A-Z]{1,3}[0-9]{1,5}|[0-9]{1,5}[A-Z]{1,3})$/.test(plate)) {
    return { plate, jurisdiction: 'UAE / Dubai possible', patternScore: 0.72, format: 'UAE-style alphanumeric candidate' };
  }
  if (/^[A-Z0-9]{5,10}$/.test(plate) && /[A-Z]/.test(plate) && /[0-9]/.test(plate)) {
    return { plate, jurisdiction: 'Other / unclassified', patternScore: 0.42, format: 'Generic alphanumeric candidate' };
  }
  return { plate, jurisdiction: 'Unclassified', patternScore: 0, format: 'Manual review required' };
}

export function extractRegistrationCandidates(text) {
  const source = String(text || '').toUpperCase();
  const candidates = new Set();
  const addCandidate = value => {
    const plate = normalizePlate(value);
    if (classifyPlateCandidate(plate).patternScore > 0) candidates.add(plate);
  };

  const lines = source.split(/[\r\n]+/).map(line => line.trim()).filter(Boolean);
  const variants = new Set([source.replace(/[\r\n]+/g, ' ')]);
  for (let i = 0; i < lines.length; i++) {
    for (let j = i; j < Math.min(lines.length, i + 4); j++) {
      variants.add(lines.slice(i, j + 1).join(' '));
    }
  }

  for (const candidateText of variants) {
    const indian = /(?:^|[^A-Z0-9])([A-Z]{2})[\s-]*([0-9OQD]{1,2})[\s-]*([A-Z]{0,3})[\s-]*([0-9OQDILSZB](?:[\s-]*[0-9OQDILSZB]){0,3})(?=$|[^A-Z0-9])/g;
    let match;
    while ((match = indian.exec(candidateText)) !== null) {
      const state = match[1];
      const district = match[2].replace(/[OQD]/g, ch => digitMap[ch]);
      const series = match[3];
      const serialRaw = match[4].replace(/[^A-Z0-9]/g, '');
      const serial = mapConfusables(serialRaw);
      addCandidate(state + district + series + serial);
      if (series && /[BSZI]$/.test(series)) {
        const shiftedSeries = series.slice(0, -1);
        addCandidate(state + district + shiftedSeries + mapConfusables(series.slice(-1) + serialRaw));
      }
    }

    const bharat = /(?:^|[^A-Z0-9])([0-9OQD]{2})[ -]*BH[ -]*([0-9OQDILSZB](?:[ -]*[0-9OQDILSZB]){3})[ -]*([A-Z]{0,2})(?=$|[^A-Z0-9])/g;
    while ((match = bharat.exec(candidateText)) !== null) {
      addCandidate(match[1].replace(/[OQD]/g, ch => digitMap[ch]) + 'BH' +
        mapConfusables(match[2].replace(/[^A-Z0-9]/g, '')) + match[3]);
    }

    // UAE/Dubai and other international candidates. OCR output is only a
    // suggestion: the staff member must confirm every proposed registration.
    const uae = /(?:^|[^A-Z0-9])([A-Z]{1,3})[\s-]*([0-9]{1,5})(?=$|[^A-Z0-9])/g;
    while ((match = uae.exec(candidateText)) !== null) addCandidate(match[1] + match[2]);
    const uaeReverse = /(?:^|[^A-Z0-9])([0-9]{1,5})[\s-]*([A-Z]{1,3})(?=$|[^A-Z0-9])/g;
    while ((match = uaeReverse.exec(candidateText)) !== null) addCandidate(match[1] + match[2]);
  }


  // OCR may line-wrap or hyphenate a registration. Recombine adjacent tokens
  // into conservative Indian plate candidates before running generic patterns.
  // This avoids treating "GJ05" (state + district only) as a complete plate.
  const ocrTokens = source.split(/[^A-Z0-9]+/).filter(Boolean);
  for (let start = 0; start < ocrTokens.length; start++) {
    let compact = '';
    for (let end = start; end < Math.min(ocrTokens.length, start + 7); end++) {
      compact += ocrTokens[end];
      const candidate = compact;
      const match = candidate.match(/^([A-Z]{2})([0-9OQD]{1,2})([A-Z]{0,3})([0-9OQDILSZB]{1,4})$/);
      if (!match || candidate.length < 5) continue;
      const state = match[1];
      const district = match[2].replace(/[OQD]/g, ch => digitMap[ch]);
      const series = match[3];
      const serial = mapConfusables(match[4]);
      addCandidate(state + district + series + serial);
    }
  }

  // Conservative one-token fallback for other supported countries.
  for (const token of source.split(/[^A-Z0-9]+/).filter(Boolean)) {
    if (/^[A-Z0-9]{5,10}$/.test(token) && /[A-Z]/.test(token) && /[0-9]/.test(token)) addCandidate(token);
  }
  return [...candidates];
}

export function describePlateCandidates(candidates) {
  return (Array.isArray(candidates) ? candidates : []).map(candidate => ({
    ...classifyPlateCandidate(candidate),
    requiresHumanConfirmation: true
  }));
}
