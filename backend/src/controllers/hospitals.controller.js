import { supabaseAdmin, supabasePublic } from "../config/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { rankHospitals } from "../services/matching.service.js";
import { buildGoogleMapsLinks } from "../utils/geo.js";
import { evaluateStaleness } from "../utils/stale.js";
import { fail, ok } from "../utils/response.js";

const HOSPITAL_SELECT = `
  *,
  bed_availability (*),
  equipment_availability (*),
  doctors (*),
  hospital_insurance (
    id,
    acceptance_status,
    covered_services,
    verification_status,
    verified_at,
    last_updated,
    insurance_providers (id, provider_name, provider_logo, contact_information)
  )
`;

function dbClient() {
  return supabaseAdmin || supabasePublic;
}

export async function listHospitals(req, res) {
  if (!isSupabaseConfigured()) {
    return fail(res, "Supabase is not configured.", 503);
  }
  const { data, error } = await dbClient()
    .from("hospitals")
    .select(HOSPITAL_SELECT)
    .eq("verification_status", "verified")
    .order("hospital_name");

  if (error) return fail(res, error.message, 500);

  const enriched = (data || []).map((h) => {
    const beds = h.bed_availability?.[0] || h.bed_availability || null;
    return {
      ...h,
      freshness: evaluateStaleness(beds?.last_updated || h.updated_at),
      maps: buildGoogleMapsLinks(h.latitude, h.longitude),
    };
  });

  return ok(res, enriched);
}

export async function getHospitalById(req, res) {
  if (!isSupabaseConfigured()) {
    return fail(res, "Supabase is not configured.", 503);
  }
  const { id } = req.params;
  const { data, error } = await dbClient()
    .from("hospitals")
    .select(HOSPITAL_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data || data.verification_status !== "verified") {
    return fail(res, "Verified hospital not found.", 404);
  }

  const beds = data.bed_availability?.[0] || data.bed_availability || null;
  return ok(res, {
    ...data,
    freshness: evaluateStaleness(beds?.last_updated || data.updated_at),
    maps: buildGoogleMapsLinks(data.latitude, data.longitude),
  });
}

export async function getNearbyHospitals(req, res) {
  if (!isSupabaseConfigured()) {
    return fail(res, "Supabase is not configured.", 503);
  }
  const { data, error } = await dbClient()
    .from("hospitals")
    .select(HOSPITAL_SELECT)
    .eq("verification_status", "verified");

  if (error) return fail(res, error.message, 500);

  const ranked = rankHospitals(data || [], {
    latitude: req.query.latitude,
    longitude: req.query.longitude,
    radiusKm: req.query.radius,
    requiredBedType: req.query.required_bed_type,
    requiredSpeciality: req.query.required_speciality,
    requiredEquipment: req.query.required_equipment,
    preferredInsurer: req.query.preferred_insurer,
  });

  return ok(res, {
    count: ranked.length,
    hospitals: ranked,
  });
}

export async function getHospitalAvailability(req, res) {
  if (!isSupabaseConfigured()) {
    return fail(res, "Supabase is not configured.", 503);
  }
  const { id } = req.params;
  const { data, error } = await dbClient()
    .from("hospitals")
    .select(
      "id, hospital_name, verification_status, bed_availability(*), equipment_availability(*), doctors(*), ambulance_availability(*)",
    )
    .eq("id", id)
    .eq("verification_status", "verified")
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data) return fail(res, "Verified hospital not found.", 404);

  const beds = data.bed_availability?.[0] || data.bed_availability || null;
  const equip = data.equipment_availability?.[0] || data.equipment_availability || null;

  return ok(res, {
    hospital_id: data.id,
    hospital_name: data.hospital_name,
    beds,
    beds_freshness: evaluateStaleness(beds?.last_updated),
    equipment: equip,
    equipment_freshness: evaluateStaleness(equip?.last_updated),
    doctors: data.doctors || [],
    ambulances: data.ambulance_availability || [],
  });
}
