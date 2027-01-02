const EVENT_TEMPLATES = Object.freeze({
  check_in: {
    label: 'Morning / Check-in',
    message: (name, time) => 'Good morning ' + name + '. Your check-in has been recorded at ' + time + '. Have a productive day — PRIME AUTO CARE.'
  },
  lunch_start: {
    label: 'Lunch-out',
    message: (name, time) => 'Hello ' + name + ', your lunch break started at ' + time + '. Please return at your scheduled time.'
  },
  lunch_end: {
    label: 'Lunch-in',
    message: (name, time) => 'Hello ' + name + ', your lunch return has been recorded at ' + time + '.'
  },
  check_out: {
    label: 'Evening / Check-out',
    message: (name, time) => 'Hello ' + name + ', your shift has been completed. Check-out recorded at ' + time + '. Thank you for your work today.'
  }
});

export const ATTENDANCE_MESSAGE_STATUSES = Object.freeze([
  'DRAFT',
  'OPENED_IN_WHATSAPP',
  'OWNER_CONFIRMED_SENT',
  'SKIPPED',
  'FAILED'
]);

export function normalizeAttendanceWhatsappPhone(value) {
  let digits = String(value ?? '').trim().replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) digits = '91' + digits;
  else if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) digits = '91' + digits.slice(1);
  if (digits.length < 8 || digits.length > 15 || !/^[1-9]\d+$/.test(digits)) return '';
  return digits;
}

export function attendanceEventTimestamp(date, time) {
  const day = String(date ?? '').trim();
  const clock = String(time ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(clock)) {
    throw new Error('A valid attendance date and saved HH:mm time are required.');
  }
  const timestamp = new Date(day + 'T' + clock + ':00+05:30').getTime();
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== day) {
    throw new Error('The saved attendance event time is invalid.');
  }
  return timestamp;
}

export function formatAttendanceTimeIST(date, time) {
  const timestamp = attendanceEventTimestamp(date, time);
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(new Date(timestamp));
  return formatted.replace(/\s*(am|pm)$/i, (_, period) => ' ' + period.toUpperCase()) + ' IST';
}

export function attendanceMessageEventKey(event) {
  return [
    String(event?.staff_id ?? event?.staffId ?? ''),
    String(event?.date ?? ''),
    String(event?.event_type ?? event?.eventType ?? ''),
    String(event?.value ?? '')
  ].join('|');
}

export function createAttendanceMessageDrafts(existing = [], events = [], staffRecords = [], options = {}) {
  const messages = (Array.isArray(existing) ? existing : []).map(row => ({ ...row }));
  const known = new Set(messages.map(row => String(row?.eventKey ?? '')).filter(Boolean));
  const staffById = new Map((Array.isArray(staffRecords) ? staffRecords : []).map(staff => [String(staff?.id ?? ''), staff]));
  const now = Number(options.now ?? Date.now());
  const makeId = typeof options.createId === 'function'
    ? options.createId
    : () => {
        const cryptoApi = globalThis.crypto;
        if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID();
        return 'attendance-' + now.toString(36) + '-' + Math.random().toString(36).slice(2, 14);
      };
  let createdCount = 0;

  for (const event of Array.isArray(events) ? events : []) {
    const eventKey = attendanceMessageEventKey(event);
    if (known.has(eventKey)) continue;
    const eventType = String(event?.event_type ?? event?.eventType ?? '');
    const template = EVENT_TEMPLATES[eventType];
    if (!template) throw new Error('Unsupported staff attendance message event: ' + eventType);
    const staffId = String(event?.staff_id ?? event?.staffId ?? '');
    const staff = staffById.get(staffId);
    if (!staff) throw new Error('The selected staff record could not be found for an attendance message.');
    const date = String(event?.date ?? '');
    const timeValue = String(event?.value ?? '');
    const occurredAt = attendanceEventTimestamp(date, timeValue);
    const eventTime = formatAttendanceTimeIST(date, timeValue);
    const staffName = String(staff.name ?? '').trim() || 'Staff member';
    const registeredPhone = String(staff.phone ?? '').trim();
    const whatsappPhone = normalizeAttendanceWhatsappPhone(registeredPhone);
    const status = whatsappPhone ? 'DRAFT' : 'FAILED';
    const message = template.message(staffName, eventTime);
    const record = {
      id: String(makeId()),
      eventKey,
      staffId,
      staffName,
      registeredPhone,
      whatsappPhone,
      date,
      eventType,
      eventLabel: template.label,
      timeValue,
      occurredAt,
      eventTime,
      message,
      status,
      failureReason: whatsappPhone ? '' : 'No valid registered staff mobile number is available. Update the staff phone number and retry this draft.',
      createdAt: now,
      updatedAt: now,
      openedAt: 0,
      confirmedSentAt: 0,
      skippedAt: 0,
      failedAt: whatsappPhone ? 0 : now
    };
    if (!record.id) throw new Error('An attendance message ID could not be generated.');
    messages.push(record);
    known.add(eventKey);
    createdCount++;
  }
  return { messages, createdCount };
}

export const STAFF_ATTENDANCE_MESSAGE_MODEL_VERSION = 1;
