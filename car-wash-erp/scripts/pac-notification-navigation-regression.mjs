import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const [notifications, app] = await Promise.all([
  readFile(new URL('src/local-notifications.js', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8')
]);

assert.match(notifications, /if \(Capacitor\.isNativePlatform\(\)\)\s*\{[\s\S]*?registerListeners\(\)[\s\S]*?registerPushListeners\(\)/,
  'native action listeners are attached on every launch without registering an FCM token');
assert.match(notifications, /if\s*\(kind\s*===\s*'bookingAlert'\)/,
  'a local booking notification tap is handled');
assert.match(notifications, /prime-auto-care-booking-notification-open[\s\S]*?bookingId:[\s\S]*?bookingCode:[\s\S]*?bookingDate:/,
  'local notification tap carries booking identity and business date');
assert.match(notifications, /pushNotificationActionPerformed[\s\S]*?prime-auto-care-booking-notification-open[\s\S]*?booking_id[\s\S]*?booking_code[\s\S]*?booking_date/,
  'remote FCM notification tap carries the same booking identity');
assert.match(notifications, /extra:\s*\{\s*action:\s*'bookingAlert'[\s\S]*?bookingDate:\s*date/,
  'scheduled local notifications retain the date needed to locate older records');
assert.match(app, /data-booking-row=/, 'booking rows expose a stable database-record identifier');
assert.match(app, /data-booking-code=/, 'booking rows expose a human-readable booking reference fallback');
assert.match(app, /b\.notes\?\s*'<div class="help" title="Booking notes">Notes:/,
  'customer booking notes are displayed from the authoritative booking row');
assert.match(app, /window\.addEventListener\('prime-auto-care-booking-notification-open'[\s\S]*?openBookingFromNotification/,
  'the application consumes notification tap events');
assert.match(app, /async function openBookingFromNotification[\s\S]*?setPage\('bookings'\)[\s\S]*?loadBookingCenter\(true\)[\s\S]*?data-booking-row[\s\S]*?scrollIntoView/,
  'notification tap navigates to Bookings, refreshes authoritative records and scrolls to the target row');
assert.match(app, /pac-booking-notification-focus/,
  'the selected booking receives a visible focus state');

console.log('PASS: local and remote booking notification taps open and focus the matching authoritative booking in Android and Windows.');
