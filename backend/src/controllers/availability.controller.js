import { supabaseAdmin, supabasePublic } from "../config/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { recordAuditLog } from "../services/audit.service.js";
import { evaluateStaleness } from "../utils/stale.js";
import { fail, ok } from "../utils/response.js";

function db() {
  return supabaseAdmin || supabasePublic;
}

function validateTotals(merged, pairs) {
  for (const [totalKey, availKey] of pairs) {
    if (merged[availKey] > merged[totalKey]) {
      return `${availKey} (${merged[availKey]}) cannot exceed ${totalKey} (${merged[totalKey]}).`;
    }
  }
  return null;
}

export async function getBeds(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { hospitalId } = req.params;
  const { data, error } = await db()
    .from("bed_availability")
    .select("*")
    .eq("hospital_id", hospitalId)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data) return fail(res, "Bed availability record not found.", 404);
  return ok(res, { ...data, freshness: evaluateStaleness(data.last_updated) });
}

export async function updateBeds(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { hospitalId } = req.params;

  const { data: existing, error: fetchErr } = await db()
    .from("bed_availability")
    .select("*")
    .eq("hospital_id", hospitalId)
    .maybeSingle();

  if (fetchErr) return fail(res, fetchErr.message, 500);
  if (!existing) return fail(res, "Bed availability record not found.", 404);

  const merged = { ...existing, ...req.body };
  const rangeErr = validateTotals(merged, [
    ["general_total", "general_available"],
    ["icu_total", "icu_available"],
    ["emergency_total", "emergency_available"],
  ]);
  if (rangeErr) return fail(res, rangeErr, 400);

  const updatePayload = {
    ...req.body,
    last_updated: new Date().toISOString(),
    updated_by: req.user.id,
  };

  const { data: updated, error: updErr } = await db()
    .from("bed_availability")
    .update(updatePayload)
    .eq("hospital_id", hospitalId)
    .select("*")
    .single();

  if (updErr) return fail(res, updErr.message, 400);

  await recordAuditLog({
    hospitalId,
    updatedBy: req.user.id,
    updateType: "bed_availability",
    previousValue: existing,
    newValue: updated,
  });

  return ok(res, { ...updated, freshness: evaluateStaleness(updated.last_updated) });
}

export async function getEquipment(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { hospitalId } = req.params;
  const { data, error } = await db()
    .from("equipment_availability")
    .select("*")
    .eq("hospital_id", hospitalId)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data) return fail(res, "Equipment availability record not found.", 404);
  return ok(res, { ...data, freshness: evaluateStaleness(data.last_updated) });
}

export async function updateEquipment(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { hospitalId } = req.params;

  const { data: existing, error: fetchErr } = await db()
    .from("equipment_availability")
    .select("*")
    .eq("hospital_id", hospitalId)
    .maybeSingle();

  if (fetchErr) return fail(res, fetchErr.message, 500);
  if (!existing) return fail(res, "Equipment availability record not found.", 404);

  const merged = { ...existing, ...req.body };
  const rangeErr = validateTotals(merged, [
    ["ventilator_total", "ventilator_available"],
    ["oxygen_unit_total", "oxygen_unit_available"],
    ["dialysis_total", "dialysis_available"],
    ["operation_theatre_total", "operation_theatre_available"],
  ]);
  if (rangeErr) return fail(res, rangeErr, 400);

  const updatePayload = {
    ...req.body,
    last_updated: new Date().toISOString(),
    updated_by: req.user.id,
  };

  const { data: updated, error: updErr } = await db()
    .from("equipment_availability")
    .update(updatePayload)
    .eq("hospital_id", hospitalId)
    .select("*")
    .single();

  if (updErr) return fail(res, updErr.message, 400);

  await recordAuditLog({
    hospitalId,
    updatedBy: req.user.id,
    updateType: "equipment_availability",
    previousValue: existing,
    newValue: updated,
  });

  return ok(res, { ...updated, freshness: evaluateStaleness(updated.last_updated) });
}

export async function listDoctors(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { hospitalId } = req.params;
  const { data, error } = await db()
    .from("doctors")
    .select("*")
    .eq("hospital_id", hospitalId)
    .order("doctor_name");

  if (error) return fail(res, error.message, 500);
  return ok(res, data || []);
}

export async function createDoctor(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const payload = { ...req.body, last_updated: new Date().toISOString() };
  const { data, error } = await db().from("doctors").insert(payload).select("*").single();
  if (error) return fail(res, error.message, 400);

  await recordAuditLog({
    hospitalId: payload.hospital_id,
    updatedBy: req.user.id,
    updateType: "doctor_created",
    previousValue: null,
    newValue: data,
  });

  return ok(res, data, 201);
}

export async function updateDoctor(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { id } = req.params;

  const { data: existing, error: fetchErr } = await db()
    .from("doctors")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) return fail(res, fetchErr.message, 500);
  if (!existing) return fail(res, "Doctor not found.", 404);

  if (
    req.user.role !== "Platform Administrator" &&
    req.user.hospital_id &&
    req.user.hospital_id !== existing.hospital_id
  ) {
    return fail(res, "Forbidden: cannot modify doctor from another hospital.", 403);
  }

  const { data: updated, error: updErr } = await db()
    .from("doctors")
    .update({ ...req.body, last_updated: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (updErr) return fail(res, updErr.message, 400);

  await recordAuditLog({
    hospitalId: existing.hospital_id,
    updatedBy: req.user.id,
    updateType: "doctor_updated",
    previousValue: existing,
    newValue: updated,
  });

  return ok(res, updated);
}
