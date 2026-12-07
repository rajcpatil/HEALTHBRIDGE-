import { supabaseAdmin, supabasePublic } from "../config/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { getIntegrationStatus } from "../integrations/abdm.service.js";
import { recordAuditLog } from "../services/audit.service.js";
import { fail, ok } from "../utils/response.js";

function db() {
  return supabaseAdmin || supabasePublic;
}

export async function getAdminDashboard(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);

  const hospitalId = req.user.hospital_id;
  const isPlatformAdmin = req.user.role === "Platform Administrator";

  let logsQuery = db()
    .from("hospital_update_logs")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(25);
  if (!isPlatformAdmin && hospitalId) {
    logsQuery = logsQuery.eq("hospital_id", hospitalId);
  }

  const [{ data: logs }, { data: hospitals }] = await Promise.all([
    logsQuery,
    db().from("hospitals").select("id, hospital_name, verification_status, updated_at"),
  ]);

  return ok(res, {
    role: req.user.role,
    hospital_id: hospitalId,
    hospitals_summary: {
      total: (hospitals || []).length,
      verified: (hospitals || []).filter((h) => h.verification_status === "verified").length,
      pending: (hospitals || []).filter((h) => h.verification_status === "pending").length,
    },
    recent_audit_logs: logs || [],
    integrations: getIntegrationStatus(),
  });
}

export async function listAdminHospitals(_req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { data, error } = await db()
    .from("hospitals")
    .select("*, bed_availability(*), equipment_availability(*)")
    .order("created_at", { ascending: false });

  if (error) return fail(res, error.message, 500);
  return ok(res, data || []);
}

export async function verifyHospital(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { id } = req.params;
  const { verification_status } = req.body;

  const { data: existing, error: fetchErr } = await db()
    .from("hospitals")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) return fail(res, fetchErr.message, 500);
  if (!existing) return fail(res, "Hospital not found.", 404);

  const { data: updated, error: updErr } = await db()
    .from("hospitals")
    .update({ verification_status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (updErr) return fail(res, updErr.message, 400);

  await recordAuditLog({
    hospitalId: id,
    updatedBy: req.user.id,
    updateType: "hospital_verification",
    previousValue: { verification_status: existing.verification_status },
    newValue: { verification_status: updated.verification_status },
  });

  return ok(res, updated);
}
