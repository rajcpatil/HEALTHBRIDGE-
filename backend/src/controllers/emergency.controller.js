import { supabaseAdmin, supabasePublic } from "../config/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { fail, ok } from "../utils/response.js";

function db() {
  return supabaseAdmin || supabasePublic;
}

export async function createEmergencyRequest(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);

  const payload = {
    patient_id: req.user.id,
    required_speciality: req.body.required_speciality || null,
    required_bed_type: req.body.required_bed_type || null,
    required_equipment: req.body.required_equipment || null,
    patient_location: req.body.patient_location,
    selected_hospital_id: req.body.selected_hospital_id || null,
    request_status: "pending",
  };

  const { data, error } = await db()
    .from("emergency_requests")
    .insert(payload)
    .select("*")
    .single();

  if (error) return fail(res, error.message, 400);
  return ok(res, data, 201);
}

export async function listEmergencyRequests(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);

  let query = db()
    .from("emergency_requests")
    .select("*, hospitals(id, hospital_name, emergency_contact)")
    .order("created_at", { ascending: false });

  if (req.user.role === "Patient") {
    query = query.eq("patient_id", req.user.id);
  } else if (["Hospital Administrator", "Hospital Staff"].includes(req.user.role)) {
    if (!req.user.hospital_id) return ok(res, []);
    query = query.eq("selected_hospital_id", req.user.hospital_id);
  }

  const { data, error } = await query;
  if (error) return fail(res, error.message, 500);
  return ok(res, data || []);
}

export async function getEmergencyRequestById(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { id } = req.params;

  const { data, error } = await db()
    .from("emergency_requests")
    .select("*, hospitals(id, hospital_name, emergency_contact)")
    .eq("id", id)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data) return fail(res, "Emergency request not found.", 404);

  const isOwner = data.patient_id === req.user.id;
  const isAssignedHospital =
    ["Hospital Administrator", "Hospital Staff"].includes(req.user.role) &&
    req.user.hospital_id === data.selected_hospital_id;
  const isPlatformAdmin = req.user.role === "Platform Administrator";

  if (!isOwner && !isAssignedHospital && !isPlatformAdmin) {
    return fail(res, "Forbidden: cannot access another patient's emergency request.", 403);
  }

  return ok(res, data);
}
