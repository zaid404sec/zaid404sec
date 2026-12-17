import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const allowedOrigins = new Set([
  'https://zaid404sec.github.io',
  'https://prime-auto-care-mz03200786-2785s-projects.vercel.app',
  'https://prime-auto-care-sigma.vercel.app',
  'https://jkjudmkqaebrgllemris.supabase.co',
  'capacitor://localhost',
  'http://localhost',
  'https://localhost',
  'http://localhost:8100',
  'http://localhost:5173'
]);

const vehicleTypes = ['Private Car', 'Private SUV', 'Taxi', 'Commercial Transport / Traveller'];
// Accept the legacy combined category for historical records/imports, but do not offer it to new customers.
const acceptedVehicleTypes = [...vehicleTypes, 'Private Car / SUV'];
const legacyPublicBookingRules = [
  { key: 'regular wash 5 seater', name: 'Regular Wash', vehicleClass: 'Private Car', durationMinutes: 30 },
  { key: 'regular big car', name: 'Regular Wash', vehicleClass: 'Private SUV', durationMinutes: 30 },
  { key: 'foam wash small car', name: 'Foam Wash', vehicleClass: 'Private Car', durationMinutes: 30 },
  { key: 'foam wash big car', name: 'Foam Wash', vehicleClass: 'Private SUV', durationMinutes: 30 },
  { key: 'wax and shine small car', name: 'Wax & Shine', vehicleClass: 'Private Car', durationMinutes: 60 },
  { key: 'wax and shine big car', name: 'Wax & Shine', vehicleClass: 'Private SUV', durationMinutes: 60 },
  { key: 'outer washing car', name: 'Outside Wash', vehicleClass: 'All', durationMinutes: 30 }
];
function normalizeServiceKey(value: unknown) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function bookingMetaForService(row: any) {
  if (!row || row.publicBookingEnabled === false) return null;
  if (row.publicBookingEnabled === true) {
    const name = String(row.publicBookingName || row.name || '').trim();
    const vehicleClass = String(row.publicBookingVehicleClass || 'All');
    const durationMinutes = Number(row.publicBookingDurationMinutes || 30);
    if (!name || !['All', ...vehicleTypes].includes(vehicleClass) ||
        !Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 240 || durationMinutes % 15 !== 0) {
      return null;
    }
    return { name, vehicleClass, durationMinutes };
  }
  const key = normalizeServiceKey(row.name);
  const legacy = legacyPublicBookingRules.find(rule => rule.key === key);
  return legacy ? { name: legacy.name, vehicleClass: legacy.vehicleClass, durationMinutes: legacy.durationMinutes } : null;
}
function safePrice(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}
function priceForBookingVehicle(row: any, meta: any, vehicleType: string): number | null {
  const prices = row?.prices && typeof row.prices === 'object' ? row.prices : {};
  const key = vehicleType === 'Private SUV' ? 'suv' :
    vehicleType === 'Taxi' ? 'taxi' :
    vehicleType === 'Commercial Transport / Traveller' ? 'commercial' : 'private';
  const explicit = safePrice(prices[key]);
  if (vehicleType === 'Taxi' || vehicleType === 'Commercial Transport / Traveller') {
    if (explicit !== null) return explicit;
    if (meta.vehicleClass === vehicleType || meta.vehicleClass === 'All') return safePrice(row.price);
    return null;
  }
  if (meta.vehicleClass !== 'All' && meta.vehicleClass !== vehicleType) return null;
  return explicit !== null ? explicit : safePrice(row.price);
}
function buildBookingCatalogue(serviceRows: any[]) {
  const grouped = new Map<string, any>();
  for (const row of Array.isArray(serviceRows) ? serviceRows : []) {
    const meta = bookingMetaForService(row);
    if (!meta) continue;
    let group = grouped.get(meta.name);
    if (!group) {
      group = { name: meta.name, duration_minutes: meta.durationMinutes, prices: {} as Record<string, Record<string, number>>, priorities: {} as Record<string, Record<string, number>> };
      grouped.set(meta.name, group);
    }
    if (group.duration_minutes !== meta.durationMinutes) {
      throw new Error('The public booking duration is inconsistent for ' + meta.name + '. Update its service records to use one duration.');
    }
    for (const vehicleType of vehicleTypes) {
      const price = priceForBookingVehicle(row, meta, vehicleType);
      if (price === null) continue;
      group.prices[vehicleType] = group.prices[vehicleType] || {};
      group.priorities[vehicleType] = group.priorities[vehicleType] || {};
      const priority = meta.vehicleClass === vehicleType ? 2 : meta.vehicleClass === 'All' ? 1 : 0;
      if (group.priorities[vehicleType][meta.name] === undefined || priority > group.priorities[vehicleType][meta.name]) {
        group.prices[vehicleType][meta.name] = price;
        group.priorities[vehicleType][meta.name] = priority;
      }
    }
  }
  const services = Array.from(grouped.values()).map(({ name, duration_minutes }) => ({ name, duration_minutes }));
  const priceGuide: Record<string, Record<string, number>> = {};
  for (const vehicleType of vehicleTypes) {
    const prices: Record<string, number> = {};
    for (const [name, group] of grouped.entries()) {
      const value = group.prices[vehicleType]?.[name];
      if (value !== undefined) prices[name] = value;
    }
    if (Object.keys(prices).length) priceGuide[vehicleType] = prices;
  }
  if (!services.length) throw new Error('Online booking services have not been configured by the Owner.');
  return { services, price_guide: priceGuide };
}
async function loadBookingCatalogue(admin: any, workspaceId: string) {
  const { data: workspace, error: workspaceError } = await admin.from('washdesk_workspaces')
    .select('business_name,owner_auth_user_id').eq('id', workspaceId).single();
  if (workspaceError || !workspace?.owner_auth_user_id) throw new Error('The Prime Auto Care Owner workspace could not be loaded.');
  const { data: sync, error: syncError } = await admin.from('washdesk_sync')
    .select('payload').eq('user_id', workspace.owner_auth_user_id).maybeSingle();
  if (syncError) throw new Error('The current Owner service catalogue could not be loaded.');
  const catalogue = buildBookingCatalogue(sync?.payload?.services || []);
  return { business_name: workspace.business_name || 'PRIME AUTO CARE', ...catalogue };
}
function env(name: string) { return Deno.env.get(name)?.trim() || ''; }
function headersFor(req: Request) {
  const origin = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': origin && allowedOrigins.has(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
}
function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headersFor(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}
function serviceKey() {
  const legacy = env('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}');
    return String(keys.default || Object.values(keys)[0] || '');
  } catch { return ''; }
}
function publishableKey() {
  const legacy = env('SUPABASE_ANON_KEY');
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS') || '{}');
    return String(keys.default || Object.values(keys)[0] || '');
  } catch { return ''; }
}
function adminClient() {
  const url = env('SUPABASE_URL'), key = serviceKey();
  if (!url || !key) throw new Error('Booking backend is not configured.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
function parseDate(value: unknown) {
  const date = String(value || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Choose a valid booking date.');
  const parsed = new Date(date + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new Error('Choose a valid booking date.');
  return date;
}
function minutes(value: string) {
  const match = /^(\d{2}):(\d{2})/.exec(String(value || ''));
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}
function timeString(value: number) {
  return String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
}
function durationFor(service: string, catalogueServices: any[], allowStaffFallback = false) {
  const found = (catalogueServices || []).find((item: any) => item.name === service);
  if (found) return Number(found.duration_minutes);
  if (allowStaffFallback) return 30;
  throw new Error('This service is not currently available for online booking. Please choose another service or contact Prime Auto Care.');
}
function normalizePhone(value: unknown) {
  let digits = String(value || '').trim().replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) digits = '91' + digits;
  else if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) digits = '91' + digits.slice(1);
  if (digits.length < 8 || digits.length > 15 || !/^[1-9]\d+$/.test(digits)) {
    throw new Error('Enter a valid international mobile number with country code, e.g. +91 or +971.');
  }
  return digits;
}
function validateVehicle(value: unknown) {
  const vehicle = String(value || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (vehicle.length < 4 || vehicle.length > 20 || !/^[A-Z0-9 -]+$/.test(vehicle)) throw new Error('Enter a valid vehicle registration number.');
  return vehicle;
}
async function hashPhone(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
}
async function authenticate(req: Request) {
  const url = env('SUPABASE_URL'), anon = publishableKey(), admin = adminClient();
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!url || !anon || !token) throw new Error('Sign in to your paired WashDesk workspace first.');
  const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data?.user) throw new Error('Your WashDesk session has expired. Sign in again.');
  const { data: member, error: memberError } = await admin.from('washdesk_workspace_members')
    .select('workspace_id,role').eq('auth_user_id', data.user.id).maybeSingle();
  if (memberError || !member) throw new Error('This device is not paired with the Prime Auto Care workspace.');
  const { data: workspace, error: workspaceError } = await admin.from('washdesk_workspaces')
    .select('id,owner_auth_user_id,business_name').eq('id', member.workspace_id).single();
  if (workspaceError || !workspace) throw new Error('Prime Auto Care workspace could not be verified.');
  return {
    admin,
    user: data.user,
    member,
    workspace,
    isOwner: member.role === 'owner'
  };
}
async function canManageBookingNotifications(ctx: any) {
  if (ctx.isOwner) return true;
  const { data, error } = await ctx.admin.from('pac_booking_notification_admins')
    .select('auth_user_id')
    .eq('workspace_id', ctx.workspace.id)
    .eq('auth_user_id', ctx.user.id)
    .eq('permission', 'booking_notifications_admin')
    .is('revoked_at', null)
    .maybeSingle();
  if (error) throw new Error('Booking notification permission could not be verified.');
  return !!data;
}

async function getAuthorisedBookingDevice(ctx: any) {
  if (ctx.isOwner) {
    return { status: 'active', device_label: 'Owner Phone', device_kind: 'phone', can_decide_bookings: true };
  }
  const { data, error } = await ctx.admin.from('pac_booking_devices')
    .select('status,device_label,device_kind,can_decide_bookings')
    .eq('workspace_id', ctx.workspace.id)
    .eq('auth_user_id', ctx.user.id)
    .maybeSingle();
  if (error) throw new Error('This device access could not be verified.');
  if (data?.status === 'active') {
    void ctx.admin.from('pac_booking_devices')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('workspace_id', ctx.workspace.id)
      .eq('auth_user_id', ctx.user.id);
  }
  return data || null;
}
async function canReceiveBookingAlerts(ctx: any) {
  if (ctx.isOwner) return true;
  const device = await getAuthorisedBookingDevice(ctx);
  return device?.status === 'active';
}
async function canDecideBookings(ctx: any) {
  if (ctx.isOwner) return true;
  const device = await getAuthorisedBookingDevice(ctx);
  return device?.status === 'active'
    && device?.can_decide_bookings === true;
}

async function pacOwnerCodeHash(code: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(bytes)).map(value => value.toString(16).padStart(2, '0')).join('');
}
async function bookingNotificationPairHash(workspaceId: string, code: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(workspaceId + ':' + code));
  return Array.from(new Uint8Array(bytes)).map(value => value.toString(16).padStart(2, '0')).join('');
}
async function createBookingNotificationPairCode(ctx: any) {
  if (!ctx.isOwner) throw new Error('Only a verified Prime Auto Care Owner can generate a pairing code.');
  const random = crypto.getRandomValues(new Uint32Array(1))[0] % 100000000;
  const code = String(random).padStart(8, '0');
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const codeHash = await bookingNotificationPairHash(ctx.workspace.id, code);
  const { error: revokeError } = await ctx.admin.from('pac_booking_notification_pair_codes')
    .update({ revoked_at: new Date().toISOString() })
    .eq('workspace_id', ctx.workspace.id).is('redeemed_at', null).is('revoked_at', null);
  if (revokeError) throw new Error('Previous phone pairing codes could not be closed.');
  const { error } = await ctx.admin.from('pac_booking_notification_pair_codes').insert({
    workspace_id: ctx.workspace.id, code_hash: codeHash, created_by: ctx.user.id, expires_at: expiresAt
  });
  if (error) throw new Error('A secure phone pairing code could not be created.');
  return { code, expires_at: expiresAt, expires_in_seconds: 600 };
}
async function redeemBookingNotificationPairCode(ctx: any, value: unknown) {
  const code = String(value || '').replace(/\D/g, '').slice(0, 8);
  if (!/^\d{8}$/.test(code)) throw new Error('Enter the 8-digit code generated on the original Workspace Owner phone.');
  if (ctx.isOwner) return { ok: true, already_authorised: true };
  const codeHash = await bookingNotificationPairHash(ctx.workspace.id, code);
  const { data, error } = await ctx.admin.rpc('pac_redeem_booking_notification_pair_code', {
    p_workspace_id: ctx.workspace.id,
    p_code_hash: codeHash,
    p_auth_user_id: ctx.user.id
  });
  if (error || data !== true) {
    const message = String(error?.message || '');
    if (message.includes('DEVICE_NOT_PAIRED')) throw new Error('Sign in to an existing WashDesk workspace member account on this phone first.');
    if (message.includes('PAIR_CODE_ALREADY_USED')) throw new Error('This code was already used. Generate a new code on the owner phone.');
    throw new Error('This code is invalid, expired or already used. Generate a new code on the owner phone.');
  }
  return { ok: true, authorised: true };
}
async function publicSettings(admin: any, slug: string) {
  const { data, error } = await admin.from('pac_booking_settings').select('*').eq('public_slug', slug).maybeSingle();
  if (error) throw error;
  if (!data || !data.public_enabled) throw new Error('Online booking is temporarily unavailable. Please call Prime Auto Care.');
  return data;
}
async function createBooking(admin: any, settings: any, input: any, source: 'public' | 'staff', userId: string | null, catalogueServices: any[] = []) {
  if (source === 'public' && String(input.website || '').trim()) throw new Error('Booking request could not be accepted.');
  const name = String(input.customer_name || '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 80) throw new Error('Enter the customer name.');
  const phone = normalizePhone(input.customer_phone);
  const vehicle = validateVehicle(input.vehicle_number);
  const vehicleType = String(input.vehicle_type || '').trim();
  if (!acceptedVehicleTypes.includes(vehicleType)) throw new Error('Choose a valid vehicle category.');
  const service = String(input.service_type || '').trim();
  const duration = durationFor(service, catalogueServices, source === 'staff');
  const bookingDate = parseDate(input.booking_date);
  const startTime = String(input.start_time || '');
  if (!/^\d{2}:\d{2}$/.test(startTime)) throw new Error('Choose an available time slot.');
  const notes = String(input.notes || '').trim().slice(0, 600);
  const bookingCode = 'PAC-' + bookingDate.replace(/-/g, '') + '-' +
    Array.from(crypto.getRandomValues(new Uint8Array(3))).map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  const phoneHash = await hashPhone(phone);
  if (source === 'public') {
    // Idempotency guard for a customer who taps Submit again because the
    // pending receipt was not noticed. Reuse the existing pending request.
    const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { data: recent, error: recentError } = await admin.from('pac_bookings')
      .select('*')
      .eq('workspace_id', settings.workspace_id)
      .eq('customer_phone_hash', phoneHash)
      .eq('vehicle_number', vehicle)
      .eq('service_type', service)
      .eq('booking_date', bookingDate)
      .eq('start_time', startTime)
      .eq('status', 'pending')
      .gte('created_at', cutoff)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (recentError) throw new Error('Your earlier booking request could not be checked. Please contact Prime Auto Care before retrying.');
    if (recent) return { ...recent, duplicate_submission: true };
  }
  const { data, error } = await admin.rpc('pac_create_booking_with_urgency', {
    p_workspace_id: settings.workspace_id,
    p_booking_code: bookingCode,
    p_customer_name: name,
    p_customer_phone: phone,
    p_customer_phone_hash: phoneHash,
    p_vehicle_number: vehicle,
    p_vehicle_type: vehicleType,
    p_service_type: service,
    p_booking_date: bookingDate,
    p_start_time: startTime,
    p_duration_minutes: duration,
    p_notes: notes,
    p_source: source,
    p_created_by: userId,
    p_is_urgent: input.is_urgent === true
  });
  if (error) throw new Error(error.message || 'This time slot is no longer available. Choose another time.');
  await recordBookingCreated(admin, settings, data, {
    customer_name: name, customer_phone: phone, vehicle_number: vehicle,
    vehicle_type: vehicleType, service_type: service, booking_date: bookingDate,
    start_time: startTime, is_urgent: input.is_urgent === true, source
  });
  return data;
}
async function recordBookingCreated(admin: any, settings: any, booking: any, details: any) {
  if (!booking?.id) return;
  const event = {
    workspace_id: settings.workspace_id,
    booking_id: booking.id,
    event_type: 'booking_created',
    booking_code: String(booking.booking_code || ''),
    customer_name: String(details.customer_name || ''),
    customer_phone: String(details.customer_phone || ''),
    vehicle_number: String(details.vehicle_number || ''),
    vehicle_type: String(details.vehicle_type || ''),
    service_type: String(details.service_type || ''),
    booking_date: String(details.booking_date || ''),
    start_time: String(details.start_time || ''),
    is_urgent: details.is_urgent === true,
    source: details.source === 'staff' ? 'staff' : 'public',
    delivery_status: 'in_app'
  };
  const { data: notification, error } = await admin.from('pac_booking_notification_events')
    .upsert(event, { onConflict: 'workspace_id,booking_id,event_type' })
    .select('id').single();
  if (error) {
    console.error('Booking was created, but its in-app notification could not be saved:', error.message);
    return;
  }
  await trySendBookingPush(admin, String(settings.workspace_id || ''), { ...event, id: notification.id });
  const target = String(settings.notification_phone || '').trim();
  const template = String(settings.notification_whatsapp_template || '').trim();
  if (settings.notification_channel !== 'whatsapp' || !target || !template) return;
  try {
    const { data: provider } = await admin.from('pac_communication_settings')
      .select('whatsapp_phone_number_id,whatsapp_language')
      .eq('workspace_id', settings.workspace_id).maybeSingle();
    if (!provider?.whatsapp_phone_number_id) return;
    const phone = normalizePhone(target);
    const urgentLabel = details.is_urgent === true ? 'URGENT BOOKING' : 'New booking request';
    const message = [
      urgentLabel + ' · Prime Auto Care',
      'Ref: ' + String(booking.booking_code || ''),
      'Customer: ' + details.customer_name,
      'Mobile: ' + details.customer_phone,
      'Vehicle: ' + details.vehicle_number + ' · ' + details.vehicle_type,
      'Service: ' + details.service_type,
      'Date/time: ' + details.booking_date + ' ' + details.start_time,
      'Source: ' + (details.source === 'staff' ? 'Staff / phone booking' : 'Customer website'),
      'Status: Pending — confirm in WashDesk'
    ].join('\n');
    const { data: job, error: jobError } = await admin.from('pac_communication_jobs').insert({
      workspace_id: settings.workspace_id,
      campaign_id: null,
      customer_id: null,
      channel: 'whatsapp',
      purpose: 'service',
      recipient_e164: phone,
      recipient_name: 'Prime Auto Care',
      status: 'queued',
      payload: {
        template_name: template,
        language: String(provider.whatsapp_language || 'en'),
        message
      },
      idempotency_key: 'booking-alert:' + String(booking.id),
      attempts: 0,
      max_attempts: 5,
      scheduled_at: new Date().toISOString()
    }).select('id').single();
    if (jobError) throw jobError;
    await admin.from('pac_booking_notification_events').update({
      delivery_status: 'queued', communication_job_id: job.id
    }).eq('id', notification.id);
  } catch (notifyError) {
    console.error('Booking saved; WhatsApp owner alert was not queued:', notifyError instanceof Error ? notifyError.message : 'unknown');
    await admin.from('pac_booking_notification_events').update({ delivery_status: 'failed' }).eq('id', notification.id);
  }
}

let cachedFirebaseAccessToken: { token: string; expiresAt: number } | null = null;
function base64UrlEncode(value: string | Uint8Array) {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
  }
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
async function firebaseAccessToken(serviceAccount: any) {
  if (cachedFirebaseAccessToken && cachedFirebaseAccessToken.expiresAt > Date.now() + 60000) return cachedFirebaseAccessToken.token;
  const email = String(serviceAccount.client_email || ''), privateKey = String(serviceAccount.private_key || '').replace(/\\n/g, '\n');
  if (!email || !privateKey.includes('BEGIN PRIVATE KEY')) throw new Error('Firebase service-account credentials are incomplete.');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + base64UrlEncode(JSON.stringify({
    iss: email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  }));
  const pemBody = privateKey.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '');
  const keyBytes = Uint8Array.from(atob(pemBody), char => char.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', keyBytes, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned)));
  const assertion = unsigned + '.' + base64UrlEncode(signature);
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion })
  });
  const tokenData = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || !tokenData.access_token) throw new Error('Google OAuth token exchange failed.');
  cachedFirebaseAccessToken = { token: String(tokenData.access_token), expiresAt: Date.now() + Math.max(60, Number(tokenData.expires_in || 3600)) * 1000 };
  return cachedFirebaseAccessToken.token;
}
async function sendBookingPushNotifications(admin: any, workspaceId: string, event: any) {
  const rawAccount = env('FIREBASE_SERVICE_ACCOUNT_JSON');
  if (!rawAccount) return { configured: false, sent: 0 };
  let account: any;
  try { account = JSON.parse(rawAccount); } catch { throw new Error('Firebase service-account secret is not valid JSON.'); }
  const projectId = env('FIREBASE_PROJECT_ID') || String(account.project_id || '');
  if (!/^[a-z0-9-]{5,80}$/.test(projectId)) throw new Error('Firebase project ID is missing or invalid.');
  const { data: devices, error: devicesError } = await admin.from('pac_booking_devices')
    .select('auth_user_id').eq('workspace_id', workspaceId).eq('status', 'active');
  if (devicesError) throw new Error('Authorised push devices could not be loaded.');
  const { data: workspace, error: workspaceError } = await admin.from('washdesk_workspaces')
    .select('owner_auth_user_id').eq('id', workspaceId).maybeSingle();
  if (workspaceError) throw new Error('Workspace Owner identity could not be verified for push delivery.');
  const allowedUsers = [...new Set([
    String(workspace?.owner_auth_user_id || ''),
    ...(devices || []).map((item: any) => String(item.auth_user_id || ''))
  ].filter(Boolean))];
  if (!allowedUsers.length) return { configured: true, sent: 0 };
  const { data: registrations, error: tokensError } = await admin.from('pac_booking_push_tokens')
    .select('id,auth_user_id,token').eq('workspace_id', workspaceId).is('revoked_at', null).in('auth_user_id', allowedUsers).limit(25);
  if (tokensError) throw new Error('Registered Android push tokens could not be loaded.');
  if (!registrations?.length) return { configured: true, sent: 0 };
  const accessToken = await firebaseAccessToken(account);
  const eventType = String(event.event_type || 'booking_created');
  const title = eventType === 'booking_confirmed' ? 'BOOKING ACCEPTED · Prime Auto Care'
    : eventType === 'booking_rejected' ? 'BOOKING REJECTED · Prime Auto Care'
    : eventType === 'booking_cancelled' ? 'BOOKING CANCELLED · Prime Auto Care'
    : event.is_urgent ? 'URGENT BOOKING · Prime Auto Care' : 'NEW BOOKING · Prime Auto Care';
  const body = [event.booking_code, event.customer_name, event.vehicle_number, event.service_type,
    String(event.booking_date || '').slice(0, 10) + ' ' + String(event.start_time || '').slice(0, 5),
    eventType === 'booking_created' ? 'Pending confirmation' : 'Booking status updated']
    .filter(Boolean).join(' · ').slice(0, 230);
  const data = {
    event_id: String(event.id || ''), booking_id: String(event.booking_id || ''),
    booking_code: String(event.booking_code || ''), event_type: eventType,
    booking_date: String(event.booking_date || '').slice(0, 10), start_time: String(event.start_time || '').slice(0, 5)
  };
  let sent = 0;
  await Promise.all(registrations.map(async (registration: any) => {
    try {
      const response = await fetch('https://fcm.googleapis.com/v1/projects/' + projectId + '/messages:send', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: {
          token: registration.token,
          notification: { title, body },
          data,
          android: { priority: 'HIGH', notification: { channel_id: 'prime-auto-care-booking-alerts-v2', sound: 'prime_booking_alert', default_sound: false } }
        }})
      });
      if (response.ok) { sent += 1; return; }
      const errorText = await response.text().catch(() => '');
      if (errorText.includes('UNREGISTERED')) {
        await admin.from('pac_booking_push_tokens').update({ revoked_at: new Date().toISOString() }).eq('id', registration.id);
      }
      console.warn('FCM send failed for an authorised device; token was not logged. HTTP', response.status);
    } catch (error) {
      console.warn('FCM send could not complete for an authorised device:', error instanceof Error ? error.message : 'unknown error');
    }
  }));
  return { configured: true, sent };
}
async function trySendBookingPush(admin: any, workspaceId: string, event: any) {
  try { return await sendBookingPushNotifications(admin, workspaceId, event); }
  catch (error) {
    console.warn('Booking was saved; background push was not delivered:', error instanceof Error ? error.message : 'unknown error');
    return { configured: !!env('FIREBASE_SERVICE_ACCOUNT_JSON'), sent: 0, failed: true };
  }
}

async function slotsFor(admin: any, settings: any, dateValue: unknown, serviceValue: unknown, catalogueServices: any[]) {
  const date = parseDate(dateValue);
  const duration = durationFor(String(serviceValue || ''), catalogueServices);
  const localToday = new Intl.DateTimeFormat('en-CA', {
    timeZone: settings.timezone || 'Asia/Kolkata',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
  const maxDate = new Date(localToday + 'T00:00:00Z');
  maxDate.setUTCDate(maxDate.getUTCDate() + Number(settings.horizon_days || 14));
  const maxKey = maxDate.toISOString().slice(0, 10);
  if (date < localToday || date > maxKey) return { date, available_slots: [] };
  const { data: rows, error } = await admin.from('pac_bookings')
    .select('start_time,duration_minutes,status')
    .eq('workspace_id', settings.workspace_id)
    .eq('booking_date', date);
  if (error) throw error;
  const active = (rows || []).filter((row: any) => ['pending', 'confirmed', 'rescheduled'].includes(row.status));
  const open = minutes(String(settings.opening_time || '08:30'));
  const close = minutes(String(settings.closing_time || '19:30'));
  const step = Number(settings.slot_minutes || 30);
  const capacity = Number(settings.slot_capacity || 1);
  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: settings.timezone || 'Asia/Kolkata',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).format(new Date());
  const currentMinute = minutes(timeParts);
  const available: string[] = [];
  for (let start = open; start + duration <= close; start += step) {
    if (date === localToday && start <= currentMinute) continue;
    const overlaps = active.filter((row: any) => {
      const oldStart = minutes(String(row.start_time || ''));
      const oldEnd = oldStart + Number(row.duration_minutes || 30);
      return oldStart < start + duration && oldEnd > start;
    }).length;
    if (overlaps < capacity) available.push(timeString(start));
  }
  return { date, available_slots: available };
}
async function handle(req: Request, body: any) {
  const action = String(body.action || '');
  const admin = adminClient();
  if (action === 'public-config') {
    const settings = await publicSettings(admin, String(body.slug || 'prime-auto-care'));
    const catalogue = await loadBookingCatalogue(admin, settings.workspace_id);
    return {
      business_name: catalogue.business_name,
      settings: {
        timezone: settings.timezone,
        opening_time: String(settings.opening_time).slice(0, 5),
        closing_time: String(settings.closing_time).slice(0, 5),
        slot_minutes: settings.slot_minutes,
        horizon_days: settings.horizon_days,
        contact_phone: settings.contact_phone
      },
      services: catalogue.services,
      vehicle_types: vehicleTypes,
      price_guide: catalogue.price_guide
    };
  }
  if (action === 'availability') {
    const settings = await publicSettings(admin, String(body.slug || 'prime-auto-care'));
    const catalogue = await loadBookingCatalogue(admin, settings.workspace_id);
    return await slotsFor(admin, settings, body.date, body.service_type, catalogue.services);
  }
  if (action === 'create-public') {
    const settings = await publicSettings(admin, String(body.slug || 'prime-auto-care'));
    const catalogue = await loadBookingCatalogue(admin, settings.workspace_id);
    const booking = await createBooking(admin, settings, body.booking || {}, 'public', null, catalogue.services);
    return { ok: true, booking, message: 'Your request is received. Prime Auto Care will confirm the appointment shortly.' };
  }

  const ctx = await authenticate(req);
  const memberBookingActions = new Set(['list','notifications','acknowledge-notification','update-status','register-push-token','revoke-push-token']);
  if (!ctx.isOwner && !memberBookingActions.has(action)) {
    throw new Error('This staff device is limited to Bookings. Only the Owner can change business settings, devices or records.');
  }
  if (action === 'get-booking-access-settings') {
    if (!ctx.isOwner) throw new Error('Only the Owner can manage the PAC Owner Code.');
    const { data: codeRow, error: codeError } = await ctx.admin.from('pac_booking_access_codes')
      .select('updated_at,enabled').eq('workspace_id',ctx.workspace.id).maybeSingle();
    if (codeError) throw new Error('PAC Owner Code settings could not be loaded.');
    const { data: devices, error: devicesError } = await ctx.admin.from('pac_booking_devices')
      .select('auth_user_id,device_label,device_kind,status,can_decide_bookings,last_seen_at')
      .eq('workspace_id',ctx.workspace.id).eq('status','active')
      .neq('auth_user_id',ctx.user.id).order('requested_at',{ascending:true});
    if (devicesError) throw new Error('Authorised devices could not be loaded.');
    const { data: members, error: membersError } = await ctx.admin.from('washdesk_workspace_members')
      .select('auth_user_id').eq('workspace_id',ctx.workspace.id).eq('role','member');
    if (membersError) throw new Error('Workspace member roles could not be checked.');
    const memberIds = new Set((members||[]).map((member:any)=>member.auth_user_id));
    const staffDevices = (devices||[]).filter((device:any)=>memberIds.has(device.auth_user_id));
    return { is_owner:true, code_configured:!!codeRow?.enabled, code_updated_at:codeRow?.updated_at||null,
      authorised_devices:staffDevices, max_staff_devices:4 };
  }
  if (action === 'set-booking-owner-code') {
    if (!ctx.isOwner) throw new Error('Only the Owner can create or change the PAC Owner Code.');
    const code = String(body.code||'').replace(/\s/g,'');
    if (!/^\d{8,12}$/.test(code)) throw new Error('Choose a permanent code containing 8 to 12 digits.');
    const { error } = await ctx.admin.from('pac_booking_access_codes').upsert({
      workspace_id:ctx.workspace.id, code_hash:await pacOwnerCodeHash(code),
      updated_by:ctx.user.id, updated_at:new Date().toISOString(), enabled:true
    },{onConflict:'workspace_id'});
    if (error) throw new Error('PAC Owner Code could not be saved.');
    return { ok:true, code_configured:true, message:'Permanent PAC Owner Code saved. Existing authorised devices remain connected.' };
  }
  if (action === 'request-booking-device-access') {
    if (ctx.isOwner) return { ok: true, status: 'active', already_authorised: true };
    const deviceLabel = String(body.device_label || '').replace(/[^a-zA-Z0-9 ._()\-]/g, '').trim().slice(0, 60);
    const deviceKind = String(body.device_kind || 'phone');
    if (deviceLabel.length < 3) throw new Error('Enter a clear device name, such as Dad Phone 2 or Manager Laptop.');
    if (!['phone', 'desktop', 'other'].includes(deviceKind)) throw new Error('Choose a valid device type.');
    const { data: existing, error: existingError } = await ctx.admin.from('pac_booking_devices')
      .select('status,device_label,device_kind')
      .eq('workspace_id', ctx.workspace.id)
      .eq('auth_user_id', ctx.user.id)
      .maybeSingle();
    if (existingError) throw new Error('Current device registration could not be checked.');
    if (existing?.status === 'active') return { ok: true, status: 'active', already_authorised: true };
    const { data, error } = await ctx.admin.from('pac_booking_devices').upsert({
      workspace_id: ctx.workspace.id,
      auth_user_id: ctx.user.id,
      device_label: deviceLabel,
      device_kind: deviceKind,
      status: 'pending',
      can_decide_bookings: false,
      requested_at: new Date().toISOString(),
      approved_at: null,
      approved_by: null,
      revoked_at: null
    }, { onConflict: 'workspace_id,auth_user_id' }).select('status,device_label,device_kind').single();
    if (error) throw new Error('This device access request could not be saved.');
    return { ok: true, status: data.status, device_label: data.device_label };
  }
  if (action === 'review-booking-device-access') {
    if (!ctx.isOwner) throw new Error('Only the Prime Auto Care Owner can approve devices.');
    const target = String(body.auth_user_id || '');
    const approved = body.approved === true;
    const canDecide = body.can_decide_bookings === true;
    if (!/^[0-9a-f-]{36}$/i.test(target) || target === ctx.user.id) throw new Error('Select a valid non-owner device request.');
    const { data: requested, error: requestError } = await ctx.admin.from('pac_booking_devices')
      .select('auth_user_id,device_kind,status,device_label')
      .eq('workspace_id', ctx.workspace.id)
      .eq('auth_user_id', target)
      .eq('status', 'pending')
      .maybeSingle();
    const { data: requestedMember, error: requestedMemberError } = await ctx.admin.from('washdesk_workspace_members')
      .select('role').eq('workspace_id',ctx.workspace.id).eq('auth_user_id',target).maybeSingle();
    if (requestError || !requested || requestedMemberError || requestedMember?.role !== 'member') throw new Error('This device request is no longer valid. Owner accounts cannot be reviewed as staff devices.');
    if (approved) {
      const { count: activeCount, error: countError } = await ctx.admin.from('pac_booking_devices')
        .select('auth_user_id', { count: 'exact', head: true })
        .eq('workspace_id', ctx.workspace.id)
        .eq('status', 'active');
      if (countError) throw new Error('The authorised device count could not be checked.');
      if ((activeCount || 0) >= 5) throw new Error('The five authorised-device limit has been reached. Revoke an old device first.');
      if (canDecide) {
        if (requested.device_kind !== 'desktop') throw new Error('Accept/Reject permission can only be granted to the Manager Laptop.');
        const { count: decisionCount, error: decisionError } = await ctx.admin.from('pac_booking_devices')
          .select('auth_user_id', { count: 'exact', head: true })
          .eq('workspace_id', ctx.workspace.id)
          .eq('status', 'active')
          .eq('can_decide_bookings', true)
          .neq('auth_user_id', ctx.user.id);
        if (decisionError) throw new Error('Existing booking decision permissions could not be checked.');
        if ((decisionCount || 0) >= 1) throw new Error('Only one additional Manager Laptop can receive Accept/Reject permission.');
      }
      const { error } = await ctx.admin.from('pac_booking_devices').update({
        status: 'active',
        can_decide_bookings: canDecide,
        approved_at: new Date().toISOString(),
        approved_by: ctx.user.id,
        revoked_at: null
      }).eq('workspace_id', ctx.workspace.id).eq('auth_user_id', target).eq('status', 'pending');
      if (error) throw new Error('This device could not be approved.');
      return { ok: true, status: 'active', can_decide_bookings: canDecide };
    }
    const { error } = await ctx.admin.from('pac_booking_devices').update({
      status: 'rejected', can_decide_bookings: false, approved_by: ctx.user.id,
      approved_at: new Date().toISOString()
    }).eq('workspace_id', ctx.workspace.id).eq('auth_user_id', target).eq('status', 'pending');
    if (error) throw new Error('This device request could not be rejected.');
    return { ok: true, status: 'rejected' };
  }
  if (action === 'revoke-booking-device-access') {
    if (!ctx.isOwner) throw new Error('Only the Prime Auto Care Owner can revoke a device.');
    const target = String(body.auth_user_id || '');
    if (!/^[0-9a-f-]{36}$/i.test(target) || target === ctx.user.id) throw new Error('Select a valid non-owner device.');
    const { data: targetMember, error: targetMemberError } = await ctx.admin.from('washdesk_workspace_members')
      .select('role').eq('workspace_id',ctx.workspace.id).eq('auth_user_id',target).maybeSingle();
    if (targetMemberError || !targetMember || targetMember.role !== 'member') throw new Error('Only a registered staff device can be removed. Owner accounts cannot be revoked here.');
    const { error } = await ctx.admin.from('pac_booking_devices').update({
      status: 'revoked', can_decide_bookings: false, revoked_at: new Date().toISOString()
    }).eq('workspace_id', ctx.workspace.id).eq('auth_user_id', target).eq('status', 'active');
    if (error) throw new Error('This device could not be revoked.');
    const { error: pushRevokeError } = await ctx.admin.from('pac_booking_push_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('workspace_id', ctx.workspace.id).eq('auth_user_id', target).is('revoked_at', null);
    if (pushRevokeError) console.warn('Device access was revoked, but its push token could not be marked revoked.');
    return { ok: true };
  }
  if (action === 'create-notification-pair-code') {
    return await createBookingNotificationPairCode(ctx);
  }
  if (action === 'redeem-notification-pair-code') {
    return await redeemBookingNotificationPairCode(ctx, body.code);
  }
  if (action === 'revoke-notification-device') {
    if (!ctx.isOwner) throw new Error('Only the original Workspace Owner can remove booking-alert access.');
    const target = String(body.user_id || '');
    if (!/^[0-9a-f-]{36}$/i.test(target) || target === ctx.user.id) throw new Error('Select a valid non-owner device.');
    const { error } = await ctx.admin.from('pac_booking_notification_admins').update({ revoked_at: new Date().toISOString() })
      .eq('workspace_id', ctx.workspace.id).eq('auth_user_id', target).is('revoked_at', null);
    if (error) throw new Error('Booking-alert access could not be revoked.');
    return { ok: true };
  }
  if (action === 'register-push-token') {
    if (!(await canReceiveBookingAlerts(ctx))) throw new Error('Only the Owner or an authorised booking-alert device can register for push notifications.');
    const token = String(body.token || '').trim();
    const platform = String(body.platform || 'android');
    if (token.length < 40 || token.length > 4096) throw new Error('A valid FCM registration token is required.');
    if (platform !== 'android') throw new Error('This release registers Android push devices only.');
    const { error } = await ctx.admin.from('pac_booking_push_tokens').upsert({
      workspace_id: ctx.workspace.id, auth_user_id: ctx.user.id, token, platform,
      last_seen_at: new Date().toISOString(), revoked_at: null
    }, { onConflict: 'token' });
    if (error) throw new Error('This device could not be enrolled for background booking push.');
    return { ok: true, registered: true, platform };
  }
  if (action === 'revoke-push-token') {
    const token = String(body.token || '').trim();
    if (!token || token.length > 4096) throw new Error('Select a valid push token.');
    const { error } = await ctx.admin.from('pac_booking_push_tokens').update({ revoked_at: new Date().toISOString() })
      .eq('workspace_id', ctx.workspace.id).eq('auth_user_id', ctx.user.id).eq('token', token).is('revoked_at', null);
    if (error) throw new Error('This device push registration could not be revoked.');
    return { ok: true, revoked: true };
  }
  if (action === 'notifications') {
    if (!(await canReceiveBookingAlerts(ctx))) throw new Error('This device is not authorised for Prime Auto Care booking alerts. Request access from the Owner in Bookings.');
    const { data: receipts, error: receiptError } = await ctx.admin.from('pac_booking_notification_receipts')
      .select('notification_id').eq('workspace_id', ctx.workspace.id).eq('auth_user_id', ctx.user.id);
    if (receiptError) throw new Error('This phone\'s booking notification receipts could not be read.');
    const acknowledged = new Set((receipts || []).map((row: any) => String(row.notification_id)));
    const { data, error } = await ctx.admin.from('pac_booking_notification_events')
      .select('id,booking_id,event_type,booking_code,customer_name,customer_phone,vehicle_number,vehicle_type,service_type,booking_date,start_time,is_urgent,source,actor_label,created_at')
      .eq('workspace_id', ctx.workspace.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return { notifications: (data || []).filter((item: any) => !acknowledged.has(String(item.id))).slice(0, 20) };
  }
  if (action === 'acknowledge-notification') {
    if (!(await canReceiveBookingAlerts(ctx))) throw new Error('This device is not authorised to acknowledge Prime Auto Care booking alerts.');
    const id = String(body.id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Select a valid booking notification.');
    const { data: event, error: eventError } = await ctx.admin.from('pac_booking_notification_events')
      .select('id').eq('workspace_id', ctx.workspace.id).eq('id', id).maybeSingle();
    if (eventError || !event) throw new Error('Booking notification was not found in this workspace.');
    const { error } = await ctx.admin.from('pac_booking_notification_receipts').upsert({
      workspace_id: ctx.workspace.id, notification_id: id, auth_user_id: ctx.user.id
    }, { onConflict: 'notification_id,auth_user_id' });
    if (error) throw new Error('This phone\'s notification receipt could not be saved. The alert will remain pending.');
    return { ok: true, device_acknowledged: true };
  }
  if (action === 'list') {
    let query = ctx.admin.from('pac_bookings').select('*')
      .eq('workspace_id', ctx.workspace.id)
      .order('booking_date', { ascending: true })
      .order('start_time', { ascending: true })
      .limit(300);
    if (body.from_date) query = query.gte('booking_date', parseDate(body.from_date));
    if (body.to_date) query = query.lte('booking_date', parseDate(body.to_date));
    if (body.status && ['pending','confirmed','rescheduled','cancelled','completed','no_show','rejected'].includes(String(body.status))) {
      query = query.eq('status', String(body.status));
    }
    if (body.vehicle_type && acceptedVehicleTypes.includes(String(body.vehicle_type))) query = query.eq('vehicle_type', String(body.vehicle_type));
    if (body.service_type && ['Regular Wash','Foam Wash','Wax & Shine','Outside Wash'].includes(String(body.service_type))) query = query.eq('service_type', String(body.service_type));
    if (body.is_urgent === true || body.is_urgent === false) query = query.eq('is_urgent', body.is_urgent);
    const search = String(body.search || '').replace(/[^a-zA-Z0-9 -]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (search.length >= 2) {
      const pattern = '%' + search + '%';
      query = query.or('customer_name.ilike.' + pattern + ',customer_phone.ilike.' + pattern + ',vehicle_number.ilike.' + pattern + ',booking_code.ilike.' + pattern);
    }
    const { data, error } = await query;
    if (error) throw error;
    const { data: settings, error: settingsError } = await ctx.admin.from('pac_booking_settings')
      .select('*').eq('workspace_id', ctx.workspace.id).single();
    if (settingsError) throw settingsError;
    const visibleSettings = ctx.isOwner ? settings : {
      timezone: settings.timezone, opening_time: settings.opening_time, closing_time: settings.closing_time,
      slot_minutes: settings.slot_minutes, slot_capacity: settings.slot_capacity,
      horizon_days: settings.horizon_days, public_enabled: settings.public_enabled
    };
    if (!ctx.isOwner && !(await canReceiveBookingAlerts(ctx))) {
      throw new Error('Enter the PAC Owner Code in Bookings to connect this device first.');
    }
    const { data: registeredDevices, error: deviceError } = await ctx.admin
      .from('pac_booking_devices')
      .select('auth_user_id,device_label,device_kind,status,can_decide_bookings,requested_at,approved_at')
      .eq('workspace_id', ctx.workspace.id)
      .eq('status', 'active');
    if (deviceError) throw new Error('Authorised device access could not be verified.');
    const { data: deviceMembers, error: deviceMembersError } = await ctx.admin.from('washdesk_workspace_members')
      .select('auth_user_id').eq('workspace_id',ctx.workspace.id).eq('role','member');
    if (deviceMembersError) throw new Error('Workspace device roles could not be checked.');
    const memberDeviceIds = new Set((deviceMembers||[]).map((member:any)=>member.auth_user_id));
    const memberDevices = (registeredDevices||[]).filter((device:any)=>memberDeviceIds.has(device.auth_user_id));
    const currentDevice = memberDevices.find((device: any) => device.auth_user_id === ctx.user.id) || null;
    const activeDevices = memberDevices.filter((device: any) => device.status === 'active');
    const notificationsEnabled = ctx.isOwner || currentDevice?.status === 'active';
    const canDecide = ctx.isOwner || (
      currentDevice?.status === 'active' && currentDevice?.can_decide_bookings === true
    );
    return {
      bookings: data || [],
      settings: visibleSettings,
      authorised_devices: ctx.isOwner ? activeDevices.filter((device: any) => device.auth_user_id !== ctx.user.id) : [],
      decision_requests: [],
      permissions: {
        is_owner: ctx.isOwner,
        notifications_enabled: notificationsEnabled,
        can_decide_bookings: canDecide,
        current_device_status: ctx.isOwner ? 'active' : (currentDevice?.status || 'not_registered'),
        current_device_label: ctx.isOwner ? 'Owner Phone' : (currentDevice?.device_label || ''),
        notification_device_count: activeDevices.length,
        max_notification_devices: 4
      }
    };
  }
  if (action === 'create-staff') {
    if (!ctx.isOwner) throw new Error('Staff devices can only review existing bookings. Only the Owner can create staff bookings.');
    const settingsResult = await ctx.admin.from('pac_booking_settings').select('*').eq('workspace_id', ctx.workspace.id).single();
    if (settingsResult.error) throw settingsResult.error;
    const catalogue = await loadBookingCatalogue(ctx.admin, settingsResult.data.workspace_id);
    const booking = await createBooking(ctx.admin, settingsResult.data, body.booking || {}, 'staff', ctx.user.id, catalogue.services);
    return { ok: true, booking };
  }
  if (action === 'update-status') {
    const allowed = new Set(['confirmed', 'rejected', 'cancelled', 'completed', 'no_show']);
    const status = String(body.status || '');
    const id = String(body.id || '');
    if (!allowed.has(status) || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Invalid booking update.');
    const canDecide = await canDecideBookings(ctx);
    if (!canDecide) throw new Error('This staff device does not have permission to Accept or Reject bookings. Enter the PAC Owner Code on an authorised staff device.');
    if (!ctx.isOwner && !['confirmed', 'rejected'].includes(status)) {
      throw new Error('Staff devices can only Accept or Reject bookings. All other booking changes require the Owner.');
    }

    // The database function locks the booking row, enforces allowed status transitions,
    // attributes the actor, and inserts the corresponding per-device notification event
    // in the same transaction. This prevents a successful accept/reject with no alert.
    const { data, error } = await ctx.admin.rpc('pac_update_booking_status_and_notify', {
      p_workspace_id: ctx.workspace.id,
      p_booking_id: id,
      p_status: status,
      p_status_note: String(body.status_note || '').trim().slice(0, 300),
      p_actor_user_id: ctx.user.id,
      p_actor_label: String(ctx.user.email || 'WashDesk user').slice(0, 100)
    });
    if (error) {
      const message = String(error.message || '');
      if (message.includes('BOOKING_STATUS_CHANGED')) throw new Error('Booking status changed on another phone. Refresh the list before trying again.');
      if (message.includes('BOOKING_NOT_FOUND')) throw new Error('Booking was not found in this workspace.');
      throw new Error(message || 'Booking update failed.');
    }
    const nextEventType = status === 'confirmed' ? 'booking_confirmed' : status === 'rejected' ? 'booking_rejected' : status === 'cancelled' ? 'booking_cancelled' : '';
    if (nextEventType) {
      const { data: event } = await ctx.admin.from('pac_booking_notification_events').select('*')
        .eq('workspace_id', ctx.workspace.id).eq('booking_id', id).eq('event_type', nextEventType)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (event) await trySendBookingPush(ctx.admin, ctx.workspace.id, event);
    }
    return { ok: true, booking: data };
  }
  if (action === 'save-settings') {
    if (!ctx.isOwner) throw new Error('Only the original Workspace Owner can change public booking settings.');
    const input = body.settings || {};
    const opening = String(input.opening_time || '08:30');
    const closing = String(input.closing_time || '19:30');
    const slot = Number(input.slot_minutes || 30);
    const capacity = Number(input.slot_capacity || 1);
    const horizon = Number(input.horizon_days || 14);
    const notificationChannel = String(input.notification_channel || 'in_app');
    const notificationPhone = String(input.notification_phone || '').trim();
    const notificationTemplate = String(input.notification_whatsapp_template || '').trim();
    if (!/^\d{2}:\d{2}$/.test(opening) || !/^\d{2}:\d{2}$/.test(closing) ||
        minutes(closing) <= minutes(opening) || ![15, 30, 60].includes(slot) ||
        !Number.isInteger(capacity) || capacity < 1 || capacity > 5 ||
        !Number.isInteger(horizon) || horizon < 1 || horizon > 60) {
      throw new Error('Check the opening hours, slot size, capacity and booking window.');
    }
    if (!['in_app','whatsapp'].includes(notificationChannel)) throw new Error('Choose a valid booking alert channel.');
    if (notificationChannel === 'whatsapp') {
      if (!notificationPhone) throw new Error('Enter the owner mobile number for WhatsApp booking alerts.');
      normalizePhone(notificationPhone);
      if (!/^[a-z0-9_]{3,80}$/i.test(notificationTemplate)) throw new Error('Enter the approved WhatsApp utility template name.');
      const { data: whatsappConfig, error: whatsappConfigError } = await ctx.admin.from('pac_communication_settings')
        .select('whatsapp_phone_number_id').eq('workspace_id', ctx.workspace.id).maybeSingle();
      if (whatsappConfigError) throw new Error('WhatsApp sender configuration could not be checked.');
      if (!whatsappConfig?.whatsapp_phone_number_id || !env('META_ACCESS_TOKEN') || !env('META_GRAPH_API_VERSION')) {
        throw new Error('WhatsApp Cloud API is not configured yet. Keep In-app alerts selected until the sender and server credentials are configured.');
      }
    }
    const { data, error } = await ctx.admin.from('pac_booking_settings').update({
      opening_time: opening, closing_time: closing, slot_minutes: slot,
      slot_capacity: capacity, horizon_days: horizon,
      public_enabled: input.public_enabled === true,
      notification_channel: notificationChannel,
      notification_phone: notificationPhone,
      notification_whatsapp_template: notificationTemplate,
      updated_at: new Date().toISOString()
    }).eq('workspace_id', ctx.workspace.id).select('*').single();
    if (error) throw error;
    return { ok: true, settings: data };
  }
  throw new Error('Unknown booking action.');
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') {
    const origin = req.headers.get('Origin') || '';
    if (origin && !allowedOrigins.has(origin)) return new Response('Origin not allowed.', { status: 403 });
    return new Response('ok', { headers: headersFor(req) });
  }
  if (req.method !== 'POST') return json(req, { error: 'POST required.' }, 405);
  const origin = req.headers.get('Origin') || '';
  if (origin && !allowedOrigins.has(origin)) return json(req, { error: 'Origin not allowed.' }, 403);
  try {
    const body = await req.json().catch(() => ({}));
    return json(req, await handle(req, body));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Booking request failed.';
    const lower = message.toLowerCase();
    const status = lower.includes('slot_unavailable') || lower.includes('five authorised-device limit') || lower.includes('only one additional manager laptop') ? 409
      : lower.includes('rate_limit') ? 429
      : lower.includes('public_booking_disabled') || lower.includes('only the original workspace owner') || lower.includes('only the prime auto care owner') || lower.includes('not authorised') || lower.includes('can only accept or reject') ? 403
      : lower.includes('out_of_range') || lower.includes('invalid_') || lower.includes('invalid') || lower.includes('expired') || lower.includes('already used') || lower.includes('choose') || lower.includes('enter') ? 400
      : lower.includes('sign in') || lower.includes('session') || lower.includes('paired') ? 401
      : 500;
    console.error('Booking API request failed:', message);
    return json(req, { error: status >= 500 ? 'Booking service is temporarily unavailable. Please call Prime Auto Care.' : message }, status);
  }
});
