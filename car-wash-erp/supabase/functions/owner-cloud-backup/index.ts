import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8"
};
const projectUrl = Deno.env.get("SUPABASE_URL") || "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const buckets = ["pac-communication-media", "pac-google-growth-media"];
const specs = [
  { table: "washdesk_sync", key: ["user_id"], kind: "owner_sync" },
  { table: "washdesk_invoice_counters", key: ["user_id", "invoice_date"], kind: "owner_sync" },
  { table: "pac_booking_settings", key: ["workspace_id"] },
  { table: "pac_communication_settings", key: ["workspace_id"] },
  { table: "pac_google_review_settings", key: ["workspace_id"] },
  { table: "pac_bookings", key: ["id"] },
  { table: "pac_booking_notification_events", key: ["id"] },
  { table: "pac_communication_jobs", key: ["id"] },
  { table: "pac_communication_events", key: ["id"] },
  { table: "pac_google_reviews", key: ["id"] },
  { table: "pac_google_review_sync_logs", key: ["id"] },
  { table: "pac_review_invitation_logs", key: ["id"] },
  { table: "pac_review_ai_analysis", key: ["id"] },
  { table: "pac_review_reply_drafts", key: ["id"] },
  { table: "pac_review_copilot_runs", key: ["id"] },
  { table: "pac_google_review_events", key: ["id"] },
  { table: "pac_google_growth_posts", key: ["id"] },
  { table: "pac_google_growth_keywords", key: ["id"] },
  { table: "pac_google_growth_daily_runs", key: ["id"] }
];
const encoder = new TextEncoder();
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}
function base64(bytes: Uint8Array) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + chunk)));
  }
  return btoa(binary);
}
function fromBase64(value: string) {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}
async function sha256(value: unknown) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(JSON.stringify(value)));
  return Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, "0")).join("");
}
function keyOf(row: Record<string, unknown>, fields: string[]) {
  return fields.map(field => String(row[field] ?? "")).join("|");
}
async function ownerContext(req: Request) {
  if (!projectUrl || !serviceKey) throw new Error("Cloud backup service is not configured.");
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) throw new Error("Sign in with the existing Prime Auto Care Owner account first.");
  const admin = createClient(projectUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth?.user) throw new Error("Your Owner session has expired. Sign in again.");
  const { data: membership, error: memberError } = await admin
    .from("washdesk_workspace_members")
    .select("workspace_id,role")
    .eq("auth_user_id", auth.user.id)
    .maybeSingle();
  if (memberError || !membership || membership.role !== "owner") {
    throw new Error("Only the existing Workspace Owner can create or restore a cloud backup.");
  }
  const { data: workspace, error: workspaceError } = await admin
    .from("washdesk_workspaces")
    .select("id,owner_auth_user_id,business_name")
    .eq("id", membership.workspace_id)
    .maybeSingle();
  if (workspaceError || !workspace || !workspace.owner_auth_user_id) {
    throw new Error("The existing Prime Auto Care workspace could not be verified.");
  }
  return { admin, userId: auth.user.id, workspace };
}
async function listStorage(admin: ReturnType<typeof createClient>, bucket: string, prefix = "", collected: any[] = []): Promise<any[]> {
  const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 100, offset: 0, sortBy: { column: "name", order: "asc" } });
  if (error) throw new Error("Could not list the " + bucket + " storage backup: " + error.message);
  for (const entry of data || []) {
    const path = prefix ? prefix + "/" + entry.name : entry.name;
    if (!entry.id && !entry.metadata) {
      await listStorage(admin, bucket, path, collected);
      continue;
    }
    const { data: file, error: downloadError } = await admin.storage.from(bucket).download(path);
    if (downloadError || !file) throw new Error("Could not download a storage attachment: " + path);
    const bytes = new Uint8Array(await file.arrayBuffer());
    collected.push({ bucket, path, contentType: file.type || entry.metadata?.mimetype || "application/octet-stream", size: bytes.byteLength, base64: base64(bytes) });
  }
  return collected;
}
async function exportBackup(ctx: Awaited<ReturnType<typeof ownerContext>>) {
  const tables: Record<string, any[]> = {};
  for (const spec of specs) {
    let query = ctx.admin.from(spec.table).select("*");
    if (spec.kind === "owner_sync") query = query.eq("user_id", ctx.workspace.owner_auth_user_id);
    else query = query.eq("workspace_id", ctx.workspace.id);
    const { data, error } = await query;
    if (error) throw new Error("Cloud export failed for " + spec.table + ": " + error.message);
    tables[spec.table] = data || [];
  }
  const storage: any[] = [];
  for (const bucket of buckets) await listStorage(ctx.admin, bucket, "", storage);
  const totalStorageBytes = storage.reduce((sum, item) => sum + Number(item.size || 0), 0);
  if (totalStorageBytes > 40 * 1024 * 1024) {
    throw new Error("Storage attachments exceed 40 MB. Export those files separately before creating this cloud backup.");
  }
  const data = { tables, storage };
  const backup: Record<string, any> = {
    app: "Prime Auto Care",
    format: "pac-owner-cloud-backup",
    backupVersion: 1,
    createdAt: new Date().toISOString(),
    workspaceId: ctx.workspace.id,
    workspaceName: ctx.workspace.business_name || "Prime Auto Care",
    ownerAuthUserId: ctx.workspace.owner_auth_user_id,
    includes: { businessWorkspaceTables: true, storageObjects: true, authUsers: false, vaultSecrets: false, providerCredentials: false, accessCodesAndDeviceTokens: false },
    recordCounts: Object.fromEntries(Object.entries(tables).map(([name, rows]) => [name, rows.length])),
    storageObjectCount: storage.length,
    storageBytes: totalStorageBytes,
    data
  };
  backup.checksum = await sha256(backup);
  return backup;
}
function validateBackup(backup: any, ctx: Awaited<ReturnType<typeof ownerContext>>) {
  if (!backup || backup.format !== "pac-owner-cloud-backup" || backup.backupVersion !== 1 || !backup.data?.tables || !Array.isArray(backup.data.storage)) {
    throw new Error("This is not a supported Prime Auto Care cloud backup.");
  }
  if (backup.workspaceId !== ctx.workspace.id || backup.ownerAuthUserId !== ctx.workspace.owner_auth_user_id) {
    throw new Error("This backup belongs to a different workspace or Owner identity. It cannot be restored here.");
  }
  const supplied = String(backup.checksum || "");
  const copy = { ...backup };
  delete copy.checksum;
  return sha256(copy).then(actual => {
    if (!supplied || supplied !== actual) throw new Error("Cloud backup checksum failed. The file may be damaged or modified.");
    for (const spec of specs) {
      const rows = backup.data.tables[spec.table];
      if (!Array.isArray(rows)) throw new Error("Backup is missing the " + spec.table + " table.");
      for (const row of rows) {
        if (spec.kind === "owner_sync") {
          if (String(row.user_id) !== String(ctx.workspace.owner_auth_user_id)) throw new Error("Backup contains an unexpected owner sync identity.");
        } else if (String(row.workspace_id) !== String(ctx.workspace.id)) {
          throw new Error("Backup contains a record from another workspace.");
        }
      }
    }
    for (const item of backup.data.storage) {
      if (!buckets.includes(item.bucket) || typeof item.path !== "string" || !item.path || item.path.includes("..") || item.path.startsWith("/")) {
        throw new Error("Backup contains an invalid Storage object path.");
      }
      if (typeof item.base64 !== "string" || item.base64.length > 15 * 1024 * 1024) throw new Error("Backup contains an invalid or oversized Storage object.");
    }
    return true;
  });
}
async function preview(ctx: Awaited<ReturnType<typeof ownerContext>>, backup: any) {
  await validateBackup(backup, ctx);
  const tables: Record<string, any> = {};
  for (const spec of specs) {
    const rows = backup.data.tables[spec.table] as Record<string, unknown>[];
    if (!rows.length) { tables[spec.table] = { backupRows: 0, newRows: 0, existingRows: 0 }; continue; }
    let query = ctx.admin.from(spec.table).select(spec.key.join(","));
    if (spec.kind === "owner_sync") query = query.eq("user_id", ctx.workspace.owner_auth_user_id);
    else query = query.eq("workspace_id", ctx.workspace.id);
    const { data, error } = await query;
    if (error) throw new Error("Could not compare existing " + spec.table + " records: " + error.message);
    const present = new Set((data || []).map(row => keyOf(row as any, spec.key)));
    let existingRows = 0;
    for (const row of rows) if (present.has(keyOf(row, spec.key))) existingRows++;
    tables[spec.table] = { backupRows: rows.length, newRows: rows.length - existingRows, existingRows };
  }
  const existingObjects: string[] = [];
  for (const item of backup.data.storage as any[]) {
    const { data, error } = await ctx.admin.storage.from(item.bucket).list(item.path.split("/").slice(0, -1).join("/"), { search: item.path.split("/").pop(), limit: 100 });
    if (error) throw new Error("Could not inspect existing Storage paths.");
    if ((data || []).some(entry => entry.name === item.path.split("/").pop())) existingObjects.push(item.bucket + "/" + item.path);
  }
  return {
    workspaceName: ctx.workspace.business_name || "Prime Auto Care",
    tables,
    storageObjects: backup.data.storage.length,
    storageObjectsToAdd: backup.data.storage.length - existingObjects.length,
    storageObjectsAlreadyPresent: existingObjects.length,
    mode: "merge-only",
    destructiveDeletes: 0,
    existingRecordsOverwritten: 0
  };
}
async function restore(ctx: Awaited<ReturnType<typeof ownerContext>>, backup: any, confirmation: string) {
  if (confirmation !== "MERGE INTO EXISTING PRIME AUTO CARE DATA") throw new Error("Type MERGE INTO EXISTING PRIME AUTO CARE DATA to confirm this non-destructive restore.");
  const summary = await preview(ctx, backup);
  const restored: Record<string, number> = {};
  for (const spec of specs) {
    const rows = backup.data.tables[spec.table] as Record<string, unknown>[];
    if (!rows.length) { restored[spec.table] = 0; continue; }
    const { data, error } = await ctx.admin.from(spec.table)
      .upsert(rows, { onConflict: spec.key.join(","), ignoreDuplicates: true })
      .select(spec.key.join(","));
    if (error) throw new Error("Restore stopped at " + spec.table + ": " + error.message + ". Existing rows were not deleted.");
    restored[spec.table] = (data || []).length;
  }
  let objectsAdded = 0, objectsSkipped = 0;
  for (const item of backup.data.storage as any[]) {
    const pathParts = item.path.split("/");
    const fileName = pathParts.pop();
    const parent = pathParts.join("/");
    const { data: listed, error: listError } = await ctx.admin.storage.from(item.bucket).list(parent, { search: fileName, limit: 100 });
    if (listError) throw new Error("Storage restore stopped while inspecting " + item.bucket + "/" + item.path);
    if ((listed || []).some(entry => entry.name === fileName)) { objectsSkipped++; continue; }
    const bytes = fromBase64(item.base64);
    const { error } = await ctx.admin.storage.from(item.bucket).upload(item.path, bytes, { contentType: item.contentType || "application/octet-stream", upsert: false });
    if (error) throw new Error("Storage restore could not upload " + item.bucket + "/" + item.path + ": " + error.message);
    objectsAdded++;
  }
  console.info("PAC owner cloud restore completed", { workspaceId: ctx.workspace.id, userId: ctx.userId, restored, objectsAdded, objectsSkipped });
  return { ok: true, restored, objectsAdded, objectsSkipped, summary, note: "Merge-only restore. Existing records and objects were preserved; no rows were deleted or overwritten." };
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const ctx = await ownerContext(req);
    const body = await req.json();
    if (body.action === "export") return json({ ok: true, backup: await exportBackup(ctx) });
    if (body.action === "preview_restore") return json({ ok: true, preview: await preview(ctx, body.backup) });
    if (body.action === "restore") return json(await restore(ctx, body.backup, String(body.confirmation || "")));
    return json({ error: "Choose export, preview_restore or restore." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Cloud backup request failed.";
    console.error("PAC owner cloud backup:", message);
    return json({ error: message }, 400);
  }
});