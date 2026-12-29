import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { NATIVE_PUSH_CONFIGURED } from './push-config.js';

const OPENING_REMINDER_ID = 725401;
const TEST_REMINDER_ID = 725402;
const STAFF_ATTENDANCE_REMINDER_ID = 725403;
const STAFF_OUTSTANDING_REMINDER_ID = 725404;
const CHANNEL_ID = 'prime-auto-care-opening-reminder-v2';
const BOOKING_ALERT_CHANNEL_ID = 'prime-auto-care-booking-alerts-v2';
const INDIA_TIME_ZONE = 'Asia/Kolkata';
const INDIA_OFFSET = 330;
let listenerRegistered = false;
let pushListenersRegistered = false;
let pushRegistrationRequested = false;

function indiaParts(now = new Date()) {
  const shifted = new Date(now.getTime() + INDIA_OFFSET * 60000);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth(), day: shifted.getUTCDate() };
}
function nextIndiaTime(time = '07:50', now = new Date()) {
  const match = String(time).match(/^([0-9]{2}):([0-9]{2})$/);
  if (!match) throw new Error('Choose a valid reminder time.');
  const parts = indiaParts(now);
  let utc = Date.UTC(parts.year, parts.month, parts.day, Number(match[1]), Number(match[2])) - INDIA_OFFSET * 60000;
  if (utc <= now.getTime()) utc += 86400000;
  return new Date(utc);
}
function deviceTimeForIndia(time = '07:50', now = new Date()) {
  const [hour, minute] = String(time).split(':').map(Number);
  const offset = -now.getTimezoneOffset();
  const total = ((hour * 60 + minute + offset - INDIA_OFFSET) % 1440 + 1440) % 1440;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}
function displayIndiaTime(date) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: INDIA_TIME_ZONE, weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true }).format(date) + ' IST';
}
async function registerListeners() {
  if (listenerRegistered || !Capacitor.isNativePlatform()) return;
  listenerRegistered = true;
  await LocalNotifications.addListener('localNotificationActionPerformed', action => {
    const kind=String(action?.notification?.extra?.action||'');
    if(kind==='openingAnnouncement')window.dispatchEvent(new CustomEvent('prime-auto-care-opening-reminder'));
    if(kind==='staffAttendanceReminder')window.dispatchEvent(new CustomEvent('prime-auto-care-staff-attendance-reminder'));
    if(kind==='staffOutstandingReminder')window.dispatchEvent(new CustomEvent('prime-auto-care-staff-outstanding-reminder'));
    if(kind==='bookingAlert'){
      const extra=action?.notification?.extra||{};
      window.dispatchEvent(new CustomEvent('prime-auto-care-booking-notification-open',{detail:{
        bookingId:String(extra.bookingId||''),bookingCode:String(extra.bookingCode||''),bookingDate:String(extra.bookingDate||'')
      }}));
    }
  });
  await LocalNotifications.addListener('localNotificationReceived', notification => {
    if (notification?.id === OPENING_REMINDER_ID) window.dispatchEvent(new CustomEvent('prime-auto-care-opening-reminder-received'));
    if (notification?.id === STAFF_ATTENDANCE_REMINDER_ID) window.dispatchEvent(new CustomEvent('prime-auto-care-staff-attendance-reminder-received'));
    if (notification?.id === STAFF_OUTSTANDING_REMINDER_ID) window.dispatchEvent(new CustomEvent('prime-auto-care-staff-outstanding-reminder-received'));
  });
}

async function registerPushListeners() {
  if (pushListenersRegistered || !Capacitor.isNativePlatform()) return;
  pushListenersRegistered = true;
  try {
    await PushNotifications.addListener('registration', token => {
      const value = String(token?.value || '').trim();
      if (value) window.dispatchEvent(new CustomEvent('prime-auto-care-push-token', { detail: { token: value, platform: 'android' } }));
    });
    await PushNotifications.addListener('registrationError', error => {
      window.dispatchEvent(new CustomEvent('prime-auto-care-push-registration-error', {
        detail: { message: String(error?.error || 'Firebase push registration is not configured on this build.') }
      }));
    });
    await PushNotifications.addListener('pushNotificationReceived', notification => {
      const data = notification?.data || {};
      window.dispatchEvent(new CustomEvent('prime-auto-care-push-received', { detail: data }));
      if (data.event_id) window.dispatchEvent(new CustomEvent('washdesk-booking-notification', { detail: { id: String(data.event_id), event_type: String(data.event_type || 'booking_created') } }));
    });
    await PushNotifications.addListener('pushNotificationActionPerformed', action => {
      const data = action?.notification?.data || {};
      window.dispatchEvent(new CustomEvent('prime-auto-care-booking-notification-open', {
        detail: { bookingId: String(data.booking_id || ''), bookingCode: String(data.booking_code || ''), bookingDate: String(data.booking_date || '') }
      }));
    });
  } catch (error) {
    pushListenersRegistered = false;
    throw error;
  }
}
async function requestNativePushRegistration() {
  // Capacitor's Android PushNotifications.register() asks the native Firebase SDK
  // for an FCM token. Without a validated google-services.json, that native call
  // can terminate the process instead of returning a JavaScript error. Keep the
  // local booking-notification path independent from Firebase setup.
  if (!NATIVE_PUSH_CONFIGURED) {
    pushRegistrationRequested = false;
    return {
      pushRegistrationRequested: false,
      pushSetupRequired: true,
      pushError: 'Firebase Android configuration is not included in this build. Local booking notifications remain available.'
    };
  }

  try {
    let permission = await PushNotifications.checkPermissions();
    if (permission.receive === 'prompt') permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') return { pushPermissionDenied: true, pushSetupRequired: false };
    await registerPushListeners();
    await PushNotifications.register();
    pushRegistrationRequested = true;
    return { pushRegistrationRequested: true, pushSetupRequired: false };
  } catch (error) {
    pushRegistrationRequested = false;
    return { pushRegistrationRequested: false, pushSetupRequired: true, pushError: String(error?.message || 'Firebase push registration failed. Local notifications remain available.') };
  }
}

async function ensureBookingAlertChannel() {
  try {
    await LocalNotifications.createChannel({
      id: BOOKING_ALERT_CHANNEL_ID,
      name: 'Customer booking alerts',
      description: 'New customer and urgent booking requests for Prime Auto Care',
      importance: 5,
      sound: 'prime_booking_alert.wav',
      vibration: true
    });
  } catch (error) {
    if (!String(error?.message || '').toLowerCase().includes('already')) throw error;
  }
}
function bookingNotificationId(value) {
  const input = String(value || Date.now());
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2000000000 + 1;
}
export async function requestBookingAlertPermission() {
  if (Capacitor.isNativePlatform()) {
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
    if (permission.display === 'granted') {
      await registerListeners();
      await ensureBookingAlertChannel();
      const push = await requestNativePushRegistration();
      return {
        supported: true,
        permissionGranted: true,
        permissionDenied: false,
        pushRegistrationRequested: !!push.pushRegistrationRequested,
        pushPermissionDenied: !!push.pushPermissionDenied,
        pushSetupRequired: !!push.pushSetupRequired,
        pushError: push.pushError || ''
      };
    }
    return { supported: true, permissionGranted: false, permissionDenied: true, pushSetupRequired: false };
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { supported: false, reason: 'This browser does not support desktop notifications.' };
  }
  let permission = window.Notification.permission;
  if (permission === 'default') permission = await window.Notification.requestPermission();
  return {
    supported: true,
    permissionGranted: permission === 'granted',
    permissionDenied: permission === 'denied'
  };
}
export async function sendBookingAlertNotification(booking = {}) {
  const urgent = booking.is_urgent === true;
  const eventType = String(booking.event_type || 'booking_created');
  const titles = {
    booking_created: urgent ? 'URGENT BOOKING · Prime Auto Care' : 'New booking · Prime Auto Care',
    booking_confirmed: 'BOOKING ACCEPTED · Prime Auto Care',
    booking_rejected: 'BOOKING REJECTED · Prime Auto Care',
    booking_cancelled: 'BOOKING CANCELLED · Prime Auto Care'
  };
  const title = titles[eventType] || 'Booking update · Prime Auto Care';
  const bookingCode = String(booking.booking_code || '').slice(0, 40);
  const customer = String(booking.customer_name || 'Customer').slice(0, 60);
  const vehicle = String(booking.vehicle_number || 'Vehicle').slice(0, 20);
  const service = String(booking.service_type || 'Wash service').slice(0, 40);
  const date = String(booking.booking_date || '').slice(0, 10);
  const time = String(booking.start_time || '').slice(0, 5);
  const actor = String(booking.actor_label || '').slice(0, 60);
  const body = [bookingCode, customer, vehicle, service, date + (time ? ' ' + time : ''), actor ? 'By ' + actor : ''].filter(Boolean).join(' · ').slice(0, 240);
  const id = bookingNotificationId(booking.id || booking.booking_code || (customer + vehicle + date + time));

  if (Capacitor.isNativePlatform()) {
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') return { supported: true, permissionRequired: permission.display === 'prompt' || permission.display === 'prompt-with-rationale', permissionDenied: permission.display === 'denied' };
    await registerListeners();
    await ensureBookingAlertChannel();
    await LocalNotifications.schedule({ notifications: [{
      id,
      title,
      body,
      channelId: BOOKING_ALERT_CHANNEL_ID,
      sound: 'prime_booking_alert.wav',
      autoCancel: true,
      extra: { action: 'bookingAlert', bookingId: String(booking.booking_id || booking.id || ''), bookingCode, bookingDate: date, isUrgent: urgent },
      schedule: { at: new Date(Date.now() + 250), allowWhileIdle: true }
    }]});
    return { supported: true, scheduled: true, id };
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { supported: false, reason: 'This browser does not support desktop notifications.' };
  }
  if (window.Notification.permission === 'default') return { supported: true, permissionRequired: true };
  if (window.Notification.permission !== 'granted') return { supported: true, permissionDenied: true };

  const notification = new window.Notification(title, {
    body,
    tag: 'prime-auto-care-booking-' + id,
    renotify: true,
    icon: './prime-auto-care-icon-192.png',
    badge: './prime-auto-care-icon-192.png',
    data: { bookingId: String(booking.booking_id || ''), bookingCode }
  });
  notification.onclick = () => {
    try { window.focus(); } catch { /* foregrounding is browser-controlled */ }
    window.dispatchEvent(new CustomEvent('prime-auto-care-booking-notification-open', {
      detail: { bookingId: String(booking.booking_id || ''), bookingCode }
    }));
    notification.close();
  };
  return { supported: true, scheduled: true, id };
}
async function ensureChannel() {
  try {
    await LocalNotifications.createChannel({ id: CHANNEL_ID, name: 'Prime Auto Care reminders', description: 'Daily opening reminders and important business notifications', importance: 4, sound: 'prime_booking_alert.wav', vibration: true });
  } catch (error) {
    if (!String(error?.message || '').toLowerCase().includes('already')) throw error;
  }
}
export async function getReminderStatus({ enabled = true, time = '07:50' } = {}) {
  if (!Capacitor.isNativePlatform()) return { supported: false, enabled: false };
  const permission = await LocalNotifications.checkPermissions();
  const pending = await LocalNotifications.getPending();
  const scheduled = (pending?.notifications || []).some(item => item.id === OPENING_REMINDER_ID);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown';
  return { supported: true, enabled: !!enabled && scheduled && permission.display === 'granted', scheduled, permissionDenied: permission.display !== 'granted', timezone, timezoneMatchesIndia: timezone === INDIA_TIME_ZONE, nextRun: displayIndiaTime(nextIndiaTime(time)), exactTime: '07:50 AM Asia/Kolkata' };
}
export async function sendTestNotification() {
  if (!Capacitor.isNativePlatform()) return { supported: false };
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
  if (permission.display !== 'granted') return { supported: true, permissionDenied: true };
  await ensureChannel();
  await LocalNotifications.cancel({ notifications: [{ id: TEST_REMINDER_ID }] });
  await LocalNotifications.schedule({ notifications: [{ id: TEST_REMINDER_ID, title: 'Prime Auto Care · Test notification', body: 'Your phone can display Prime Auto Care notifications.', channelId: CHANNEL_ID, schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, autoCancel: true, extra: { action: 'testNotification' } }] });
  return { supported: true, scheduled: true };
}
export async function scheduleOpeningReminder({ enabled, time = '07:50', businessName, openingTime, closingTime, address, phone, requestPermission = true }) {
  if (!Capacitor.isNativePlatform()) return { supported: false, enabled: false };
  await LocalNotifications.cancel({ notifications: [{ id: OPENING_REMINDER_ID }] });
  if (!enabled) return { supported: true, enabled: false, timezone: INDIA_TIME_ZONE };
  const match = String(time || '07:50').match(/^([0-9]{2}):([0-9]{2})$/);
  if (!match) throw new Error('Choose a valid daily reminder time.');
  if (Number(match[1]) > 23 || Number(match[2]) > 59) throw new Error('Choose a valid daily reminder time.');
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted' && requestPermission) permission = await LocalNotifications.requestPermissions();
  if (permission.display !== 'granted') return { supported: true, enabled: false, permissionDenied: true };
  await registerListeners(); await ensureChannel();
  const local = deviceTimeForIndia(match[1] + ':' + match[2]);
  const business = String(businessName || 'Prime Auto Care');
  const hours = openingTime && closingTime ? "Today's hours: " + openingTime + '–' + closingTime + '.' : 'Prepare today’s opening announcement.';
  const place = address ? ' Location: ' + address + '.' : '', contact = phone ? ' Contact: ' + phone + '.' : '';
  await LocalNotifications.schedule({ notifications: [{
    id: OPENING_REMINDER_ID, title: business + ' · Opening announcement',
    body: hours + place + contact + ' Tap to prepare and share the message.', channelId: CHANNEL_ID, autoCancel: true,
    extra: { action: 'openingAnnouncement', timeZone: INDIA_TIME_ZONE, requestedTime: match[1] + ':' + match[2] },
    schedule: { on: { hour: local.hour, minute: local.minute }, allowWhileIdle: true }
  }]});
  return { supported: true, enabled: true, time: match[1] + ':' + match[2], timezone: INDIA_TIME_ZONE, deviceTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown', nextRun: displayIndiaTime(nextIndiaTime(time)) };
}
export async function syncOpeningReminderIfPermitted(settings = {}) {
  if (!Capacitor.isNativePlatform()) return { supported: false, enabled: false };
  return scheduleOpeningReminder({ ...settings, requestPermission: false });
}

async function scheduleStaffReminder({enabled,time,requestPermission=true,kind='attendance'}={}) {
  if(!Capacitor.isNativePlatform())return {supported:false,enabled:false};
  const id=kind==='outstanding'?STAFF_OUTSTANDING_REMINDER_ID:STAFF_ATTENDANCE_REMINDER_ID;
  await LocalNotifications.cancel({notifications:[{id}]});
  if(!enabled)return {supported:true,enabled:false,kind};
  const value=String(time|| (kind==='outstanding'?'18:30':'09:15'));
  const match=value.match(/^([0-9]{2}):([0-9]{2})$/);
  if(!match||Number(match[1])>23||Number(match[2])>59)throw new Error('Choose a valid staff reminder time.');
  let permission=await LocalNotifications.checkPermissions();
  if(permission.display!=='granted'&&requestPermission)permission=await LocalNotifications.requestPermissions();
  if(permission.display!=='granted')return {supported:true,enabled:false,permissionDenied:true,kind};
  await registerListeners();await ensureChannel();
  const local=deviceTimeForIndia(value);
  const attendance=kind==='attendance';
  const title=attendance?'Staff attendance · Prime Auto Care':'Staff advance review · Prime Auto Care';
  const body=attendance
    ?'Open Staff & Payroll to record today’s attendance and check missing shifts. No attendance is changed automatically.'
    :'Review outstanding staff advances in Staff & Payroll. No employee message or automatic salary deduction is sent.';
  const action=attendance?'staffAttendanceReminder':'staffOutstandingReminder';
  await LocalNotifications.schedule({notifications:[{
    id,title,body,channelId:CHANNEL_ID,sound:'prime_booking_alert.wav',autoCancel:true,
    extra:{action,kind,timeZone:INDIA_TIME_ZONE,requestedTime:value},
    schedule:{on:{hour:local.hour,minute:local.minute},allowWhileIdle:true}
  }]});
  return {supported:true,enabled:true,kind,time:value,timeZone:INDIA_TIME_ZONE,nextRun:displayIndiaTime(nextIndiaTime(value))};
}
export async function scheduleStaffAttendanceReminder(settings={}) {
  return scheduleStaffReminder({...settings,kind:'attendance',time:settings.time||'09:15'});
}
export async function scheduleStaffOutstandingReviewReminder(settings={}) {
  return scheduleStaffReminder({...settings,kind:'outstanding',time:settings.time||'18:30'});
}
export async function getStaffReminderStatus({kind='attendance',enabled=true,time}={}) {
  if(!Capacitor.isNativePlatform())return {supported:false,enabled:false};
  const id=kind==='outstanding'?STAFF_OUTSTANDING_REMINDER_ID:STAFF_ATTENDANCE_REMINDER_ID;
  const permission=await LocalNotifications.checkPermissions();
  const pending=await LocalNotifications.getPending();
  const scheduled=(pending?.notifications||[]).some(item=>item.id===id);
  return {supported:true,enabled:!!enabled&&scheduled&&permission.display==='granted',scheduled,permissionDenied:permission.display!=='granted',timeZone:INDIA_TIME_ZONE,nextRun:displayIndiaTime(nextIndiaTime(time||(kind==='outstanding'?'18:30':'09:15')))};
}
window.PrimeAutoCareNotifications = { scheduleOpeningReminder, syncOpeningReminderIfPermitted, getReminderStatus, sendTestNotification, requestBookingAlertPermission, sendBookingAlertNotification, scheduleStaffAttendanceReminder, scheduleStaffOutstandingReviewReminder, getStaffReminderStatus, isNative: () => Capacitor.isNativePlatform(), pushRegistrationRequested: () => pushRegistrationRequested, nativePushConfigured: () => NATIVE_PUSH_CONFIGURED };
// Attach native action listeners on every launch so tapping a notification that
// starts a cold app can be routed into the correct booking. This does not request
// notification permission or register an FCM token; token registration remains
// explicit and requires a validated Firebase configuration.
if (Capacitor.isNativePlatform()) {
  void registerListeners().catch(error => console.warn('Local notification action listener failed:', error?.message || error));
  void registerPushListeners().catch(error => console.warn('Remote notification action listener failed:', error?.message || error));
}
