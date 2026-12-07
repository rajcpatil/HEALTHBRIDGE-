import { supabaseAdmin, supabasePublic } from "../config/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { recordAuditLog } from "../services/audit.service.js";
import { buildGoogleMapsLinks, haversineKm } from "../utils/geo.js";
import { evaluateStaleness } from "../utils/stale.js";
import { fail, ok } from "../utils/response.js";

function db() {
  return supabaseAdmin || supabasePublic;
}

export async function getNearbyAmbulances(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const lat = req.query.latitude !== undefined ? Number(req.query.latitude) : null;
  const lng = req.query.longitude !== undefined ? Number(req.query.longitude) : null;
  const radius = req.query.radius !== undefined ? Number(req.query.radius) : 25;

  const { data, error } = await db()
    .from("ambulance_availability")
    .select("*, hospitals!inner(id, hospital_name, verification_status, emergency_contact)")
    .eq("hospitals.verification_status", "verified")
    .eq("availability_status", "available");

  if (error) return fail(res, error.message, 500);

  const results = (data || [])
    .map((a) => {
      const hasCoords =
        lat !== null && lng !== null && a.latitude !== null && a.longitude !== null;
      const distanceKm = hasCoords ? haversineKm(lat, lng, a.latitude, a.longitude) : null;
      if (distanceKm !== null && distanceKm > radius) return null;
      return {
        ...a,
        distance_km: distanceKm,
        freshness: evaluateStaleness(a.last_updated),
        live_gps_connected: false,
        tracking_note:
          "Coordinates reflect last reported hospital dispatch update; live telematics GPS is not connected.",
        maps:
          a.latitude !== null && a.longitude !== null
            ? buildGoogleMapsLinks(a.latitude, a.longitude, lat ?? undefined, lng ?? undefined)
            : null,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));

  return ok(res, results);
}

export async function getAmbulanceById(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { id } = req.params;
  const { data, error } = await db()
    .from("ambulance_availability")
    .select("*, hospitals(id, hospital_name, emergency_contact)")
    .eq("id", id)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data) return fail(res, "Ambulance not found.", 404);
  return ok(res, { ...data, freshness: evaluateStaleness(data.last_updated) });
}

export async function updateAmbulanceAvailability(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { id } = req.params;

  const { data: existing, error: fetchErr } = await db()
    .from("ambulance_availability")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) return fail(res, fetchErr.message, 500);
  if (!existing) return fail(res, "Ambulance not found.", 404);

  if (
    req.user.role !== "Platform Administrator" &&
    req.user.hospital_id &&
    req.user.hospital_id !== existing.hospital_id
  ) {
    return fail(res, "Forbidden: cannot modify another hospital's ambulance.", 403);
  }

  const { data: updated, error: updErr } = await db()
    .from("ambulance_availability")
    .update({ ...req.body, last_updated: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (updErr) return fail(res, updErr.message, 400);

  await recordAuditLog({
    hospitalId: existing.hospital_id,
    updatedBy: req.user.id,
    updateType: "ambulance_availability",
    previousValue: existing,
    newValue: updated,
  });

  return ok(res, { ...updated, freshness: evaluateStaleness(updated.last_updated) });
}
