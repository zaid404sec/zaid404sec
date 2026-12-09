async function bookingRequest(action, body = {}) {
  const context = await window.WashDeskCloud?.getApiContext?.();
  if (!context?.url || !context?.anonKey || !context?.accessToken) {
    throw new Error('Connect this device to the shared Prime Auto Care cloud before opening Bookings.');
  }
  const response = await fetch(context.url + '/functions/v1/booking-api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: context.anonKey,
      Authorization: 'Bearer ' + context.accessToken
    },
    body: JSON.stringify({ action, ...body })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || 'Booking service returned HTTP ' + response.status + '.');
    error.status = response.status;
    throw error;
  }
  return result;
}

let pendingNativePushToken = '';
let pushRegistrationBusy = false;
let pushRegistrationComplete = false;
async function tryRegisterNativePushToken() {
  if (!pendingNativePushToken || pushRegistrationBusy || pushRegistrationComplete) return;
  pushRegistrationBusy = true;
  try {
    await bookingRequest('register-push-token', { token: pendingNativePushToken, platform: 'android' });
    pushRegistrationComplete = true;
  } catch {
    // The token stays in memory and is retried after the cloud session reconnects.
  } finally {
    pushRegistrationBusy = false;
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('prime-auto-care-push-token', event => {
    const token = String(event?.detail?.token || '').trim();
    if (!token || token.length > 4096) return;
    if (token !== pendingNativePushToken) { pendingNativePushToken = token; pushRegistrationComplete = false; }
    void tryRegisterNativePushToken();
  });
  window.addEventListener('washdesk-cloud-status', event => {
    if (String(event?.detail || '').startsWith('Connected')) void tryRegisterNativePushToken();
  });
}

window.PrimeAutoCareBookings = {
  list: filters => bookingRequest('list', filters || {}),
  create: booking => bookingRequest('create-staff', { booking }),
  updateStatus: (id, status, statusNote = '') => bookingRequest('update-status', { id, status, status_note: statusNote }),
  saveSettings: settings => bookingRequest('save-settings', { settings }),
  notifications: () => bookingRequest('notifications'),
  registerPushToken: (token, platform = 'android') => bookingRequest('register-push-token', { token, platform }),
  revokePushToken: token => bookingRequest('revoke-push-token', { token }),
  acknowledgeNotification: id => bookingRequest('acknowledge-notification', { id }),
  revokeNotificationDevice: user_id => bookingRequest('revoke-notification-device', { user_id }),
  requestDeviceAccess: (device_label, device_kind) => bookingRequest('request-booking-device-access', { device_label, device_kind }),
  reviewDeviceAccess: (auth_user_id, approved, can_decide_bookings = false) => bookingRequest('review-booking-device-access', { auth_user_id, approved, can_decide_bookings }),
  revokeDeviceAccess: auth_user_id => bookingRequest('revoke-booking-device-access', { auth_user_id }),
  getBookingAccessSettings: () => bookingRequest('get-booking-access-settings'),
  setPermanentOwnerCode: code => bookingRequest('set-booking-owner-code', { code }),
  pairWithOwnerCode: (code, deviceLabel, deviceKind) => {
    if (typeof window.WashDeskCloud?.pairBookingDevice !== 'function') {
      throw new Error('The PAC Owner Code pairing feature is not available in this app version.');
    }
    return window.WashDeskCloud.pairBookingDevice({ code, deviceLabel, deviceKind });
  }
};
