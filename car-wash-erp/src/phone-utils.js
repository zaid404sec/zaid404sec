import { parsePhoneNumberFromString } from 'libphonenumber-js';

/**
 * Normalize a customer number without assuming India for every country.
 * Local 10-digit numbers default to IN for compatibility with the current
 * Prime Auto Care customer base. International numbers should include +country
 * code or a country calling code in the entered digits.
 */
export function normalizePhoneToE164(value, defaultCountry = 'IN') {
  const raw = String(value ?? '').trim();
  if (!raw) throw new Error('Enter a customer mobile number.');

  const digits = raw.replace(/\D/g, '');
  let parsed;

  if (raw.startsWith('+')) {
    parsed = parsePhoneNumberFromString(raw);
  } else if (digits.startsWith('00')) {
    parsed = parsePhoneNumberFromString('+' + digits.slice(2));
  } else if (digits.length === 11 && digits.startsWith('0') && defaultCountry === 'IN') {
    // Legacy Indian trunk-prefix input: 0 + ten-digit national number.
    parsed = parsePhoneNumberFromString(digits.slice(1), defaultCountry);
  } else if (digits.length === 10) {
    parsed = parsePhoneNumberFromString(digits, defaultCountry);
  } else if (digits.length >= 11 && digits.length <= 15) {
    parsed = parsePhoneNumberFromString('+' + digits);
  } else {
    parsed = parsePhoneNumberFromString(raw, defaultCountry);
  }

  if (!parsed || !parsed.isValid()) {
    throw new Error('Enter a valid international mobile number with its country code (for example +91 or +971).');
  }
  return parsed.number;
}

export function normalizePhoneDigits(value, defaultCountry = 'IN') {
  return normalizePhoneToE164(value, defaultCountry).replace(/\D/g, '');
}
