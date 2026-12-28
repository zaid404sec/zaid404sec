import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const [api, migration, push, packageJson, permanentCode, staffLimit] = await Promise.all([
  readFile(new URL('supabase/functions/booking-api/index.ts', root), 'utf8'),
  readFile(new URL('supabase/migrations/20261228000100_pac_atomic_booking_device_review_and_push_token_rotation.sql', root), 'utf8'),
  readFile(new URL('src/local-notifications.js', root), 'utf8'),
  readFile(new URL('package.json', root), 'utf8'),
  readFile(new URL('supabase/migrations/20261120180000_pac_permanent_owner_booking_code.sql', root), 'utf8'),
  readFile(new URL('supabase/migrations/20261120183000_pac_owner_code_staff_device_limit.sql', root), 'utf8')
]);

const reviewStart = api.indexOf("if (action === 'review-booking-device-access') {");
const reviewEnd = api.indexOf("if (action === 'revoke-booking-device-access') {", reviewStart);
assert.ok(reviewStart >= 0 && reviewEnd > reviewStart, 'Owner device-review action is present');
const review = api.slice(reviewStart, reviewEnd);
assert.match(review, /if \(!ctx\.isOwner\)/, 'only the Owner can call the device-review action');
assert.match(review, /ctx\.admin\.rpc\('pac_owner_review_booking_device_access'/, 'Owner review uses the transactionally serialized RPC');
assert.doesNotMatch(review, /\.from\('pac_booking_devices'\)\.update\(/, 'Owner review does not split capacity check and device update');
assert.doesNotMatch(review, /count: 'exact'/, 'Owner review does not rely on a racy client-side count');

const registerStart = api.indexOf("if (action === 'register-push-token') {");
const registerEnd = api.indexOf("if (action === 'revoke-push-token') {", registerStart);
assert.ok(registerStart >= 0 && registerEnd > registerStart, 'push-token registration action is present');
const register = api.slice(registerStart, registerEnd);
assert.match(register, /canReceiveBookingAlerts\(ctx\)/, 'only an authorized Owner/staff device may register a push token');
assert.match(register, /ctx\.admin\.rpc\('pac_register_booking_push_token'/, 'push-token rotation is handled atomically by a database RPC');
assert.doesNotMatch(register, /\.from\('pac_booking_push_tokens'\)\.upsert\(/, 'edge function does not perform non-atomic token upsert');

assert.match(migration, /create or replace function public\.pac_owner_review_booking_device_access\(/i, 'atomic Owner review RPC exists');
assert.match(migration, /from public\.washdesk_workspaces w[\s\S]*?for update/i, 'Owner review serializes on the workspace row shared with pairing');
assert.match(migration, /v_active_staff >= 4/, 'Owner review enforces no more than four active staff devices');
assert.match(migration, /m\.role = 'member'/, 'Owner device does not consume a staff-device slot');
assert.match(migration, /v_device\.device_kind <> 'desktop'/, 'Accept/Reject permission is restricted to a desktop device');
assert.match(migration, /v_decision_staff >= 1/, 'only one additional Manager Laptop may decide bookings');
assert.match(migration, /revoke all on function public\.pac_owner_review_booking_device_access[\s\S]*?from public, anon, authenticated/i, 'Owner review RPC is not callable by client roles');
assert.match(migration, /grant execute on function public\.pac_owner_review_booking_device_access[\s\S]*?to service_role/i, 'only service_role executes Owner review RPC');

assert.match(migration, /create or replace function public\.pac_register_booking_push_token\(/i, 'atomic push-token rotation RPC exists');
assert.match(migration, /set revoked_at = now\(\)[\s\S]*?token <> p_token/i, 'old tokens are revoked when an authorized account registers a new token');
assert.match(migration, /on conflict \(token\) do update/i, 'token migration supports a current token that was registered previously');
assert.match(migration, /grant execute on function public\.pac_register_booking_push_token[\s\S]*?to service_role/i, 'push-token RPC is server-only');

assert.match(staffLimit, /from public\.washdesk_workspaces[\s\S]*?for update/i, 'permanent-code joining already locks the Owner workspace row');
assert.match(staffLimit, /m\.role = 'member'/, 'permanent-code enrolment counts staff members rather than the Owner');
assert.match(staffLimit, /v_active >= 4/, 'permanent-code enrolment preserves the four staff-device cap');
assert.match(permanentCode, /grant execute on function public\.pac_join_workspace_with_owner_code[\s\S]*?to authenticated/i, 'staff pairing retains the authenticated server RPC');

assert.match(push, /let permission = await PushNotifications\.checkPermissions\(\)[\s\S]*?permission\.receive === 'prompt'[\s\S]*?PushNotifications\.requestPermissions\(\)/, 'Android native push permission is explicitly requested when still prompt');
assert.match(push, /if \(!NATIVE_PUSH_CONFIGURED\)[\s\S]*?pushSetupRequired: true/, 'unconfigured Firebase builds fail closed and retain local notifications');
assert.match(packageJson, /pac-part2-booking-regression\.mjs/, 'Part 2 booking regression is part of the release validation suite');

console.log('PASS: Part 2 booking-device capacity serialization, Owner-only atomic review, FCM token rotation, and Android notification permission guards.');
